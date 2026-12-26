# Paints the stones of carriages 01 and 02: colour, relief (as a normal map) and dullness.
# Everything tiles. Nothing is photographed; each layer is something that happens to stone.
import numpy as np,sys
from PIL import Image
N=1024
rng=np.random.default_rng(7)
fx,fy=np.meshgrid(np.fft.fftfreq(N)*N,np.fft.rfftfreq(N)*N,indexing='ij')
def spec(slope,lo=1,hi=400,ax=1,ay=1,seed=None):
    r=np.random.default_rng(seed) if seed is not None else rng
    f=np.sqrt((fx/ax)**2+(fy/ay)**2);f[0,0]=1
    a=f**-slope*(f>=lo)*np.exp(-(f/hi)**4)
    z=np.fft.irfft2(np.fft.rfft2(r.standard_normal((N,N)))*a.astype(complex),s=(N,N))
    return (z-z.mean())/z.std()
def warp(img,dx,dy):
    y,x=np.mgrid[0:N,0:N].astype(float);x=(x+dx)%N;y=(y+dy)%N
    x0=np.floor(x).astype(int)%N;y0=np.floor(y).astype(int)%N;u=x-np.floor(x);v=y-np.floor(y);x1=(x0+1)%N;y1=(y0+1)%N
    return (img[y0,x0]*(1-u)+img[y0,x1]*u)*(1-v)+(img[y1,x0]*(1-u)+img[y1,x1]*u)*v
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def dots(n,rmin,rmax,stretch=1,seed=1):
    # scattered soft pits, tiling
    r=np.random.default_rng(seed);out=np.zeros((N,N))
    for _ in range(n):
        R=rmin+(rmax-rmin)*r.random()**3;w=int(R*stretch*1.6)+2;h=int(R*1.6)+2;cx,cy=r.integers(0,N,2)
        yy,xx=np.mgrid[-h:h+1,-w:w+1];a=r.random()*.5-.25
        X=(xx*np.cos(a)+yy*np.sin(a))/stretch;Y=-xx*np.sin(a)+yy*np.cos(a)
        d=np.sqrt(X*X+Y*Y)/R;m=1-ss(.55,1.1,d)
        ix=(cx+xx)%N;iy=(cy+yy)%N;out[iy,ix]=np.maximum(out[iy,ix],m*(.4+.6*r.random()))
    return out
def save(name,col,height,rough,metres,strength=1.,size=1024):
    px=metres/N
    gx=(np.roll(height,-1,1)-np.roll(height,1,1))/(2*px);gy=(np.roll(height,-1,0)-np.roll(height,1,0))/(2*px)
    n=np.dstack([-gx*strength,gy*strength,np.ones_like(gx)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    # colour is relative to the stone's own, .5 grey being unchanged
    Image.fromarray((np.clip(col*.5,0,1)*255+.5).astype(np.uint8)).resize((size,size),3).save(f'public/stone/{name}.webp',quality=90,method=6)
    m=np.dstack([n[...,0]*.5+.5,n[...,1]*.5+.5,np.clip(rough,0,1)])
    Image.fromarray((m*255+.5).astype(np.uint8)).resize((size,size),3).save(f'public/stone/{name}-n.webp',quality=92,method=6)
import os;os.makedirs('public/stone',exist_ok=True)
def tint(v,warm):
    # variation in brightness and, apart from it, in warmth
    return np.dstack([1+v+warm*.5,1+v+warm*.06,1+v-warm*.62])
# Limestone, 1.4 m: faint bedding, iron clouds, fossil grit, tool-dressed face, pits
bed=warp(spec(1.1,2,60,1.1,7),spec(2,1,9)*22,spec(2,1,9)*16);cloudy=spec(1.7,1,16);fine=spec(.55,40,460);grit=spec(.2,150,500)
pits=dots(1300,.9,3.2,1.7,3)+dots(26,3,6,2.4,4);pits=np.clip(pits,0,1);shell=dots(300,1,3.2,2.6,9)
v=.022*bed+.020*cloudy+.018*fine+.012*grit-.20*pits+.04*shell;w=.018*spec(1.6,1,20)+.010*bed+.05*pits
h=.00020*spec(1.3,3,40)+.00010*fine+.000060*grit-.0019*pits
save('lime',tint(v,w),h,.5+.05*fine+.035*cloudy+.22*pits,1.4)
# Lime plaster, 2.0 m: the sweep of the float, hairline shrinkage, chalky bloom
sweep=warp(spec(1.5,2,40,1,3),spec(2,1,6)*40,spec(2,1,6)*40);d1=spec(1.7,2,22);d2=spec(1.7,2,22)
crack=np.exp(-(np.abs(warp(spec(1.9,2,30),d1*9,d2*9))/.012)**1.2)*ss(.55,1.3,spec(2,1,5))
v=.022*spec(1.8,1,12)+.012*sweep+.007*spec(.4,80,480)-.16*crack;w=.020*spec(1.8,1,9)
h=.00055*sweep+.00016*spec(.9,12,120)+.000030*spec(.2,150,500)-.0005*crack
save('plaster',tint(v,w),h,.5+.03*sweep+.03*spec(1.5,1,14),2.0)
# Paving, 1.8 m: honed, cloudy marble-limestone with soft veins, scuffed where it is walked
d1=spec(2.1,1,14);d2=spec(2.1,1,14)
vein=np.exp(-(np.abs(warp(spec(1.9,1,18),d1*30,d2*30))/.05)**1.1)*ss(-.2,1.4,spec(2,1,6));thin=np.exp(-(np.abs(warp(spec(1.8,2,34),d2*22,d1*22))/.022)**1.1)*ss(.1,1.4,spec(2,1,8))
v=.035*spec(1.6,1,24)+.014*spec(.6,40,460)-.13*vein-.10*thin-.10*np.clip(dots(500,1,4,1.6,12),0,1);w=.028*spec(1.7,1,14)+.05*vein
scr=np.abs(warp(spec(.7,30,460,1,14),d1*8,d2*8));scr=ss(1.7,2.6,scr)
h=.00016*spec(1.5,2,30)+.000022*spec(.4,60,480)-.0009*np.clip(dots(500,1,4,1.6,12),0,1)-.00003*scr
save('paving',tint(v,w),h,.5+.055*spec(1.5,1,26)+.09*scr+.03*spec(.3,60,480)+.10*vein,1.8)

# Oak, laid in herringbone, 1.68 m: every block cut from another board, worn down the middle of
# the room, the joints dark. The picture is turned by an eighth when it is laid.
M=2040;W=M//24;R=6
def big(z):return np.asarray(Image.fromarray(z.astype(np.float32)).resize((M,M),3))
grain=warp(spec(1.0,2,420,1,26),spec(2,1,10)*5,spec(2,1,10)*9);fib=spec(.5,60,500,1,30);rings=np.sin(warp(spec(2.2,1,20,1,5),spec(2,1,8)*8,spec(2,1,8)*20)*9)
pore=ss(1.5,2.4,spec(.6,60,500,1,16))
Y,X=np.mgrid[0:M,0:M];cx=X//W;cy=Y//W;k=(cx-cy)%(2*R);hor=k<R
ax=np.where(hor,cx-k,cx);ay=np.where(hor,cy,cy-(2*R-1-k))
ax%=24;ay%=24
idn=(ax*37+ay*101+hor*17);r=np.random.default_rng(5).random((4,24*37+24*101+40))
A,B,Cc,Dd=[q[idn] for q in r]
lx=np.where(hor,(X-(cx-k)*W),(Y-(cy-(2*R-1-k))*W));ly=np.where(hor,Y%W,X%W)
gx=((lx*.5+A*N).astype(int)+0)%N;gy=((ly*.5+B*N).astype(int))%N
g=grain[gy,gx];f=fib[gy,gx];ri=rings[gy,gx];po=pore[gy,gx]
edge=np.minimum(np.minimum(ly,W-1-ly),np.minimum(lx,W*R-1-lx)).astype(float)
gap=1-ss(.6,2.6,edge);soft=1-ss(1,9,edge)
wear=big(spec(1.7,1,10));dirt=big(spec(1.4,2,40))
v=.050*g+.020*f+.030*ri-.10*po+.17*(Cc-.5)-.72*gap-.05*soft+.035*wear+.02*dirt;w=.10*(Dd-.5)+.02*g+.05*po
h=-.0016*gap-.0005*soft-.00012*po+.00002*f+.0006*(A-.5)*(lx/(W*R)-.5)+.0006*(B-.5)*(ly/W-.5)
N_=N;N=M
save('parquet',tint(v,w),h,.5+.07*wear+.05*dirt+.10*po+.25*gap+.05*(Dd-.5),1.68,1,2048)
N=N_
