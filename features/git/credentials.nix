{ lib, pkgs, ... }:
let
  inherit (pkgs.stdenv.hostPlatform) isDarwin;
in
{
  # Only gitFull ships the libsecret helper.
  programs.git.package = lib.mkIf (!isDarwin) pkgs.gitFull;

  # The empty entry drops the osxkeychain helper set by the git package.
  programs.git.settings.credential.helper = [
    ""
    (if isDarwin then "osxkeychain" else "libsecret")
    (lib.getExe pkgs.git-credential-oauth)
  ];
}
