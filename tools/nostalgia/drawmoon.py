# A ten-year-old's pencil moon, drawn a stroke at a time on toothy paper. What he looked at is the real near side.
# python tools/nostalgia/drawmoon.py   -> .work/moon.png, which goes into public/bedroom/moon-drawing.webp
import cv2,numpy as np,os,time
os.makedirs('.work',exist_ok=True)
t0=time.time();N=1536;C=N/2;R=N*.445;rg=np.random.default_rng(1969);S=N/1024
def blur(a,s):return cv2.GaussianBlur(a,(0,0),s)
def noise(s):
    a=blur(rg.standard_normal((N,N)).astype(np.float32),s);return a/a.std()
yy,xx=np.mgrid[0:N,0:N].astype(np.float32)
# --- paper: tooth, and how it takes the lead
tooth=.75*noise(.9)+.42*noise(1.6)+.20*noise(4.5);tooth=np.clip(.5+.20*tooth,0,1)
# --- what he saw, a bit out of true: seas simplified, pushed about
m=cv2.cvtColor(cv2.imread('public/bedroom/planets/moon.jpg'),cv2.COLOR_BGR2GRAY).astype(np.float32)/255;H,W=m.shape
wx,wy=noise(150)*13*S,noise(150)*13*S;u=(xx-C+wx)/R;v=-(yy-C+wy)/R;q=np.sqrt(u*u+v*v);k=np.where(q>.985,.985/np.maximum(q,1e-6),1);u*=k;v*=k;z=np.sqrt(np.maximum(1-u*u-v*v,0))
see=cv2.remap(blur(m,2.6),((np.arctan2(u,z)/(2*np.pi)+.5)*W).astype(np.float32),((.5-np.arcsin(v)/np.pi)*H).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP);see=blur(see,7*S)
ins=q<1;lo,hi=np.percentile(see[ins],[4,72]);dark=np.clip((hi-see)/(hi-lo),0,1);dark=dark**1.15*ins
L=np.zeros((N,N),np.float32)
def stroke(pts,w,p,tool='lead',soft=.5):
    """pts: n x 2; w: width in px; p: pressure at each point"""
    global L
    pts=np.asarray(pts,np.float32);x0,y0=np.floor(pts.min(0)-w*2-3).astype(int);x1,y1=np.ceil(pts.max(0)+w*2+3).astype(int);x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,N),min(y1,N)
    if x1-x0<2 or y1-y0<2:return
    a=np.zeros((y1-y0,x1-x0),np.float32);P=np.broadcast_to(np.asarray(p,np.float32),(len(pts),))
    for i in range(len(pts)-1):
        cv2.line(a,tuple(int(c) for c in ((pts[i]-(x0,y0))*8).round()),tuple(int(c) for c in ((pts[i+1]-(x0,y0))*8).round()),float((P[i]+P[i+1])/2),max(1,int(round(w))),cv2.LINE_AA if False else 8,3)
    a=blur(a,max(.55,min(1.5,w*soft*.32)));t=tooth[y0:y1,x0:x1]
    if tool=='lead':L[y0:y1,x0:x1]+=a*(.26+1.25*np.clip((t-.44+a*.52)/.42,0,1))
    else:L[y0:y1,x0:x1]*=1-np.clip(a*(.75+.5*(1-t)),0,.93)
at=lambda a,x,y:a[int(np.clip(y,0,N-1)),int(np.clip(x,0,N-1))]
def wob(n,s):   # an unsteady hand: slow drift, not jitter
    w=np.cumsum(rg.standard_normal(n));w-=np.linspace(w[0],w[-1],n);return w*s
def scribble(x,y,th,thr,step,w,p,turns,lmax,over=10):
    """to and fro without lifting the pencil, each turn as far as the grey goes, or a bit further"""
    d=np.array([np.cos(th),np.sin(th)]);n=np.array([-d[1],d[0]]);c=np.array([x,y],float);pts=[];ps=[];sg=1
    for j in range(turns):
        if at(dark,*c)<thr*.7:break
        e=[]
        for s in (-1,1):
            l=0
            while l<lmax and at(dark,*(c+d*s*l))>thr:l+=7*S
            e.append(c+d*s*(l+rg.normal(over*.2,over)))
        if sg<0:e.reverse()
        sg=-sg;bend=rg.normal(5,3)*S;M=8
        for i in range(M):
            f=i/(M-1);pts.append(e[0]*(1-f)+e[1]*f+n*bend*4*f*(1-f));ps.append(p*(.62+.38*np.sin(np.pi*min(1,f*1.15+.05)))*rg.uniform(.82,1.12))
        c=c+n*step*rg.uniform(.55,1.5)+d*rg.normal(0,5*S)+0;th2=rg.normal(0,.018);d=np.array([d[0]*np.cos(th2)-d[1]*np.sin(th2),d[0]*np.sin(th2)+d[1]*np.cos(th2)]);n=np.array([-d[1],d[0]])
    if len(pts)>10:stroke(pts,w,np.array(ps))
# 1. the side of the lead over everything, lightly, from the elbow
for i in range(430):
    a=rg.uniform(0,2*np.pi);r=R*np.sqrt(rg.uniform(0,.98));x,y=C+r*np.cos(a),C+r*np.sin(a);th=-.86+rg.normal(0,.10);l=rg.uniform(60,190)*S;f=np.linspace(-1,1,9);b=rg.normal(9,5)*S
    stroke(np.c_[x+f*l*np.cos(th)-np.sin(th)*b*(1-f*f)+wob(9,.8),y+f*l*np.sin(th)+np.cos(th)*b*(1-f*f)+wob(9,.8)],rg.uniform(6,13)*S,.070*(1-.6*f**2)*rg.uniform(.5,1.2))
# 2. the seas, each a patch at a time; he turns the paper now and then
cells=[(rg.uniform(0,N),rg.uniform(0,N),rg.choice([-.95,-.80,-.62,-1.15,.55],p=[.3,.3,.2,.12,.08])) for _ in range(26)]
def way(x,y):return min(cells,key=lambda c:(c[0]-x)**2+(c[1]-y)**2)[2]
ys,xs=np.where(dark>.36)
for layer,(thr,num,p,w,step) in enumerate([(.30,105,.15,3.6,9.5),(.45,95,.21,2.9,8),(.62,85,.30,2.6,7),(.78,42,.42,2.4,5.5)]):
    ys,xs=np.where(dark>thr+.05)
    if not len(ys):continue
    for i in range(num):
        j=rg.integers(len(ys));x,y=xs[j],ys[j];scribble(x,y,way(x,y)+rg.normal(0,.09)+(.5 if layer==2 and i%3==0 else 0),thr,step*S,w*S,p*rg.uniform(.75,1.15),int(rg.integers(7,24)),rg.uniform(34,80)*S,9*S)
# 3. a finger, dragged
for i in range(9):
    j=rg.integers(len(ys)) if len(ys) else 0;a=rg.uniform(0,6.28);r=R*np.sqrt(rg.uniform(0,.8));x,y=C+r*np.cos(a),C+r*np.sin(a);th=rg.uniform(-1.2,.5);l=rg.uniform(50,130)*S;mk=np.zeros((N,N),np.float32);f=np.linspace(-1,1,7);p=np.c_[x+f*l*np.cos(th)+wob(7,3),y+f*l*np.sin(th)+wob(7,3)]
    for a1,b1 in zip(p[:-1],p[1:]):cv2.line(mk,tuple(int(c) for c in a1),tuple(int(c) for c in b1),1.0,int(rg.uniform(24,44)*S))
    mk=blur(mk,9*S);n=int(46*S)|1;K=np.zeros((n,n),np.float32);cv2.line(K,(int(n/2-n/2*np.cos(th)),int(n/2-n/2*np.sin(th))),(int(n/2+n/2*np.cos(th)),int(n/2+n/2*np.sin(th))),1.0,3);K/=K.sum();L=L*(1-.62*mk)+blur(cv2.filter2D(L,-1,K),1.6)*.66*mk
# 4. craters. Real ones where he could find them, then more of his own
def crater(x,y,r,p=.5,fill=.3):
    p*=1.5
    x,y=C+x*R,C-y*R;r*=R;a0=rg.uniform(0,6.28);sq=rg.uniform(.78,.98);tl=rg.uniform(0,3.1)
    for j in range(2 if r>13*S else 1):   # round, and round again where the first go was wrong
        n=30;f=np.linspace(0,2*np.pi*rg.uniform(.93,1.13),n);rr=r*(1+.055*np.sin(2*f+rg.uniform(0,6))+.035*np.sin(3*f+rg.uniform(0,6)))+wob(n,.35*S)*min(1.6,r/16/S);X=rr*np.cos(f+a0);Y=sq*rr*np.sin(f+a0);g=rg.normal(0,1.5*S,2)
        stroke(np.c_[x+g[0]+X*np.cos(tl)-Y*np.sin(tl),y+g[1]+X*np.sin(tl)+Y*np.cos(tl)],rg.uniform(1.9,2.9)*S,p*(.72+.4*np.sin(f+1.2))*(1 if j==0 else .7))
    if r>7*S:   # the shadow in it: quick little strokes against one wall
        n=int(r/(2.3*S));P=[];
        for i in range(n):
            f=2.5+i/n*2.3;q0=np.array([x+r*.93*np.cos(f),y+r*sq*.93*np.sin(f)]);l=r*rg.uniform(.35,.75)*np.sin(np.pi*(i+.7)/(n+.6));P+=[q0,q0+np.array([l*.72,l*.70])+rg.normal(0,1.2*S,2)]
        if len(P)>3:stroke(P,2.0*S,p*rg.uniform(.6,.95))
    if r>22*S:   # ticks round the rim, like the ones in the atlas
        for f in np.arange(0,6.28,.33)+rg.normal(0,.07,20)[:len(np.arange(0,6.28,.33))]:
            l=r*rg.uniform(.13,.34);c,s=np.cos(f),np.sin(f);stroke([[x+c*r*1.08,y+s*r*1.08],[x+c*(r*1.08+l),y+s*(r*1.08+l)]],1.8*S,[p*.8,p*.2])
ty,tx=-.683,-.140
for i in range(23):   # rays, with the corner of the rubber
    a=rg.uniform(0,6.28);l=R*rg.uniform(.12,.58)*(1.25 if np.sin(a)<0 else .75);n=9;f=np.linspace(.07,1,n);px=C+tx*R+np.cos(a)*l*f+wob(n,1.6);py=C-ty*R+np.sin(a)*l*f+wob(n,1.6);stroke(np.c_[px,py],rg.uniform(4,10)*S,np.linspace(.85,.10,n)*rg.uniform(.6,1),'rubber',.35)
for x,y,r,p,f in [(tx,ty,.055,.62,.4),(-.335,.167,.050,.56,.4),(-.61,.14,.030,.5,.3),(-.10,.785,.043,.62,.9),(-.235,-.965*.86,.066,.46,.3),(.44,-.36,.040,.42,.3),(.42,-.27,.032,.42,.3),(-.03,-.16,.046,.44,.3),(-.045,-.235,.034,.42,.3),(-.62,.40,.022,.55,.2),(.31,.69,.036,.44,.3),(.86,-.15,.05,.4,.3)]:crater(x,y,r,p,f)
for i in range(58):
    a=rg.uniform(0,6.28);r=np.sqrt(rg.uniform(.02,.86));x,y=r*np.cos(a),r*np.sin(a)
    if at(dark,C+x*R,C-y*R)>.55 and rg.random()<.8:continue
    crater(x,y,rg.choice([.008,.011,.015,.021,.028],p=[.3,.27,.22,.14,.07])*rg.uniform(.8,1.2),rg.uniform(.28,.56))
for i in range(70):   # dots, pressed and turned
    a=rg.uniform(0,6.28);r=R*np.sqrt(rg.uniform(0,.9));x,y=C+r*np.cos(a),C+r*np.sin(a);stroke([[x,y],[x+rg.normal(0,2),y+rg.normal(0,2)],[x+rg.normal(0,2),y+rg.normal(0,2)]],rg.uniform(2,3.6)*S,rg.uniform(.3,.7))
# 5. to make it round: strokes that follow the edge, thicker towards the lower right
for i in range(210):
    a=.42+rg.normal(0,.62);d=abs(rg.normal(0,.085));r=R*(.985-d);l=rg.uniform(.07,.24);f=np.linspace(a-l,a+l,10);rr=r+wob(10,.7*S)+(f-a)*rg.normal(0,20)*S;stroke(np.c_[C+rr*np.cos(f),C+rr*np.sin(f)],rg.uniform(2.6,6)*S,.27*np.exp(-d*6)*np.exp(-((a-.42)/.85)**2)*(1-.55*np.linspace(-1,1,10)**2)*rg.uniform(.6,1.2))
# 6. drawn round a bowl; the bowl slipped
for j,(p,a0,l,dx,dy,dr) in enumerate([(.62,-2.2,6.05,0,0,0),(.42,.6,2.2,3.5,-2.5,3),(.30,3.4,1.1,-3,2,-4)]):
    n=120;f=np.linspace(a0,a0+l,n);r=R*.992+dr*S+wob(n,.16*S)+1.6*S*np.sin(5*f+j);stroke(np.c_[C+dx*S+r*np.cos(f),C+dy*S+r*np.sin(f)],2.6*S,p*(.78+.22*np.sin(3*f+1))*np.clip(np.minimum(f-a0,a0+l-f)*9,.25,1))
# --- lead on paper
tone=1-np.exp(-1.18*L);tone+=.012*blur(tone,14*S)
paper=np.array([213,229,238],np.float32)/255;lead=np.array([70,64,62],np.float32)/255   # b g r
img=paper*(1+.030*noise(60)[...,None]*.5+.022*(tooth[...,None]-.5));img=img*(1-tone[...,None])+lead*tone[...,None]
img+=(.05*np.clip(tone-.72,0,1))[...,None]   # a shine where it is thick
# a very small flag, in felt pen, where they came down: 0.7 N 23.5 E
fx,fy=C+.398*R,C-.012*R
def pen(pts,w,c,al=.86):
    a=np.zeros((N,N),np.float32);pts=np.asarray(pts,float)
    for p,q0 in zip(pts[:-1],pts[1:]):cv2.line(a,tuple(int(v) for v in (p*8).round()),tuple(int(v) for v in (q0*8).round()),1.0,max(1,int(round(w*S))),8,3)
    a=(blur(a,.8)*al*(.86+.28*tooth))[...,None].clip(0,1);img[:]=img*(1-a)+np.array(c,np.float32)/255*img.clip(.55,1)*a
q0=lambda *p:[[fx+x*S*1.25,fy+y*S*1.25] for x,y in p]
pen(q0((0,0),(1,-14),(0,-29),(1,-43)),2.4,(48,40,38));pen(q0((2,-42),(13,-40),(25,-43),(24,-34),(25,-27),(13,-25),(2,-27)),2.2,(48,40,38));
for y in (-38,-33.5,-29):pen(q0((4,y),(12,y+1.2),(22,y-.8)),2.2,(40,42,196))
pen(q0((4,-39),(9,-35),(4,-34),(10,-38)),3.0,(170,84,40))
pen(q0((-9,1),(0,-2),(10,2)),1.8,(48,40,38),.6)
# the hole the compass... no: a crease, from being in his pocket
f=(xx-C)*.31+(yy-C)*.95-46*S+6*np.sin(xx/170);img*=(1-.075*np.exp(-(f/(1.5*S))**2)+.05*np.exp(-((f-4*S)/(2.2*S))**2))[...,None]
# --- cut out with blunt scissors: straight snips, never quite on the line, a little white left outside it
n=61;an=np.sort(np.linspace(0,2*np.pi,n,endpoint=False)+rg.normal(0,.035,n));rr=R*1.012+np.abs(rg.normal(0,3.0,n))*S+5*S*np.sin(2*an+.6);rr[7]-=13*S;rr[29]-=9*S
P=np.c_[C+rr*np.cos(an),C+rr*np.sin(an)];al=np.zeros((N,N),np.float32);cv2.fillPoly(al,[(P*8).round().astype(np.int32)],1.0,8,3);al=blur(al,.9)
edge=np.clip(1-blur(al,3*S),0,1)*al;img*=(1-.16*edge)[...,None]
o=np.dstack([img.clip(0,1),al]);o=cv2.resize((o*255).astype(np.uint8),(1024,1024),interpolation=cv2.INTER_AREA);cv2.imwrite('.work/moon.png',o)
bg=np.full((1024,1024,3),(150,158,196),np.float32);a=o[...,3:]/255.;cv2.imwrite('.work/moon.jpg',bg*(1-a)+o[...,:3]*a,[1,92]);print('%.0f s'%(time.time()-t0))
