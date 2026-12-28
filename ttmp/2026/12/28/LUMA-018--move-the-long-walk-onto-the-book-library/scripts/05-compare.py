"""Compare two folders of pictures. usage: 05-compare.py A B"""
import sys
from pathlib import Path
from PIL import Image, ImageChops
for f in sorted(Path(sys.argv[1]).glob('*.jpg')):
    a, b = (Image.open(p).convert('RGB') for p in (f, Path(sys.argv[2])/f.name))
    print(f.name, 'largest difference in any channel, of 255:', max(hi for _, hi in ImageChops.difference(a, b).getextrema()))
