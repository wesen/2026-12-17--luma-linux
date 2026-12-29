#!/bin/bash
# Brings the game Ninety-Nine into this folder, so that artists can draw with it and change it. From worlds/:
#   nine/unpack.sh ~/Downloads/worlds-workspace.zip
# nine/game     its source: the library, the page, its checks, and its own papers (NINE.md, SCORE.md, ROUND2.md)
# nine/papers   what the makers of the first night have left for the next ones: ten letters (A.md to J.md), the folklore, the names, and a diary of the whole work
# The paper of the game becomes pure white. It was #f8f8f6 before.
set -e
cd "$(dirname "$0")"; zip=$1
[ -f "$zip" ] || { sed -n 2,7p "$(basename "$0")" | sed 's/^# \?//'; exit 1; }
[ -e game ] && { echo "nine/game is already there. Move it away first, if you want a new one."; exit 1; }
python3 -I - "$zip" <<'PY'
import sys, zipfile
from hashlib import sha256
from pathlib import Path
path = sys.argv[1]
if sha256(Path(path).read_bytes()).hexdigest() != '29489895a0b9585bcc1b345e596b465685578a0c4e78c1c9312dc4921455b960': sys.exit('This is not the worlds-workspace.zip of 25 December 2026.')
root, game, parts = 'worlds-workspace/', 'worlds-workspace/source/ninety-nine/', ('site/lib/', 'site/vendor/', 'site/fonts/', 'site/server.mjs', 'site/nine.html', 'src/nine.html', 'pack-nine.mjs', 'package.json', 'package-lock.json', 'tools/', 'test/', 'checks/', 'licenses/', 'NINE.md', 'SCORE.md', 'ROUND2.md', 'AUTHORS.md')
n = white = 0
with zipfile.ZipFile(path) as z:
    for name in z.namelist():
        to = None
        if name.endswith('/'): continue
        if name.startswith(game) and name.removeprefix(game).startswith(parts): to = Path('game') / name.removeprefix(game)
        elif name.startswith(root + 'notes/handoff/') and not name.endswith('BOOK.md') or name.startswith(root + 'scripts/work/nine/') and name.count('/') == 4 and name.endswith('.md') and Path(name).name not in ('NINE.md', 'SCORE.md', 'ROUND2.md', 'BOOK.md'): to = Path('papers') / Path(name).name
        if to is None: continue
        data = z.read(name)
        if to.suffix in ('.js', '.mjs', '.html') and b'f8f8f6' in data: data = data.replace(b'f8f8f6', b'ffffff'); white += 1
        to.parent.mkdir(parents=True, exist_ok=True); to.write_bytes(data); n += 1
print(f'{n} files. The paper is white now, in {white} of them.')
PY
echo "Try it: node studio/ink.mjs ../tmp/favourites nine/scenes/favourites.js"
