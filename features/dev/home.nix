{ pkgs, ... }:
{
  home.packages = [
    pkgs.ansifilter
    pkgs.gcx
    pkgs.kubectl
  ];
}
