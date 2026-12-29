# Many small pictures on one sheet, so that the page needs one file and not fifty. A version of the page may have no more than 512 files.
# python3 tools/stamps.py      site/posters/kit/*.webp and wilds/*.webp → site/posters/kit.webp, wilds.webp and site/lib/stamps.js
import glob, os
from PIL import Image
sheets = {}
for name in ('kit', 'wilds'):
    files = sorted(glob.glob(f'site/posters/{name}/*.webp')); side = Image.open(files[0]).size[0]; wide = 5 if len(files) <= 20 else 8; high = -(-len(files) // wide)
    sheet = Image.new('RGB', (wide * side, high * side), '#fffdf4')
    for i, f in enumerate(files): sheet.paste(Image.open(f).convert('RGB'), (i % wide * side, i // wide * side))
    sheet.save(f'site/posters/{name}.webp', quality=84, method=6); sheets[name] = (wide, high, [os.path.basename(f)[:-5] for f in files]); print(name, len(files), 'pictures', sheet.size, os.path.getsize(f'site/posters/{name}.webp') >> 10, 'KB')
rows = ',\n'.join(f"  {k}: [{w}, {h}, '{' '.join(n)}']" for k, (w, h, n) in sheets.items())
open('site/lib/stamps.js', 'w').write(f'''// The small pictures on the shelf and in the field guide. Many of them lie on one sheet. This file is written by tools/stamps.py.
const SHEETS = {{
{rows},
}}
// One of them, as an element that can be made as large as one likes: stamp('kit', 'arch').
export function stamp(sheet, name) {{
  const [wide, high, names] = SHEETS[sheet], i = names.split(' ').indexOf(name), e = document.createElement('i'); e.className = 'stamp'; e.setAttribute('aria-hidden', 'true')
  if (i >= 0) e.style.background = `url(posters/${{sheet}}.webp) ${{100 * (i % wide) / (wide - 1)}}% ${{100 * Math.floor(i / wide) / (high - 1)}}% / ${{100 * wide}}% ${{100 * high}}%`; return e
}}
// The same for a drawing: inked('kit', () => flat.draw()) loads the sheet, and then ink(g, 'arch', x, y, w, h) puts one of them there. Before it has come, nothing is drawn.
export function inked(sheet, then) {{
  const [wide, , names] = SHEETS[sheet], list = names.split(' '), all = new Image(); all.onload = then; all.src = `posters/${{sheet}}.webp`
  return (g, name, x, y, w, h) => {{ const i = list.indexOf(name), side = all.naturalWidth / wide; if (i < 0 || !all.complete || !side) return; g.drawImage(all, i % wide * side, Math.floor(i / wide) * side, side, side, x, y, w, h) }}
}}
''')
