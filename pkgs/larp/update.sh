# shellcheck shell=bash

file=$1

release=$(
  curl -fsSL "https://git.larpcity.xyz/api/v1/repos/larpcity/larp/releases?limit=50" |
    jq -c 'map(select(.draft | not) | select(.tag_name | test("-rc[.0-9]*$") | not) | {tag: .tag_name, url: (first(.assets[] | select(.name | endswith("-linux-FULL.zip"))) | .browser_download_url)}) | first'
)
tag=$(jq -r .tag <<<"$release")
url=$(jq -r .url <<<"$release")
version=${tag#v}
current=$(sed -n 's/^ *version = "\(.*\)";$/\1/p' "$file")

if [ "$version" = "$current" ]; then
  exit 0
fi

hash=$(nix store prefetch-file --json --unpack "$url" | jq -r .hash)

sed -i \
  -e "s|^\( *version = \)\".*\";|\1\"$version\";|" \
  -e "s|^\( *url = \)\".*\";|\1\"$url\";|" \
  -e "s|^\( *hash = \)\".*\";|\1\"$hash\";|" \
  "$file"

echo "larp: $current -> $version"
