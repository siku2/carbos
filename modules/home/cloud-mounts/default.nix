{
  config,
  lib,
  pkgs,
  ...
}:
let
  inherit (lib) mkOption types;

  cfg = config.carbos.cloud;

  dir = "Cloud";
  mountRoot = "${config.xdg.stateHome}/cloud";

  secretspec = lib.getExe pkgs.secretspec;
  rclone = lib.getExe pkgs.rclone;
  fusermount = "/run/wrappers/bin/fusermount3";

  webdav = {
    url = mkOption {
      type = types.str;
      description = "WebDAV URL of the directory to mount.";
    };
    vendor = mkOption {
      type = types.enum [
        "fastmail"
        "nextcloud"
        "owncloud"
        "infinitescale"
        "sharepoint"
        "sharepoint-ntlm"
        "rclone"
        "other"
      ];
      default = "other";
      description = "Server software, which rclone adapts to.";
    };
    user = mkOption {
      type = types.str;
      description = "Login name.";
    };
    passwordSecret = mkOption {
      type = types.str;
      description = "Name of the secretspec secret that holds the password.";
    };
  };

  mountScript =
    name: mount:
    pkgs.writeShellScript "cloud-${name}" ''
      set -eu
      export RCLONE_CONFIG_REMOTE_TYPE=webdav
      export RCLONE_CONFIG_REMOTE_URL=${lib.escapeShellArg mount.webdav.url}
      export RCLONE_CONFIG_REMOTE_VENDOR=${mount.webdav.vendor}
      export RCLONE_CONFIG_REMOTE_USER=${lib.escapeShellArg mount.webdav.user}
      password=$(${secretspec} --file ${cfg.secretspecManifest} get ${mount.webdav.passwordSecret} \
        --caller cloud-${name} \
        --reason "rclone needs the password to mount ${name}")
      RCLONE_CONFIG_REMOTE_PASS=$(printf '%s' "$password" | ${rclone} obscure -)
      export RCLONE_CONFIG_REMOTE_PASS
      ${lib.optionalString (mount.webdav.vendor == "nextcloud") ''
        RCLONE_CONFIG_REMOTE_NEXTCLOUD_TRASH_DIR=".Trash-$(${pkgs.coreutils}/bin/id -u)"
        export RCLONE_CONFIG_REMOTE_NEXTCLOUD_TRASH_DIR
      ''}
      exec ${rclone} mount remote: ${mountRoot}/${name} \
        --vfs-cache-mode writes \
        --dir-cache-time 30s \
        --poll-interval 1m
    '';

  # A mount, not a sync. Nothing is available offline.
  mountService = name: mount: {
    Unit = {
      Description = "Cloud mount ${name}";
      PartOf = [ "graphical-session.target" ];
      After = [ "graphical-session.target" ];
    };
    Service = {
      Type = "notify";
      # Unmounting needs the setuid wrapper. A lazy unmount also works while
      # the mount is busy, and clearing a stale mount first keeps a crashed
      # rclone from blocking the restart.
      ExecStartPre = [
        "-${fusermount} -uz ${mountRoot}/${name}"
        "${pkgs.coreutils}/bin/mkdir -p ${mountRoot}/${name}"
      ];
      ExecStart = mountScript name mount;
      ExecStop = "${fusermount} -uz ${mountRoot}/${name}";
      Restart = "on-failure";
      RestartSec = 10;
    };
    Install.WantedBy = [ "graphical-session.target" ];
  };
in
{
  options.carbos.cloud = {
    mounts = mkOption {
      type = types.attrsOf (types.submodule { options = { inherit webdav; }; });
      default = { };
      description = "Remote storage, each linked at ~/Cloud/<name>.";
    };

    secretspecManifest = mkOption {
      type = types.path;
      example = lib.literalExpression "./secretspec.toml";
      description = "The secretspec manifest that declares the password secrets.";
    };
  };

  config = lib.mkIf (cfg.mounts != { }) {
    home.packages = [ pkgs.rclone ];

    home.file = lib.mapAttrs' (
      name: _:
      lib.nameValuePair "${dir}/${name}" {
        source = config.lib.file.mkOutOfStoreSymlink "${mountRoot}/${name}";
      }
    ) cfg.mounts;

    gtk.gtk3.bookmarks = lib.mkAfter [ "file://${config.home.homeDirectory}/${dir}" ];

    systemd.user.services = lib.mapAttrs' (
      name: mount: lib.nameValuePair "cloud-${name}" (mountService name mount)
    ) cfg.mounts;
  };
}
