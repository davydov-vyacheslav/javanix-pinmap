#!/usr/bin/env bash
# The map data of the tiles PVC in one run (the command of the tiles Job): the PMTiles archive, then the glyphs and
# sprites of the style. Both steps do nothing when their data is unchanged. See tiles.sh and map-assets.sh for the settings.
set -euo pipefail
here=$(dirname "$0")
"$here/tiles.sh"
"$here/map-assets.sh"
