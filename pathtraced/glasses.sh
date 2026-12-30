#!/bin/sh
# Walk through the flower in the glasses: ./glasses.sh [name=value …]     Without glasses: ./glasses.sh sim=1 window=1
set -eu
cd "$(dirname "$0")"
./build.sh flower
case " $* " in *" sim=1 "*) ;; *)
  found=; for d in /sys/bus/usb/devices/*; do
    [ "$(cat "$d/idVendor" 2>/dev/null)" = 35ca ] || continue
    found=1; node=$(printf '/dev/bus/usb/%03d/%03d' "$(cat "$d/busnum")" "$(cat "$d/devnum")")
    [ -w "$node" ] || { echo "The glasses are there, but this user may not open them. Once, in a terminal: sudo sh $PWD/allow-glasses.sh"; exit 1; }
  done
  [ -n "$found" ] || { echo "No glasses are plugged in. ./glasses.sh sim=1 window=1 goes without."; exit 1; } ;;
esac
if pgrep -f "/live scenes/" > /dev/null; then echo "The live page is open in a browser and takes half of the graphics chip. Close it for a smooth walk."; fi
echo "Click the small window on this screen once. W A S D walk, Shift is faster, arrows turn, R looks straight ahead from here, I turns the ink off and on, P keeps a picture, Esc ends."
exec ./glasses scenes/flower "$@"
