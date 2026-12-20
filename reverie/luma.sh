#!/bin/sh
# Walk through Reverie with the Luma Ultra. Opens the view in the glasses and a
# remote on the laptop. Add --sim to try it without glasses, in laptop windows.
# Ctrl+C closes it and releases the glasses.
set -eu
cd "$(dirname "$0")/luma"
here=$PWD
luma=$(cd ../../viture-web3d && pwd)
test -d node_modules || pnpm install --frozen-lockfile
if ! test -s web/build/world.js || test -n "$(find . ../src "$luma/web/xr.js" -name node_modules -prune -o -name build -prune -o -name .build -prune -o \( -name '*.ts' -o -name '*.js' -o -name '*.css' \) -newer web/build/world.js -print | head -1)"; then
    pnpm run build
fi
if curl -fsS -o /dev/null http://127.0.0.1:8000/ 2>/dev/null; then
    echo 'Something already uses the glasses: Starfall, Sensor Lab or an earlier Reverie. Close it first.' >&2
    exit 1
fi
if test "${1:-}" = --sim; then
    python3 -u "$luma/bridge/viture_bridge.py" --sim --web "$here/web" &
else
    "$luma/track.sh" --web "$here/web" --display-mode sbs60 &
fi
bridge=$!
trap 'kill -INT $bridge 2>/dev/null; wait $bridge 2>/dev/null' EXIT
trap 'exit 130' INT TERM HUP
tries=0
until curl -fsS -o /dev/null http://127.0.0.1:8000/world.html 2>/dev/null; do
    kill -0 $bridge 2>/dev/null || { echo 'The tracker did not start. Its message is above.' >&2; exit 1; }
    tries=$((tries + 1)); test $tries -lt 60 || { echo 'The tracker is not answering.' >&2; exit 1; }
    sleep .5
done
# The same Chrome profile and address as Starfall, so the saved alignment applies.
open() {
    google-chrome --user-data-dir="$luma/.chrome" --no-first-run --no-default-browser-check --app="http://127.0.0.1:8000/$1" >/dev/null 2>&1 &
}
open index.html
if test "${1:-}" = --sim; then
    open 'world.html'
else
    # After a mode change the glasses take a moment to offer the wide picture.
    for i in $(seq 24); do
        for edid in /sys/class/drm/card*-*/edid; do
            if grep -aq VITURE "$edid" && grep -q '^3840x1' "$(dirname "$edid")/modes"; then break 2; fi
        done
        sleep .5
    done
    output=$("$luma/layout.sh")
    open world.html
    window=$(xdotool search --sync --onlyvisible --name '^Reverie in the glasses$' | head -1)
    i3-msg "[id=$window] move container to output $output, fullscreen enable, focus" >/dev/null
fi
echo 'Reverie is running. Ctrl+C here closes it.'
wait $bridge
