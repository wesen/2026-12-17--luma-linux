#!/bin/sh
# Apply the timing advertised by this Ultra after a 2D or SBS switch.
# Prints the output's name, which depends on the USB-C port in use.
set -eu
for edid in /sys/class/drm/card*-*/edid; do
    if grep -aq VITURE "$edid"; then connector=$(dirname "$edid"); break; fi
done
test -n "${connector:-}" || {
    echo 'No VITURE display found. Check the cable, or try another USB-C port.' >&2
    exit 1
}
output=$(basename "$connector" | cut -d- -f2-)
# In SBS the glasses advertise one size. In 2D they offer several.
for mode in '3840x1200 90' '3840x1080 90' '1920x1200 60' '1920x1080 60'; do
    if grep -qx "${mode% *}" "$connector/modes"; then
        xrandr --output "$output" --mode "${mode% *}" --rate "${mode#* }" --right-of eDP-1
        echo "$output"
        exit
    fi
done
echo "The glasses offer no size this script knows: $(tr '\n' ' ' < "$connector/modes")" >&2
exit 1
