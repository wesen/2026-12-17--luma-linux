#!/bin/sh
# One-time setup for hand finding: Google's MediaPipe in its own Python
# environment (about 600 MB) and its hand model (8 MB). Everything then runs on
# this computer. To remove it, delete .venv and models.
set -eu
cd "$(dirname "$0")"
test -x .venv/bin/python || python3 -m venv .venv
.venv/bin/pip install --quiet --disable-pip-version-check mediapipe==1.5.0
model=models/hand_landmarker.task
sum=fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1
check() { echo "$sum  $model" | sha256sum --check --status; }
mkdir -p models
if ! check 2>/dev/null; then
    curl -fsSL -o "$model" https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
    check || { echo 'The downloaded model is not the expected one.' >&2; rm "$model"; exit 1; }
fi
echo 'Hand finding is ready.'
