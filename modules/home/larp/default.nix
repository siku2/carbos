{
  config,
  lib,
  osConfig,
  pkgs,
  ...
}:
let
  inherit (lib) mkOption types;

  cfg = config.carbos.larp;

  prune = lib.filterAttrs (_: value: value != null);

  linuxEnv = pkgs.writeText "larp-linux.env" (
    lib.toShellVars (prune {
      LARP_GAME_EXE = cfg.game;
      LARP_HOME = cfg.home;
    })
  );

  package = pkgs.larp.override {
    inherit linuxEnv;
    steam-run = osConfig.programs.steam.package.run;
  };
in
{
  options.carbos.larp = {
    enable = lib.mkEnableOption "larp";

    game = mkOption {
      type = types.nullOr types.str;
      default = null;
      description = "Executable of the Xbox Series title. Null means larp needs it as an argument.";
    };

    home = mkOption {
      type = types.nullOr types.str;
      default = null;
      description = "Folder for the prefix, saves and shader cache. Null uses ~/.local/share/larp and ~/.cache/larp.";
    };
  };

  config.home.packages = lib.mkIf cfg.enable (
    [
      package
    ]
    ++ lib.optional (cfg.game != null) (
      pkgs.makeDesktopItem {
        name = "larp";
        desktopName = "LarpCity";
        comment = "Run the Xbox Series title through larp";
        exec = lib.getExe package;
        icon = "applications-games";
        categories = [ "Game" ];
      }
    )
  );
}
