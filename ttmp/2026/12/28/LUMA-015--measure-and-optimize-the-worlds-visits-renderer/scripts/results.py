"""Print upper medians in the order attempted, plus the mean of each pair."""
import json
from pathlib import Path
logs = Path(__file__).resolve().parents[1]/'various'
profiles = ['base','noise','motion','post','reuse','fast']
lines = (logs/'matrix.txt').read_text().splitlines()
rows = [json.loads(line) for line in lines if line.startswith('{')]
for scene in dict.fromkeys(row['id'] for row in rows):
    trials = [r for r in rows if r['id']==scene]
    if len(trials)!=12:
        print(scene, len(trials), 'of 12')
        continue
    assert [r['tune'] for r in trials]==profiles+profiles[::-1]
    print(scene, 'ms / step ms / deferred moving evaluations')
    for p in profiles:
        pair = [r for r in trials if r['tune']==p]
        for r in pair:
            assert len(r['times'])==24 and sorted(r['times'])[12]==r['median']
            assert r['size']==[1920,600] and r['ipd']==.063 and r['glError']==0
            assert r['draws']==(24 if r['tuning']['reuse'] else 48)
        a,b = (r['median'] for r in pair)
        mean = (a+b)/2
        if p=='base':
            lo,hi = sorted([a,b])
            base = mean
        verdict = 'lower' if max(a,b)<lo else 'higher' if min(a,b)>hi else 'overlap'
        print(f"{p:7} {a:.1f}/{b:.1f} avg {mean:.2f} {100*(mean/base-1):+.1f}% {verdict}",
              '/'.join(f"{r['tick']:.1f}" for r in pair), [r['deferred'] for r in pair])
if (logs/'quality.txt').exists():
    for line in (logs/'quality.txt').read_text().splitlines():
        if line.startswith('{'):
            row=json.loads(line)
            print(row['id'],row['quality'])
