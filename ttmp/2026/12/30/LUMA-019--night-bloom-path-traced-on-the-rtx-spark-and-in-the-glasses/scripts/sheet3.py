# sheet3.py OUT COLUMNS WIDTH name[:k] …: the k-th picture of each look (last if none), left eye, with its name
import sys,glob
sys.path.insert(0,'/tmp/claude-1000/s/742251361650/scratchpad/rep'); from sheets import F
from PIL import Image,ImageDraw
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); names=sys.argv[4:]; h=w*5//8; W=Image.new('RGB',(cols*w,-(-len(names)//cols)*h))
for i,n in enumerate(names):
    k=-1
    if ':' in n: n,k=n.split(':'); k=int(k)
    fs=sorted(glob.glob(f'/tmp/claude-1000/s/742251361650/scratchpad/live/{n}/out/*.ppm'))
    if not fs: print('no picture of',n); continue
    im=Image.open(fs[k]).convert('RGB').crop((0,0,1920,1200)).resize((w,h),Image.LANCZOS); W.paste(im,(i%cols*w,i//cols*h)); d=ImageDraw.Draw(W); d.rectangle((i%cols*w+6,i//cols*h+6,i%cols*w+20+15*len(n),i//cols*h+42),fill=(10,8,16)); d.text((i%cols*w+12,i//cols*h+8),n,font=F,fill=(255,255,255))
W.save(out)
