{
  imports = [ ./module.nix ];

  carbos.dms = {
    settings = {
      appIdSubstitutions = [ ];
      # The floating rule ships with the seeded niri fragments.
      dmsWindowsFloatingSeeded = [ "niri" ];
      osdPowerProfileEnabled = true;
      powerMenuActions = [
        "reboot"
        "logout"
        "poweroff"
        "lock"
        "suspend"
        "restart"
      ];
      customPowerButtons = [
        {
          label = "Monitors Off";
          icon = "desktop_access_disabled";
          command = "niri msg action power-off-monitors";
        }
      ];
    };

    bars.default = {
      left = [
        "launcherButton"
        "workspaceSwitcher"
        "focusedWindow"
      ];
      center = [
        "music"
        "clock"
        "weather"
      ];
      right = [
        "systemTray"
        "clipboard"
        "systemStats"
        "notificationButton"
        "battery"
        {
          id = "controlCenterButton";
          showMicPercent = true;
        }
      ];
    };

    plugins.systemStats.enable = true;
    plugins.webSearch.enable = true;
  };
}
