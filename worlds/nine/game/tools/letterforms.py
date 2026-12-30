# The letters that stand on things in the valley, as outlines for site/lib/letterforms.js.
# They are cut from a heavy serif face that anybody may change (Noto Serif CJK JP Black, SIL Open Font License 1.1, licenses/NotoSerif.txt), like those of the title (cutletters.py), but with far fewer corners: everything here is made of triangles.
#   python3 tools/letterforms.py > site/lib/letterforms.js        needs fontTools and the face on this computer
import math, random, sys
from fontTools.ttLib import TTCollection
from fontTools.pens.recordingPen import DecomposingRecordingPen

FROM = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Black.ttc'
CAPITALS, MORE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '0123456789.,:;!?’-&()/+'
# Only words that have been looked up: the stations and the halt, lost property, timetable, waiting room, terminus, station, telephone, "mind the fire", thing.
SIGNS = ''.join(sorted(set('一二三四五六七八九十百' '忘れ物' '時刻表' '待合室' '終点' '駅' '電話' '火の用心' '夜')))
face = TTCollection(FROM).fonts[0]; cmap, glyphs = face.getBestCmap(), face.getGlyphSet()

def rings_of(name, fine):
    pen = DecomposingRecordingPen(glyphs); glyphs[name].draw(pen); out, ring = [], []
    for op, a in pen.value:
        if op == 'moveTo': ring = [a[0]]
        elif op == 'lineTo': ring.append(a[0])
        elif op == 'curveTo':
            p = [ring[-1], *a]; n = max(2, round(sum(math.dist(p[i], p[i + 1]) for i in range(3)) / 24))
            for i in range(1, n + 1):
                t = i / n; k = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3; ring.append((sum(k[j] * p[j][0] for j in range(4)), sum(k[j] * p[j][1] for j in range(4))))
        elif op in ('closePath', 'endPath'):
            if len(ring) > 2 and math.dist(ring[0], ring[-1]) < 1: ring.pop()
            if len(ring) > 2: out.append(thinned(ring, fine))
            ring = []
    return [r for r in out if len(r) > 2]

# Every point goes that lies less than fine beside the line between its neighbors.
def thinned(ring, fine):
    far = max(range(len(ring)), key=lambda i: math.dist(ring[0], ring[i]))
    def part(p):
        (x0, y0), (x1, y1) = p[0], p[-1]; l = math.dist(p[0], p[-1]) or 1e-9; best, at = 0, None
        for i in range(1, len(p) - 1):
            d = abs((x1 - x0) * (p[i][1] - y0) - (y1 - y0) * (p[i][0] - x0)) / l
            if d > best: best, at = d, i
        return [p[0], p[-1]] if best <= fine else part(p[:at + 1])[:-1] + part(p[at:])
    return part(ring[:far + 1])[:-1] + part(ring[far:] + [ring[0]])[:-1]

# A knife that is not quite steady: every corner a little beside its place, in units of a two hundredth of the height of a letter.
def cut(char, seed, narrow, rough, fine):
    rng = random.Random(f'{char} {seed}'); lean = rng.uniform(-.02, .02); rings = [[(x * narrow + y * lean + rng.uniform(-rough, rough), y + rng.uniform(-rough, rough)) for x, y in r] for r in rings_of(cmap[ord(char)], fine)]
    low = min(p[0] for r in rings for p in r); high = max(p[0] for r in rings for p in r); return round((high - low) / 5), [[(round((x - low) / 5), round(y / 5)) for x, y in r] for r in rings]

def text(rings): return ' '.join(','.join(f'{x},{y}' for x, y in r) for r in rings)
rows = []
for c in CAPITALS:
    for seed in ('one', 'two'): w, r = cut(c, seed, .62, 5, 9); rows.append((c if seed == 'one' else c.lower(), w, text(r)))
for c in MORE: w, r = cut(c, 'one', .66, 4, 9); rows.append((c, w, text(r)))
for c in SIGNS: w, r = cut(c, 'sign', 1, 4, 10); rows.append((c, w, text(r)))
print("""// The outlines of the letters that stand on things (lettering.js). Made by tools/letterforms.py from Noto Serif CJK JP Black, (c) 2017-2023 Adobe, SIL Open Font License 1.1 (licenses/NotoSerif.txt).
// One line per letter: the letter, how wide it is, and its rings as x,y,x,y … in two hundredths of its height. Small letters are the capitals, cut a second time, so that the same letter twice in a word is not twice the same.
export const FORMS = `""" + '\n'.join(f'{c}|{w}|{t}' for c, w, t in rows) + '`')
print(f'{len(rows)} letters, {sum(t.count(",") + t.count(" ") + 1 for _, _, t in rows) // 2} corners', file=sys.stderr)
