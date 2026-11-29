{ pkgs, ... }:
{
  services.udev.packages = [
    # Microchip PICkit Basic, in MPLAB and in CMSIS-DAP mode.
    (pkgs.writeTextDir "lib/udev/rules.d/70-debug-probes.rules" ''
      SUBSYSTEM=="usb", ATTR{idVendor}=="04d8", ATTR{idProduct}=="90[0-9a-f][0-9a-f]", TAG+="uaccess"
      SUBSYSTEM=="hidraw", ATTRS{idVendor}=="04d8", ATTRS{idProduct}=="90[0-9a-f][0-9a-f]", TAG+="uaccess"
    '')
    # Logic analyzers.
    pkgs.libsigrok
  ];
}
