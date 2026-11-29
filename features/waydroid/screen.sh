# shellcheck shell=bash
# Waydroid's Android never sleeps on its own and has no backlight. This sends
# it to sleep when its screen timeout runs out, mirrors its screen state and
# brightness to the host backlight and wakes it on touch or key press.

backlight=""
for dir in /sys/class/backlight/*; do
  backlight=$dir
  break
done
if [[ -z $backlight ]]; then
  echo "no backlight found"
  exit 0
fi
max=$(<"$backlight/max_brightness")

status=$(
  cat <<'EOF'
field() {
  echo "$1" | sed -n "s/^ *$2=//p" | head -n 1
}
while true; do
  d=$(dumpsys display)
  p=$(dumpsys power)
  echo "$(field "$d" mScreenState) $(field "$d" "Display Brightness")" \
    "$(field "$p" userActivitySummary) $(field "$p" mWakeLockSummary) $(field "$p" mStayOn)"
  sleep 1
done
EOF
)

level=""
on=$(<"$backlight/brightness")
light() {
  [[ $1 != "$level" ]] || return 0
  if [[ $1 == 0 ]]; then
    echo 4 >"$backlight/bl_power"
  else
    echo "$1" >"$backlight/brightness"
    echo 0 >"$backlight/bl_power"
    on=$1
  fi
  level=$1
}

wake_on_input() {
  local dev props
  trap 'pkill -P "$BASHPID" || true; exit' TERM
  for dev in /dev/input/event*; do
    props=$(udevadm info -q property "$dev")
    if [[ $props == *ID_INPUT_KEY=1* || $props == *ID_INPUT_TOUCHSCREEN=1* ]]; then
      # One whole input_event, evdev rejects shorter reads.
      dd if="$dev" of=/dev/null bs=24 count=1 status=none &
    fi
  done
  wait -n || true
  pkill -P "$BASHPID" || true
  waydroid shell -- input keyevent KEYCODE_WAKEUP 2>/dev/null || true
}

watcher=""
stop_watcher() {
  if [[ -n $watcher ]]; then
    kill "$watcher" 2>/dev/null || true
    wait "$watcher" 2>/dev/null || true
    watcher=""
  fi
}

while true; do
  slept=-60
  while read -r screen brightness activity wakelocks stayon; do
    if [[ $screen == ON && $brightness =~ ^[0-9.]+$ ]]; then
      stop_watcher
      light "$(awk -v b="$brightness" -v m="$max" 'BEGIN { v = int(b * m + 0.5); print v < 1 ? 1 : v }')"
      # Bright and dim activity bits, and the stay awake wake lock bit.
      if [[ $activity =~ ^0x && $wakelocks =~ ^0x && $stayon == false ]] &&
        ((!(activity & 0x3) && !(wakelocks & 0x20) && SECONDS - slept >= 10)); then
        waydroid shell -- input keyevent KEYCODE_SLEEP 2>/dev/null || true
        slept=$SECONDS
      fi
    elif [[ $screen == OFF ]]; then
      light 0
      if [[ -z $watcher ]] || ! kill -0 "$watcher" 2>/dev/null; then
        wake_on_input &
        watcher=$!
      fi
    fi
  done < <(waydroid shell -- sh -c "$status" 2>/dev/null || true)

  # Never leave the panel dark while Android is gone.
  stop_watcher
  light "$on"
  sleep 5
done
