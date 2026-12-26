"""python3 tools/webcore-soft.py : pictures of the grown things (.work/things, from blender/webcore_things.py) -> public/webcore/soft
The wool of the uniform came with light painted into it. Cloth has one colour; light is the room's business."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur,label,binary_dilation as grow
R=Path(__file__).resolve().parents[1];S=R/'.work/things';O=R/'public/webcore/soft';O.mkdir(parents=True,exist_ok=True)
for f in sorted([*S.glob('*_color.png'),*S.glob('*_normal.png'),*S.glob('*_rm.png')]):
    im=Image.open(f).convert('RGB');n=f.stem
    if n=='uniform_color':
        a=np.array(im,float);l=a.mean(-1);cool=a[...,2]-a[...,0]
        w=np.clip((160-l)/30,0,1)*np.clip((cool+16)/8,0,1);w=np.clip(blur(w,1.0)*1.35-.1,0,1)
        tie=np.clip(blur(((-cool>10)&(l<140))*1.,7)*7-.35,0,1);w=w*(1-tie)      # the tie is striped with red: leave it
        d=l-blur(l,7);navy=np.array([36,46,86.])*(1+np.clip(d,-14,14)[...,None]*.010);a=a*(1-w[...,None])+navy*w[...,None];im=Image.fromarray(np.uint8(np.clip(a,0,255)));print('wool',round(float(w.mean()),2))
    if n=='rabbit_color':                          # the pile (webcoreFur.js) does the shading
        a=np.array(im,float);l=a.mean(-1,keepdims=True);tag,k=label(l[...,0]<118);size=np.bincount(tag.ravel());crumb=tag>0;a[grow(crumb,iterations=2)]=np.median(a[l[...,0]>120],0);l=a.mean(-1,keepdims=True);soft=np.clip((l-95)/40,0,1);mean=np.median(a[l[...,0]>120],0);a=a*(1-soft)+(mean+(a-mean)*.18)*soft;im=Image.fromarray(np.uint8(np.clip(a,0,255)))
    if n=='uniform_rm':a=np.array(im);a[...,2]=0;a[...,1]=232;im=Image.fromarray(a)      # wool and cotton: dull all over
    if n.endswith('_normal'):                       # every island leans its own way: keep the folds, take out the lean
        a=np.array(im,float)/127.5-1;ink=(np.abs(a[...,:2]).max(-1)>.03)*1.;k=a.shape[0]/2048;m=blur(ink,28*k)+1e-3
        for c in (0,1):a[...,c]=np.clip((a[...,c]-blur(a[...,c]*ink,28*k)/m)*ink,-.8,.8)
        a[...,2]=np.sqrt(np.clip(1-a[...,0]**2-a[...,1]**2,.05,1));im=Image.fromarray(np.uint8(np.clip((a+1)*127.5,0,255)))
    im.save(O/f'{n}.webp',quality=88 if 'normal' in n else 84,method=6);print(n,(O/f'{n}.webp').stat().st_size//1024,'KB')
