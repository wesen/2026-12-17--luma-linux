"""Materialize the pinned December archive. Keep editable code and bridge assets separate.

python3 collection/import.py ~/Downloads/worlds-workspace.zip     everything
python3 collection/import.py --nine                               only Ninety-Nine, as it stands in nine/game (docs/handoff-ninety-nine.md). Takes a second. Then load the page again
"""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import json
import shutil
import sys

only_nine = sys.argv[1] == '--nine'
zip_path = Path(sys.argv[1])
if not only_nine and sha256(zip_path.read_bytes()).hexdigest() != '29489895a0b9585bcc1b345e596b465685578a0c4e78c1c9312dc4921455b960':
    raise SystemExit("Expected worlds-workspace.zip from Dec 25, 2026")

root = Path(__file__).resolve().parents[1]
base = root/'web/build/visits'
chapters = {
    28: ['valley28-4', 'game28-1', 'game28-2', 'chair28-1'],
    24: ['brook24-1'], 25: ['first25-1'], 26: ['storey26-1'],
    6: ['garden-3'], 23: ['garden23-1'], 14: ['basin-4'], 2: ['valley'],
}
scenes = [scene for group in chapters.values() for scene in group]

def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)

def change(data, before, after):
    if data.count(before.encode()) != 1:
        raise ValueError(f"Expected one occurrence of {before}")
    return data.replace(before.encode(), after.encode())

def browser_input(path, data):
    # Both the standalone titles and the visit modules already support dragging.
    if path.endswith('/lib/theater.js'):
        lock, = [line for line in data.splitlines(keepends=True) if b'this.canvas.requestPointerLock()' in line]
        data = data.replace(lock, b'')
    if path in ('ready/ninety-nine/index.html', 'ninety-nine/lib/ninelook.js'):
        data = data.replace(b'{cursor:none}', b'{}').replace(b';cursor:none}', b'}')
    return data

def stage(data):
    # Render the finished print directly to the selected eye. Warmup still uses the native path.
    data, rest = data.split(b"\n  hand(canvas, wide, high) {",1)
    # Use the fork's roll-aware water camera. Keep native shadow scheduling
    # on the first eye so both eyes sample the same light and exposure.
    local = (root/'lib/stage.js').read_text()
    start = local.index('  mirrored(c, m, y) {')
    mirror = local[start:local.index('\n  }',start)+4]
    data = change(data, '  castShadow() {', mirror+'\n  castShadow() {')
    data = b'const TURNED = new T.Matrix4().makeScale(1, -1, 1)\n'+data
    if b'this.castLamp()' in data:
        data = change(data, "if (this.dark) { lap('sun'); this.castLamp()", "if (this.dark && !this.metered) { lap('sun'); this.castLamp()")
    data = b"import { tuning, numbers, tableNoise, rests } from '../../../options.js'\n" + data
    for before, after in [
        ('const NOISE = `', 'const proceduralNoise = `'),
        ('const SHARED = `', '''const NOISE = tuning.noise ? tableNoise(proceduralNoise) : proceduralNoise
const SHARED = `'''),
        ('const U = this.U = {', '''this.tuning = tuning
    const U = this.U = {
      ...(tuning.noise && { numbers: uni(numbers()) }),'''),
        ('const moved = new Set(this.fresh ? this.acting : this.acting.filter(n => !n.still))',
         '''this.steps = (this.steps ?? 0) + 1
    const throttle = tuning.motion && !this.fresh
    const moved = new Set(this.fresh ? this.acting : this.acting.filter(n => !n.still && !(throttle && rests(this, n))))'''),
        ('for (const node of this.moving) {', '''for (const node of this.moving) {
      if (throttle && rests(this, node)) continue'''),
        ('[1, 2.2].map(k => k * Math.max(1, spread))',
         '(tuning.post ? [2.2] : [1, 2.2]).map(k => k * Math.max(1, spread))'),
        ('''m.copy(c); m.position.y = 2 * y - c.position.y
      m.up.set(0, 1, 0); const look = this.seen?.look ?? this.settings.look; m.lookAt(look[0], 2 * y - look[1], look[2]); m.updateMatrixWorld()''', 'this.mirrored(c, m, y)'),
        ("(this.frame = (this.frame ?? 0) + 1) % 4 === 0) { lap('sun')", "(!this.metered && (this.frame = (this.frame ?? 0) + 1) % 4 === 0)) { lap('sun')"),
        ("this.sift(this.held ?? this.other() ?? this.camera, 'eye')", "this.sift(this.held_ ? this.both : this.held ?? this.other() ?? this.camera, 'eye')"),
        ('if (gl.domElement.width !== w || gl.domElement.height !== h)', 'if (!this.paper && (gl.domElement.width !== w || gl.domElement.height !== h))'),
        ('if (gl.domElement.width < wide || gl.domElement.height < high)', 'if (!this.paper && (gl.domElement.width < wide || gl.domElement.height < high))'),
        ('gl.setViewport(0, 0, wide, high)', 'if (!this.paper) gl.setViewport(0, 0, wide, high)'),
        (', null, { colors: B.print.texture, shapes, hints, meter:', ', this.paper ?? null, { colors: B.print.texture, shapes, hints, meter:'),
        ('if (meter) pass(this.passes.meter', 'if (meter && !this.metered) pass(this.passes.meter'),
        ('this.hand(canvas, wide, high)', 'if (!this.paper) this.hand(canvas, wide, high)'),
    ]:
        data = change(data,before,after)
    return data + b"\n  hand(canvas, wide, high) {" + rest

def visit(product, files):
    """Write the library of one game, changed for two eyes. files: pairs of a path below site/ and its bytes."""
    for path, data in files:
        if path == 'lib/stage.js': data = stage(data)
        if path == 'lib/wander.js':
            data = change(data,'new Stage(shown.where)', 'new this.Stage(shown.where)')
        if path.endswith('.js') and path != 'vendor/ctk.min.js':
            data = data.replace(b"../vendor/three.module.min.js",b"../../vendor/three.module.min.js")
        write(base/product/path,browser_input(product+'/'+path, data))

# Somebody works on Ninety-Nine in nine/game. Then the glasses show that version, and not the one of the archive.
own = root/'nine/game/site'
def own_files():
    for file in [*sorted((own/'lib').rglob('*')), own/'vendor/ctk.min.js']:
        if file.is_file(): yield file.relative_to(own).as_posix(), file.read_bytes()
if only_nine:
    if not (own/'lib').is_dir(): raise SystemExit('There is no nine/game yet. nine/unpack.sh brings it.')
    shutil.rmtree(base/'ninety-nine/lib', ignore_errors=True)
    visit('ninety-nine', own_files())
    print('Ninety-Nine is ready for the glasses, from', own.parent)
    raise SystemExit

with ZipFile(zip_path) as archive:
    for info in archive.infolist():
        if info.is_dir(): continue
        path = info.filename.removeprefix('worlds-workspace/')
        if path.startswith('ready/'):
            write(root/'collection'/path, browser_input(path, archive.read(info)))
    # The book uses worlds/lib, which build.mjs copies. Earlier versions of this program left a copy here.
    for old in [base/'book', root/'collection/ready/walk/build/visits/book']:
        for part in ['lib','vendor']: shutil.rmtree(old/part, ignore_errors=True)
    for product in ['understorey','ninety-nine']:
        site = 'worlds-workspace/source/'+product+'/site/'
        if product == 'ninety-nine' and (own/'lib').is_dir(): visit(product, own_files()); continue
        visit(product, [(i.filename.removeprefix(site), archive.read(i)) for i in archive.infolist() if not i.is_dir() and i.filename.startswith((site+'lib/', site+'vendor/ctk.min.js'))])
    for name in scenes:
        write(base/'book/scenes'/(name+'.js'),archive.read('worlds-workspace/source/book/src/demos/'+name+'.js'))
# Add links alongside the authored examples, without changing the editor or its bindings.
book = root/'collection/ready/book/index.html'
html = book.read_bytes()
for chapter, group in chapters.items():
    tag = f'<article class="chapter" data-page="chapter-{chapter}" id="chapter-{chapter}">'
    links = ' · '.join(f'<a href="../walk/visit.html?scene={scene}&amp;mouse=1">{scene}</a>' for scene in group)
    html = change(html, tag, tag + f'<p>Walk in Luma with a mouse · {links}</p>')
write(book, html)
write(base/'book/chapters.json',json.dumps({s:c for c,group in chapters.items() for s in group}).encode())
print('Installed the reader, two games and stereo sources in',root)
write(root/'collection/ready/index.html', (root/'collection/index.html').read_bytes().replace(b'SCENES',json.dumps(scenes).encode()))
