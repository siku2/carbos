{ quickshell }:
# Keeps the screenRemoved handler connected when outputs arrive late, so the
# shell tracks a monitor that reconnects after standby.
quickshell.overrideAttrs (old: {
  patches = (old.patches or [ ]) ++ [ ./output-tracking.patch ];
})
