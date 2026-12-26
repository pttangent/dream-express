# Paints what carriage 09 needs and the others have not got: marble, plaster put on by hand, and an eye.
# Nothing is photographed. The brushes are the ones stone-paint.py uses.
import numpy as np,sys,subprocess
JOBS=['marble','render','iris','sclera']
if len(sys.argv)<2:sys.exit(max(p.wait() for p in [subprocess.Popen([sys.executable,__file__,j]) for j in JOBS]))
job=sys.argv[1]
from PIL import Image,ImageDraw,ImageFilter
src=open('tools/stone-paint.py',encoding='utf8').read().split('# Limestone')[0].replace('N=1024','N=2048')
exec(src)
from scipy.ndimage import gaussian_filter as blur
g=lambda z,s:blur(z,s,mode='wrap')
d1=spec(2.0,1,20);d2=spec(2.0,1,20)
if job=='marble':
    # Marble, 2.4 m: grey cloud, then veins that were cracks once: a few long ones, each with finer ones beside it
    d3=spec(1.6,6,90)
    # They run all one way, as the hill was pressed, part and meet again; between them a net of thread-thin ones
    yy,xx=np.mgrid[0:N,0:N]/N
    def run(kx,ky,push,wide,where,seed):
        f=(xx*kx+yy*ky)+push*spec(2.0,1,9,seed=seed)+push*.33*spec(1.7,5,40,seed=seed+1)+.012*spec(1.1,20,200,seed=seed+2)
        d=np.abs((f%1)-.5);return np.exp(-(d/(wide*(.35+1.3*ss(-1.2,1.4,spec(1.9,2,14,seed=seed+3)))))**.85)*where
    vein=np.clip(run(1,2,.16,.0075,ss(-.9,.8,spec(1.9,1,7,seed=5)),40)*.95+run(3,4,.20,.0060,ss(-.1,1.3,spec(1.8,2,10,seed=6)),50)*.75+run(-3,5,.24,.0050,ss(.3,1.5,spec(1.8,2,12,seed=7)),60)*.55+run(7,9,.45,.0085,ss(.1,1.5,spec(1.7,3,16,seed=8)),70)*.38,0,1)
    halo=np.clip(g(vein,10)*1.6+g(vein,36)*1.2,0,1)
    cloud=spec(1.9,1,20);crys=spec(.15,300,900)
    v=-.46*vein-.20*halo+.022*cloud+.006*crys;w=.020*spec(1.8,1,9)+.05*vein*ss(-.2,1,spec(2,1,8))
    scr=np.abs(warp(spec(.7,60,900,1,18),d1*8,d2*8));scr=ss(2.0,2.9,scr)
    save('marble',tint(v,w),.000010*spec(1.2,3,60)+.0000015*scr,.5+.04*spec(1.6,1,30)+.10*scr+.06*vein,2.4,1,2048)

if job=='render':
    # Plaster, 2.4 m, put on with a steel float by someone in no hurry: flat passes that overlap, ridges where the edge
    # lifted, sand that dragged, a few cracks as fine as hair
    r=np.random.default_rng(31);F_=N;N=N//2;acc=np.zeros((N,N));edge=np.zeros((N,N))
    for k in range(210):
        L=int(r.uniform(120,310));W=int(r.uniform(35,75));a=r.normal(.35,.55)+(np.pi/2 if r.random()<.3 else 0);cx,cy=r.integers(0,N,2);R=int(np.hypot(L,W))+4
        yy,xx=np.mgrid[-R:R+1,-R:R+1];X=xx*np.cos(a)+yy*np.sin(a);Y=-xx*np.sin(a)+yy*np.cos(a)+(X/L)**2*r.uniform(-20,20)
        m=(1-ss(.93,1.0,np.abs(Y)/W))*(1-ss(.80,1.0,np.abs(X)/L));tilt=r.uniform(-1,1)*Y/W+r.uniform(-.5,.5)*X/L+r.normal(0,.5)
        iy=(cy+yy)%N;ix=(cx+xx)%N;old=acc[iy,ix];acc[iy,ix]=old*(1-m)+(old*.35+tilt)*m
        lip=np.exp(-((np.abs(Y)/W-.965)/.018)**2)*(1-ss(.8,1,np.abs(X)/L))*r.uniform(0,1);e=edge[iy,ix]*(1-.7*m);edge[iy,ix]=np.maximum(e,lip)
    up=lambda z:np.kron(z,np.ones((2,2)));N=F_;acc=g(up(acc),2.2);acc-=acc.mean();acc/=acc.std();edge=g(up(edge),1.2)
    sand=spec(.35,120,800);pin=dots(1500,1.2,4.0,1.5,5)*ss(-.2,1.2,spec(1.5,2,20))
    hair=np.exp(-(np.abs(warp(spec(1.8,3,40),d1*20,d2*20))/.010)**1.2)*ss(.7,1.5,spec(2,1,6))
    v=.040*spec(1.7,1,14)+.013*acc+.020*edge+.010*sand-.20*np.clip(pin,0,1)-.26*hair;w=.022*spec(1.8,1,9)+.012*acc
    h=.00030*acc+.00034*edge+.000030*sand-.0009*np.clip(pin,0,1)-.0007*hair+.0011*spec(2.0,1,8)
    save('render',tint(v,w),h,.5+.05*acc-.07*edge+.03*sand+.10*np.clip(pin,0,1),2.4,1,2048)


if job=='iris':
    # the iris, looked at straight on
    M=1024;yy,xx=np.mgrid[0:M,0:M];x=(xx+.5)/M*2-1;y=(yy+.5)/M*2-1;R=np.hypot(x,y);A=(np.arctan2(y,x)/(2*np.pi))%1
    def polar(sl,lo,hi,ax,ay,swirl=0,k=1):
        # noise wound round the centre: fine across the threads, long along them
        z=spec(sl,lo,hi,ay,ax);u=(A+swirl)*N%N;v=(R*N*.5*k)%N
        a0=u.astype(int)%N;b0=v.astype(int)%N;fu=u-np.floor(u);fv=v-np.floor(v);a1=(a0+1)%N;b1=(b0+1)%N
        return (z[b0,a0]*(1-fu)+z[b0,a1]*fu)*(1-fv)+(z[b1,a0]*(1-fu)+z[b1,a1]*fu)*fv
    wave=polar(1.8,2,30,3,1)*.0045
    threads=polar(.5,40,420,30,1,wave);cords=polar(1.0,24,140,16,1,wave*1.4);lumps=polar(1.6,6,60,2.4,1)
    ruff=.40+.028*polar(1.6,3,26,1,40);outer=ss(0,.06,R-ruff)
    pits=ss(.75,1.7,polar(1.3,10,60,3.2,1))*np.exp(-((R-ruff-.09)/.10)**2)
    height=.5+.16*cords+.10*threads+.10*lumps-.5*pits+.30*np.exp(-((R-ruff)/.035)**2)-.25*ss(.86,1,R)
    base=np.array([.070,.125,.135]);pale=np.array([.44,.54,.50]);amber=np.array([.43,.215,.050]);dark=np.array([.030,.042,.050])
    t=np.clip(.34+.30*cords+.26*threads,0,1)[...,None]
    c=base*(1-t)+pale*t
    sun_=np.clip((1-ss(-.05,.17,R-ruff+.05*lumps))*(.75+.3*cords)+.55*ss(1.2,2.2,polar(1.5,4,30,2,1))*(1-ss(.6,.85,R)),0,1)[...,None]
    c=c*(1-sun_)+amber*(.55+.9*t)*sun_
    c*=(1-.75*pits)[...,None]*(1-.35*np.exp(-((R-ruff+.03)/.03)**2))[...,None]
    ring=ss(.80,.99,R+.018*lumps)[...,None];c=c*(1-ring)+dark*ring
    c*=(1-.8*(1-ss(.17,.26,R)))[...,None]
    lin=np.clip(c,0,1);srgb=np.where(lin<=.0031308,lin*12.92,1.055*lin**(1/2.4)-.055)
    Image.fromarray((np.clip(srgb,0,1)*255+.5).astype(np.uint8)).save('public/weird/iris.webp',quality=90,method=6)

if job=='sclera':
    # the white of it, unrolled: across, once round the axis; down, from the front to the back
    W_,H_=4096,2048;im=Image.new('L',(W_,H_),0);deep=Image.new('L',(W_,H_),0);r=np.random.default_rng(12)
    def vessel(d,u,t,dt,w,a,gen=0):
        # comes from behind and looks for the rim of the iris; wriggles, forks, and thins out
        pts=[];turn=0;head=0
        for i in range(400):
            pts.append((u*W_,t/np.pi*H_));turn=turn*.72+r.normal(0,.075);head=head*.90+turn
            st=max(.18,np.sin(t));u+=np.sin(head)*.011/st*.55/(2*np.pi)*2;t-=np.cos(head)*.011*dt;w*=.9905
            if t<.70+.14*r.random() or w<.55 or t>3.0:break
            if gen<4 and r.random()<.040:vessel(d,u,t,dt*r.uniform(.75,1.05),w*r.uniform(.45,.75),a*.86,gen+1)
        if len(pts)<3:return
        for off in (-W_,0,W_):
            q=[(x+off,y) for x,y in pts]
            for i in range(len(q)-1):d.line([q[i],q[i+1]],fill=int(255*a),width=max(1,int(w*(1-.55*i/len(q))+.5)))
    for k in range(44):vessel(ImageDraw.Draw(im),r.random(),r.uniform(1.5,2.6),1,r.uniform(1.6,5.0),r.uniform(.30,.80))
    for k in range(46):vessel(ImageDraw.Draw(deep),r.random(),r.uniform(1.3,2.7),1,r.uniform(4,10),r.uniform(.3,.6))
    sharp=np.asarray(im.filter(ImageFilter.GaussianBlur(.9)).resize((2048,1024),1),float)/255;soft=np.asarray(im.filter(ImageFilter.GaussianBlur(9)).resize((2048,1024),1),float)/255;blue=np.asarray(deep.filter(ImageFilter.GaussianBlur(7)).resize((2048,1024),1),float)/255
    ang=(np.arange(1024)+.5)[:,None]/1024*np.pi*np.ones((1,2048));n2=np.asarray(Image.fromarray(spec(1.8,1,40).astype(np.float32)).resize((2048,1024),3))
    white=np.array([.80,.765,.715]);pink=np.array([.74,.47,.40]);back=ss(1.0,2.3,ang+.10*n2)[...,None]
    c=white*(1+.030*n2[...,None])*(1-back*.62)+pink*back*.62
    c=c*(1-.55*np.clip(soft*1.5,0,1)[...,None]*np.array([.25,.80,.85]));c=c*(1-np.clip(sharp*1.05,0,.92)[...,None]*np.array([.38,.93,.95]));c=c*(1-.30*blue[...,None]*np.array([.9,.55,.28]))
    srgb=np.clip(np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-6,1)**(1/2.4)-.055),0,1)
    Image.fromarray((srgb*255+.5).astype(np.uint8)).save('public/weird/sclera.webp',quality=90,method=6)
