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

  aidl = gitiles {
    repo = "platform/hardware/interfaces";
    tag = "android-13.0.0_r83";
    path = "light/aidl/aidl_api/android.hardware.light/2";
    hash = "sha256-FAD06Vs8+pjjBOlo2At0SsPA4i+3YAbD6qSUrtdQ8Lw=";
  };

  binder = gitiles {
    repo = "platform/frameworks/native";
    # The generated code needs headers as new as the aidl compiler.
    tag = "android-16.0.0_r1";
    path = "libs/binder/ndk";
    hash = "sha256-rCt1msWxsyIK+2cFgMW4xEMkTFPa5CR6pWd6b85m82U=";
  };
in
stdenvNoCC.mkDerivation {
  pname = "waydroid-lights";
  version = "1";

  src = ./.;

  nativeBuildInputs = [ e2fsprogs ];

  buildPhase = ''
    runHook preBuild

    # Android loads its own copy at runtime. The NDK stub lacks the
    # functions for registering a service.
    debugfs -R "dump /system/lib64/libbinder_ndk.so libbinder_ndk.so" ${waydroid-images}/system.img

    ${home}/build-tools/*/aidl --lang=ndk --structured --stability=vintf \
      --version=2 --hash=$(cat ${aidl}/.hash) --min_sdk_version=33 \
      -I ${aidl} -o gen -h gen $(find ${aidl} -name '*.aidl')

    ${toolchain}/x86_64-linux-android33-clang++ -std=c++20 -O2 -Wall -Werror \
      -D__ANDROID_VENDOR__ -DBINDER_STABILITY_SUPPORT \
      -I gen -I ${binder}/include_cpp -I ${binder}/include_platform \
      main.cpp $(find gen -name '*.cpp') \
      -L . -lbinder_ndk -llog -static-libstdc++ -s \
      -o android.hardware.lights-service.waydroid

    runHook postBuild
  '';

  installPhase = ''
    runHook preInstall
    install -Dm755 -t $out/vendor/bin/hw android.hardware.lights-service.waydroid
    install -Dm644 lights.rc $out/vendor/etc/init/android.hardware.lights-service.waydroid.rc
    install -Dm644 lights.xml $out/vendor/etc/vintf/manifest/android.hardware.lights-service.waydroid.xml
    runHook postInstall
  '';

  meta = {
    description = "Android lights HAL for Waydroid that drives a host backlight";
    platforms = [ "x86_64-linux" ];
    license = lib.licenses.asl20;
  };
}
