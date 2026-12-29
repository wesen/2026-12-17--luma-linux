#!/bin/bash
# Stands outside of an artist's room, takes the orders for pictures from the hatch (door.mjs), and has them carried out on another computer, so that this one stays cool. crew.sh starts and stops it.
#   studio/door.sh <name of the artist>
# The artist never gets to the other computer. What runs there is only the tools of the list below, with the artist's own files, in a room that is locked like the one here: it can write into its own folder and nowhere else.
# It needs studio/far.sh setup once, and bwrap on the other computer. Without them nobody opens the hatch, and everything runs here as before. HOST is the other computer (uu). HOST=none: everything stays here.
W=$(cd "$(dirname "$0")/.." && pwd); ROOT=$(dirname "$W"); n=$1; C=$ROOT/.studio/crew/$n; D=$C/tmp/door; HOST=${HOST:-uu}
[ -n "$n" ] && [ -d "$C" ] || { sed -n '2,5s/^# \?//p' "$0"; exit 1; }; [ "$HOST" = none ] && exit 0
S=(-o BatchMode=yes -o ConnectTimeout=8 -o ControlMaster=auto -o ControlPath="/tmp/door-%C" -o ControlPersist=120); far() { ssh "${S[@]}" "$HOST" "$@"; }; q() { printf %q "$1"; }
mkdir -p "$D"; rm -f "$D"/*; R=$(q "$ROOT"); far "[ -x $R/.tools/chrome/chrome ] && command -v bwrap > /dev/null && mkdir -p $(q "$C/tmp")" || { echo "nobody stands at the hatch of $n: $HOST does not answer, or has no mirror (studio/far.sh setup)"; exit 0; }
touch "$D/open"; trap 'rm -f "$D/open"' EXIT; trap exit TERM INT
one() {          # one order: the files over there, the tool, and what it has made back here
  local id=$1 code=0 back=() a p; mapfile -d '' -t order < <(node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).join("\0") + "\0")' "$id.busy"); rm -f "$id.busy"
  [[ ${order[0]} =~ ^studio/(look|around|catalogue|foot|names|what|hear)\.mjs$ ]] || { echo "the hatch does not know '${order[0]}'" > "$id.said"; echo 1 > "$id.code"; mv "$id.said" "$id.answer"; return; }
  # What does it want to have back? Only what lies in its own tmp or persona, also if the path makes detours or leads through a link.
  for a in "${order[@]:1}"; do case $a in /tmp/?*) p=$C/tmp/${a#/tmp/};; /*) p=$a;; */*) p=$C/worlds/$a;; *) continue;; esac; p=$(realpath -m -- "$p"); [[ $p == "$C"/tmp/?* || $p == "$C"/persona/?* ]] && back+=("$p"); done
  flock "$D" rsync -a --delete -e "ssh ${S[*]}" --exclude=/.git --exclude=/sessions --exclude=/tmp --exclude=/persona "$C/" "$HOST:$C/"; for p in "${back[@]}"; do far "mkdir -p $(q "$(dirname "$p")")"; done
  far "bwrap --ro-bind / / --dev-bind /dev /dev --proc /proc --tmpfs /run/user --tmpfs \$HOME/.cache --bind $(q "$C") $(q "$C") --bind $(q "$C/tmp") /tmp --chdir $(q "$C/worlds") --die-with-parent --setenv PATH $R/.tools/node/bin:/usr/bin:/bin --setenv CHROME_ARGS --use-angle=gl-egl nice -n 10 node --no-warnings --import $R/worlds/studio/far.mjs $(printf '%q ' "${order[@]}")" > "$id.said" 2>&1 || code=$?
  for p in "${back[@]}"; do mkdir -p "$(dirname "$p")"; rsync -a --remove-source-files -e "ssh ${S[*]}" "$HOST:$p" "$(dirname "$p")/" 2>/dev/null; done
  echo "$code" > "$id.code"; mv "$id.said" "$id.answer"
}
while [ -d "$D" ]; do for o in "$D"/*.order; do [ -e "$o" ] || continue; mv "$o" "${o%.order}.busy" && one "${o%.order}" & done; sleep .12; done
