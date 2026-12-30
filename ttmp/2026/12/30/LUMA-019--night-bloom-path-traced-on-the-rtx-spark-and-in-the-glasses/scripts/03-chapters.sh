#!/bin/sh
# Can the path tracer draw other chapters? Exports four places of the walk, draws each one with the same settings, and counts how much they share.
set -eu
cd "$(dirname "$0")/../../../../../../pathtraced"; mkdir -p out
for p in light:142 forest:838 water:1552 bones:2200; do
  name=${p%%:*}; begun=$(date +%s.%N)
  node export.mjs --name "$name" --at "${p#*:}" --wide 62 | head -1
  echo "  exported in $(echo "$(date +%s.%N) - $begun" | bc | cut -c1-5) s"
  node shader.mjs "$name"; .deps/root/usr/bin/glslangValidator --target-env vulkan1.3 -V "scenes/$name/trace.comp" -o "scenes/$name/trace.spv" > /dev/null
  ./trace "scenes/$name" "out/$name" 160 glow=1.5 moon=1.5 sky=1 mist=.003 2>&1 | sed 's/^/  /'
  ./develop "out/$name.light" "out/$name.ppm" exposure=1
done
