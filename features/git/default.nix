{
  flake.modules.darwin.git.home-manager.sharedModules = [ ./home-darwin.nix ];

  flake.modules.homeManager.git.imports = [
    ./credentials.nix
    ./fj.nix
    ./gh.nix
    ./git.nix
    ./signing.nix
  ];
}
