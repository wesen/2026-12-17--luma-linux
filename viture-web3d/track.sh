#!/bin/sh
set -eu
cd "$(dirname "$0")"
# The vendor library loads VIO and its OpenCV dependencies at runtime.
export LD_LIBRARY_PATH="$PWD/sdk/x86_64"
exec python3 -u bridge/viture_bridge.py --sdk sdk/x86_64 -v "$@"
