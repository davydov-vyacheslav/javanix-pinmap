#!/usr/bin/env bash
# Fetches the glyphs (fonts) and sprites the Protomaps basemap style refers to, from
# github.com/protomaps/basemaps-assets, into the map directory of the tiles PVC (/data/tiles/map). The tiles nginx
# serves them at /tiles/map/fonts/... and /tiles/map/sprites/v4/..., so nothing of the map lives in the frontend or in
# the application image. Runs as part of the tiles Job (load-map.sh). Fonts are Noto Sans (SIL OFL, licence copied along).
# A run with the same ref and a complete directory does nothing; the new files replace the old ones only after
# they are checked (the directory is swapped).
#
#   MAP_ASSETS_DIR    target directory (default $TILES_DIR/map, that is /data/tiles/map)
#   ASSETS_REF        branch, tag or commit of basemaps-assets (default: a pinned commit; a branch name such as main loads whatever it is that day)
#   MAP_ASSETS_FORCE  1 to fetch again even if the ref did not change (default: the value of TILES_FORCE, else 0)
#   NET_*             retries and timeouts of the download, see net.sh
set -euo pipefail

# shellcheck source=net.sh
. "$(dirname "$0")/net.sh"

# the commit of protomaps/basemaps-assets this was checked against (the fonts and sprites below exist in it); the
# repository has no tags, so a branch name would load whatever main is that day
default_ref=028c18f713baecad011301ff7a69acc39bcc2ae7

out=${MAP_ASSETS_DIR:-${TILES_DIR:-/data/tiles}/map}
ref=${ASSETS_REF:-$default_ref}
force=${MAP_ASSETS_FORCE:-${TILES_FORCE:-0}}
stamp="basemaps-assets ref=$ref fonts=3 sprites=v4"

if [ "$force" != 1 ] && [ -f "$out/.stamp" ] && [ "$(cat "$out/.stamp")" = "$stamp" ] \
   && [ -f "$out/fonts/Noto Sans Regular/0-255.pbf" ] && [ -f "$out/sprites/v4/light.json" ]; then
  echo "Map assets are up to date: $stamp"
  exit 0
fi

work=$(mktemp -d)
# dot-names next to the target: the tiles nginx never serves them
new="$(dirname "$out")/.$(basename "$out").new"
old="$(dirname "$out")/.$(basename "$out").old"
trap 'rm -rf "$work" "$new"' EXIT

echo "Fetching $stamp"
# downloaded to a file first, so that a failed try is retried as a whole and never leaves a half-extracted tree
download "https://codeload.github.com/protomaps/basemaps-assets/tar.gz/$ref" "$work/assets.tar.gz"
mkdir "$work/src"
tar xzf "$work/assets.tar.gz" -C "$work/src" --strip-components=1

rm -rf "$new"
mkdir -p "$new/fonts" "$new/sprites"
for font in "Noto Sans Regular" "Noto Sans Medium" "Noto Sans Italic"; do
  cp -R "$work/src/fonts/$font" "$new/fonts/"
done
cp "$work/src/fonts/OFL.txt" "$new/fonts/"
cp -R "$work/src/sprites/v4" "$new/sprites/"

# check before swapping
[ -f "$new/fonts/Noto Sans Regular/0-255.pbf" ] || { echo "glyph file missing in $ref" >&2; exit 1; }
if [ ! -f "$new/sprites/v4/light.json" ] || [ ! -f "$new/sprites/v4/light.png" ]; then
  echo "sprite files missing in $ref" >&2
  exit 1
fi
echo "$stamp" > "$new/.stamp"

rm -rf "$old"
[ -d "$out" ] && mv "$out" "$old"
mv "$new" "$out"
rm -rf "$old"
du -sh "$out/fonts" "$out/sprites"
