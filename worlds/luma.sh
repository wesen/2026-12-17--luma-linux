#!/bin/sh
# One long world to walk through, in the Luma Ultra, from before dawn to the next morning.
#   ./luma.sh          the long world              ./luma.sh --six    the six small lands
#   Add --sim to try it without glasses, in a laptop window with a head that moves by itself.
# Ctrl+C closes it and releases the glasses.
set -eu
cd "$(dirname "$0")"
here=$PWD
sim= tune= page=long.html
for word in "$@"; do
    case $word in
        --tune=base|--tune=noise|--tune=motion|--tune=post|--tune=reuse|--tune=fast) tune=${word#*=} ;;
        --sim) sim=yes ;;
        --six) page=index.html ;;
        --book) page=visit.html ;;
        --book=*|--understorey=*|--ninety-nine=*)
            id=${word#*=}
            case "$id" in ''|*[!a-z0-9-]*) echo 'Use a scene, floor or night code.' >&2; exit 2 ;; esac
            case "$word" in
                --book=*) page="visit.html?scene=$id" ;;
                --understorey=*) page="visit.html?product=understorey&code=$id" ;;
                --ninety-nine=*) page="visit.html?product=ninety-nine&code=$id" ;;
            esac ;;
        --understorey) page='visit.html?product=understorey' ;;
        --ninety-nine) page='visit.html?product=ninety-nine' ;;
        *) echo "Choose --six, --book, --understorey or --ninety-nine. Add --sim for a simulated head." >&2; exit 2 ;;
    esac
done
case "$page" in
    visit*) test -s web/build/visits/book/chapters.json || { echo "Run pnpm collection first."; exit 1; } ;;
esac
if test -n "$tune"; then
    case "$page" in
        visit.html) page="$page?tune=$tune" ;;
        visit.html\?*) page="$page&tune=$tune" ;;
        *) echo 'Choose a book or game visit with --tune.' >&2; exit 2 ;;
    esac
fi
luma=$(cd ../viture-web3d && pwd)
test -d node_modules || pnpm install --frozen-lockfile
if ! test -s web/build/world.js || test -n "$(find luma lib vendor build.mjs ../reverie/luma/pilot.ts ../reverie/luma/schedule.ts ../reverie/luma/stopwatch.ts "$luma/web/xr.js" "$luma/web/optics.css" -type f -newer web/build/world.js -print | head -1)"; then
    pnpm run build
fi
if curl -fsS -o /dev/null http://127.0.0.1:8000/ 2>/dev/null; then
    echo 'Something already uses the glasses: Starfall, Sensor Lab, Reverie or an earlier world. Close it first.' >&2
    exit 1
fi
# Is there a display of the glasses that offers a usable picture? A bad connection offers only 640x480, or nothing.
picture() {
    for edid in /sys/class/drm/card*-*/edid; do
        if grep -aq VITURE "$edid" && grep -qE '^(1920|3840)x1' "$(dirname "$edid")/modes"; then return 0; fi
    done
    return 1
}
if test -z "$sim" && ! picture; then
    echo 'The laptop gets no picture connection to the glasses. Unplug them, plug them in again, and put them on. I am waiting for them.'
    until picture; do sleep 1; done
    sleep 3        # the USB side comes a moment later
fi
if test -n "$sim"; then
    python3 -u "$luma/bridge/viture_bridge.py" --sim --web "$here/web" --keep "$here/journal" &
else
    "$luma/track.sh" --web "$here/web" --keep "$here/journal" --display-mode sbs60 &
fi
bridge=$!
trap 'kill -INT $bridge 2>/dev/null; wait $bridge 2>/dev/null' EXIT
trap 'exit 130' INT TERM HUP
tries=0
until curl -fsS -o /dev/null http://127.0.0.1:8000/index.html 2>/dev/null; do
    kill -0 $bridge 2>/dev/null || { echo 'The tracker did not start. Its message is above.' >&2; exit 1; }
    tries=$((tries + 1)); test $tries -lt 60 || { echo 'The tracker is not answering.' >&2; exit 1; }
    sleep .5
done
# The same Chrome profile and address as Starfall, so the saved alignment applies.
open() {
    google-chrome --user-data-dir="$luma/.chrome" --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --app="http://127.0.0.1:8000/$1" >/dev/null 2>&1 &
}
if test -n "$sim"; then
    open "$page"
else
    # After a mode change the glasses take a moment to offer the wide picture.
    for i in $(seq 24); do
        for edid in /sys/class/drm/card*-*/edid; do
            if grep -aq VITURE "$edid" && grep -q '^3840x1' "$(dirname "$edid")/modes"; then break 2; fi
        done
        sleep .5
    done
    output=$("$luma/layout.sh")
    open "$page"
    window=$(xdotool search --sync --onlyvisible --name '^Worlds$' | head -1)
    i3-msg "[id=$window] move container to output $output, fullscreen enable, focus" >/dev/null
    # Chrome may ask for its own size a moment later, and then a border is left around the picture.
    sleep 2
    i3-msg "[id=$window] fullscreen disable, fullscreen enable, focus" >/dev/null
fi
echo 'The world is open. WASD walk, Shift runs, the arrow keys turn, E tells about what you look at, P is the camera, N writes a note, J is the journal, M the menu. In generated games, G opens the map, L toggles the lamp and Space jumps.'
echo "Photos and notes are kept in $here/journal. Ctrl+C here closes the world."
wait $bridge
