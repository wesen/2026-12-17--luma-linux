from PIL import Image
ims=[Image.open(f'/home/claude/book/shots/n-{f}.png').convert('RGB').resize((432,540)) for f in ['cover','one-stone','graph-demo']]+[Image.open(f'/home/claude/book/shots/p-{f}.png').convert('RGB').resize((270,540)) for f in ['cover','ch1','one-stone','graph-demo','shapes']]
im=Image.new('RGB',(5*278,1090),'#888');x=0
for i in ims[:3]: im.paste(i,(x,0));x+=i.width+8
x=0
for i in ims[3:]: im.paste(i,(x,548));x+=i.width+8
im.save('/home/claude/book/shots/sheet.jpg',quality=90)
