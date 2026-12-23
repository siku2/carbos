{
  imports = [ ./module.nix ];

  carbos.kicad = {
    graphics.canvas = "opengl";
    input.centerOnZoom = false;
  };
}
