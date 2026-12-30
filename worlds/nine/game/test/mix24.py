# What test/mix24.mjs has written: loudness in LUFS over windows of 0.4 seconds (ITU-R BS.1770), and what was sounding at the loudest moments. Also a picture of every file, time to the right and tones upwards.
import sys,glob,json,wave,math
import numpy as np
from scipy.signal import lfilter
from PIL import Image,ImageDraw
def k(x): # the two filters of the standard, for 48,000 numbers a second
    y=lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x); return lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],y)
sheet=[]
for f in sorted(glob.glob(sys.argv[1]+'/*.wav')):
    w=wave.open(f); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,2)/32767; n=int(.4*48000); h=n//4; e=sum(np.convolve(k(a[:,c])**2,np.ones(n)/n,'valid')[::h] for c in (0,1)); m=-.691+10*np.log10(e+1e-10); loud=m[m>-70]
    log=json.load(open(f[:-4]+'.json')); q=np.percentile(m,[10,50,95]); top=np.argsort(-m); seen=[]
    for i in top:
        t=i*.1
        if all(abs(t-s)>1.5 for s,_ in seen): seen.append((t,m[i]))
        if len(seen)>4: break
    what=lambda t:', '.join(f"{x[2]} {x[1]} ({x[3]} m)" for x in log if t-.6<x[0]<t+.45)[:110]
    gated=m[m>-70]; mean=-.691+10*math.log10(np.mean(10**((gated+.691)/10))) if len(gated) else -99; print(f"{f.split('/')[-1][:-4]:18s} mean {mean:6.1f}  quiet {q[0]:6.1f}  median {q[1]:6.1f}  95% {q[2]:6.1f}  loudest {m.max():6.1f}  peak {np.abs(a).max():.2f}"); [print(f"      {v:6.1f} at {t:5.1f} s: {what(t)}") for t,v in seen]
    x=a.mean(1); F=2048; H=512; S=np.abs(np.fft.rfft(np.stack([x[i:i+F]*np.hanning(F) for i in range(0,len(x)-F,H*2)]),axis=1)); fr=np.geomspace(40,16000,140)[::-1]; idx=np.clip((fr/48000*F).astype(int),1,F//2-1); I=np.clip((20*np.log10(S[:,idx].T/F*4+1e-9)+82)/58,0,1); im=Image.fromarray((255-255*I).astype(np.uint8)).resize((900,140)); d=ImageDraw.Draw(im); d.text((4,2),f.split('/')[-1][:-4],fill=0); sheet.append(im)
if sheet:
    out=Image.new('L',(900,144*len(sheet)),255); [out.paste(im,(0,144*i)) for i,im in enumerate(sheet)]; out.save(sys.argv[1]+'/sheet.png')
