{ config, lib, ... }:
let
  inherit (lib) mkOption types;

  cfg = config.carbos.pmset;

  # Null keeps the macOS default.
  setting =
    type: description:
    mkOption {
      type = types.nullOr type;
      default = null;
      inherit description;
    };

  source = {
    sleep = setting types.ints.unsigned "Idle minutes until the system sleeps. 0 is never.";
    displaySleep = setting types.ints.unsigned "Idle minutes until the display sleeps. 0 is never.";
    lowPowerMode = setting types.bool "Reduce energy use at the cost of speed.";
  };

  apply =
    flag: settings:
    let
      args = lib.concatMapAttrs (name: value: lib.optionalAttrs (value != null) { ${name} = value; }) {
        inherit (settings) sleep;
        displaysleep = settings.displaySleep;
        lowpowermode = lib.mapNullable (on: if on then 1 else 0) settings.lowPowerMode;
      };
    in
    lib.optionalString (args != { }) ''
      /usr/bin/pmset ${flag} ${
        lib.concatStringsSep " " (lib.mapAttrsToList (name: value: "${name} ${toString value}") args)
      }
    '';
in
{
  options.carbos.pmset = {
    enable = lib.mkEnableOption "managing all pmset settings. Anything not declared is reset to the macOS default on activation";
    all = source;
    ac = source;
    battery = source;
  };

  config = lib.mkIf cfg.enable {
    system.activationScripts.postActivation.text = ''
      /usr/bin/pmset restoredefaults >/dev/null
      ${apply "-a" cfg.all}
      ${apply "-c" cfg.ac}
      ${apply "-b" cfg.battery}
    '';
  };
}
