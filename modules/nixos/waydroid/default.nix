{
  config,
  lib,
  pkgs,
  ...
}:
let
  cfg = config.carbos.waydroid;
  waydroid = config.virtualisation.waydroid.package;
  images = pkgs.waydroid-images;

  setup = pkgs.writeText "android-setup.sh" (
    lib.concatLines (
      [
        "settings put system accelerometer_rotation 0"
        # Otherwise Waydroid can freeze the container when Android sleeps.
        "setprop persist.waydroid.suspend false"
        # Waydroid skips the screen timeout, but Android still sleeps when it
        # fails to start a disabled screensaver.
        "settings put secure screensaver_enabled 0"
        "settings put secure screensaver_activate_on_sleep 1"
      ]
      ++ lib.optional (
        config.time.timeZone != null
      ) "setprop persist.sys.timezone ${lib.escapeShellArg config.time.timeZone}"
      ++ map (
        overlay: "cmd overlay enable-exclusive --category ${lib.escapeShellArg overlay}"
      ) cfg.overlays
    )
  );

  initRc = pkgs.writeText "carbos.rc" (
    lib.concatLines (
      [
        "on init"
        # LXC creates the directory for the bind mounts, but the hwcomposer
        # needs to add its input pipes there.
        "    chown system input /dev/input"
      ]
      ++ map (name: "    chown system input /dev/input/${name}") (
        lib.attrNames cfg.inputDevices ++ lib.optional cfg.suspend.enable "wake"
      )
    )
  );

  halTrees =
    lib.optional (cfg.backlight != null) "${pkgs.waydroid-hals}/lights"
    ++ lib.optional cfg.suspend.enable "${pkgs.waydroid-hals}/power";

  # Waydroid layers this over the image's / and /vendor. Android cannot follow
  # links into the Nix store, so everything is copied.
  overlay = pkgs.runCommand "waydroid-overlay" { } ''
    mkdir $out
    for hal in ${toString halTrees}; do
      cp -r $hal/. $out
      chmod -R u+w $out
    done
    install -Dm644 ${initRc} $out/vendor/etc/init/carbos.rc
    install -Dm644 ${./init.lineage-system_ext.rc} \
      $out/system/system_ext/etc/init/init.lineage-system_ext.rc
    # ACPI power buttons send KEY_WAKEUP on every resume. The host decides
    # whether Android wakes up.
    install -Dm644 ${./Power_Button.kl} $out/vendor/usr/keylayout/Power_Button.kl
  '';

  apps = pkgs.writeText "android-apps" (
    lib.concatLines (map (apk: "${apk.packageName} ${toString apk.versionCode} ${apk}") cfg.apps)
  );

  rotation = pkgs.writeShellApplication {
    name = "waydroid-rotation";
    runtimeInputs = [ waydroid ];
    text = builtins.readFile ./rotation.sh;
  };

  bridge = pkgs.writeShellApplication {
    name = "waydroid-bridge";
    runtimeInputs = [
      waydroid
      pkgs.coreutils
      pkgs.gawk
    ];
    text = builtins.readFile ./bridge.sh;
  };
in
{
  imports = [ ./options.nix ];

  config = lib.mkIf cfg.enable {
    virtualisation.waydroid = {
      enable = true;
      # The default network script needs the legacy ip_tables module.
      package = pkgs.waydroid-nftables.overrideAttrs (old: {
        patches = old.patches or [ ] ++ [
          # Android's power menu acts on the host, not just the container.
          ./host-power.patch
          ./host-sleep.patch
          ./lxc-include.patch
        ];
      });
    };

    environment.etc = {
      "waydroid-extra/images".source = images;
      "waydroid-extra/lxc.conf".text = lib.concatLines (
        lib.mapAttrsToList (
          name: device: "lxc.mount.entry = ${device} dev/input/${name} none bind,create=file,optional 0 0"
        ) cfg.inputDevices
        # The container sees /sys read-only.
        ++ lib.optional (
          cfg.backlight != null
        ) "lxc.mount.entry = ${cfg.backlight} dev/backlight none bind,create=dir 0 0"
      );
    };

    systemd.tmpfiles.rules = [ "L+ /var/lib/waydroid/overlay - - - - ${overlay}" ];

    systemd.services.waydroid-init = {
      description = "Initialize Waydroid with the pinned images";
      before = [ "waydroid-container.service" ];
      requiredBy = [ "waydroid-container.service" ];
      path = [ waydroid ];
      serviceConfig = {
        Type = "oneshot";
        RemainAfterExit = true;
      };
      script = ''
        # The LXC config is only written on init, so redo it when Waydroid changes.
        stamp=/var/lib/waydroid/carbos-images
        if [[ $(cat "$stamp" 2>/dev/null) != "${images} ${waydroid}" ]]; then
          waydroid init -f
          echo "${images} ${waydroid}" >"$stamp"
        fi
      '';
    };

    systemd.services.waydroid-bridge = {
      description = "Keep Android in sync with the host";
      after = [ "waydroid-container.service" ];
      wantedBy = [ "multi-user.target" ];
      environment = {
        SETUP = setup;
        APPS = apps;
      };
      serviceConfig.ExecStart = lib.getExe bridge;
    };

    systemd.services.waydroid-rotation = {
      description = "Rotate Android with the device";
      after = [ "waydroid-container.service" ];
      wantedBy = [ "multi-user.target" ];
      serviceConfig.ExecStart = lib.getExe rotation;
    };

    systemd.services.waydroid-container = {
      environment = lib.mkIf cfg.suspend.enable {
        WAYDROID_SLEEP_COMMAND = "systemctl suspend-then-hibernate";
        WAYDROID_SLEEP_DELAY = toString cfg.suspend.delay;
      };
      # Android may leave the panel dark when it stops.
      serviceConfig.ExecStopPost = lib.mkIf (
        cfg.backlight != null
      ) "${pkgs.runtimeShell} -c 'echo 0 >${cfg.backlight}/bl_power'";
    };

    services.cage = {
      enable = true;
      inherit (cfg) user;
      program = "${lib.getExe' waydroid "waydroid"} show-full-ui";
    };

    # waydroid show-full-ui ignores SIGTERM.
    systemd.services.cage-tty1.serviceConfig.TimeoutStopSec = 5;

    # A switch starts the getty, which conflicts with cage and stops it.
    systemd.services."getty@tty1".enable = false;
    systemd.services."autovt@tty1".enable = false;

    # Android plays sound through the session's PulseAudio socket.
    services.pipewire = {
      enable = true;
      pulse.enable = true;
    };
  };
}
