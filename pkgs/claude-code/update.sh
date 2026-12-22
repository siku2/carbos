# shellcheck shell=bash

manifest="$(dirname "$1")/manifest.json"
base=https://downloads.claude.ai/claude-code-releases

version=$(curl -fsSL "$base/latest")
current=$(jq -r .version "$manifest")

if [ "$version" = "$current" ]; then
  exit 0
fi

curl -fsSL "$base/$version/manifest.zst.json" | jq '{ version, platforms }' >"$manifest.tmp"
mv "$manifest.tmp" "$manifest"

echo "claude-code: $current -> $version"
