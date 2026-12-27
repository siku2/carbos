{ lib, ... }:
let
  modulesIn =
    dir:
    let
      entries = builtins.readDir dir;
      stray = lib.attrNames (lib.filterAttrs (_: type: type != "directory") entries);
    in
    lib.throwIf (stray != [ ])
      "${baseNameOf dir}/ only holds directories, move ${lib.concatStringsSep ", " stray} into one"
      (map (name: dir + "/${name}") (lib.attrNames entries));

  home.home-manager.sharedModules = modulesIn ../modules/home;
in
{
  # Every host gets all modules. They do nothing until a feature or host
  # configures them.
  flake.modules = {
    nixos.carbos.imports = [ home ] ++ modulesIn ../modules/nixos;
    darwin.carbos.imports = [ home ] ++ modulesIn ../modules/darwin;
  };
}
