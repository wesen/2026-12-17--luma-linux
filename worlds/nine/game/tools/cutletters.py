# The letters of Ninety-Nine. They are cut from a heavy serif face that anybody may change (Noto Serif CJK JP Black, SIL Open Font License 1.1, licenses/NotoSerif.txt): made narrow, with thorns at their corners and an edge like wood that somebody has cut with a knife.
# Capitals stand on the small letters as well, cut a second time and a little otherwise. So the same letter twice in a word is not twice the same (cut() in ninelook.js).
#   python3 tools/cutletters.py OUT.ttf        needs fontTools and the face on this computer. tools/woff2.mjs packs it.
import math, os, random, re, sys
from fontTools.ttLib import TTCollection
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen

FROM = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Black.ttc'
MORE = "0123456789.,:;!?'’-–&()“”/"
# The Japanese signs that the page needs: the number of a night, the stations, the hours, the old names in the register, and the words of drawn sounds. They are taken from the files in which they stand, so nobody has to keep a list.
def signs():
    found = set('第夜〇一二三四五六七八九十百終点駅')
    for f in ('register', 'nights', 'signage', 'drawnwords', 'underwords', 'finds', 'secrets', 'gifts'):
        path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site', 'lib', f + '.js')
        if os.path.exists(path): found |= set(re.findall('[\u3040-\u30ff\u4e00-\u9fff]', open(path, encoding='utf-8').read()))
    return ''.join(sorted(found))
SIGNS = signs()
face = TTCollection(FROM).fonts[0]; cmap, glyphs, UPM = face.getBestCmap(), face.getGlyphSet(), 1000

def flat(name, step=16):
    pen = DecomposingRecordingPen(glyphs); glyphs[name].draw(pen); out, ring = [], []
    def line(a, b):
        n = max(1, round(math.dist(a, b) / step)); ring.extend([(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)])
    for op, args in pen.value:
        if op == 'moveTo': ring = [args[0]]
        elif op == 'lineTo': line(ring[-1], args[0])
        elif op == 'curveTo':
            p = [ring[-1], *args]; n = max(3, round(sum(math.dist(p[i], p[i + 1]) for i in range(3)) / step))
            for i in range(1, n + 1):
                t = i / n; k = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3; ring.append((sum(k[j] * p[j][0] for j in range(4)), sum(k[j] * p[j][1] for j in range(4))))
        elif op in ('closePath', 'endPath'):
            if ring and math.dist(ring[0], ring[-1]) > 1: line(ring[-1], ring[0])
            if len(ring) > 3: out.append(ring[:-1] if math.dist(ring[0], ring[-1]) <= 1 else ring)
            ring = []
    return out

# A hand that is not steady: a slow swing and a quick one along the edge.
def swing(rng, n):
    a = [rng.uniform(-1, 1) for _ in range(9)]; f = [rng.uniform(.6, 1.4) * k for k in (3, 5, 9)]
    return lambda s: sum(a[i] * math.sin(6.2832 * (f[i % 3] * s + a[i + 3])) for i in range(3)) / 1.6

def cut(name, seed, narrow, thorn, rough, nicks, step=16):
    rng = random.Random(f'{name} {seed}'); lean = rng.uniform(-.018, .018); rings = []
    for ring in flat(name, step):
        ring = [(x * narrow + y * lean, y) for x, y in ring]; n = len(ring); area = sum(ring[i][0] * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * ring[i][1] for i in range(n)); side = 1 if area > 0 else -1; slow, out = swing(rng, n), []
        long = sum(math.dist(ring[i], ring[(i + 1) % n]) for i in range(n)); at = 0; cuts = {rng.randrange(n): rng.uniform(.5, 1) for _ in range(int(nicks * long / 1000 + rng.random()))}
        for i, (x, y) in enumerate(ring):
            a, b = ring[i - 1], ring[(i + 1) % n]; at += math.dist(a, (x, y)); tx, ty = b[0] - a[0], b[1] - a[1]; l = math.hypot(tx, ty) or 1; nx, ny = side * ty / l, -side * tx / l
            u, v = (x - a[0], y - a[1]), (b[0] - x, b[1] - y); turn = math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) * side
            push = rough * (.75 * slow(at / 1000) + rng.uniform(-.55, .55))
            if turn > .7: push = thorn * rng.uniform(.35, 1)          # a corner that points outwards gets a thorn
            elif turn < -.7: push = -.25 * thorn * rng.uniform(0, 1)
            elif i in cuts: push = -1.5 * thorn * cuts[i]             # the knife has slipped
            out.append((x + nx * push, y + ny * push))
        rings.append(out)
    return rings, face['hmtx'][name][0] * narrow

def glyph(rings):
    pen = TTGlyphPen(None)
    for ring in rings:
        pts = []
        for p in ring:
            q = (round(p[0]), round(p[1]))
            if not pts or q != pts[-1]: pts.append(q)
        if len(pts) > 2 and pts[0] == pts[-1]: pts.pop()
        if len(pts) < 3: continue
        pen.moveTo(pts[0]); [pen.lineTo(q) for q in pts[1:]]; pen.closePath()
    return pen.glyph()
if __name__ == '__main__':
    made, widths, table = {'.notdef': glyph([[(60, 0), (60, 700), (400, 700), (400, 0)]]), 'space': TTGlyphPen(None).glyph()}, {'.notdef': (460, 60), 'space': (190, 0)}, {32: 'space', 160: 'space'}
    def put(code, char, seed, narrow, thorn, rough, nicks, step=16):
        rings, wide = cut(cmap[ord(char)], seed, narrow, thorn, rough, nicks, step); name = f'u{code:04X}'; low = min((p[0] for r in rings for p in r), default=0); high = max((p[0] for r in rings for p in r), default=0); left = 20 - low if seed != 'sign' else 0
        made[name] = glyph([[(x + left, y) for x, y in r] for r in rings]); widths[name] = (round(high - low + 40) if seed != 'sign' else 1000, 20 if seed != 'sign' else round(low)); table[code] = name
    for c in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ': put(ord(c), c, 'one', .60, 24, 5.5, 1.1); put(ord(c.lower()), c, 'two', .60, 24, 5.5, 1.1)
    for c in MORE: put(ord(c), c, 'one', .62, 14, 4.5, .4)
    for c in SIGNS: put(ord(c), c, 'sign', 1, 9, 4.5, .4, 30)
    order = list(made); f = FontBuilder(UPM, isTTF=True); f.setupGlyphOrder(order); f.setupCharacterMap(table); f.setupGlyf(made); f.setupHorizontalMetrics(widths); f.setupHorizontalHeader(ascent=880, descent=-120)
    f.setupNameTable({'familyName': 'Ninety Cut', 'styleName': 'Regular', 'copyright': 'Cut from Noto Serif CJK JP Black, (c) 2017-2023 Adobe. SIL Open Font License 1.1.', 'licenseDescription': 'SIL Open Font License, Version 1.1', 'licenseInfoURL': 'https://openfontlicense.org'}); f.setupOS2(sTypoAscender=880, sTypoDescender=-120, usWinAscent=1000, usWinDescent=300, sCapHeight=733); f.setupPost(keepGlyphNames=False); f.save(sys.argv[1]); print(len(order), 'letters')
