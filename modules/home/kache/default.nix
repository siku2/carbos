{
  config,
  lib,
  pkgs,
  ...
}:
let
  inherit (lib) mkOption types;

  cfg = config.carbos.kache;
  toml = pkgs.formats.toml { };

  # Null keeps kache's default.
  setting =
    type: description:
    mkOption {
      type = types.nullOr type;
      default = null;
      inherit description;
    };

  settings = lib.filterAttrsRecursive (_: value: value != null) {
    cache = {
      local_store = cfg.store.path;
      local_max_size = cfg.store.maxSize;
      auto_clean_idle_targets_days = cfg.clean.idleTargetDays;
      cache_executables = cfg.cacheExecutables;
      explain_miss = cfg.explainMiss;
    };
  };
in
{
  options.carbos.kache = {
    enable = lib.mkEnableOption "kache, a build cache for cargo";

    package = lib.mkPackageOption pkgs "kache" { };

    store = {
      path = setting types.path ''
        Where build outputs are kept. Must be on the same volume as the target
        directories, otherwise files are copied instead of cloned.
      '';
      maxSize = setting (types.strMatching "[1-9][0-9]*[KMGT]i?B") ''
        Size limit of the store. Target directories do not count towards it.
      '';
    };

    cacheExecutables = setting types.bool ''
      Cache binaries, examples and test executables. They are large and rarely
      reused. Kache caches them by default on Linux and macOS.
    '';

    explainMiss = setting types.bool ''
      Record why a crate missed the cache, for `kache explain`. Costs one read
      of the event log per miss.
    '';

    clean.idleTargetDays = setting types.ints.positive ''
      Delete target directories in which nothing was compiled for this many
      days. Builds that are already up to date don't count as use. Off by
      default.
    '';
  };

  config = lib.mkIf cfg.enable {
    home.packages = [ cfg.package ];

    xdg.configFile."kache/config.toml".source = toml.generate "kache-config.toml" settings;

    # RUSTC_WRAPPER would only reach login shells.
    carbos.cargo = {
      enable = true;
      build.rustcWrapper = lib.getExe cfg.package;
    };
  };
}
