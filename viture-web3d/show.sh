#!/bin/sh
set -eu
cd "$(dirname "$0")"
./layout.sh
curl -fsS http://127.0.0.1:8000/ >/dev/null
google-chrome --user-data-dir="$(pwd)/.chrome" --no-first-run --no-default-browser-check \
    --app=http://127.0.0.1:8000/ &
browser=$!
window=$(xdotool search --sync --onlyvisible --all --pid "$browser" --name '^VITURE Web 3D$')
i3-msg "[id=$window] move container to output DP-2, fullscreen enable"
wait "$browser"
