"""Validate the report. With a vault path, install new files or verify identical copies."""
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET
import yaml

doc = next(Path('design-doc').glob('01-*.md'))
_,front,body = doc.read_text().split('---\n',2)
assert yaml.safe_load(front)['Ticket']=='LUMA-003'
assert body.count('$')%2==0 and body.count('~~~')%2==0
assets = re.findall(r'!\[.*?\]\((_assets/[^)]+)\)',body)
assert len(assets)==len(set(assets))==7
assert set(assets)=={p.relative_to(doc.parent).as_posix() for p in doc.parent.glob('_assets/*.svg')}
for asset in assets:
    tree=ET.parse(doc.parent/asset)
    assert tree.getroot().tag=='{http://www.w3.org/2000/svg}svg'
    for node in tree.iter():
        assert node.tag.split('}')[-1] in ['svg','g','title','rect','text','circle','ellipse','path']
        assert not any(k.endswith('href') or k.startswith('on') for k in node.attrib)
print(len(body.split()),'words and',len(assets),'self-contained figures')
if len(sys.argv)==1: sys.exit()
root=Path(sys.argv[1])/'Projects/2026/12/17'
prior=['PROJECT REPORT - LUMA-001 - From USB head pose to stereo pixels on Linux',
       'ARTICLE - Why the cross looks closer at infinity - Stereo alignment and depth on the Luma Ultra']
assert all((root/(name+'.md')).is_file() for name in prior)
header="""---
title: From two retinal images to one virtual target
aliases: [LUMA-003 report, Ocular optics and binocular calibration on the Luma Ultra]
type: project-report
created: 2026-12-17
date: 2026-12-17
project: luma-linux
repo: /home/manuel/code/wesen/2026-12-17--luma-linux
branch: main
tickets: [LUMA-003, LUMA-002, LUMA-001]
tags: [project, viture, vision, optics, stereoscopy, augmented-reality, virtual-reality, threejs]
status: active
---
"""
assert yaml.safe_load(header.split('---')[1])['type']=='project-report'
related='\n## Related project notes\n\n'+''.join('- [['+name+']]\n' for name in prior)
files={root/a:(doc.parent/a).read_bytes() for a in assets}
files[root/'PROJECT REPORT - LUMA-003 - From two retinal images to one virtual target.md']=(header+body+related).encode()
for path,data in files.items():
    if path.exists() and path.read_bytes()!=data: raise ValueError(f'Different file at {path}')
for path,data in files.items():
    if '--write' in sys.argv and not path.exists():
        path.parent.mkdir(exist_ok=True)
        with path.open('xb') as f: f.write(data)
    assert path.read_bytes()==data
print('Verified',len(files),'vault files and both related notes')
