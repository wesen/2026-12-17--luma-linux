"""Index the linked evidence. Optionally refresh public material into ignored raw/."""
from pathlib import Path
import json
import re
import subprocess
import sys

raw = Path('sources/raw')
report = next(Path('design-doc').glob('01-*.md')).read_text()
links = re.findall(r'\[([^\]]+)\]\((https://[^)]+)\)', report)
ids = re.findall(r'https://pubmed.ncbi.nlm.nih.gov/(\d+)/', report)
if '--fetch' in sys.argv:
    raw.mkdir(exist_ok=True)
    query = 'SRC:MED AND ('+' OR '.join('EXT_ID:'+i for i in ids)+')'
    subprocess.run(['curl','-fsSLG','--max-time','60',
        'https://www.ebi.ac.uk/europepmc/webservices/rest/search',
        '--data-urlencode','query='+query,'--data-urlencode','format=json',
        '--data-urlencode','resultType=core','-o',raw/'papers.json'],check=True)
    for x in json.loads((raw/'papers.json').read_text())['resultList']['result']:
        title = ' '.join([x['authorString'],x['pubYear'],x['title']])
        abstract = re.sub('<.*?>',' ',x.get('abstractText',''))
        (raw/(x['id']+'.txt')).write_text(title+'\n'+abstract+'\n')
    for name, fragment in [('nei','nei.nih.gov'),('nhs','nhs.uk'),('spaam','Tuceryan2002')]:
        link = next(url for _,url in links if fragment in url)
        if name=='spaam':
            subprocess.run(['curl','-fsSL',link,'-o',raw/'spaam.pdf'],check=True)
            subprocess.run(['pdftotext',raw/'spaam.pdf',raw/'spaam.txt'],check=True)
        else:
            subprocess.run(['defuddle','parse',link,'--md','-o',raw/(name+'.md')],check=True)

out=['# Evidence index','',
     'Reviewed 2026-12-17. The links below follow the report in reading order. For journal studies indexed by PubMed, the numerical claims use published abstracts retrieved through Europe PMC. The SPAAM source was retrieved as a full PDF. Anatomy references, publisher summaries, manufacturer specifications and NHS guidance have narrower roles. No source supplies an individual calibration for the tested glasses.','',
     'Run `python3 scripts/03-sources.py --fetch` from the ticket to collect the abstracts, SPAAM PDF and public health pages in the ignored raw directory. The index itself needs only the report. The archived model output is in [fit.txt](fit.txt).']
for part in report.split('\n## ')[1:]:
    if 'https://' not in part: continue
    out+=['','## '+part.splitlines()[0],'']
    for label,url in links:
        if ']('+url+')' in part: out.append(f'- [{label}]({url})')
Path('sources/evidence.md').write_text('\n'.join(out)+'\n')
print(len(links),'external references,',len(ids),'PubMed records')
