"""Tileable PBR surfaces for room 06. Micro-structure comes from measured CC0
scans (Poly Haven, already on disk with the Azure Pool project); layout, chips,
grout and wear are generated. Usage: trauma-materials.py <scan folder>"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as blur, sobel
src=Path(sys.argv[1]);out=Path(__file__).resolve().parents[1]/'public/trauma/tex';out.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(1872)
B=lambda a,s:blur(a,s,mode='wrap')
def scan(name,size,flat=0,rot=False,ch='Diffuse'):
    im=Image.open(src/f'{name}_{ch}.jpg').convert('L');a=np.array(im.resize((size,size),Image.LANCZOS),float)
    if rot:a=a.T
    if flat:a=a-B(a,flat)
    return np.clip((a-a.mean())/a.std(),-4,4)
def noise(n,s):
    a=B(rng.normal(size=(n,n)),s);return a/a.std()
def save(name,rgb=None,height=None,metres=1.,rough=None,q=90,even=True):
    # roughness is stored around .5, so that the figure in FINISH is the one you get
    if rgb is not None:Image.fromarray(np.uint8(np.clip(rgb,0,1)*255+.5)).save(out/f'{name}.jpg',quality=q,subsampling=0)
    if height is not None:
        n=height.shape[0];px=metres/n
        gx=(np.roll(height,-1,1)-np.roll(height,1,1))/(2*px);gy=(np.roll(height,-1,0)-np.roll(height,1,0))/(2*px)
        v=np.stack([-gx,gy,np.ones_like(gx)],-1);v/=np.linalg.norm(v,axis=-1,keepdims=True)
        r=np.zeros_like(gx)+.5 if rough is None else np.clip(rough*(.5/rough.mean() if even else 1),0,1)
        # normal xy in RG, roughness in B: one sample does both
        Image.fromarray(np.uint8(np.clip(np.stack([v[...,0]*.5+.5,v[...,1]*.5+.5,r],-1),0,1)*255+.5)).save(out/f'{name}_nr.jpg',quality=93,subsampling=0)
hexc=lambda h:np.array([(h>>s&255)/255 for s in (16,8,0)])

# ---- floor: 30 cm terrazzo tiles, milk and strawberry. 1.2 m; the shader deals the sixteen tiles out again
import colorsys
def terrazzo(N=2048,M=1.2):
    S=2;n=N*S;t=n//4;px=M/n;base=[(.945,.905,.880),(.945,.760,.800)]
    mk=[[(.97,.95,.93),(.90,.86,.83),(.86,.72,.72),(.80,.66,.66),(.93,.80,.80),(.70,.60,.60)],[(.98,.92,.92),(.93,.70,.75),(.88,.56,.64),(.97,.84,.86),(.80,.60,.63),(.95,.90,.88)]]
    im=Image.new('RGB',(n,n));idm=Image.new('L',(n,n),0);d=ImageDraw.Draw(im);e=ImageDraw.Draw(idm)
    for j in range(4):
        for i in range(4):d.rectangle([i*t,j*t,i*t+t,j*t+t],fill=tuple(int(255*v) for v in base[(i+j)%2]))
    q=4;occ=np.zeros((n//q,n//q),bool);cnt=0   # stones from large to small; none may touch another
    for rad,num,tries in ((.0112,260,2200),(.0080,900,6500),(.0055,2300,14000),(.0036,5200,26000),(.0022,9000,36000),(.0012,12000,36000)):
        k=0
        for _ in range(tries):
            if k>=num:break
            x,y=rng.random(2)*n;R=rad/px*rng.uniform(.75,1.2);tx,ty=int(x//t),int(y//t);m=S*2+R
            if min(x-tx*t,tx*t+t-x,y-ty*t,ty*t+t-y)<m:continue
            a,b=int(x/q),int(y/q);w=int(R*.78/q)+1
            if occ[max(b-w,0):b+w+1,max(a-w,0):a+w+1].any():continue
            an=np.sort(rng.random(rng.integers(6,10))*2*np.pi);el=rng.uniform(.62,1);th=rng.random()*3.14;c_,s_=np.cos(th),np.sin(th)   # points on an ellipse: always convex, like broken stone
            u,v=np.cos(an)*R,np.sin(an)*R*el;P=[(x+a_*c_-b_*s_,y+a_*s_+b_*c_) for a_,b_ in zip(u,v)]
            pal=mk[(tx+ty)%2];c=np.array(pal[rng.choice(6,p=(.26,.20,.18,.14,.14,.08))])*rng.uniform(.95,1.03);d.polygon(P,fill=tuple(int(255*min(1,z)) for z in c));e.polygon(P,fill=int(120+rng.integers(0,8)*16))
            occ[max(b-w,0):b+w+1,max(a-w,0):a+w+1]=True;k+=1
        cnt+=k
    rgb=np.array(im.resize((N,N),Image.LANCZOS),float)/255;ids=np.array(idm.resize((N,N),Image.LANCZOS),float)/255;stone=np.clip(ids*2.1,0,1)
    print('stones',cnt,'cover',round(float(stone.mean()),2));t=N//4
    vein=np.abs(noise(N,7)+.6*noise(N,3));vein=np.clip(1-vein*2.6,0,1);cloud=noise(N,5)*.6+noise(N,1.4)*.4
    rgb*=(1+stone*(.022*cloud-.075*vein)+(1-stone)*(.012*noise(N,.7)))[...,None]
    x=np.arange(N)%t;ed=np.minimum(x,t-1-x).astype(float);E=np.minimum(ed[None],ed[:,None]);grout=np.clip((2.3-E)/1.2,0,1);bevel=np.clip(1-E/5,0,1)
    tilt=np.zeros((N,N))
    for j in range(4):
        for i in range(4):
            u=np.arange(t)/t-.5;a,b=rng.normal(0,.00018,2);tilt[j*t:j*t+t,i*t:i*t+t]=a*u[None]+b*u[:,None]
    dirt=np.clip(noise(N,40)*.5+.5,0,1);im=Image.new('L',(N,N));dd=ImageDraw.Draw(im)
    for _ in range(900):
        x0,y0=rng.random(2)*N;a=rng.random()*6.28;l=rng.exponential(90);b=rng.normal(0,.25);dd.line([(x0+np.cos(a+b*q)*l*q,y0+np.sin(a+b*q)*l*q) for q in np.linspace(0,1,6)],fill=int(20+rng.random()**2*150),width=1)
    scratch=np.array(im,float)/255
    rgb=rgb*(1-.030*dirt[...,None])*(1-.09*np.clip(1-E/26,0,1)[...,None]*dirt[...,None]);g=np.array([.74,.63,.63]);rgb=rgb*(1-grout[...,None])+g*grout[...,None]*(.88+.18*dirt[...,None])
    h=tilt-.0008*grout-.00022*bevel**2+stone*.0000022+noise(N,30)*.000028
    save('floor',rgb,h,M,np.clip(.225-.075*stone+.05*dirt+.24*scratch+.60*grout+.010*noise(N,.8),0,1),90,False)
terrazzo()

# ---- walls: rolled emulsion over plaster. Stipple of the roller, trowel marks beneath
N=1024;roller=noise(N,1.3)*.55+noise(N,2.8)*.45;lime=scan('grey_plaster',N,60);low=noise(N,60)
save('wall',np.repeat((.955+.008*lime+.010*low)[...,None],3,2),np.maximum(roller,-.6)*.000050+B(lime,1.5)*.00006+low*.00045,1.5,np.clip(.50+.03*low+.03*roller+.02*lime,0,1))
# ---- wood: maple veneer under lacquer. The figure is a scan; the pores are drawn, at their real size
N=2048;up=lambda a:np.array(Image.fromarray(a.astype(np.float32)).resize((N,N),Image.BICUBIC),float)
w=up(scan('wood_table_001',1024,60));wr=up(scan('wood_table_001',1024,60,ch='Rough'));fig=noise(N,70)
ax=0 if np.abs(np.diff(w,axis=0)).mean()<np.abs(np.diff(w,axis=1)).mean() else 1   # which way the grain runs
im=Image.new('L',(N,N),0);d=ImageDraw.Draw(im)
for _ in range(26000):
    x0,y0=rng.random(2)*N;l=3+rng.exponential(9);k=int(60+rng.random()*150);d.line([x0,y0,x0+rng.normal(0,.5),y0+l] if ax==0 else [x0,y0,x0+l,y0+rng.normal(0,.5)],fill=k,width=1)
pore=B(np.array(im,float)/255,.55);fib=B(rng.normal(size=(N,N)),(14,.6) if ax==0 else (.6,14));fib/=fib.std()
m=np.stack([.93+.030*w+.014*fig+.010*fib-.065*pore,.925+.040*w+.018*fig+.013*fib-.095*pore,.915+.050*w+.022*fig+.016*fib-.120*pore],-1)
save('wood',m,w*.000006+fib*.0000016-pore*.000018+noise(N,24)*.000020,.9,np.clip(.50+.030*wr+.025*fig+.10*pore,0,1),91)
# ---- powder coat and moulded plastic: orange peel
p=scan('blue_metal_plate',512,5);op=noise(512,3.2)*.7+noise(512,1.5)*.3
save('paint',np.repeat((.975+.0025*noise(512,20)+.003*p)[...,None],3,2),op*.0000095,.25,np.clip(.50+.02*noise(512,20)+.018*p,0,1))
# ---- bare metal. Grinding lines are finer than a tenth of a millimetre: from here they are only a sheen.
# What one sees is handling: smears, hairline scratches
n=512;ln=B(rng.normal(size=(n,n)),(0,14));ln/=ln.std();sm=np.clip(noise(n,26)*.6+noise(n,9)*.4,-1.5,2);im=Image.new('L',(n*2,n*2));d=ImageDraw.Draw(im)
for _ in range(210):x0,y0=rng.random(2)*n*2;a=rng.random()*6.28;l=rng.exponential(60);d.line([x0,y0,x0+np.cos(a)*l,y0+np.sin(a)*l],fill=int(40+rng.random()*120),width=1)
hs=np.array(im.resize((n,n),Image.LANCZOS),float)/255
save('metal',np.repeat((.993+.003*ln-.006*np.clip(sm,0,2))[...,None],3,2),ln*.00000035+noise(n,30)*.000010-hs*.0000010,.25,np.clip(.50+.016*ln+.055*sm+.16*hs,0,1))
# ---- woven cotton: 85 threads to the 7.5 cm, each one round, slubs, fluff
n=1024;k=64;yy,xx=np.mgrid[:n,:n]/n*k;wob=lambda s,q:B(rng.normal(size=(n,n)),s)*q/B(rng.normal(size=(n,n)),s).std()
X=xx+wob((40,6),.045);Y=yy+wob((6,40),.045);u=np.sqrt(np.clip(1-(2*(X%1)-1)**2,0,1));v=np.sqrt(np.clip(1-(2*(Y%1)-1)**2,0,1));sx=np.sin(np.pi*(Y+np.floor(X)));sy=-np.sin(np.pi*(X+np.floor(Y)))
warp=u*(.62+.38*sx);weft=v*(.62+.38*sy);h=np.maximum(warp,weft);fz=noise(n,1.0);sl=wob((60,3),1)*.5+wob((3,60),1)*.5;twist=np.sin((np.where(warp>weft,yy+xx*.6,xx+yy*.6))*2*np.pi*3)*.05
save('cloth',np.repeat(np.clip(.80+.17*h+.022*fz+.012*sl+twist*.3,0,1)[...,None],3,2),(h+twist)*.00016+fz*.000012,.075,np.clip(.50-.04*h,0,1))
# ---- paper: felt side. And the same sheet after somebody has closed a hand on it
n=512;fi=np.zeros((n,n));im=Image.new('L',(n*2,n*2));d=ImageDraw.Draw(im)
for _ in range(5200):x0,y0=rng.random(2)*n*2;a=rng.random()*6.28;l=6+rng.exponential(16);b=rng.normal(0,.5);d.line([(x0+np.cos(a+b*q)*l*q,y0+np.sin(a+b*q)*l*q) for q in (0,.5,1)],fill=int(60+rng.random()*150),width=1)
fi=np.array(im.resize((n,n),Image.LANCZOS),float)/255;form=noise(n,16)
save('paper',np.repeat((.965+.008*form+.010*(fi-fi.mean()))[...,None],3,2),fi*.0000060+form*.0000050,.10,np.clip(.5+.02*form,0,1))
n=1024;yy,xx=np.mgrid[:n,:n]/n;wx=B(rng.normal(size=(n,n)),60);wx*=.0075/wx.std();wy=B(rng.normal(size=(n,n)),60);wy*=.0075/wy.std();h=np.zeros((n,n));cr=np.zeros((n,n))
for f,cnt,amp in ((2,5,1.),(4,7,.55),(8,8,.26),(15,8,.11)):
    for _ in range(cnt):
        a=rng.random()*np.pi;i,j=int(round(f*np.cos(a))),int(round(f*np.sin(a)))
        if i==j==0:i=1
        g=((xx+wx*2/f)*i+(yy+wy*2/f)*j+rng.random())%1;tri=np.abs(g-.5)*2;gate=np.clip(noise(n,n/f/4)*2.2+.6,0,1);h+=amp/f*tri*gate*2;w_=np.hypot(i,j)*1.6/n*2;cr=np.maximum(cr,gate*amp**.4*np.clip(1-np.minimum(tri,1-tri)/w_,0,1))
h=B(h,.8);save('crease',np.repeat((.965-.05*B(cr,.7)+.006*noise(n,20))[...,None],3,2),h*.0062,.20,np.clip(.5+.06*cr,0,1))
print('surfaces',sorted((f.name,f.stat().st_size//1024) for f in out.iterdir()))
