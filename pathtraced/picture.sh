#!/bin/sh
# One picture of an exported scene: ./picture.sh bloom 256 [out name] [trace settings …] [-- develop settings …]
set -eu
cd "$(dirname "$0")"
scene=$1 paths=$2 name=$3; shift 3
light= ; while [ $# -gt 0 ] && [ "$1" != -- ]; do light="$light $1"; shift; done; [ $# -gt 0 ] && shift
./build.sh "$scene"; mkdir -p out
./trace "scenes/$scene" "out/$name" "$paths" $light
for n in "$name" "$name-comic"; do
  ./develop "out/$n.light" "out/$n.ppm" "$@"
  python3 -c "from PIL import Image; import sys, os; n = sys.argv[1]; Image.open(n + '.ppm').save(n + '.new.png'); os.replace(n + '.new.png', n + '.png')" "out/$n"; rm "out/$n.ppm"
done
