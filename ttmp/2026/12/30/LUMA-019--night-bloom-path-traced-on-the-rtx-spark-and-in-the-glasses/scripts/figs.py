import glob,shutil
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-1000/s/742251361650/scratchpad/'; A='/home/manuel/code/wesen/go-go-golems/go-go-parc/Projects/2026/12/31/_assets/luma-019-walk-'; T='/home/manuel/code/wesen/2026-12-17--luma-linux/ttmp/2026/12/30/LUMA-019--night-bloom-path-traced-on-the-rtx-spark-and-in-the-glasses/reference/_assets/'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',26)
def left(n,k=-1): return Image.open(sorted(glob.glob(S+f'live/{n}/out/*.ppm'))[k]).convert('RGB').crop((0,0,1920,1200))
def at(m): return left('t1',(m-20)//60) if m<=1220 else left('t2',(m-1280)//60) if m<=2420 else left('t3',(m-2480)//60)
def grid(cells,cols,w,out,q=84):
    h=w*5//8; W=Image.new('RGB',(cols*w+(cols-1)*4,-(-len(cells)//cols)*(h+4)-4),(14,12,20)); d=ImageDraw.Draw(W)
    for i,(im,t) in enumerate(cells):
        x,y=i%cols*(w+4),i//cols*(h+4); W.paste(im.resize((w,h),Image.LANCZOS),(x,y))
        if t: d.rectangle((x+6,y+6,x+22+int(d.textlength(t,font=F)),y+42),fill=(10,8,16)); d.text((x+13,y+8),t,font=F,fill=(255,255,255))
    W.save(A+out,quality=q)
def one(im,out,w=1500): im.resize((w,w*5//8),Image.LANCZOS).save(A+out,quality=86)
one(left('herd',2),'herd.jpg'); grid([(left('herd',k),'') for k in range(4)],2,880,'herd-turns.jpg'); grid([(left('wick',k),'') for k in range(4)],2,880,'sparks.jpg')
grid([(left('porter'),'the porter'),(left('gourd'),'the mother of the gourds'),(left('waders'),'waders'),(left('ferry'),'the ferry')],2,880,'animals.jpg')
shutil.copy(T+'luma-019-23-the-hat.jpg',A+'hat.jpg')
grid([(left('others'),''),(left('hearth'),''),(left('sleeper'),''),(at(3500),'')],2,880,'shore.jpg')
cells=[(at(m),str(m)) for m in list(range(20,1221,60))+list(range(1280,2421,60))+list(range(2480,3661,60))]; grid(cells,6,330,'all.jpg',82)
Image.open(S+'valley.png').convert('RGB').save(A+'map.jpg',quality=88); Image.open(S+'trees.png').convert('RGB').quantize(64).save(A+'trees-plan.png',optimize=True)
grid([(left('off1',1),'pasture'),(left('off3',1),'Night Bloom'),(left('off4',1),'Shallows'),(left('tree3',2),'forest')],2,880,'beside.jpg')
grid([(left('meet1',k),t) for k,t in enumerate(('6 s','10 s','18 s'))],3,620,'tree-stops.jpg'); grid([(left('meet2',k),t) for k,t in enumerate(('14 s','17 s','20 s','24 s'))],2,880,'coneback-stops.jpg')
grid([(left('b1',k),f'before, {m} m') for k,m in enumerate((680,740,800))]+[(at(m),f'now, {m} m') for m in (680,740,800)],3,620,'light-forest.jpg')
grid([(left('b2',k),f'before, {m} m') for k,m in enumerate((1820,1880))]+[(at(m),f'now, {m} m') for m in (1820,1880)],2,880,'light-snow.jpg')
grid([(left('b3',1),'before, 2480 m'),(left('b4',0),'before, 2720 m'),(at(2480),'now, 2480 m'),(at(2720),'now, 2720 m')],2,880,'light-dark.jpg')
grid([(left('wake',k),'') for k in range(4)],2,880,'flowers-wake.jpg'); grid([(left('snow',0),''),(left('snow',1),'')],2,880,'footprints.jpg')
for k,(n,im) in enumerate([('hollow',at(20)),('gorge',at(140)),('pasture',at(440)),('forest',left('wickf')),('gardens',at(1040)),('shallows',at(1520)),('white',at(1880)),('basin',at(2300)),('dark',at(2660)),('bloom',at(2900)),('doors',at(3260)),('shore',at(3560))],1): one(im,f'{k:02}-{n}.jpg',1400)
a=glob.glob(A+'*'); import os; print(len(a),'files',sum(map(os.path.getsize,a))//1000000,'MB')
for n,k in (('b3',0),('b3',1),('b3',2)):
    b=left(n,k).resize((64,40)); c=at((2420,2480,2540)[k]).resize((64,40)); avg=lambda i:[sum(p[j] for p in i.getdata())//2560 for j in range(3)]; print(n,k,'before',avg(b),'now',avg(c))
