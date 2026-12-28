#!/bin/bash
# Run from worlds/. Keep the shared GPU for less than two minutes, even on slow scenes.
set -u
gpu=$WORK/gpu
old=$OLD
check() {
  local n=$# half=$(($#/2)) rc
  echo "Checking $n from $1"
  "$gpu" timeout -k 4s 110s node test/pixels.mjs --old "$old" "$@" && return
  rc=$?
  if [[ $rc == 124 && $n -gt 1 ]]; then
    echo "Timed out. Retrying in smaller groups"
    check "${@:1:half}"
    check "${@:half+1}"
  else
    echo "FAILED $1 ($rc)"
    failed=1
  fi
}
failed=0
files=($BOOK/*.js)
for ((i=0;i<${#files[@]};i+=32)); do check "${files[@]:i:32}"; done
exit "$failed"
