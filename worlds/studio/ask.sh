#!/bin/bash
# Strangers look at one picture and answer one question. They know nothing about this world. From worlds/:
#   studio/ask.sh <picture> "What stands in the middle of the snow? At most five words." [how many, usually 3]
#   studio/ask.sh --crop 30x40+35+30 <picture> "…"          only a part of it, in percent: 30 wide and 40 high, beginning 35 from the left and 30 from the top
# Ask what it IS. Never ask "do you see the cup?": whoever is asked for a cup will find one. If two of three do not say the word that you had in mind, your thing does not look like it yet.
# They sit in front of two different models, so they do not all make the same mistake.
set -e
crop=; [ "$1" = --crop ] && { crop=$2; shift 2; }
picture=$1 question=$2 many=${3:-3}; [ -f "$picture" ] && [ -n "$question" ] || { sed -n '2,7s/^# \?//p' "$0"; exit 1; }
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT; cp "$picture" "$t/picture.jpg"
if [ -n "$crop" ]; then read -r w h < <(identify -format '%w %h\n' "$t/picture.jpg"); IFS='x+' read -r cw ch cx cy <<< "$crop"; convert "$picture" -crop "$((w * cw / 100))x$((h * ch / 100))+$((w * cx / 100))+$((h * cy / 100))" +repage "$t/picture.jpg"; fi
models=(lunaroute/deepseek-4.1-flash:off lunaroute/glm-5.3-flash:off)
for i in $(seq 1 "$many"); do
  ( cd "$t"; timeout 45 pi -p --model "${models[$(((i - 1) % 2))]}" --no-tools --no-context-files --no-skills --no-mcp --no-session "@picture.jpg" "This is a picture from a drawn world. Nobody has told you anything about it. $question Answer with nothing but these few words. If you are not sure, say what it looks like most." < /dev/null > "$i.txt" 2> "$i.err" || echo "(no answer)" > "$i.txt" ) &
done; wait
for i in $(seq 1 "$many"); do echo "- $(sed '/^<summary>/,$d' "$t/$i.txt" | tr '\n' ' ' | sed 's/  */ /g' | cut -c1-200)"; done
