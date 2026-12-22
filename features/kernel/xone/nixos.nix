{
  config,
  lib,
  pkgs,
  ...
}:
{
  options.carbos.kernel.drivers.xone.enable =
    lib.mkEnableOption "xone with a fix for wired pads that go silent after suspend, in place of hardware.xone";

  # Same as hardware.xone, which offers no way to patch the module.
  config = lib.mkIf config.carbos.kernel.drivers.xone.enable {
    boot = {
      blacklistedKernelModules = [
        "xpad"
        "mt76x2u"
      ];
      extraModulePackages = [
        (config.boot.kernelPackages.xone.overrideAttrs (old: {
          patches = old.patches or [ ] ++ [
            # Linux 7.4 removed snd_card_free_on_error. Drop after 0.5.8.
            (pkgs.fetchpatch {
              url = "https://github.com/dlundqvist/xone/commit/5c25ad899d239549cbcecb2569425faf9d84a5e1.patch";
              hash = "sha256-7GOOeDZ1pHhiHT5ufAhUtjuQfnA9V9H1z3TSgYUeCIk=";
            })
            ./reset-stale-session.patch
          ];
        }))
      ];
    };
    hardware.firmware = [ pkgs.xone-dongle-firmware ];
    hardware.xpad-noone.enable = lib.mkDefault true;
  };
}
