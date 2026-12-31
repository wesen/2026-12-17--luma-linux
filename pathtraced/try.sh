#!/bin/sh
# Several small pictures of one scene on one sheet, to compare settings: ./try.sh bloom "glow=3 moon=.5" "glow=6 | exposure=.7" …      what stands after | is for the darkroom
set -eu
cd "$(dirname "$0")"
scene=$1; shift; ./build.sh "$scene"; mkdir -p out/try; rm -f out/try/*; i=0
for s in "$@"; do i=$((i+1)); d=; case "$s" in *"|"*) d=${s#*|}; s=${s%%|*};; esac
  ./trace "scenes/$scene" out/try/$i ${PATHS:-128} W=${W:-960} H=${H:-600} $s > out/try/log.txt 2>&1 || { cat out/try/log.txt; exit 1; }; tail -1 out/try/log.txt; ./develop out/try/$i.light out/try/$i.0.ppm $d; ./develop out/try/$i-comic.light out/try/$i.1.ppm $d; done
python3 - <<'P'
from PIL import Image; import glob
f=sorted(glob.glob('out/try/*.ppm'),key=lambda p:float(p.split('/')[-1][:-4])); n=len(f); c=1 if n==1 else 2; w,h=Image.open(f[0]).size; s=Image.new('RGB',(w*c,h*((n+c-1)//c)))
for i,p in enumerate(f): s.paste(Image.open(p),(i%c*w,i//c*h))
s.save('out/try.png')
P
