{ pkgs, ... }:
{
  carbos.waydroid = {
    overlays = [ "com.android.internal.systemui.navbar.gestural" ];
    apps = [ pkgs.home-assistant-android ];
    inputDevices.power = "/dev/input/by-path/platform-LNXPWRBN:00-event";
    backlight = "/sys/class/backlight/intel_backlight";
  };

  # Android handles the power button.
  services.logind.settings.Login.HandlePowerKey = "ignore";
}
