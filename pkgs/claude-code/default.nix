{
  claude-code,
  curl,
  jq,
  lib,
  stdenv,
  writeShellApplication,
}:
let
  # nixpkgs lags behind the releases.
  latest = (claude-code.override { manifest = lib.importJSON ./manifest.json; }).overrideAttrs (old: {
    passthru = (old.passthru or { }) // {
      updateScript = writeShellApplication {
        name = "claude-code-update";
        runtimeInputs = [
          curl
          jq
        ];
        text = builtins.readFile ./update.sh;
      };
    };
  });

  inherit (latest) installPhase;
  libraryPath = builtins.match ".*--prefix LD_LIBRARY_PATH : ([^ ]+) .*" installPhase;
in
# nixpkgs finds the voice module's libasound through LD_LIBRARY_PATH, which
# every command started from Claude Code inherits. Drop it at the cost of voice
# input. Adding an RPATH instead makes patchelf overlap the LOAD segments of
# the Bun binary, which then crashes in ld.so.
if !stdenv.hostPlatform.isLinux then
  latest
else
  assert lib.assertMsg (
    libraryPath != null
  ) "claude-code no longer sets LD_LIBRARY_PATH, drop the override in pkgs/claude-code.";
  latest.overrideAttrs {
    installPhase =
      builtins.replaceStrings [ "--prefix LD_LIBRARY_PATH : ${lib.head libraryPath} " ] [ "" ]
        installPhase;
  }
