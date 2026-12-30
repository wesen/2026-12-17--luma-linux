#!/bin/bash
# A screen that nobody sees, with the graphics card behind it. Without a screen, Firefox draws nothing in three dimensions there. studio/far.mjs starts it for every Firefox.
#   studio/screen.sh [1440x900]       says its folder as soon as it stands, and stays until its input ends. It puts nothing on the real screen, and leaves nothing behind
exec 3<&0 2>/dev/null; H=$(mktemp -d /tmp/nine-screen.XXXXXX); mkdir -m 700 "$H/run"
# Whoever has this folder as his home belongs to it, also when the desktop has let go of him.
mine() { for p in $(ps -u "$(id -u)" -o pid=); do grep -qzxF "HOME=$H" "/proc/$p/environ" && echo "$p"; done; }
ends() { trap - EXIT; for signal in TERM KILL; do for p in $(mine); do kill -$signal "$p"; done; sleep .3; done; rm -rf "$H"; }
trap ends EXIT; trap exit INT TERM HUP
# Its bus starts no services. A desktop would bring calendars and disks along otherwise.
echo '<busconfig><type>session</type><listen>unix:tmpdir=/tmp</listen><auth>EXTERNAL</auth><policy context="default"><allow send_destination="*" eavesdrop="true"/><allow eavesdrop="true"/><allow own="*"/></policy></busconfig>' > "$H/bus.conf"
env -u DISPLAY -u WAYLAND_DISPLAY HOME="$H" XDG_RUNTIME_DIR="$H/run" XDG_CONFIG_HOME="$H/config" XDG_DATA_HOME="$H/data" XDG_CACHE_HOME="$H/cache" XDG_SESSION_TYPE=wayland GSETTINGS_BACKEND=memory \
  dbus-run-session --config-file="$H/bus.conf" -- gnome-shell --headless --wayland --no-x11 --virtual-monitor "${1:-1440x900}" --wayland-display=nine-0 --unsafe-mode > "$H/log" 2>&1 < /dev/null &
for i in $(seq 80); do [ -S "$H/run/nine-0" ] && break; sleep .25; done
[ -S "$H/run/nine-0" ] || { echo "there is no screen: $(tail -3 "$H/log")"; exit 1; }
sleep 1.5; echo "$H/run"; while read -r -u 3 _; do :; done
