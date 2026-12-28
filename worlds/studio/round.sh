#!/bin/bash
# Takes the pictures of one round, prints what look.mjs says of each, and puts this round and the one before on one sheet, with the same poses above each other and a label below each picture. From worlds/:
#   studio/round.sh <number> [--find <name>] [--try <file> <old text> <new text>] ... pose ...
# Pictures go to ../persona/pictures/r<number>-<pose>.jpg. The sheet goes to ../persona/pictures/sheet-r<number>.jpg, and its path is the last line.
set -e
cd "$(cd "$(dirname "$0")/.." && pwd)"
n=$1; shift
opts=(); poses=()
while [ $# -gt 0 ]; do
  case "$1" in
    --find) opts+=("$1" "$2"); shift 2;;
    --try) opts+=("$1" "$2" "$3" "$4"); shift 4;;
    --time) opts+=("$1" "$2"); shift 2;;
    --glasses) opts+=("$1"); shift;;
    *) poses+=("$1"); shift;;
  esac
done
[ ${#poses[@]} -gt 0 ] || { echo "usage: studio/round.sh <number> [--find name] [--try file old new] pose ..."; exit 1; }
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
node studio/look.mjs "$t" "${opts[@]}" "${poses[@]}"
mkdir -p ../persona/pictures
for pose in "${poses[@]}"; do
  key=${pose//:/_}
  cp "$t/$key.jpg" "../persona/pictures/r$n-$key.jpg"
done
prev=$((n - 1)); pdir=../persona/pictures; hasprev=0
if [ "$prev" -ge 1 ]; then for f in "$pdir/r$prev-"*.jpg; do [ -e "$f" ] && hasprev=1 && break; done; fi
cols=(); declare -A known=()
for pose in "${poses[@]}"; do key=${pose//:/_}; cols+=("$key"); known[$key]=1; done
if [ "$hasprev" = 1 ]; then for f in "$pdir/r$prev-"*.jpg; do [ -e "$f" ] || continue; key=${f##*/}; key=${key#r$prev-}; key=${key%.jpg}; [ -n "${known[$key]}" ] || { cols+=("$key"); known[$key]=1; }; done; fi
cell() { # image or '-' ; label ; out
  if [ "$1" = "-" ]; then convert -size 520x325 xc:'#222' -gravity south -background '#222' -splice 0x30 -fill white -pointsize 17 -annotate +0+5 "$2" "$3"
  else convert "$1" -resize 520x -gravity south -background '#222' -splice 0x30 -fill white -pointsize 17 -annotate +0+5 "$2" "$3"; fi
}
# The round before stands above this one, and four places stand side by side. More would be too small to see anything.
files=()
for key in "${cols[@]}"; do
  i=${#files[@]}; src="$pdir/r$n-$key.jpg"; [ -e "$src" ] || src="-"; cell "$src" "round $n · ${key//_/:}" "$t/now-$i.png"; pair="$t/pair-$i.png"
  if [ "$hasprev" = 1 ]; then src="$pdir/r$prev-$key.jpg"; [ -e "$src" ] || src="-"; cell "$src" "round $prev · ${key//_/:}" "$t/was-$i.png"; convert "$t/was-$i.png" "$t/now-$i.png" -append "$pair"; else cp "$t/now-$i.png" "$pair"; fi
  files+=("$pair")
done
sheet="$pdir/sheet-r$n.jpg"
montage "${files[@]}" -tile "$([ ${#cols[@]} -lt 4 ] && echo ${#cols[@]} || echo 4)x" -geometry +4+4 -background '#222' "$sheet"
echo "sheet: $sheet"
