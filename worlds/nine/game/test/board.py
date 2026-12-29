# python3 test/board.py out.jpg columns width name,name…   pictures of playgrounds side by side, packed by column
import sys
from PIL import Image
out,cols,w,names=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4].split(',')
ims=[]
for n in names:
    im=Image.open(f'shots/play-{n}.png').convert('RGB'); ims.append(im.resize((w,int(im.height*w/im.width)),Image.LANCZOS))
H=[0]*cols; at=[]
for im in ims:
    c=H.index(min(H)); at.append((c*(w+8),H[c])); H[c]+=im.height+8
sheet=Image.new('RGB',(cols*(w+8),max(H)),'#888')
for im,p in zip(ims,at): sheet.paste(im,p)
sheet.save(out,quality=86)
