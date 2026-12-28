{ lib, ... }:
{
  imports = [
    ./mic.nix
    ./niri.nix
    ./steam.nix
  ];

  # Vesktop instead of the official client: it can share audio on Wayland.
  carbos.vesktop = {
    plugins.ActivityLog.enable = true;
    plugins.VoiceCallBridge.enable = true;
    # The mic chain already cleans up the voice.
    inputProfile = "STUDIO";
  };

  carbos.dms = {
    # Calls from the VoiceCallBridge plugin of the Vesktop above.
    plugins.voiceCall.enable = true;
    bars.default.center = lib.mkAfter [ "voiceCall" ];

    plugins.systemStats.settings.pciId = "1002:744c";
  };

  # Antialiasing renders at twice the canvas size. A full-width canvas at 2x
  # HiDPI then exceeds the GPU's 16384 px limit and KiCad drops to software.
  carbos.kicad.graphics.antialiasing = "none";

  carbos.larp = {
    game = "/games/gta6/game/game_scarlett_master.exe";
    home = "/games/gta6/larp";
  };

  carbos.ardour.appearance.fontScale = 150;

  carbos.plotter.port = "/dev/serial/by-id/usb-FTDI_FT232R_USB_UART_A104ADD8-if00-port0";

  carbos.wallpaper = {
    width = 7680;
    height = 2160;
  };
}
