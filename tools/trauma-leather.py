"""The grain of coated school leather, a tile of 8 cm: shallow pebbles, a few soft creases, rubbed where they stand highest.
python3 tools/trauma-leather.py  -> public/trauma/tex/leather.jpg, leather_nr.jpg (normal in red and green, roughness/2 in blue)"""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
N=512;r=np.random.default_rng(6);n=52;g=np.stack(np.meshgrid(np.arange(n),np.arange(n),indexing='ij'),-1).reshape(-1,2)
p=(g+.5+r.uniform(-.42,.42,(n*n,2)))/n*N;Q=np.concatenate([p+[a*N,b*N] for a in(-1,0,1) for b in(-1,0,1)]);y,x=np.mgrid[:N,:N];d,_=cKDTree(Q).query(np.stack([y.ravel(),x.ravel()],1)+.5,k=2);d=d.reshape(N,N,2)
W=lambda a,s:gaussian_filter(a,s,mode='wrap')
h=np.clip((d[...,1]-d[...,0])/5.5,0,1)**.6;f=W(r.normal(size=(N,N)),22);f/=f.std();c=np.exp(-(f/.10)**2);h=W(h,1.0)*(1+.25*W(r.normal(size=(N,N)),9)/.03*.3)-.5*W(c,1.4)
gy=(np.roll(h,-1,0)-np.roll(h,1,0))/2;gx=(np.roll(h,-1,1)-np.roll(h,1,1))/2;k=1.5;nx,ny=-gx*k,gy*k;l=np.sqrt(nx*nx+ny*ny+1);q=lambda v:np.clip(v,0,1)
rough=.5+.10*(.6-h)+.05*W(r.normal(size=(N,N)),30)/.009*.3
Image.fromarray(np.uint8(np.stack([q(nx/l*.5+.5),q(ny/l*.5+.5),q(rough)],-1)*255+.5)).save('public/trauma/tex/leather_nr.jpg',quality=84)
t=.93+.045*(h-.5)+.02*np.clip(f,-2,2)*.5;Image.fromarray(np.uint8(np.repeat(q(t)[...,None],3,-1)*255+.5)).resize((256,256),Image.LANCZOS).save('public/trauma/tex/leather.jpg',quality=80)
