{
  lib,
  stdenv,
  fetchurl,
  autoPatchelfHook,
}:
stdenv.mkDerivation (finalAttrs: {
  pname = "rlbot-server";
  version = "5.0.1";

  src = fetchurl {
    url = "https://github.com/RLBot/core/releases/download/v${finalAttrs.version}/RLBotServer";
    hash = "sha256-J+l1ixJpcJ6415VI2QHwUnETk7fOQ/VbCvj7NEe8xKo=";
    executable = true;
  };

  dontUnpack = true;

  nativeBuildInputs = [ autoPatchelfHook ];

  installPhase = ''
    runHook preInstall
    install -Dm755 $src $out/bin/RLBotServer
    runHook postInstall
  '';

  meta = {
    description = "RLBot v5 server";
    homepage = "https://github.com/RLBot/core";
    # The bridge to Rocket League is closed source.
    license = with lib.licenses; [
      mit
      unfreeRedistributable
    ];
    sourceProvenance = [ lib.sourceTypes.binaryNativeCode ];
    platforms = [ "x86_64-linux" ];
    mainProgram = "RLBotServer";
  };
})
