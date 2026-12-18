{
  lib,
  stdenvNoCC,
  fetchzip,
  makeWrapper,
  writeShellApplication,
  bashInteractive,
  coreutils,
  gawk,
  curl,
  findutils,
  gnugrep,
  gnused,
  jq,
  steam-run,
  # A linux.env for the launch scripts. Null keeps ~/.config/larp/linux.env.
  linuxEnv ? null,
}:
let
  umu-run = writeShellApplication {
    name = "umu-run";
    runtimeInputs = [
      coreutils
      gawk
      steam-run
    ];
    text = builtins.readFile ./umu-run.sh;
  };
in
stdenvNoCC.mkDerivation (_finalAttrs: {
  pname = "larp";
  version = "1.3.1";

  src = fetchzip {
    url = "https://git.larpcity.xyz/larpcity/larp/releases/download/v1.3.1/larp-v1.3.1-linux-linux-FULL.zip";
    hash = "sha256-s9Sa1B5+afevgAVMe8eMhTIl0xblJoSObKxXVVl9RGM=";
  };

  nativeBuildInputs = [ makeWrapper ];
  # The scripts use compgen, which the non-interactive bash lacks.
  buildInputs = [ bashInteractive ];

  # setup.sh only needs winetricks for d3dcompiler_47, and Wine's own is
  # enough since 1.2.4. Prefix and folder setup are quick once done.
  installPhase = ''
    runHook preInstall

    mkdir -p $out/share $out/libexec
    cp -r . $out/share/larp
    # The zip has no Unix modes since 1.3.0.
    chmod +x $out/share/larp/linux/*.sh

    cat > $out/libexec/larp <<EOF
    #!${lib.getExe bashInteractive}
    set -e
    $out/share/larp/linux/setup.sh --skip-d3dcompiler
    exec $out/share/larp/linux/run.sh "\$@"
    EOF
    chmod +x $out/libexec/larp

    makeWrapper $out/libexec/larp $out/bin/larp \
      --prefix PATH : ${
        lib.makeBinPath [
          coreutils
          curl
          findutils
          gnugrep
          gnused
          umu-run
        ]
      } \
      ${lib.optionalString (linuxEnv != null) "--set-default LARP_LINUX_CONFIG ${linuxEnv}"}

    runHook postInstall
  '';

  passthru.updateScript = writeShellApplication {
    name = "larp-update";
    runtimeInputs = [
      curl
      gnused
      jq
    ];
    text = builtins.readFile ./update.sh;
  };

  meta = {
    description = "Xbox Series to D3D12 compatibility layer, Linux build for Proton";
    homepage = "https://git.larpcity.xyz/larpcity/larp";
    # Bundles Microsoft and NVIDIA runtime DLLs.
    license = with lib.licenses; [
      gpl3Plus
      unfreeRedistributable
    ];
    sourceProvenance = [ lib.sourceTypes.binaryNativeCode ];
    platforms = [ "x86_64-linux" ];
    mainProgram = "larp";
  };
})
