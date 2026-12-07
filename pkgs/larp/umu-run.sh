# shellcheck shell=bash

# run.sh starts larp through umu-run. This runs the same Proton in the Steam
# runtime it asks for, both from the Steam library, like Steam does.
proton=$(realpath "${PROTONPATH:?}")
steamapps=$(dirname "$(dirname "$proton")")

appid=$(awk -F'"' '$2 == "require_tool_appid" { print $4 }' "$proton/toolmanifest.vdf")
manifest=$steamapps/appmanifest_$appid.acf
if [[ ! -f $manifest ]]; then
  echo "error: Steam runtime $appid for $proton is not installed" >&2
  exit 1
fi
runtime=$steamapps/common/$(awk -F'"' '$2 == "installdir" { print $4 }' "$manifest")

mkdir -p "${WINEPREFIX:?}"
export STEAM_COMPAT_DATA_PATH=$WINEPREFIX
export STEAM_COMPAT_CLIENT_INSTALL_PATH=${STEAM_COMPAT_CLIENT_INSTALL_PATH:-$HOME/.local/share/Steam}
export STEAM_COMPAT_TOOL_PATHS=$proton:$runtime
# larp itself is in the store.
export STEAM_COMPAT_MOUNTS=/nix/store${STEAM_COMPAT_MOUNTS:+:$STEAM_COMPAT_MOUNTS}
# Otherwise cmd.exe gets an empty console window.
export PROTON_HIDE_PROCESS_WINDOW=1

exec steam-run "$runtime/_v2-entry-point" --verb=waitforexitandrun -- \
  "$proton/proton" waitforexitandrun "$@"
