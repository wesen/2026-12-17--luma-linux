# python3 test/sheet.py out.jpg columns width name,name…   posters side by side
import sys
from PIL import Image
out,cols,w,names=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4].split(',')
ims=[]
for n in names:
    im=Image.open(f'site/posters/{n}.webp').convert('RGB'); ims.append(im.resize((w,int(im.height*w/im.width)),Image.LANCZOS))
h=max(i.height for i in ims); rows=(len(ims)+cols-1)//cols
sheet=Image.new('RGB',(cols*(w+8)-8,rows*(h+8)-8),'#888')
for k,im in enumerate(ims): sheet.paste(im,(k%cols*(w+8),k//cols*(h+8)))
sheet.save(out,quality=86)
