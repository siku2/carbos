{
  lib,
  androidenv,
  e2fsprogs,
  fetchzip,
  stdenvNoCC,
  waydroid-images,
}:
let
  sdk = (androidenv.override { licenseAccepted = true; }).composeAndroidPackages {
    includeNDK = true;
    platformVersions = [ ];
    includeEmulator = false;
    includeSystemImages = false;
  };
  home = "${sdk.androidsdk}/libexec/android-sdk";
  toolchain = "${home}/ndk/${sdk.ndk-bundle.version}/toolchains/llvm/prebuilt/linux-x86_64/bin";

  gitiles =
    {
      repo,
      tag,
      path,
      hash,
    }:
    fetchzip {
      url = "https://android.googlesource.com/${repo}/+archive/refs/tags/${tag}/${path}.tar.gz";
      stripRoot = false;
      inherit hash;
    };

  # Frozen interface versions that Android 13 accepts.
  hals = {
    lights = {
      package = "light";
      version = 2;
      hash = "sha256-FAD06Vs8+pjjBOlo2At0SsPA4i+3YAbD6qSUrtdQ8Lw=";
    };
    power = {
      package = "power";
      version = 3;
      hash = "sha256-QEB/7XwS7ez9bWMDtQIFAfM/Nh6MOP6TC9qcgg93A5M=";
    };
  };

  aidl = lib.mapAttrs (
    _: hal:
    gitiles {
      repo = "platform/hardware/interfaces";
      tag = "android-13.0.0_r83";
      path = "${hal.package}/aidl/aidl_api/android.hardware.${hal.package}/${toString hal.version}";
      inherit (hal) hash;
    }
  ) hals;

  binder = gitiles {
    repo = "platform/frameworks/native";
    # The generated code needs headers as new as the aidl compiler.
    tag = "android-16.0.0_r1";
    path = "libs/binder/ndk";
    hash = "sha256-rCt1msWxsyIK+2cFgMW4xEMkTFPa5CR6pWd6b85m82U=";
  };
in
stdenvNoCC.mkDerivation {
  pname = "waydroid-hals";
  version = "1";

  src = ./.;

  nativeBuildInputs = [ e2fsprogs ];

  buildPhase = ''
    runHook preBuild

    # Android loads its own copy at runtime. The NDK stub lacks the
    # functions for registering a service.
    debugfs -R "dump /system/lib64/libbinder_ndk.so libbinder_ndk.so" ${waydroid-images}/system.img

    ${lib.concatStrings (
      lib.mapAttrsToList (name: hal: ''
        ${home}/build-tools/*/aidl --lang=ndk --structured --stability=vintf \
          --version=${toString hal.version} --hash=$(cat ${aidl.${name}}/.hash) --min_sdk_version=33 \
          -I ${aidl.${name}} -o gen/${name} -h gen/${name} $(find ${aidl.${name}} -name '*.aidl')

        ${toolchain}/x86_64-linux-android33-clang++ -std=c++20 -O2 -Wall -Werror \
          -D__ANDROID_VENDOR__ -DBINDER_STABILITY_SUPPORT \
          -I gen/${name} -I ${binder}/include_cpp -I ${binder}/include_platform \
          ${name}.cpp $(find gen/${name} -name '*.cpp') \
          -L . -lbinder_ndk -llog -static-libstdc++ -s \
          -o android.hardware.${name}-service.waydroid
      '') hals
    )}
    runHook postBuild
  '';

  installPhase = ''
    runHook preInstall
    for hal in ${toString (lib.attrNames hals)}; do
      # One tree per HAL, to layer over Android's root.
      install -Dm755 -t $out/$hal/vendor/bin/hw android.hardware.$hal-service.waydroid
      install -Dm644 $hal.rc $out/$hal/vendor/etc/init/android.hardware.$hal-service.waydroid.rc
      install -Dm644 $hal.xml $out/$hal/vendor/etc/vintf/manifest/android.hardware.$hal-service.waydroid.xml
    done
    runHook postInstall
  '';

  meta = {
    description = "Android HALs for Waydroid that connect the screen to the host";
    platforms = [ "x86_64-linux" ];
    license = lib.licenses.asl20;
  };
}
