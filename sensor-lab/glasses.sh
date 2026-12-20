#!/bin/sh
# Shows the test scene on the glasses. Run it again after a display mode change.
# Uses the same Chrome profile and address as viture-web3d, so the alignment you
# saved there with C and Enter applies here too.
set -eu
cd "$(dirname "$0")"
output=$(../viture-web3d/layout.sh)
url=http://127.0.0.1:8000/glasses.html
curl -fsS "$url" >/dev/null || { echo 'Start ./lab.sh first.' >&2; exit 1; }
google-chrome --user-data-dir="$(cd ../viture-web3d && pwd)/.chrome" --no-first-run --no-default-browser-check \
    --app="$url" &
browser=$!
window=$(xdotool search --sync --onlyvisible --all --pid "$browser" --name '^Sensor Lab Glasses$')
i3-msg "[id=$window] move container to output $output, fullscreen enable"
wait "$browser"
