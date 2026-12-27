{ pkgs, ... }:
{
  carbos.waydroid = {
    enable = true;

    overlays = [ "com.android.internal.systemui.navbar.gestural" ];
    apps = [ pkgs.home-assistant-android ];
    inputDevices.power = "/dev/input/by-path/platform-LNXPWRBN:00-event";
    backlight = "/sys/class/backlight/intel_backlight";
    suspend.enable = true;
  };

  # Android reads the power buttons directly. Through cage it would also get
  # the KEY_WAKEUP that they send on every resume.
  services.logind.settings.Login.HandlePowerKey = "ignore";
  services.udev.extraRules = ''
    SUBSYSTEM=="input", ATTRS{name}=="Power Button", ENV{LIBINPUT_IGNORE_DEVICE}="1"
  '';
}
