#!/bin/bash
# Visitors who build nothing. They look at pictures of a walk, without any explanation, and say what they see. From worlds/:
#   studio/visitors.sh <folder with at most 16 pictures> [who ...]
# The pictures are shown in the order of their names, so call them 01.jpg, 02.jpg and so on, and not by what is in them. The answers land in <folder>/answers/.
# who: nobody, botanist, child, or a sentence of your own that begins with "You are". Without any, all three of them come.
# Write down your own verdict before you read theirs. They have no tools, so they see nothing but the pictures.
set -e
cd "$(dirname "$0")/.."; in=$1; [ -d "$in" ] || { sed -n '2,7s/^# \?//p' "$0"; exit 1; }; shift; out=$in/answers; mkdir -p "$out"; MODEL=${MODEL:-lunaroute/deepseek-4.1-flash}
[ $# -gt 0 ] || set -- nobody botanist child
pictures=(); for f in "$in"/*.jpg "$in"/*.png; do [ -f "$f" ] && pictures+=("@$f"); done
[ ${#pictures[@]} -gt 0 ] && [ ${#pictures[@]} -le 16 ] || { echo "There are ${#pictures[@]} pictures in $in. It has to be between 1 and 16."; exit 1; }
k=0; for who in "$@"; do
  k=$((k + 1)); name=$who
  case $who in
    nobody) who="" ;;
    botanist) who="You are a botanist, and you have walked through mountains for forty years. You have never played a game. You notice plants, light and weather, and you know when a landscape lies to you." ;;
    child) who="You are ten years old. You like animals and secret places, and you draw monsters. You get bored quickly, and you say so." ;;
    *) name="own-$k" ;;
  esac
  ( t=$(date +%s); timeout 600 pi -p --model "$MODEL" --no-tools --no-context-files --no-skills --no-mcp --no-session "${pictures[@]}" "$who $(cat ../docs/briefs/visitor.md)" < /dev/null > "$out/$name.txt" 2> "$out/$name.err" && echo "$name: $(($(date +%s) - t)) s, $(wc -w < "$out/$name.txt") words, $out/$name.txt" || echo "$name: failed. $(tail -c 200 "$out/$name.err")" ) &
done; wait
# What can be compared
for f in "$out"/*.txt; do echo; echo "$(basename "$f" .txt)"; grep -E "^\**(WALL|ORDER|UNFINISHED|REMEMBERED|STORY)" "$f"; done
