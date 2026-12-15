{ lib, pkgs, ... }:
let
  inherit (pkgs.stdenv.hostPlatform) isDarwin;
  oauthHelper = lib.getExe pkgs.git-credential-oauth;

  # Apple-signed, so keychain access survives rebuilds.
  storageHelper =
    if isDarwin then
      "/Library/Developer/CommandLineTools/usr/libexec/git-core/git-credential-osxkeychain"
    else
      "libsecret";

  forgejo = {
    helper = oauthHelper;
    # Default OAuth app that Gitea and Forgejo register for git-credential-oauth.
    oauthClientId = "a4792ccc-144e-407e-86c9-5e7d8d9c3269";
    oauthAuthURL = "/login/oauth/authorize";
    oauthTokenURL = "/login/oauth/access_token";
  };
in
{
  # Only gitFull ships the libsecret helper.
  programs.git.package = lib.mkIf (!isDarwin) pkgs.gitFull;

  programs.git.settings.credential = {
    # The empty entry drops the osxkeychain helper set by the git package.
    helper = [
      ""
      storageHelper
    ];

    "https://codeberg.org".helper = oauthHelper;
    "https://git.inomo.app" = forgejo;
    "https://forge.stargrid.systems" = forgejo;
  };
}
