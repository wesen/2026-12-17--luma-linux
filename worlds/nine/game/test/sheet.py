import sys
from PIL import Image,ImageDraw
out,cols,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]);fs=sys.argv[5:]
rows=(len(fs)+cols-1)//cols;im=Image.new('RGB',(cols*w,rows*h),'white')
for i,f in enumerate(fs):
    t=Image.open(f'shots/{f}.png').convert('RGB').resize((w-4,h-4),Image.LANCZOS);im.paste(t,(w*(i%cols),h*(i//cols)));ImageDraw.Draw(im).text((w*(i%cols)+8,h*(i//cols)+6),f,fill='red')
im.save(out,quality=90)
