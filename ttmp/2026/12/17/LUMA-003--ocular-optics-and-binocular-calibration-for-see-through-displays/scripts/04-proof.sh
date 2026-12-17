#!/bin/sh
# Run from the ticket directory. Proofs stay out of the published assets.
set -eu
mkdir -p sources/raw
for f in design-doc/_assets/luma-003-*.svg; do
    rsvg-convert -w 480 "$f" -o "sources/raw/$(basename "$f").png"
done
montage sources/raw/luma-003-*.svg.png -tile 2x -geometry +2+2 sources/raw/proof.png
