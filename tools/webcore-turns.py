"""python3 tools/webcore-turns.py : .work/things/turns/<name>_<frame>.png -> public/webcore/turns.webp, 16 by 16 pictures, two rows to a model"""
from pathlib import Path
import numpy as np
from PIL import Image
R=Path(__file__).resolve().parents[1];Q=128;NAMES=['bust','computer','player','violet','hand','handm','handheld','phone'];out=np.zeros((16*Q,16*Q,3),np.uint8)
for s,n in enumerate(NAMES):
    fr=[np.asarray(Image.open(R/f'.work/things/turns/{n}_{i:02d}.png').convert('RGBA').resize((Q,Q),Image.LANCZOS),float) for i in range(32)];lum=[(f[...,0]*.3+f[...,1]*.55+f[...,2]*.15) for f in fr];a=[f[...,3] for f in fr]
    v=np.concatenate([l[k>200] for l,k in zip(lum,a)]);lo,hi=np.percentile(v,[4,97])       # the same exposure all the way round
    for i in range(32):
        y,x=(s*2+i//16)*Q,(i%16)*Q;l=np.clip((lum[i]-lo)/(hi-lo),0,1)**(.8 if n in('bust','handm') else 1.05);out[y:y+Q,x:x+Q,0]=l*255*(a[i]>8);out[y:y+Q,x:x+Q,1]=a[i];out[y:y+Q,x:x+Q,2]=l*255*(a[i]>8)
Image.fromarray(out).save(R/'public/webcore/turns.webp',quality=86,method=6);print((R/'public/webcore/turns.webp').stat().st_size//1024,'KB')
