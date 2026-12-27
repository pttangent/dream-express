# The clock of the waiting hut came with its hands on, at ten past ten. This looks straight at its face, takes the hands and what
# shadow they threw off it, and keeps the rest -> public/platform/dial.webp. src/waiting.js lays it where the old one was cut out.
# python tools/clock-dial.py triangles.json map.png    (triangles: [[x,y,z,u,v]*3], as src/things.js gives them; map: the model's own picture)
import json,sys,os
import numpy as np
from PIL import Image,ImageFilter
T=np.array(json.load(open(sys.argv[1])));im=np.array(Image.open(sys.argv[2]).convert('RGB')).astype(float);N=1280;R=.40;W=im.shape[0]
out=np.zeros((N,N,3));Z=np.full((N,N),-9.)
for t in T:
    if np.hypot(t[:,0],t[:,1]-.5).min()>R*1.5:continue
    p=np.stack([(t[:,0]/R*.5+.5)*N,(.5-(t[:,1]-.5)/R*.5)*N],1);d=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1])
    if abs(d)<1e-6:continue
    x0,y0=np.floor(p.min(0)).astype(int).clip(0,N);x1,y1=(np.ceil(p.max(0)).astype(int)+1).clip(0,N);yy,xx=np.mgrid[y0:max(y0,y1),x0:max(x0,x1)]
    if not yy.size:continue
    b=((xx-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(yy-p[0,1]))/d;c=((p[1,0]-p[0,0])*(yy-p[0,1])-(xx-p[0,0])*(p[1,1]-p[0,1]))/d;a=1-b-c
    z=a*t[0,2]+b*t[1,2]+c*t[2,2];m=(a>=-1e-3)&(b>=-1e-3)&(c>=-1e-3)&(z>Z[yy,xx]);y,x=yy[m],xx[m];Z[y,x]=z[m]
    u=((a*t[0,3]+b*t[1,3]+c*t[2,3])[m]*W-.5).clip(0,W-1.01);v=((a*t[0,4]+b*t[1,4]+c*t[2,4])[m]*W-.5).clip(0,W-1.01);i,j=u.astype(int),v.astype(int);f,g=(u-i)[:,None],(v-j)[:,None]
    out[y,x]=(im[j,i]*(1-f)+im[j,i+1]*f)*(1-g)+(im[j+1,i]*(1-f)+im[j+1,i+1]*f)*g
Y,X=np.mgrid[0:N,0:N];x=(X/N-.5)*2*R;y=(.5-Y/N)*2*R;r=np.hypot(x,y)
def along(hour,long,half):   # near a hand that points at this hour
    a=hour*np.pi/6;s=x*np.sin(a)+y*np.cos(a);q=np.abs(x*np.cos(a)-y*np.sin(a));return (s>-.03)&(s<long)&(q<half)
soft=lambda m,k:np.array(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(k))).astype(float)[...,None]/255
hands=along(10,.235,.052)|along(2,.392,.046)|(r<.050)
box=lambda cx,cy,w,h:(np.abs(x-cx)<w)&(np.abs(y-cy)<h)
two=box(.238,.137,.056,.050)
# below the middle the face is clean: its reflection fills in, and the stroke at two is the one at four
flip=out[::-1];clean=out*(1-soft(hands,5))+flip*soft(hands,5)
# the middle is under the hub; there and where the figure 2 was, the paper round about closes over
hole=two|(r<.094);fill=clean.copy();w=(~hole).astype(float)[...,None]
def mean(q,k):   # over a square, by running sums
    for ax in (0,1):
        c=np.concatenate([np.zeros_like(q.take([0],ax)),q.cumsum(ax)],ax);i=np.arange(N);q=(c.take((i+k+1).clip(0,N),ax)-c.take((i-k).clip(0,N),ax))/(2*k+1)
    return q
for k in (220,110,60,30,16,8,4):
    a,b=mean(clean*w,k),mean(w,k)
    fill=np.where(hole[...,None]&(b>.02),a/np.maximum(b,.02),fill)
k=soft(hole,4);clean=clean*(1-k)+fill*k;clean+=np.random.default_rng(2).normal(0,1.2,(N,N,1))*k
# and the 2 is the one of the 12
px=lambda q:int(round((q/R*.5+.5)*N));py=lambda q:int(round((.5-q/R*.5)*N))
sx,sy,hw,hh=.0140,.2850,.0245,.0370;src=clean[py(sy+hh):py(sy-hh),px(sx-hw):px(sx+hw)];ground=np.percentile(src.reshape(-1,3),80,axis=0);ink=np.clip(src/ground,0,1)
cx,cy=.245,.140;a,b=py(cy+hh),px(cx-hw);q=clean[a:a+src.shape[0],b:b+src.shape[1]];q*=ink
o=Image.fromarray(clean.clip(0,255).astype('uint8')).resize((640,640),Image.LANCZOS);p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public/platform/dial.webp');o.save(p,quality=90,method=6);print(os.path.getsize(p))
