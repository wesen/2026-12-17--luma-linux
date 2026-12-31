"""Create a vault copy locally and verify metadata, internal references and experiment results."""
from pathlib import Path
import re, sys, yaml
ticket = Path(__file__).resolve().parents[1]
vault = Path(sys.argv[1])
report = next((ticket/'design-doc').glob('02-*.md')).read_text()
body = report[report.index('# How Worlds'):]
body=body.replace('../various/luma-011-valley.png','_assets/luma-011-valley.png')
meta = dict(title='LUMA-011: How Worlds renders a textbook scene for two eyes',
            aliases=['LUMA-011','Worlds and the Luma viewer'],
            tags=['project','webgl','stereoscopy','rendering','performance'],
            status='active',type='project',created='2026-12-27',repo=str(Path.cwd()))
draft = '---\n'+yaml.safe_dump(meta,sort_keys=False)+'---\n\n'+body
assert yaml.safe_load(draft.split('---')[1])==meta
assert draft.count('\n---\n') == 1
assert body.count('```')%2 == 0 and body.count('$$')%2 == 0
for link in re.findall(r'\[\[([^|\]]+)',body):
    assert len(list((vault/'Projects').rglob(link+'.md')))==1, link
for block in (ticket/'various/reproject.txt').read_text().split('}')[:-1]:
    old,corrected,repeat = [float(re.search(key+r': ([\d.]+)',block)[1]) for key in ['old','corrected','repeat']]
    assert f'{old:.3f} | {corrected:.3f} | {repeat:g} | {100*(1-corrected/old):.1f}%' in body
(ticket/'various/vault-note.md').write_text(draft)
print(len(body.split()),'words in the report. Metadata, wiki links and RGB calculations verified.')
