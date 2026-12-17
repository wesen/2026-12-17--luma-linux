from pathlib import Path
from html import escape
from math import hypot,tan,radians

ink='#132f47'; blue='#125eac'; red='#ac4227'; teal='#007468'; grid='#b8cbd5'
def begin(title,sub,h=420):
    global s
    s=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 {h}" width="960" height="{h}"><title>{escape(title)}</title><rect width="960" height="{h}" fill="#f6fafb"/><g font-family="DejaVu Sans, sans-serif">']
    label(32,42,title,ink,26,'start',700);label(32,76,sub,ink,18,'start')
def label(x,y,t,c=ink,n=19,anchor='middle',w=400):
    s.append(f'<text x="{x}" y="{y}" font-size="{n}" text-anchor="{anchor}" fill="{c}" font-weight="{w}">{escape(str(t))}</text>')
def line(x,y,u,v,c=grid,w=2,d='none'):
    s.append(f'<path d="M{x} {y} L{u} {v}" stroke="{c}" stroke-width="{w}" stroke-dasharray="{d}"/>')
def dot(x,y,c=ink,r=6):
    s.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>')
def end(name):
    Path('design-doc/_assets/luma-003-'+name+'.svg').write_text('\n'.join(s+['</g></svg>'])+'\n')
begin('01    Accommodation changes the retinal image','Side view  /  A single near point, a simplified optical system and a fixed retinal surface')
for i,(c,t,focus) in enumerate([(blue,'Insufficient optical power',453),(teal,'Power adjusted for near',345)]):
    x=475*i
    label(x+235,126,t,c,21)
    line(x+345,153,x+345,313,ink,5)
    s.append(f'<ellipse cx="{x+190}" cy="233" rx="{11+i*10}" ry="82" fill="#d5e7f1" stroke="{blue}" stroke-width="2"/>')
    for y in range(173,294,30):
        line(x+45,233,x+190,y,c)
        line(x+190,y,x+345,233+(y-233)*(focus-345)/(focus-190),c)
        if i==0:line(x+345,233+(y-233)*(focus-345)/(focus-190),x+focus,233,c,1,'5 4')
    dot(x+45,233,red)
    for pos,desc in [(60,'Point'),(190,'Optics'),(345,'Retina')]:label(x+pos,343,desc)
    label(x+235,389,['Rays still converging at retina','Rays meet on retina'][i],c)
end('focus')
begin('02    Two different control signals for near vision','The arrows show influences. Each response changes the next retinal input.',434)
for i,(c,terms) in enumerate([(blue,['Retinal defocus','Accommodation','Lens power']),(red,['Binocular disparity','Motor vergence','Eye directions'])]):
    y=145+170*i
    for x,t in zip([160,480,800],terms):
        s.append(f'<rect x="{x-130}" y="{y-34}" width="260" height="68" rx="10" fill="white" stroke="{c}" stroke-width="2"/>')
        label(x,y+7,t,c,20)
    for x in [290,610]:
        line(x,y,x+58,y,c,3)
        for h in [-6,6]:line(x+48,y+h,x+58,y,c,3)
for x,y,v in [(385,179,281),(575,281,179)]:
    line(x,y,x,v,teal,3)
    for h in [-6,6]:line(x+h,v+(10 if y>v else -10),x,v,teal,3)
label(480,222,'Cross-links',teal);label(480,247,'in both systems',teal)
label(480,400,'Target proximity and pupil size also influence the near response and image quality.')
end('coupling')
begin('03    Two ways to match a pair of printed dots','Top view  /  The selected eye-to-dot correspondences determine the fixation demand.',500)
for i in range(2):
    x=245+470*i; c=[blue,red][i];sign=[1,-1][i]
    label(x,119,['Uncrossed pair','Crossed pair'][i],c,22)
    line(x-190,275,x+190,275,ink,4)
    z=405-130/(1-sign*.45)
    for side in [-1,1]:
        line(x+side*100,405,x+side*sign*45,275,c,3)
        line(x+side*sign*45,275,x,z,c,2,'6 4')
        dot(x+side*100,405,ink,10);dot(x+side*sign*45,275,red,7)
        label(x+side*100,439,'L eye' if side<0 else 'R eye')
    dot(x,z,teal);label(x+18,z+6,'Fixation',teal,17,'start')
    label(x-185,261,'Page',ink,17,'start')
    label(x,480,['Beyond the page','In front of the page'][i],c)
end('page')
begin('04    Fixed optical focus constrains the stimulus','Illustrative focal plane at 2 m  /  Both axes increase toward nearer targets.',525)
for j in range(5):
    x=129+j*100;y=416-j*75
    line(x,116,x,416);line(129,y,529,y)
    label(x,446,str(j/4));label(91,y+6,str(j/4))
line(129,416,529,116,teal,4)
line(329,416,329,116,red,4)
for y in [116,266,341]:dot(329,y,red,8)
label(339,490,'Accommodative stimulus (D)')
s.append('<g transform="translate(33 266) rotate(-90)">')
label(0,0,'Vergence demand (m⁻¹)');s.append('</g>')
for y,t,c in [(151,'Natural target',teal),(182,'Both demands change together.',ink),(240,'Fixed-focus display',red),(271,'Only disparity changes here.',ink),(336,'Dots from top to bottom',ink),(367,'1 m, 2 m and 4 m vergence.',ink),(404,'At 2 m the demands agree.',ink)]:
    label(565,y,t,c,19,'start',700 if c!=ink else 400)
end('conflict')
begin('05    A 72 px shift in each eye gives 144 px of disparity','Magnified center regions  /  Both rulers use local CSS coordinates increasing to the right.',395)
for x,side,c in [(245,1,blue),(715,-1,red)]:
    label(x,129,'Left viewport' if side>0 else 'Right viewport',c,22)
    line(x-199,222,x+199,222,ink)
    line(x,151,x,250,ink,2,'4 5')
    for n in [-72,0,72]:
        p=x+n*2
        line(p,217,p,230,ink);label(p,259,960+n)
    p=x+144*side
    line(p,193,p,251,c,6);line(p-29,222,p+29,222,c,6)
    label(x+72*side,181,'+72' if side>0 else '−72',c,20)
    label(x,311,'Canvas x = 1032' if side>0 else 'Canvas x = 1920 + 888 = 2808',c,20)
label(480,365,'Subtract local coordinates only after removing the right viewport origin.')
end('pixels')
begin('06    Measure the alignment of each eye separately','Two successive observations of one stationary physical marker  /  Illustrative local readings',416)
for x,k,c in [(245,55,blue),(715,-49,red)]:
    label(x,129,'Left eye only' if k>0 else 'Right eye only',c,21)
    line(x,157,x,289,ink,2,'6 5')
    p=x+2*k
    s.append(f'<circle cx="{p}" cy="222" r="39" fill="none" stroke="{ink}" stroke-width="3"/>')
    line(p-28,222,p+28,222,c,4);line(p,194,p,250,c,4)
    line(x-185,289,x+185,289)
    label(x,319,'0');label(p,319,f'{k:+} px',c)
label(480,365,'Virtual cross centered in real ring     •     Head and frame held still')
label(480,394,'Half-difference X = 52 px     •     Common shift M = 3 px',teal)
end('match')
begin('07    The intercept distinguishes two center-ray models','Synthetic registrations  /  63 mm eye spacing, 2321 px focal length and no measurement noise',521)
a=hypot(960,600)/tan(radians(26))*.063/2
def p(u):return 115+540*u
def y(v):return 363-3.2*v
for j in range(5):
    x=p(j/4)
    line(x,110,x,432);label(x,461,str(j/4))
for j in range(-20,81,20):
    line(115,y(j),655,y(j),ink if j==0 else grid);label(78,y(j)+6,j)
for q,c in [(0,blue),(.25,red)]:
    line(115,y(-a*q),655,y(a*(1-q)),c,3)
    for u in [.25,.5,1]:dot(p(u),y(a*(u-q)),c,7)
label(385,500,'Inverse marker distance (m⁻¹)')
s.append('<g transform="translate(32 270) rotate(-90)">')
label(0,0,'Shift per eye (px)');s.append('</g>')
for h,t,c in [(155,'Parallel centers',blue),(185,'Intercept 0 px',blue),(250,'Centers meet at 4 m',red),(280,'Intercept −18.28 px',red),(350,'Dots represent',ink),(378,'4 m, 2 m and 1 m',ink),(406,'from left to right.',ink)]:label(693,h,t,c,18,'start')
end('fit')
