#!/bin/sh
# Walk in the glasses: ./glasses.sh [chapter] [name=value …]     Without glasses: ./glasses.sh gorge sim=1 window=1
# ./glasses.sh walk walks through the whole Night Bloom, out of the Dark. at=2900 begins at another place, in meters. stroll=1.3 walks by itself.
# The chapters: hollow gorge pasture cathedral gardens shallows white basin dark flower ladder shore. chapters.sh says how to export them.
set -eu
cd "$(dirname "$0")"
all="hollow gorge pasture cathedral gardens shallows white basin dark flower ladder shore"
at=flower; case "${1:-}" in ""|*=*) ;; *) at=$1; shift ;; esac
walk=; if [ "$at" = walk ]; then walk=1; [ -f scenes/walk-bloom/walk.bin ] || { mkdir -p gen; ./build.sh; node record.mjs --name bloom --from 2700 --to 3230; }; fi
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
if [ -n "$walk" ]; then ./build.sh; case " $* " in *" at="*) ;; *) set -- at=2770 "$@" ;; esac; exec ./glasses scenes/walk-bloom "$@"; fi
names=; for n in $all; do [ ! -f "scenes/$n/scene.json" ] || names="$names $n"; done
./build.sh "$at" $names
exec ./glasses "scenes/$at" "chapters=$(echo $names | tr ' ' ,)" "$@"
