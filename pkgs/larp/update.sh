# shellcheck shell=bash

file=$1

# The Linux builds are pre-releases next to the Windows ones.
tag=$(
  curl -fsSL "https://api.github.com/repos/larpcity/larp/releases?per_page=50" |
    jq -r 'map(select(.draft | not) | select(.tag_name | test("-rc[.0-9]*$") | not) | select(any(.assets[]; .name | endswith("-linux-FULL.zip")))) | first | .tag_name'
)
version=${tag#v}
current=$(sed -n 's/^ *version = "\(.*\)";$/\1/p' "$file")

if [ "$version" = "$current" ]; then
  exit 0
fi

url="https://github.com/larpcity/larp/releases/download/$tag/larp-$tag-linux-FULL.zip"
hash=$(nix store prefetch-file --json --unpack "$url" | jq -r .hash)

sed -i \
  -e "s|^\( *version = \)\".*\";|\1\"$version\";|" \
  -e "s|^\( *hash = \)\".*\";|\1\"$hash\";|" \
  "$file"

echo "larp: $current -> $version"
