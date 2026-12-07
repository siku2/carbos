{
  flake.modules.nixos.gaming.imports = [
    ./kytyps5.nix
    ./larp.nix
    ./minecraft.nix
    ./rlbot.nix
    ./steam.nix
  ];
}
