#!/bin/sh
# Walk in the glasses: ./glasses.sh [name=value …]     Without glasses: ./glasses.sh sim=1 window=1
# This is the whole walk. at=2900 begins at another place, in meters, and at=bloom in a chapter. stroll=1.3 walks by itself.
# ./glasses.sh gorge: only one place, as it was exported. These places: hollow gorge pasture cathedral gardens shallows white basin dark flower ladder shore. chapters.sh says how to export them.
set -eu
cd "$(dirname "$0")"
all="hollow gorge pasture cathedral gardens shallows white basin dark flower ladder shore"
at=walk; case "${1:-}" in ""|*=*) ;; *) at=$1; shift ;; esac
walk=; if [ "$at" = walk ]; then walk=1; mkdir -p gen; [ -f scenes/walk/complete ] || { ./build.sh; echo "The walk is recorded once. This takes about a minute."; node record.mjs --parts 8; }; fi
[ -n "$walk" ] || [ -f "scenes/$at/scene.json" ] || { echo "There is no scene $at. One of these: $all"; exit 1; }
case " $* " in *" sim=1 "*) ;; *)
  found=; for d in /sys/bus/usb/devices/*; do
    [ "$(cat "$d/idVendor" 2>/dev/null)" = 35ca ] || continue
    found=1; node=$(printf '/dev/bus/usb/%03d/%03d' "$(cat "$d/busnum")" "$(cat "$d/devnum")")
    [ -w "$node" ] || { echo "The glasses are there, but this user may not open them. Once, in a terminal: sudo sh $PWD/allow-glasses.sh"; exit 1; }
  done
  [ -n "$found" ] || { echo "No glasses are plugged in. ./glasses.sh sim=1 window=1 goes without."; exit 1; } ;;
esac
if pgrep -f "/live scenes/" > /dev/null; then echo "The live page is open in a browser and takes half of the graphics chip. Close it for a smooth walk."; fi
echo "Click the small window on this screen once. W A S D walk, Shift is faster, arrows turn, R looks straight ahead from here, I turns the ink off and on, P keeps a picture. N: the next chapter, B: the one before. The light follows chapters.txt while you look. Esc ends."
if [ -n "$walk" ]; then
  ./build.sh; from=6; n=$#; while [ "$n" -gt 0 ]; do a=$1; shift; n=$((n-1)); case "$a" in at=[a-z]*) from=$(sed -n "s/^${a#at=} //p" scenes/walk/stops.txt); [ -n "$from" ] || { echo "There is no chapter ${a#at=}. One of these: $(cut -d' ' -f1 scenes/walk/stops.txt | tr '\n' ' ')"; exit 1; } ;; at=*) from=${a#at=} ;; *) set -- "$@" "$a" ;; esac; done
  exec ./glasses scenes/walk at="$from" "$@"
fi
names=; for n in $all; do [ ! -f "scenes/$n/scene.json" ] || names="$names $n"; done
./build.sh "$at" $names
exec ./glasses "scenes/$at" "chapters=$(echo $names | tr ' ' ,)" "$@"
