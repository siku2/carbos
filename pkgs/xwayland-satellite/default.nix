{ xwayland-satellite }:
xwayland-satellite.overrideAttrs (old: {
  patches = (old.patches or [ ]) ++ [
    # Passes the PID of X11 clients to niri
    ./x11-pid-tag.patch
  ];
})
