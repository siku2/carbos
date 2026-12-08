{ config, ... }:
{
  nix.settings.auto-optimise-store = true;

  programs.nh = {
    enable = true;
    flake = "/etc/nixos";
    clean = {
      enable = true;
      dates = "weekly";
      extraArgs = "--keep-since 14d";
    };
  };

  systemd.tmpfiles.rules = [
    "d /etc/nixos 0755 ${config.carbos.user.login} users -"
    # Interrupted builds leave their build directories behind.
    "e /nix/var/nix/builds - - - 2d"
  ];
}
