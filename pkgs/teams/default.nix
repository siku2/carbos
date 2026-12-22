{
  teams,
  curl,
  fetchurl,
  gnused,
  jq,
  libxml2,
  writeShellApplication,
}:

# nixpkgs lags behind the releases by months and its fixup phase breaks the
# code signature.
teams.overrideAttrs (old: rec {
  version = "26334.2006.5488.1498";

  src = fetchurl {
    url = "https://statics.teams.cdn.office.net/production-osx/${version}/MicrosoftTeams.pkg";
    hash = "sha256-AIj/ABgKYOqdb1XgDrOAMa/wQH3ZqvMytT4x/h+Ikyg=";
  };

  dontFixup = true;

  passthru = (old.passthru or { }) // {
    updateScript = writeShellApplication {
      name = "teams-update";
      runtimeInputs = [
        curl
        gnused
        jq
        libxml2
      ];
      text = builtins.readFile ./update.sh;
    };
  };
})
