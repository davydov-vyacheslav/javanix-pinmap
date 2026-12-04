#!/usr/bin/env bash
# Tests of the ops scripts in deploy/tools without a network, a database or a cluster: a fake curl and a fake pmtiles
# fail the first tries and then work, to prove that a transient failure (a lookup that fails for a moment) is retried
# and that a permanent one ends with a clear error. Needs bash, tar, jq (as the tools image has them).
# Usage: deploy/ci/tools-tests.sh
set -euo pipefail
root=$(cd "$(dirname "$0")/../.." && pwd)
tools=$root/deploy/tools
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

fail() { echo "FAIL: $*" >&2; exit 1; }
ok() { echo "ok: $*"; }

for f in "$tools"/*.sh; do bash -n "$f"; done
ok "bash -n of every script in deploy/tools"

# ---- fakes -------------------------------------------------------------------------------------------------------
fake=$work/fake
mkdir -p "$fake"
# curl: fails (exit 6, a failed lookup) as long as FAKE_FAILS has not been used up, then copies $FAKE_BODY to --output
cat > "$fake/curl" <<'SH'
#!/usr/bin/env bash
count=$(cat "$FAKE_COUNTER" 2>/dev/null || echo 0)
count=$((count + 1))
echo "$count" > "$FAKE_COUNTER"
out=""
while [ $# -gt 0 ]; do
  case $1 in --output) out=$2; shift ;; esac
  shift
done
if [ "$count" -le "${FAKE_FAILS:-0}" ]; then
  echo "curl: (6) Could not resolve host" >&2
  exit 6
fi
[ -z "$out" ] || cp "$FAKE_BODY" "$out"
SH
# pmtiles: extract fails FAKE_FAILS times, then writes the target file; verify succeeds
cat > "$fake/pmtiles" <<'SH'
#!/usr/bin/env bash
case $1 in
  extract)
    count=$(cat "$FAKE_COUNTER" 2>/dev/null || echo 0)
    count=$((count + 1)); echo "$count" > "$FAKE_COUNTER"
    if [ "$count" -le "${FAKE_FAILS:-0}" ]; then echo "lookup failed" >&2; exit 1; fi
    echo "pmtiles" > "$3"
    ;;
  verify) [ -s "$2" ] ;;
esac
SH
chmod +x "$fake/curl" "$fake/pmtiles"
export NET_RETRY_DELAY=0
export FAKE_COUNTER=$work/counter

# ---- net.sh ------------------------------------------------------------------------------------------------------
# shellcheck source=../tools/net.sh
. "$tools/net.sh"
echo body > "$work/body"
export FAKE_BODY=$work/body

echo 0 > "$FAKE_COUNTER"
FAKE_FAILS=2 PATH=$fake:$PATH download http://example.invalid/x "$work/out" 2>/dev/null
[ "$(cat "$work/out")" = body ] || fail "download did not deliver the body after two failures"
[ "$(cat "$FAKE_COUNTER")" = 3 ] || fail "download tried $(cat "$FAKE_COUNTER") times, expected 3"
ok "a download that fails twice is retried and then succeeds"

echo 0 > "$FAKE_COUNTER"
if FAKE_FAILS=99 NET_RETRIES=4 PATH=$fake:$PATH download http://example.invalid/x "$work/out2" 2>"$work/err"; then
  fail "a permanent failure was reported as success"
fi
[ "$(cat "$FAKE_COUNTER")" = 4 ] || fail "a permanent failure was tried $(cat "$FAKE_COUNTER") times, expected 4"
grep -q "failed after 4 tries" "$work/err" || fail "the final error message is missing"
[ ! -e "$work/out2" ] || fail "a partial file stayed after a failed download"
ok "a permanent failure stops after NET_RETRIES tries with a clear message and no partial file"

# ---- tiles.sh ----------------------------------------------------------------------------------------------------
tiles=$work/tiles
echo 0 > "$FAKE_COUNTER"
FAKE_FAILS=2 PATH=$fake:$PATH TILES_DIR=$tiles TILES_BUILD=20260101 TILES_EXTRACT_TRIES=3 "$tools/tiles.sh" >/dev/null 2>&1 \
  || fail "tiles.sh did not survive two failed extracts"
[ -s "$tiles/world.pmtiles" ] || fail "tiles.sh left no archive"
[ ! -e "$tiles/.world.pmtiles.tmp" ] || fail "tiles.sh left its temporary file"
ok "tiles.sh retries a failed extract and leaves no temporary file"

echo 0 > "$FAKE_COUNTER"
again=$(PATH=$fake:$PATH TILES_DIR=$tiles TILES_BUILD=20260101 "$tools/tiles.sh" 2>&1)
case $again in *"up to date"*) ;; *) fail "a second tiles.sh run should do nothing" ;; esac
[ "$(cat "$FAKE_COUNTER")" = 0 ] || fail "an up-to-date run extracted again"
ok "tiles.sh does nothing when the build and settings are unchanged"

rm -rf "$tiles"
echo 0 > "$FAKE_COUNTER"
if FAKE_FAILS=99 PATH=$fake:$PATH TILES_DIR=$tiles TILES_BUILD=20260101 TILES_EXTRACT_TRIES=2 "$tools/tiles.sh" >/dev/null 2>&1; then
  fail "tiles.sh reported success after permanent extract failures"
fi
[ ! -e "$tiles/.world.pmtiles.tmp" ] || fail "tiles.sh left its temporary file after a permanent failure"
ok "tiles.sh fails cleanly (no temporary file) when the extract never works"

# ---- map-assets.sh -----------------------------------------------------------------------------------------------
src=$work/src/basemaps-assets-test
mkdir -p "$src/sprites/v4"
for font in "Noto Sans Regular" "Noto Sans Medium" "Noto Sans Italic"; do
  mkdir -p "$src/fonts/$font"
  echo pbf > "$src/fonts/$font/0-255.pbf"
done
echo ofl > "$src/fonts/OFL.txt"
echo '{}' > "$src/sprites/v4/light.json"
echo png > "$src/sprites/v4/light.png"
tar czf "$work/assets.tgz" -C "$work/src" basemaps-assets-test
export FAKE_BODY=$work/assets.tgz
assets=$work/map

echo 0 > "$FAKE_COUNTER"
FAKE_FAILS=1 PATH=$fake:$PATH MAP_ASSETS_DIR=$assets ASSETS_REF=test "$tools/map-assets.sh" >/dev/null 2>&1 \
  || fail "map-assets.sh did not survive one failed download"
if [ ! -f "$assets/fonts/Noto Sans Regular/0-255.pbf" ] || [ ! -f "$assets/sprites/v4/light.json" ]; then
  fail "map-assets.sh left an incomplete directory"
fi
[ "$(cat "$FAKE_COUNTER")" = 2 ] || fail "map-assets.sh downloaded $(cat "$FAKE_COUNTER") times, expected 2"
ok "map-assets.sh retries the download and installs fonts and sprites"

echo 0 > "$FAKE_COUNTER"
again=$(PATH=$fake:$PATH MAP_ASSETS_DIR=$assets ASSETS_REF=test "$tools/map-assets.sh" 2>&1)
case $again in *"up to date"*) ;; *) fail "a second map-assets.sh run should do nothing" ;; esac
[ "$(cat "$FAKE_COUNTER")" = 0 ] || fail "an up-to-date run downloaded again"
ok "map-assets.sh does nothing when the ref is unchanged"

echo 0 > "$FAKE_COUNTER"
if FAKE_FAILS=99 NET_RETRIES=2 PATH=$fake:$PATH MAP_ASSETS_DIR=$assets ASSETS_REF=other "$tools/map-assets.sh" >/dev/null 2>&1; then
  fail "map-assets.sh reported success after a permanent download failure"
fi
[ -f "$assets/fonts/Noto Sans Regular/0-255.pbf" ] || fail "a failed download damaged the installed assets"
ok "a failed download keeps the installed assets"

echo "tools tests passed"
