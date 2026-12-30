#!/bin/bash
# Runs a tool that needs a browser on another computer, in a mirror of this folder at the same path, and brings its pictures back. From worlds/:
#   studio/far.sh setup                                                              once: makes the mirror, with the Node and the Chrome of this computer in .tools/, and brings a Firefox for Playwright. Nothing is installed in its system
#   studio/far.sh studio/night.mjs ../tmp/night 2 --hour 22 queue:9 wardrobe:5       the tool, the folder for its pictures below ../tmp, and everything else as usual
#   studio/far.sh run test/page.mjs                                                  a test without pictures. What it needs from dist/ has to be built here first (node build.mjs)
# Several of them can run at the same time, each with a folder of its own. HOST is the other computer (uu).
# Only for tools in which the pictures count. What measures time (test/hitches.mjs, test/visit-cost.mjs) says something about the other graphics card there.
set -e -o pipefail; cd "$(dirname "$0")/.."; W=$PWD; ROOT=$(dirname "$W"); HOST=${HOST:-uu}; far() { ssh -o BatchMode=yes -o ConnectTimeout=10 "$HOST" "$@"; }; R=$(printf %q "$ROOT")
mirror() { mkdir -p "$ROOT/tmp"; flock "$ROOT/tmp/.far" rsync -a --delete --exclude=/.git --exclude=/.studio --exclude=/tmp --exclude=/.tools "$ROOT/" "$HOST:$ROOT/"; }
case $1 in
  ''|-h|--help) sed -n '2,/^set -e/p' "$0" | grep '^#'; exit 1;;
  run)
    shift; mirror; far "cd $R/worlds && PATH=$R/.tools/node/bin:\$PATH PYTHONPATH=$R/.tools/py CHROME_ARGS=--use-angle=gl-egl nice -n 10 node --no-warnings --import ./studio/far.mjs $(printf '%q ' "$@")"; exit;;
  setup)
    far "[ ! -e $R ] || [ -d $R/.tools ]" || { echo "$HOST has a folder $ROOT that is no mirror. Look at it first: a mirror deletes what is not here."; exit 1; }
    far "mkdir -p $R/.tools/node/bin $R/.tools/py $R/tmp"; rsync -a --exclude='*.so' --exclude=__pycache__ "$(python3 -c 'import os, websockets; print(os.path.dirname(websockets.__file__))')" "$HOST:$ROOT/.tools/py/"; rsync -a --delete "$(dirname "$(readlink -f "$(command -v google-chrome)")")/" "$HOST:$ROOT/.tools/chrome/"; rsync -a "$(node -p process.execPath)" "$HOST:$ROOT/.tools/node/bin/node"; mirror
    # A Firefox that a program can lead lies in ~/.cache/ms-playwright. To draw with the graphics card it needs a library of NVIDIA that is not there, so it is unpacked beside it.
    far "cd $R/worlds && PATH=$R/.tools/node/bin:\$PATH node node_modules/playwright-core/cli.js install firefox && cd $R/.tools && { [ -d egl-wayland ] || { apt-get download -qq libnvidia-egl-wayland1 && dpkg-deb -x libnvidia-egl-wayland1_*.deb egl-wayland && rm libnvidia-egl-wayland1_*.deb; }; }"
    # WebKit is what Safari is made of. Four small libraries are missing there, so they are unpacked, too, and put where it looks for them.
    far "cd $R/worlds && { PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 PATH=$R/.tools/node/bin:\$PATH node node_modules/playwright-core/cli.js install webkit; mkdir -p $R/.tools/webkit-libs && cd $R/.tools/webkit-libs && { [ -d usr ] || { apt-get download -qq libevent-2.1-7 libavif13 libgav1-0 libyuv0 && for d in *.deb; do dpkg-deb -x \$d .; done; }; rm -f *.deb; }; for w in ~/.cache/ms-playwright/webkit-*/minibrowser-wpe/sys/lib; do cp -n usr/lib/x86_64-linux-gnu/*.so* \$w/; done; }"; echo "The mirror stands: $HOST:$ROOT"; exit;;
esac
tool=$1 out=$2; shift 2 || { echo "usage: studio/far.sh <tool.mjs> <../tmp/folder> ..."; exit 1; }
[ -f "$tool" ] || { echo "there is no tool '$tool'"; exit 1; }; [[ $out == ../tmp/?* && $out != *..*..* ]] || { echo "The folder for the pictures has to lie below ../tmp, and not be '$out'"; exit 1; }
far "[ -d $R/.tools/chrome ]" || { echo "There is no mirror on $HOST yet. First run: studio/far.sh setup"; exit 1; }
mirror; far "mkdir -p $(printf %q "$W/$out")"; code=0
# gl-egl: without a screen, plain gl draws with the processor there
far "cd $R/worlds && PATH=$R/.tools/node/bin:\$PATH CHROME_ARGS=--use-angle=gl-egl STAY=${STAY:-1500} TIMES=${TIMES:-} nice -n 10 node --no-warnings --import ./studio/far.mjs $(printf '%q ' "$tool" "$out" "$@")" || code=$?
mkdir -p "$out"; rsync -a "$HOST:$W/$out/" "$out/"; exit $code
