{ pkgs, ... }:
{
  services.udev.packages = [
    (pkgs.writeTextDir "lib/udev/rules.d/70-debug-probes.rules" ''
      # Microchip PICkit Basic, in MPLAB and in CMSIS-DAP mode.
      SUBSYSTEM=="usb", ATTR{idVendor}=="04d8", ATTR{idProduct}=="90[0-9a-f][0-9a-f]", TAG+="uaccess"
      SUBSYSTEM=="hidraw", ATTRS{idVendor}=="04d8", ATTRS{idProduct}=="90[0-9a-f][0-9a-f]", TAG+="uaccess"
      # CH341A SPI programmer.
      SUBSYSTEM=="usb", ATTR{idVendor}=="1a86", ATTR{idProduct}=="5512", TAG+="uaccess"
    '')
    # Logic analyzers.
    pkgs.libsigrok
  ];
}
