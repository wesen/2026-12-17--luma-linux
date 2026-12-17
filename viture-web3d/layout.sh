#!/bin/sh
# Apply the timing advertised by this Ultra after a 2D or SBS switch.
set -eu
grep -aq VITURE /sys/class/drm/card1-DP-2/edid || {
    echo 'Expected the VITURE display on DP-2.' >&2
    exit 1
}
if grep -qx 3840x1200 /sys/class/drm/card1-DP-2/modes; then
    xrandr --output DP-2 --mode 3840x1200 --rate 90 --right-of eDP-1
else
    xrandr --output DP-2 --mode 1920x1200 --rate 60 --right-of eDP-1
fi
