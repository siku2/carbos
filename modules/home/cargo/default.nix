{ config, lib, ... }:
let
  cfg = config.carbos.cargo;
in
{
  options.carbos.cargo = {
    enable = lib.mkEnableOption "managing cargo's config. Doesn't install cargo";

    build.rustcWrapper = lib.mkOption {
      type = lib.types.nullOr lib.types.path;
      default = null;
      description = "Program cargo runs in place of rustc, with rustc as its first argument.";
    };
  };

  config.programs.cargo = lib.mkIf cfg.enable {
    enable = true;
    package = null;
    settings = lib.filterAttrsRecursive (_: value: value != null) {
      build.rustc-wrapper = cfg.build.rustcWrapper;
    };
  };
}
