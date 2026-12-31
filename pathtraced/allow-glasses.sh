#!/bin/sh
# Lets whoever is logged in at this computer open the VITURE glasses (USB maker 35ca). Once: sudo sh allow-glasses.sh
# To take it back: sudo rm /etc/udev/rules.d/70-viture.rules
set -eu
[ "$(id -u)" = 0 ] || { echo "This needs root: sudo sh $0"; exit 1; }
echo 'SUBSYSTEM=="usb", ATTR{idVendor}=="35ca", TAG+="uaccess"' > /etc/udev/rules.d/70-viture.rules
udevadm control --reload
udevadm trigger --attr-match=idVendor=35ca
udevadm settle
echo "Done. If the glasses still cannot be opened, unplug them and plug them in again."
