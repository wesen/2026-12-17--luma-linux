"""LUMA-018 probe. Builds a copy of worlds/ whose lib/ is the book's library plus the walk's renderer changes.
usage: python3 -I 01-merge.py REPO ZIP OUTDIR     (OUTDIR must not exist; nothing in REPO is written)"""
import re, subprocess, sys, zipfile, shutil, io, tarfile
from pathlib import Path
repo, archive, out = Path(sys.argv[1]).resolve(), Path(sys.argv[2]), Path(sys.argv[3]).resolve()
BASE = 'b84a28a'
out.mkdir(parents=True)
work = out/'work'; worlds = out/'worlds'; (work/'base').mkdir(parents=True); worlds.mkdir()
tar = subprocess.run(['git','archive',BASE,'worlds/lib'],cwd=repo,stdout=subprocess.PIPE,check=True).stdout
tarfile.open(fileobj=io.BytesIO(tar)).extractall(work/'base',filter='data')
base = work/'base/worlds/lib'; lib = worlds/'lib'
prefix = 'worlds-workspace/source/book/site/lib/'
with zipfile.ZipFile(archive) as z:
    for i in z.infolist():
        if i.is_dir() or not i.filename.startswith(prefix): continue
        to = (lib/i.filename.removeprefix(prefix)).resolve(); assert to.is_relative_to(lib)
        to.parent.mkdir(parents=True,exist_ok=True); to.write_bytes(z.read(i))
for d in ['luma','vendor','test','scenes']: shutil.copytree(repo/'worlds'/d, worlds/d)
(worlds/'node_modules').symlink_to(repo/'worlds/node_modules'); shutil.copy(repo/'worlds/package.json', worlds)
def merge(name):
    r = subprocess.run(['git','merge-file','-p','--diff3',str(repo/'worlds/lib'/name),str(base/name),str(lib/name)],stdout=subprocess.PIPE)
    return r.returncode, r.stdout.decode()
def one(text, a, b):
    assert text.count(a) == 1, (text.count(a), a[:90]); return text.replace(a, b)
n, press = merge('press.js'); assert n == 0; (lib/'press.js').write_text(press)
n, text = merge('stage.js'); print('press.js conflicts 0, stage.js conflicts', n); assert n == 9
C = re.compile(r'<<<<<<< [^\n]*\n(.*?)\|\|\|\|\|\|\| [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n', re.S)
k = 0
def settle(m):
    global k; k += 1; walk, _, book = m.groups(); wl, bl = walk.splitlines(True), book.splitlines(True)
    if k == 1: return one(walk, 'usual[16];', 'usual[16],widen;')                       # surface uniforms: both
    if k == 2: return bl[0] + walk                                                      # the book's wider far strokes, the walk's cheaper ones
    if k == 3: return walk + book                                                       # both statics
    if k == 4: return one(book, 'planet: uni(new T.Vector4()),', 'steps: uni(Array.from({ length: 24 }, () => new T.Vector3())), tread: uni(0), planet: uni(new T.Vector4()),')
    if k == 5: return one(walk, 'landSize: uni(40),', 'landSize: uni(40), landAt: uni(new T.Vector2()),')
    if k == 6: return walk.rstrip('\n') + '\n    for (const g of [this.charted, this.planted, this.poured]) if (g?.sun.children.length) gl.render(g.sun, c)\n'
    if k == 7: return wl[0] + bl[1] + bl[2] + wl[1]
    if k == 8: return bl[0] + wl[1]
    if k == 9: return bl[0] + wl[1] + bl[2]
text = C.sub(settle, text); assert k == 9 and '<<<<<<<' not in text
# The right eye's sieve pass is called 'gaps' (luma/eyes.js). The book's plant and cast groups only know eye, mirror and sun.
eye = "name === 'gaps' ? 'eye' : name"
for a, b in [("this.camera : camera, name, this.high)", f"this.camera : camera, {eye}, this.high)"), ("this.poured.leave(mesh, name)", f"this.poured.leave(mesh, {eye})"), ("this.poured.sift(shape, mesh, name,", f"this.poured.sift(shape, mesh, {eye},")]: text = one(text, a, b)
(lib/'stage.js').write_text(text)
for d in ['reverie/luma','viture-web3d/web']: shutil.copytree(repo/d, out/d)                 # siblings that luma/ imports, for the bundle and the unit tests
for f in ['build.mjs','tsconfig.json']: shutil.copy(repo/'worlds'/f, worlds)
shutil.copytree(repo/'worlds/licenses', worlds/'licenses'); shutil.copy(repo/'LICENSE', out)
(worlds/'web').mkdir(); [shutil.copy(p, worlds/'web') for p in [*(repo/'worlds/web').glob('*.html'), repo/'worlds/web/cover.jpg']]; print('wrote', worlds)
