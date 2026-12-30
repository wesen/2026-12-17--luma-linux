#!/bin/sh
# Draws chapters next to the pictures of the page: ./chapters.sh "gorge basin" out/look.png [paths=96] [wide=960] [trace settings …]     "all": the whole walk
#                                                                        ./chapters.sh export     fetches all places out of the page first. It takes about a minute
set -eu
cd "$(dirname "$0")"
if [ "$1" = export ]; then printf '%s\n' hollow:40 gorge:142 pasture:500 cathedral:838 gardens:1160 shallows:1552 white:1932 basin:2200 dark:2640 "flower:3018 --turn 25" ladder:3330 shore:3500 | xargs -P 3 -I{} sh -c 'a="{}"; node export.mjs --name "${a%%:*}" --at ${a#*:} --wide 62 | head -1'; exit; fi
names=$1 sheet=$2 paths=${3:-96} wide=${4:-960}; shift 2; [ $# -gt 0 ] && shift; [ $# -gt 0 ] && shift
[ "$names" != all ] || names="hollow gorge pasture cathedral gardens shallows white basin dark flower ladder shore"
mkdir -p out; { test trace -nt trace.cpp && test trace -nt world.hpp; } || g++ -O2 -std=c++20 -Wall -I.deps/root/usr/include trace.cpp "/usr/lib/$(uname -m)-linux-gnu/libvulkan.so.1" -o trace
one() {
  node shader.mjs "$1"; .deps/root/usr/bin/glslangValidator --target-env vulkan1.3 -V "scenes/$1/trace.comp" -o "scenes/$1/trace.spv" > "scenes/$1/trace.txt" || { grep ERROR "scenes/$1/trace.txt" | head -5; exit 1; }
  n=$1 paths=$2 wide=$3; shift 3; ./trace "scenes/$n" "out/$n" "$paths" "W=$wide" "H=$((wide * 5 / 8))" ink=24 "$@" > "out/$n.txt" 2>&1 || { tail -2 "out/$n.txt"; exit 1; }
  for k in "$n" "$n-comic"; do ./develop "out/$k.light" "out/$k.ppm"; done; rm "out/$n.light" "out/$n-comic.light"
}
if [ "${ONE:-}" ]; then one "$ONE" "$paths" "$wide" "$@"; exit; fi
printf '%s\n' $names | ONE= xargs -P 3 -I{} env ONE={} "./chapters.sh" - - "$paths" "$wide" "$@"
python3 -I - "$sheet" $names <<'P'
import sys
from PIL import Image, ImageDraw
sheet, names = sys.argv[1], sys.argv[2:]; w, h = 800, 500; W = Image.new('RGB', (3 * w, len(names) * h))
for i, n in enumerate(names):
    for k, f in enumerate((f'scenes/{n}/before.png', f'out/{n}.ppm', f'out/{n}-comic.ppm')): W.paste(Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS), (k * w, i * h))
    ImageDraw.Draw(W).text((10, i * h + 10), n, fill='white', stroke_width=2, stroke_fill='black')
W.save(sheet)
P
