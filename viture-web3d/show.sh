#!/bin/sh
set -eu
cd "$(dirname "$0")"
grep -aq VITURE /sys/class/drm/card1-DP-2/edid || {
    echo 'Expected the VITURE display on DP-2.' >&2
    exit 1
}
if ! xrandr --listmonitors | grep -qw DP-2; then
    xrandr --output DP-2 --mode 1920x1200 --rate 60 --right-of eDP-1
fi
curl -fsS http://127.0.0.1:8000/ >/dev/null
google-chrome --user-data-dir="$(pwd)/.chrome" --no-first-run --no-default-browser-check \
    --app=http://127.0.0.1:8000/ &
browser=$!
window=$(xdotool search --sync --onlyvisible --all --pid "$browser" --name '^VITURE Web 3D$')
i3-msg "[id=$window] move container to output DP-2, fullscreen enable"
wait "$browser"
