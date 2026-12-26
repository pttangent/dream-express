"""What the floor of room 06 remembers. R: height of the water over the tile,
.5 is the shore. G: damp. B: scuffs. Causes only: water leaves the cubicle under
its door, finds the low tiles, and is walked away on two feet, one of them bare.
Four lines where a desk was dragged. Image x = room x, image y = -z."""
import json,math
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as blur
root=Path(__file__).resolve().parents[1];G=json.load(open(root/'.work/room6.json'))
H,F,B=G['HALF'],G['FRONT'],G['BACK'];W=768;N=round(W*(B-F)/(2*H));px=2*H/W;rng=np.random.default_rng(1872)
X,Z=np.meshgrid((np.arange(W)+.5)*px-H,B-(np.arange(N)+.5)*px)
S=G['STALL'];C=G['CORNER'];z0=S['z0'];xm=(S['x0']+S['x1'])/2
noise=lambda s:(lambda a:a/a.std())(blur(rng.normal(size=(N,W)),s/px))
f=np.zeros((N,W))
for cx,cz,rx,rz,w in ((xm+.03,z0-.47,.66,.70,1.15),(xm-.05,z0+.22,.56,.40,.95),(xm-.75,z0+.05,.55,.46,.95),(-.98,z0-.25,.42,.55,.86),(-1.15,z0-.95,.26,.40,.60),(xm-.35,z0-1.45,.42,.30,.72),(-.02,z0+.72,.34,.28,.66),(-2.02,-12.16,.17,.16,.85),(-2.05,1.13,.17,.17,.74)):
    f=np.maximum(f,0)+w*np.exp(-((X-cx)/rx)**2-((Z-cz)/rz)**2)
# each 30 cm tile sits a little high or low, and the joints lead
tile=rng.normal(0,.045,(80,40));tx=((X+3)/.3).astype(int);tz=((Z+18)/.3).astype(int);jx=np.minimum((X+3)%.3,.3-(X+3)%.3);jz=np.minimum((Z+18)%.3,.3-(Z+18)%.3)
f=f-.50+tile[tz%80,tx%40]+.060*noise(.16)+.018*noise(.03)+.05*np.exp(-np.minimum(jx,jz)/.006)
R=np.clip(.5+f*.62,0,1);damp=np.clip(1-np.maximum(-f,0)/.17,0,1)**1.6*.9
# feet ------------------------------------------------------------------------
K=4
def print_of(bare,side):
    n=int(.34/px*K);im=Image.new('L',(n,n));d=ImageDraw.Draw(im);q=lambda x,y,a,b,v=255:d.ellipse([(x-a+.17)/.34*n,(y-b+.17)/.34*n,(x+a+.17)/.34*n,(y+b+.17)/.34*n],fill=v)
    if bare:
        q(.002*side,.092,.030,.036);q(-.012*side,.02,.017,.075);q(.0,-.055,.043,.046)
        for k,(x,y,r) in enumerate(((.034,-.122,.0145),(.012,-.129,.0105),(-.006,-.125,.0095),(-.022,-.116,.0088),(-.036,-.103,.0080))):q(-x*side,y,r,r*1.15)
    else:
        q(0,.088,.034,.044);d.polygon([((x+.17)/.34*n,(y+.17)/.34*n) for x,y in ((-.034,.09),(.034,.09),(.030,.01),(.047,-.06),(-.043,-.06),(-.026,.01))],fill=255);q(.002,-.066,.046,.066)
        for k in range(26):y=(-.135+k*.0105+.17)/.34*n;d.line([(0,y),(n,y+n*.02)],fill=0,width=max(1,int(.0026/.34*n)))
    return im
def lerp(P,t):P=np.array(P,float);k=t*(len(P)-1);i=min(int(k),len(P)-2);a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)];u=k-i;return .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3)
path=[(-.55,z0-.55),(-.95,z0-.95),(-1.0,-5.4),(-.86,-6.9),(-.72,-8.1),(-.90,-9.1),(-1.05,-9.7),(-1.25,-9.95)];ts=np.linspace(0,1,400);Q=np.array([lerp(path,t) for t in ts]);L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))])
s=.0;k=0
while s<L[-1]:
    i=min(np.searchsorted(L,s),398);p=Q[i];t=Q[i+1]-Q[i];t/=np.linalg.norm(t);side=1 if k%2 else -1;nrm=np.array([-t[1],t[0]]);c=p+nrm*side*.075+rng.normal(0,.012,2)
    im=print_of(k%2==0,side);n=int(.34/px);ang=math.degrees(math.atan2(-t[0],-t[1]))+side*-7;m=np.array(im.rotate(ang,Image.BICUBIC).resize((n,n),Image.LANCZOS),float)/255
    x=int((c[0]+H)/px-n/2);y=int((B-c[1])/px-n/2);v=math.exp(-s/7.5)
    ys=slice(max(y,0),min(y+n,N));xs=slice(max(x,0),min(x+n,W));m=m[ys.start-y:ys.stop-y,xs.start-x:xs.stop-x];br=np.clip(.82+.34*noise(.014)[ys,xs]+v*.5-.2,0,1)
    damp[ys,xs]=np.maximum(damp[ys,xs],blur(m,.6)*np.clip(br+.25,0,1)*(.62+.45*v));R[ys,xs]=np.maximum(R[ys,xs],.30+blur(m,1.0)*(.02+.12*v)*br);s+=.56+rng.normal(0,.02);k+=1
# drops beside the trail
for _ in range(170):
    u=rng.random()**1.6;p=lerp(path,u)+rng.normal(0,.12,2);r=rng.uniform(.004,.013)*(1-u*.5);d=np.hypot(X-p[0],Z-p[1]);w=d<r*3;damp[w]=np.maximum(damp[w],np.clip(1.6-d[w]/r,0,1)*.8*(1-u*.6));R[w]=np.maximum(R[w],np.clip(.66-.16*d[w]/r,0,1)*(u<.55))
# the desk ----------------------------------------------------------------------
im=Image.new('L',(W*2,N*2));d=ImageDraw.Draw(im);g=[q for q in G['seats'] if q['gone']][0];A,M,E_=np.array([g['x'],g['z']]),np.array([.35,-10.6]),np.array([C['x'],C['z']])
for a in (-1,1):
    for b in (-1,1):
        pts=[]
        for t in np.linspace(0,1,140):
            c=(1-t)**2*A+2*t*(1-t)*M+t*t*E_;y=C['yaw']*min(1,t*1.15);ox,oz=a*.268,b*.098;pts.append(((c[0]+ox*math.cos(y)+oz*math.sin(y)+H+rng.normal(0,.0012))/px*2,(B-(c[1]-ox*math.sin(y)+oz*math.cos(y)))/px*2))
        for i,(p,q) in enumerate(zip(pts,pts[1:])):
            if rng.random()<.86:d.line([p,q],fill=int(120+100*rng.random()),width=2+int(rng.random()*2.4))
        x,y=pts[0];d.ellipse([x-5,y-7,x+5,y+7],outline=230,width=2)
sc=np.array(im.resize((W,N),Image.LANCZOS),float)/255
Image.fromarray(np.uint8(np.clip(np.stack([blur(R,.7),blur(damp,.6),sc],-1),0,1)*255+.5)).save(root/'public/trauma/tex/wet.png',optimize=True)
print(W,N,'water',round(float((R>.5).sum()*px*px),2),'m2')
