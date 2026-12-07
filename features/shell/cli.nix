{ pkgs, ... }:
{
  home.packages = with pkgs; [
    age
    fd
    fzf
    jq
    python3
    ripgrep
    sops
    tree
    unzip
    wget
    yq
  ];

  programs.aria2.enable = true;
}
