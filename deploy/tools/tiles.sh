#!/usr/bin/env bash
# Extracts a low-zoom PMTiles archive from the Protomaps basemap build into the tiles directory (the PVC of the
# tiles nginx, mounted at /data/tiles; this script runs as a Kubernetes Job from the Helm chart),
# reading only the needed byte ranges over HTTP. Run again to update; a run with the same build
# and settings does nothing. The new file replaces the old one atomically.
#
#   TILES_DIR      target directory (default /data/tiles)
#   TILES_FILE     file name (default world.pmtiles)
#   TILES_MAXZOOM  highest zoom level to include (default 8: about 560 MB for the world)
#   TILES_BBOX     min_lon,min_lat,max_lon,max_lat; empty means the whole world
#   TILES_BUILD    build date such as 20261113, or "latest" (default)
#   TILES_FORCE    1 to extract even if nothing changed
#   TILES_TIMEOUT  seconds one extract may take before it is stopped and tried again (default 3300)
#   NET_*          retries and timeouts of the downloads, see net.sh
#
# Map data: OpenStreetMap contributors (ODbL), Protomaps basemap (https://protomaps.com).
set -euo pipefail

# shellcheck source=net.sh
. "$(dirname "$0")/net.sh"

dir=${TILES_DIR:-/data/tiles}
file=${TILES_FILE:-world.pmtiles}
maxzoom=${TILES_MAXZOOM:-8}
bbox=${TILES_BBOX:-}
build=${TILES_BUILD:-latest}
force=${TILES_FORCE:-0}

work=$(mktemp -d)
tmp=""
# the temporary archive (up to about 560 MB) and the work directory never stay on the volume after a failed run
trap 'rm -rf "$work"; [ -z "$tmp" ] || rm -f "$tmp"' EXIT

if [ "$build" = latest ]; then
  download https://build-metadata.protomaps.dev/builds.json "$work/builds.json"
  key=$(jq -r 'sort_by(.uploaded) | last | .key' "$work/builds.json")
  if [ -z "$key" ] || [ "$key" = null ]; then
    echo "no build in builds.json" >&2
    exit 1
  fi
else
  key=${build%.pmtiles}.pmtiles
fi

stamp="$key maxzoom=$maxzoom bbox=${bbox:-world}"
target="$dir/$file"
info="$target.info"

mkdir -p "$dir"
if [ "$force" != 1 ] && [ -f "$target" ] && [ -f "$info" ] && [ "$(cat "$info")" = "$stamp" ]; then
  echo "Tiles are up to date: $stamp"
  exit 0
fi

echo "Extracting $stamp"
args=(--maxzoom="$maxzoom")
[ -n "$bbox" ] && args+=(--bbox="$bbox")
# no --quiet: it also hides the error text of pmtiles (a failed extract looked like a silent exit 1); the progress lines are acceptable in Job logs

tmp="$dir/.$file.tmp"
rm -f "$tmp"
# pmtiles reads byte ranges over HTTP and has no retry of its own: a lookup or connection failure ends it, so it is
# run again (three times at most, each with a time limit) instead of failing the Job on the first hiccup
NET_RETRIES=${TILES_EXTRACT_TRIES:-3} retry "pmtiles extract of $key" \
  timeout "${TILES_TIMEOUT:-3300}" pmtiles extract "https://build.protomaps.com/$key" "$tmp" "${args[@]}"
pmtiles verify "$tmp"
mv -f "$tmp" "$target"
tmp=""
echo "$stamp" > "$info"
ls -lh "$target"
