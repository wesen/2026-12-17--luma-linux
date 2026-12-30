#!/usr/bin/env python3
"""Draws what studio/hear-nine.mjs has recorded, and measures it.   python3 studio/heard.py <folder> [picture.png]
Above: how loud it is over time (0 is as loud as a loudspeaker can be, a quiet room at home is about -50). Below: which tones, from 60 hertz at the bottom to 11,000 at the top.
For every place it says: loud (the middle), quiet (the tenth quietest moment), peak, how many samples would be cut off, and how bright the sound is in the middle, in hertz."""
import json, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont

folder = sys.argv[1]; about = json.load(open(f'{folder}/places.json')); rate, full = about['rate'], about['full']
with wave.open(f'{folder}/sound.wav') as w: s = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / full
db = lambda v: 20 * np.log10(np.maximum(v, 1e-6)); hop = int(rate / 20); n = len(s) // hop; loud = db(np.sqrt((s[:n * hop].reshape(n, hop) ** 2).mean(1)))
size = 2048; window = np.hanning(size); wide = max(1200, min(2400, int(12 * n / 20))); at = np.linspace(0, len(s) - size - 1, wide).astype(int); bins = np.geomspace(60, 11000, 420)
spec = np.stack([np.abs(np.fft.rfft(s[a:a + size] * window)) for a in at], 1) / (size / 4); f = np.fft.rfftfreq(size, 1 / rate); rows = np.clip(np.searchsorted(f, bins), 1, len(f) - 1); tones = np.clip((db(spec[rows]) + 95) / 75, 0, 1)[::-1]
high = 200; img = Image.new('L', (wide, 40 + high + 20 + 420), 255); img.paste(Image.fromarray((255 * (1 - tones)).astype(np.uint8)), (0, 60 + high)); d = ImageDraw.Draw(img); font = ImageFont.load_default(15)
y = lambda v: 40 + high * float(np.clip(-v, 0, 80)) / 80; curve = [(wide * i / n, y(v)) for i, v in enumerate(loud)]; d.line(curve, fill=0, width=1)
for v in (0, -20, -40, -60): d.line([(0, y(v)), (wide, y(v))], fill=205); d.text((2, y(v) + 1), str(v), fill=120, font=font)
print(f"{'place':22}{'loud':>7}{'quiet':>7}{'peak':>7}{'cut off':>9}{'bright':>8}"); places = about['places']
for a, b in zip(places, places[1:]):
    p = s[int(a['from'] * rate):int(b['from'] * rate)]; q = loud[int(a['from'] * 20):int(b['from'] * 20)]; x = wide * a['from'] * rate / len(s); d.line([(x, 0), (x, img.height)], fill=90); d.text((x + 4, 4 + 16 * (places.index(a) % 2)), a['name'], fill=0, font=font)
    if len(p) < rate or not len(q): continue
    e = np.abs(np.fft.rfft(p)) ** 2; g = np.fft.rfftfreq(len(p), 1 / rate); half = g[np.searchsorted(np.cumsum(e), e.sum() / 2)]
    print(f"{a['name'][:21]:22}{np.median(q):7.0f}{np.percentile(q, 10):7.0f}{db(np.abs(p).max()):7.1f}{int((np.abs(p) >= 1).sum()):9d}{half:8.0f}")
img.save(sys.argv[2] if len(sys.argv) > 2 else f'{folder}/heard.png')
