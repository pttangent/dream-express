# Turns a flat photograph of a surface into a set the renderer can tile: colour, and beside it slope,
# roughness and crevices.   python tools/photo-surfaces.py <folder with boards.png inner.png ...>
import sys,os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
SRC,OUT=sys.argv[1],'public/platform/'
# name: seam to hide (across, along), strength of the relief, how rough on the whole, how much of the light in the picture is taken out again
SETS=dict(boards=((0,1),2.6,.80,.35),inner=((0,1),1.5,.52,.25),floor=((1,1),.9,.58,.45),paving=((1,1),2.0,.80,.40),ballast=((1,1),4.2,.86,.15))
def wrap(a,ax,w):
    # the last w pixels fade into what comes before the first
    n=a.shape[ax]-w;a=np.moveaxis(a,ax,0);k=np.linspace(0,1,w)[(...,)+(None,)*(a.ndim-1)];k=k*k*(3-2*k)
    b=a[:n].copy();b[:w]=a[:w]*k+a[n:n+w]*(1-k);return np.moveaxis(b,0,ax)
lin=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4);srgb=lambda v:np.where(v<=.0031308,v*12.92,1.055*np.clip(v,0,1)**(1/2.4)-.055)
for name,((across,along),bump,rough,flat) in SETS.items():
    a=np.asarray(Image.open(os.path.join(SRC,name+'.png')).convert('RGB'),np.float32)/255
    if across:a=wrap(a,1,96)
    if along:a=wrap(a,0,96)
    a=np.asarray(Image.fromarray((a*255).round().astype(np.uint8)).resize((1024,1024),Image.LANCZOS),np.float32)/255
    c=lin(a);y=c@np.array([.2126,.7152,.0722]);g=lambda v,s:blur(v,s,mode='wrap')
    # broad light and dark is dirt, not depth: only what is smaller than a hand counts as relief
    L=np.log(y+.01);small=L-g(L,24);h=np.clip(.55*g(small,.8)+.45*g(small,2.6),-1.6,.75);pits=np.clip(-h,0,None)
    c=c*np.exp(-flat*np.clip(g(L,60)-L.mean(),-1,1))[...,None]
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*bump*.5;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*bump*.5
    n=np.stack([-dx,dy,np.ones_like(h)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
    r=np.clip(rough-.16*np.clip(small,-1,1)+.22*pits,.18,1)
    if name=='floor':r=np.clip(r-.22*np.clip(-(g(L,18)-L.mean())*1.8,-.4,1),.2,1)
    Image.fromarray((srgb(c)*255).round().clip(0,255).astype(np.uint8)).save(OUT+name+'.webp',quality=80,method=6)
    Image.fromarray((np.stack([n[...,0]*.5+.5,n[...,1]*.5+.5,r],-1)*255).round().clip(0,255).astype(np.uint8)).save(OUT+name+'-relief.webp',quality=76,method=6)
    print(name,'mean',(c.reshape(-1,3).mean(0)).round(3),'hex %02x%02x%02x'%tuple((srgb(c.reshape(-1,3).mean(0))*255).astype(int)),os.path.getsize(OUT+name+'.webp')//1024,'+',os.path.getsize(OUT+name+'-relief.webp')//1024,'KB')
