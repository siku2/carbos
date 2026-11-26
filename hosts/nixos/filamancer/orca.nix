{
  config,
  lib,
  pkgs,
  ...
}:
let
  machine = import ./machine.nix;
  inherit (machine) bed str;

  # Written against OrcaSlicer 2.5.2.
  version = "2.5.2";
  url = "https://${config.networking.fqdn}";

  # Orca imports a bundle into _local/<id>/, which prefixes every preset name.
  bundleId = "profi3dmaker";
  bundled = name: "_local/${bundleId}/${name}";
  printerName = "Profi3DMaker ${str machine.nozzle} nozzle";
  filamentName = "Carbon PLA @Profi3DMaker";
  processName = "0.20mm Standard @Profi3DMaker";

  # The prefix breaks matching by name, so filament and process match this.
  marker = "PRINTER_PROFI3DMAKER";
  compatible = {
    compatible_printers = [ ];
    compatible_printers_condition = "printer_notes=~/.*${marker}.*/";
  };

  # The MyKlipper presets have three extruder variants. Machine limits also
  # come twice per variant, for normal and stealth mode.
  variants = n: x: lib.replicate n (str x);
  perVariant = variants 3;
  limit = variants 6;

  # Orca only imports presets with a version and the settings id key of their
  # kind.
  user = idKey: name: inherits: {
    inherit name inherits version;
    from = "User";
    instantiation = "true";
    ${idKey} = if idKey == "filament_settings_id" then [ name ] else name;
  };

  # Orca takes every value as text, so numbers go through str.
  presets = {
    printer = user "printer_settings_id" printerName "MyKlipper 0.4 nozzle" // {
      type = "machine";
      printer_notes = marker;
      nozzle_diameter = [ (str machine.nozzle) ];
      min_layer_height = [ (str (machine.nozzle * 0.2)) ];
      max_layer_height = [ (str (machine.nozzle * 0.8)) ];
      printable_area = [
        "0x0"
        "${str bed.x}x0"
        "${str bed.x}x${str bed.y}"
        "0x${str bed.y}"
      ];
      printable_height = str machine.height;
      machine_max_speed_x = limit machine.velocity;
      machine_max_speed_y = limit machine.velocity;
      machine_max_speed_z = limit machine.zVelocity;
      machine_max_acceleration_x = limit machine.accel;
      machine_max_acceleration_y = limit machine.accel;
      machine_max_acceleration_z = limit machine.zAccel;
      machine_max_acceleration_extruding = limit machine.accel;
      machine_max_acceleration_retracting = limit machine.accel;
      machine_max_acceleration_travel = limit machine.accel;
      retraction_length = perVariant machine.retraction.length;
      retraction_speed = perVariant machine.retraction.speed;
      deretraction_speed = perVariant machine.retraction.speed;
      # Without heating commands of its own, Orca adds a full heat-up before
      # PRINT_START. These two keep the heating in the macro.
      machine_start_gcode = ''
        M140 S0
        M104 S0
        PRINT_START BED=[bed_temperature_initial_layer_single] EXTRUDER=[nozzle_temperature_initial_layer]
      '';
      machine_end_gcode = "PRINT_END";
      machine_pause_gcode = "PAUSE";
      default_filament_profile = [ (bundled filamentName) ];
      default_print_profile = bundled processName;
      host_type = "octoprint";
      print_host = url;
      print_host_webui = url;
    };

    filament =
      user "filament_settings_id" filamentName "Generic PLA-CF @System"
      // {
        type = "filament";
        filament_diameter = [ (str machine.filament) ];
        nozzle_temperature = [ "230" ];
        nozzle_temperature_initial_layer = [ "230" ];
        nozzle_temperature_range_low = [ "225" ];
        nozzle_temperature_range_high = [ "245" ];
        # The vendor manual recommends 50 for PLA, on every plate type.
        cool_plate_temp = [ "50" ];
        cool_plate_temp_initial_layer = [ "50" ];
        eng_plate_temp = [ "50" ];
        eng_plate_temp_initial_layer = [ "50" ];
        hot_plate_temp = [ "50" ];
        hot_plate_temp_initial_layer = [ "50" ];
        textured_plate_temp = [ "50" ];
        textured_plate_temp_initial_layer = [ "50" ];
        # One entry for each extruder variant of the parent.
        filament_max_volumetric_speed = variants 6 8;
      }
      // compatible;

    # Speeds follow the vendor manual.
    process =
      user "print_settings_id" processName "0.20mm Standard @MyKlipper"
      // {
        type = "process";
        initial_layer_print_height = str (machine.nozzle * 0.5);
        default_acceleration = perVariant machine.accel;
        initial_layer_acceleration = perVariant 500;
        outer_wall_acceleration = perVariant 700;
        inner_wall_acceleration = perVariant machine.accel;
        top_surface_acceleration = perVariant machine.accel;
        travel_acceleration = perVariant machine.accel;
        initial_layer_speed = perVariant 20;
        initial_layer_infill_speed = perVariant 30;
        outer_wall_speed = perVariant 30;
        inner_wall_speed = perVariant 45;
        sparse_infill_speed = perVariant 80;
        internal_solid_infill_speed = perVariant 60;
        top_surface_speed = perVariant 40;
        gap_infill_speed = perVariant 30;
        travel_speed = perVariant 100;
      }
      // compatible;
  };

  json = name: value: pkgs.writeText "${name}.json" (builtins.toJSON value);

  # The layout Orca's "Export Preset Bundle" writes. The manifest uses the
  # fields Orca's BundleMetadata reads, so a new import replaces the old one.
  bundle = pkgs.runCommand "orca-presets" { nativeBuildInputs = [ pkgs.zip ]; } ''
    mkdir -p bundle/printer bundle/filament bundle/process $out
    cp ${json printerName presets.printer} "bundle/printer/${printerName}.json"
    cp ${json filamentName presets.filament} "bundle/filament/${filamentName}.json"
    cp ${json processName presets.process} "bundle/process/${processName}.json"
    cp ${
      json "bundle_structure" {
        id = bundleId;
        name = "Profi3DMaker";
        inherit version;
        description = "printer config bundle";
        bundle_type = "printer config bundle";
        printer_preset_name = printerName;
        printer_config = [ "printer/${printerName}.json" ];
        filament_config = [ "filament/${filamentName}.json" ];
        process_config = [ "process/${processName}.json" ];
      }
    } bundle/bundle_structure.json
    cd bundle
    find . -exec touch -d @315532800 {} +
    zip -X -r "$out/${printerName}.orca_printer" bundle_structure.json printer filament process
  '';
in
{
  services.nginx.virtualHosts.${config.services.mainsail.hostName}.locations = {
    "= /orca".return = "301 /orca/";
    "/orca/" = {
      alias = "${bundle}/";
      extraConfig = "autoindex on;";
    };
  };
}
