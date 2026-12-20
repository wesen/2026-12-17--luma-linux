#!/bin/sh
set -eu
cd "$(dirname "$0")"
case "${1:-demo}" in
    demo) page=index.html; title='VITURE Web 3D' ;;
    game) page=starfall.html; title=Starfall; test -s web/starfall.js || pnpm run build ;;
    *) echo 'Usage: ./show.sh [demo|game]' >&2; exit 1 ;;
esac
output=$(./layout.sh)
url="http://127.0.0.1:8000/$page"
curl -fsS "$url" >/dev/null
google-chrome --user-data-dir="$(pwd)/.chrome" --no-first-run --no-default-browser-check \
    --app="$url" &
browser=$!
window=$(xdotool search --sync --onlyvisible --all --pid "$browser" --name "^$title$")
i3-msg "[id=$window] move container to output $output, fullscreen enable, focus"
wait "$browser"
