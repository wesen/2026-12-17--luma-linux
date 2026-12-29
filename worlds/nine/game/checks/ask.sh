#!/bin/bash
# ask.sh <number> [folder]: reads a question from its input, puts it to the page that talk.mjs keeps open on the other computer, prints the answer, and brings the photograph along if one was taken. From anywhere.
set -u; n=${1:?which number has this question?}; f=${2:-talk}; L=$(cd "$(dirname "$0")/../../../.." && pwd)/tmp; R=$L/$f; U=${HOST:-uu}
ssh "$U" "cat > $R/q.tmp && mv $R/q.tmp $R/ask-$n.js; for i in \$(seq 1 450); do [ -e $R/ask-$n.txt ] && break; sleep .2; done; cat $R/ask-$n.txt 2>/dev/null || echo 'no answer yet'"; echo
p=$(ssh "$U" "grep -o '\"shot\": *\"[^\"]*\"' $R/ask-$n.txt 2>/dev/null | cut -d'\"' -f4"); [ -z "$p" ] || { mkdir -p "$R"; scp -q "$U:$R/$p.png" "$R/" && echo "$R/$p.png"; }
