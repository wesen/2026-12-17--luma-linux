#!/bin/bash
# Takes the pictures of one round, prints what look.mjs says of each, and puts this round and the one before on one sheet, with the same poses above each other and a label below each picture. From worlds/:
#   studio/round.sh <number> --note "what I have changed, and what I want to see now" [--find <name>] [--try <file> <old text> <new text>] ... pose ...
#                    without a pose: the walk of the brief (<!-- poses: ... -->). Then it says only what nobody can see, and no numbers
#                    --ink <scenes.js> [name ...]: drawings of Ninety-Nine (studio/ink.mjs) instead of places on the walk. A brief with <!-- ink: nine/scenes/mine.js --> says it once for all rounds
#   studio/round.sh --heard "what I make of it, and what I will do now"          when the art director has written to you. Until then, nothing else works
#   studio/round.sh <number> --next "what I see in the pictures of this round, and what I will do because of it"          after you have looked. Without it, the next round does not begin
# Pictures go to ../persona/pictures/r<number>-<pose>.jpg. The sheet goes to ../persona/pictures/sheet-r<number>.jpg, and its path is the last line. The note goes to ../persona/pictures/r<number>.txt. It stands below the sheet on the wall of the studio (studio/desk.mjs), so write it for somebody who does not know your work.
set -e
cd "$(cd "$(dirname "$0")/.." && pwd)"
# What the art director says while you are at work (studio/crew.sh tell). Nothing goes on before you have answered. All of it stands in one line, and it is the last one: most people cut what this script prints with "| tail", and for weeks nobody noticed that the messages were cut away with it
unread() { local f said=; for f in ../persona/messages/*.txt; do [ -e "$f" ] && said+=" At $(date -r "$f" +%H:%M): \"$(tr -s '\n' ' ' < "$f" | sed 's/ $//')\""; done; [ -n "$said" ] || return 0; echo "THE ART DIRECTOR HAS WRITTEN TO YOU, and this command was not carried out.$said -> First answer: studio/round.sh --heard \"what I make of it, and what I will do now\". Then go on."; exit 1; }
if [ "$1" = --heard ]; then
  [ "$(wc -w <<< "$2")" -ge 8 ] || { echo "Say in one or two whole sentences what you make of it, and what you will do now."; exit 1; }
  mkdir -p ../persona/messages/read; for f in ../persona/messages/*.txt; do [ -e "$f" ] || continue; m=$(basename "$f" .txt); printf '\n\n**The answer, at %s:** %s\n' "$(date +%H:%M)" "$2" >> "../persona/message-$m.md"; mv "$f" ../persona/messages/read/; done; echo "The art director can read your answer. Go on."; exit 0
fi
unread; export IN_ROUND=1          # a message that comes now waits until this round is done (door.mjs)
n=$1; shift
if [ "$1" = --next ]; then
  [ "$(wc -w <<< "$2")" -ge 8 ] || { echo "Say in one or two whole sentences what you see, and what you will do because of it."; exit 1; }
  echo "$2" > "../persona/pictures/r$n.next.txt"; echo "written down for round $n"; exit 0
fi
if [ -f "../persona/pictures/r$((n - 1)).txt" ] && [ ! -f "../persona/pictures/r$((n - 1)).next.txt" ]; then echo "First look at the sheet of round $((n - 1)), and say what follows from it: studio/round.sh $((n - 1)) --next \"The light falls on the wall behind the ribs, and my eye goes there first. So I will lower the wall.\""; exit 1; fi
ink=; [ -s ../tmp/ink ] && ink=$(cat ../tmp/ink)
opts=(); poses=(); note=""; friend=(--friend --walked)          # the small one with the lamp runs ahead of every visitor, and every visitor leaves footprints, so both are in every picture. --alone: without them
while [ $# -gt 0 ]; do
  case "$1" in
    --note) note=$2; shift 2;;
    --find) opts+=("$1" "$2"); shift 2;;
    --try) opts+=("$1" "$2" "$3" "$4"); shift 4;;
    --time) opts+=("$1" "$2"); shift 2;;
    --ink) ink=$2; shift 2;;
    --glasses) opts+=("$1"); shift;;
    --alone) friend=(); shift;;
    --friend) shift;;
    *) poses+=("$1"); shift;;
  esac
done
walk=; [ -z "$ink" ] && [ ${#poses[@]} -eq 0 ] && [ -s ../tmp/poses ] && walk=1 && poses=($(cat ../tmp/poses))
[ -n "$ink" ] && [ ! -f "$ink" ] && { echo "There is no $ink yet. Write your scenes into it first. nine/README.md says how, and nine/scenes/favourites.js is an example."; exit 1; }
[ -n "$ink" ] || [ ${#poses[@]} -gt 0 ] || { echo "usage: studio/round.sh <number> --note "one or two sentences" [--find name] [--try file old new] pose ..."; exit 1; }
[ "$(wc -w <<< "$note")" -ge 8 ] || { echo "Say in one or two whole sentences what you have changed since the last round, and what you want to see now: studio/round.sh $n --note \"I have moved the rock behind the ribs farther away, because it was as bright as they are. Now only the bones should be in the light.\" pose ..."; exit 1; }
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
# What of their own things does one really see? The chapter is the file in places/ that they have changed
own=$(git status --porcelain -- luma/places 2>/dev/null | grep -oE '[a-z]+\.js$' | grep -v index | head -1); [ -n "$own" ] && [ "${#opts[@]}" -eq 0 ] && opts+=(--own "${own%.js}")
if [ -n "$ink" ]; then
  node studio/ink.mjs "$t" "$ink" "${poses[@]}" > "$t/said" || true; cat "$t/said"; poses=($(awk '$2 != "FAILED:" && $1 != "->" && $2 == "quiet" {print $1}' "$t/said")); [ ${#poses[@]} -gt 0 ] || { echo "Not one drawing. So this is not a round yet."; exit 1; }
elif [ -n "$walk" ]; then node studio/look.mjs "$t" "${friend[@]}" "${opts[@]}" "${poses[@]}" > "$t/said" || { cat "$t/said"; exit 1; }; grep -E "FAILED|Nobody sees" "$t/said" || true; else node studio/look.mjs "$t" "${friend[@]}" "${opts[@]}" "${poses[@]}"; fi
mkdir -p ../persona/pictures; echo "$note" > "../persona/pictures/r$n.txt"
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
