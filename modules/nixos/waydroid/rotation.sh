# shellcheck shell=bash
# Follows the accelerometer with Android's user_rotation. Same axis convention
# as iio-sensor-proxy: Y reads -1 g when upright in the natural orientation.

device=""
for dir in /sys/bus/iio/devices/iio:device*; do
  if [[ -e $dir/in_accel_x_raw ]]; then
    device=$dir
    break
  fi
done
if [[ -z $device ]]; then
  echo "no accelerometer found"
  exit 0
fi

abs() {
  echo $(($1 < 0 ? -$1 : $1))
}

applied=""
previous=""
while true; do
  x=$(<"$device/in_accel_x_raw")
  y=$(<"$device/in_accel_y_raw")
  z=$(<"$device/in_accel_z_raw")
  ax=$(abs "$x")
  ay=$(abs "$y")
  az=$(abs "$z")

  # Flat or diagonal keeps the current rotation.
  rotation=""
  if ((az < ax + ay)); then
    if ((ax > 2 * ay)); then
      rotation=$((x < 0 ? 1 : 3))
    elif ((ay > 2 * ax)); then
      rotation=$((y < 0 ? 0 : 2))
    fi
  fi

  # Two equal readings in a row, so a shake does not flip the screen.
  if [[ -n $rotation && $rotation == "$previous" && $rotation != "$applied" ]]; then
    out=$(waydroid shell -- sh -c "settings put system user_rotation $rotation && echo applied" 2>/dev/null || true)
    if [[ $out == *applied* ]]; then
      applied=$rotation
    fi
  fi
  previous=$rotation
  sleep 0.5
done
