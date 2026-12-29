# python3 test/diff.py before after sheet.png   How much do the pictures of two folders differ? The sheet shows before, after, and the difference times 8.
import sys, os
from PIL import Image, ImageChops
import numpy as np
a, b, out = sys.argv[1:4]; rows = []
for f in sorted(os.listdir(a)):
    if not f.endswith('.png') or not os.path.exists(f'{b}/{f}'): continue
    x, y = [Image.open(f'{d}/{f}').convert('RGB') for d in (a, b)]
    if x.size != y.size: print(f, 'has another size'); continue
    d = np.abs(np.asarray(x, int) - np.asarray(y, int)); lum = lambda q: np.asarray(q.convert('L'), float).mean()
    print(f'{f:34s} mean {d.mean():6.3f}  largest {d.max():3d}  pixels off by more than 8: {100 * (d.max(axis=2) > 8).mean():6.2f}%   gray {lum(x):.1f} -> {lum(y):.1f}')
    rows.append([x, y, Image.fromarray(np.clip(d * 8, 0, 255).astype('uint8'))])
if rows and out != '-':
    w, h = rows[0][0].size; s = Image.new('RGB', (3 * w, h * len(rows)))
    for j, r in enumerate(rows):
        for i, im in enumerate(r): s.paste(im.resize((w, h)), (i * w, j * h))
    s.save(out)
