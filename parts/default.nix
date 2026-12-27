{ inputs, lib, ... }:
{
  imports = [
    ./devshell.nix
    ./features.nix
    ./hosts.nix
    ./installer.nix
    ./lib.nix
    ./modules.nix
    ./registry.nix
    ./treefmt.nix
    ./typescript.nix
    ./vencord.nix
  ];

  systems = [
    "x86_64-linux"
    "aarch64-linux"
    "aarch64-darwin"
  ];

  # Linux outputs build from the same branch as the NixOS hosts.
  perSystem =
    { system, ... }:
    {
      _module.args.pkgs =
        (if lib.hasSuffix "-darwin" system then inputs.nixpkgs else inputs.nixpkgs-nixos)
        .legacyPackages.${system};
    };
}
