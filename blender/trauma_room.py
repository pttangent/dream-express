"""Room 06, modelled piece by piece. See docs/traumacore/design.md for what is left out, and why."""
import json,math,numpy as np
from math import sin,cos,pi
from pathlib import Path
from trauma_kit import *
import trauma_kit as K
import trauma_things as things
ROOT=Path(__file__).resolve().parents[1]
G=json.load(open(ROOT/'.work/room6.json'))
HALF,FRONT,BACK,LINE,EYE=G['HALF'],G['FRONT'],G['BACK'],G['LINE'],G['EYE'];LEN=BACK-FRONT;OWN=1.81
_z=np.array(G['zs'])[::-1];_l=np.array(G['lid'])[::-1]
lid=lambda z:np.interp(z,_z,_l)
_t={k:np.array([lin(c) for c in v])[::-1] for k,v in G['tones'].items()}
def tone(k,z):return np.stack([np.interp(z,_z,_t[k][:,i]) for i in range(3)],-1)
fade=lambda z:float(np.clip((1.5-z)/12,0,1))
wood=lambda z:tone('wood',z)
r=np.random.default_rng(606);U=lambda a,b:float(r.uniform(a,b));pick=lambda a:a[int(r.integers(len(a)))]
PINK,ROSE,MILK,WHITE,BLACK=0xf8c4d1,0xee94ae,0xfdf1ee,0xfffafa,0x2b2228
STEEL,CHROME,ALU=0xd6d1cb,0xd3d8da,0xe4e6e7   # stainless, chromium, anodised aluminium
frame=lambda z:mixc(0xf5b6c6,0xf9d0da,fade(z))

@piece
def shell():
    t=lambda k:(lambda P:tone(k,P[:,2]))
    zz=lambda a,b:max(1,int(abs(a-b)/.25))
    surf('floor',lambda u,v:(-HALF+2*HALF*v,0*u,BACK-LEN*u),66,18,0,kind='a',size=(LEN,2*HALF),tint=lambda P:np.tile(lin(0xffffff),(len(P),1)),uv=lambda u,v:(-HALF+2*HALF*v,-(BACK-LEN*u)),dens=1.12,to=(0,1,0))
    surf('wall',lambda u,v:(-HALF+2*HALF*v,lid(BACK-LEN*u),BACK-LEN*u),165,4,0,kind='a',size=(LEN,2*HALF),tint=t('lid'),dens=.7,to=(0,-1,0))
    def wall(x,z0,z1,y0,y1,k,top=False,dens=1):
        Y=(lambda z:lid(z)+.02) if top else (lambda z:y1+0*z)
        surf('wall',lambda u,v:(x+0*u,y0+(Y(z0+(z1-z0)*u)-y0)*v,z0+(z1-z0)*u),zz(z0,z1),2,0,kind='a',size=(abs(z1-z0),(max(Y(np.array([z0,z1])))-y0)),tint=t(k),uv=lambda u,v:(z0+(z1-z0)*u,y0+(Y(z0+(z1-z0)*u)-y0)*v),dens=dens,to=(-x,0,0))
    E_=G['BEAMS'][-1]
    for a,b,l in ((BACK,E_,LINE),(E_,FRONT,OWN)):wall(-HALF,a,b,0,l,'pink');wall(-HALF,a,b,l,0,'cream',True,.8)
    wall(HALF,BACK,FRONT,0,1,'pink')
    z=BACK
    for a,b in [*G['WINDOWS'],(FRONT,FRONT)]:
        if z-a>.02:wall(HALF,z,a,1,LINE,'pink');wall(HALF,z,a,LINE,0,'cream',True)
        z=b
    for a,b in G['WINDOWS']:
        surf('wall',lambda u,v:(HALF+0*u,lid(a+(b-a)*u)-.17+.19*v,a+(b-a)*u),12,1,0,kind='a',size=(a-b,.19),tint=t('cream'),to=(-1,0,0))
        # reveals: soffit and the two cheeks
        surf('paint',lambda u,v:(HALF+.2*v,lid(a+(b-a)*u)-.17,a+(b-a)*u),14,2,MILK,to=(0,-1,0))
        for q,d in ((a,-1),(b,1)):surf('paint',lambda u,v:(HALF+.2*v,1+(lid(q)-1.17)*u,q+0*u),10,2,MILK,to=(0,0,d))
    # rear wall
    surf('wall',lambda u,v:(-HALF+2*HALF*u,LINE*v,BACK+0*u),10,4,0,kind='a',size=(2*HALF,LINE),tint=t('pink'),uv=lambda u,v:(4.4*u,1.6*v),to=(0,0,-1))
    surf('wall',lambda u,v:(-HALF+2*HALF*u,LINE+(lid(BACK)+.02-LINE)*v,BACK+0*u),10,4,0,kind='a',size=(2*HALF,1.4),tint=t('cream'),uv=lambda u,v:(4.4*u,1.4*v),to=(0,0,-1))
    # skirting of glazed tile, a tile to each 15 cm
    for s in (-1,1):
        for k in range(110):
            z=BACK-.075-k*.15
            if s<0 and (abs(z-3.35)<.36):continue
            box('ceramic',(s*(HALF-.007),.052,z),(.014,.104,.147),mixc(0xf5b9c7,0xf9d1da,fade(z)+U(-.05,.05)),.003,cell=.2)
    # cove, picture rail; lace on the line that everybody reaches
    n=110;zs=np.linspace(BACK,FRONT,n+1)
    for s in (-1,1):
        prof=[(0,-.085),(.010,-.085),(.012,-.070),(.024,-.052),(.045,-.026),(.062,-.012),(.066,0),(.066,.03)]
        for (x0,y0),(x1,y1) in zip(prof,prof[1:]):surf('paint',lambda u,v,x0=x0,y0=y0,x1=x1,y1=y1:(s*(HALF-(x0+(x1-x0)*v)),lid(BACK-LEN*u)+y0+(y1-y0)*v,BACK-LEN*u),n,1,MILK,to=(-s,-1,0))
    runs=[(-HALF,BACK,FRONT)]+[(HALF,p,q) for p,q in [(BACK,3.5),(1.1,.55),(-2.2,-2.8),(-5.6,-6.2),(-8.8,-9.4),(-12,FRONT)]]
    for x,p,q in runs:
        s=-1 if x<0 else 1;cuts=[p]+[z+k for z in G['BEAMS'] for k in (.13,-.13) if q<z+k<p]+[q]
        if x<0:cuts=[p]+[k for z in G['BEAMS'] for k in (z+.13,z-.13)]+[q]
        for a,b in zip(cuts[::2],cuts[1::2]) if x<0 else [(p,q)]:
            if a-b<.05:continue
            blk=[(a,b)]
            if x<0:
                for h0,h1 in ((-.30,2.30),(-6.28,-8.82),(.42,-2.32)):
                    blk=[w for u0,u1 in blk for w in ((u0,min(u0,max(u1,max(h0,h1)))),(max(u1,min(u0,min(h0,h1))),u1)) if w[0]-w[1]>.03]
            ln=OWN if x<0 and b<G['BEAMS'][-1] else LINE
            for a,b in blk:
                box('paint',(x-s*.006,ln+.004,(a+b)/2),(.012,.018,a-b),MILK,.004,cell=.15)
                m=max(2,int((a-b)/.06));surf('lace',lambda u,v:(x-s*(.0045+.003*np.sin(u*(a-b)*52)*v),ln-.004-.036*v,a+(b-a)*u),m*2,2,WHITE,uv=lambda u,v:((a+(b-a)*u)/.24,1-v),to=(-x,0,0))
    for z in G['BEAMS']:
        c=float(lid(z))
        for s in (-1,1):box('wall',(s*(HALF-.09),c/2,z),(.18,c,.26),tone('cream',z)*.55+tone('pink',z)*.45,.008,atlas=True,skip='yY')
        box('wall',(0,c-.045,z),(2*HALF,.09,.22),tone('lid',z),.006,atlas=False,cell=.16,skip='Y')

def screw(p,rr,k=.0045,c=CHROME):
    with at(p,rr):dome('metal',(0,0,0),k,k*.45,c,seg=8);box('metal',(0,k*.42,0),(k*1.3,k*.14,k*.22),0x6d6668,0,cell=1,skip='y')
def disc(mat,p,rad,col,rr,seg=8,h=0,b=0):
    """only the part of a bolt, a washer or a hole that is ever seen"""
    with at(p,rr):lathe(mat,([(rad,0),(rad,h-b)] if h else [])+[(rad-b,h),(0,h)],col,seg)
def edging(w,d,y,c):
    """the soft band pressed round a desk top: flush above, round outside, tucked in below"""
    q=rrect(w,d,.022,4);n=[(cos((k+i/4)*pi/2),sin((k+i/4)*pi/2)) for k in range(4) for i in range(5)];m=len(q);p=[];nn=[]
    for i in range(m):
        a,b=q[i],q[(i+1)%m];k=max(1,int(np.linalg.norm(b-a)/.13+.99))
        for j in range(k):t=j/k;p.append(a+(b-a)*t);v=np.array(n[i])*(1-t)+np.array(n[(i+1)%m])*t;nn.append(v/np.linalg.norm(v))
    p=np.array(p+p[:1]);nn=np.array(nn+nn[:1]);pr=[(-.0110,.0112,-.05,1),(.0035,.0117,.10,1),(.0078,.0092,.70,.75),(.0101,.0040,.97,.25),(.0101,-.0030,.97,-.25),(.0076,-.0086,.65,-.75),(.0025,-.0110,.05,-1),(-.0040,-.0110,0,-1)]
    P=np.stack([np.stack([p[:,0]+nn[:,0]*o,np.full(len(p),y+u),p[:,1]+nn[:,1]*o],1) for o,u,_,_ in pr],1);N=np.stack([np.stack([nn[:,0]*a,np.full(len(p),b),nn[:,1]*a],1) for _,_,a,b in pr],1);l=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]);emit('rubber',P.reshape(-1,3),N.reshape(-1,3),np.stack([np.repeat(l,8),np.tile(np.arange(8)*.006,len(p))],1),gridf(len(p)-1,7),c)
@piece
def windows():
    for a,b in G['WINDOWS']:
        l=a-b;m=(a+b)/2;X=HALF+.075;n=4 if l>2 else 3;T=lambda z:lid(z)-.17
        # sill board with a rounded nose over a drip rail
        box('paint',(HALF+.03,.995,m),(.36,.030,l+.13),MILK,.009,cell=.10);box('paint',(HALF-.128,.972,m),(.018,.022,l+.10),0xf7dfe2,.004,cell=.2)
        for x,w in ((HALF+.045,.014),(HALF+.075,.014),(HALF+.105,.014)):box('metal',(x,1.018,m),(w*.4,.016,l),ALU,.001,cell=.3)
        def member(p,q,w,d,x=X,c=MILK):
            p,q=np.array(p,float),np.array(q,float);v=q-p;L=np.linalg.norm(v);ang=math.atan2(-v[1],v[0]) if 0 else math.atan2(v[1],-v[0])
            with at(((x),(p[1]+q[1])/2,(p[0]+q[0])/2),(math.atan2(v[1],-v[0]) if abs(v[0])>1e-6 else pi/2,0,0)):
                box('paint',(0,0,0),(d,w,L),c,.003,cell=.12);
                for s in (-1,1):box('rubber',(-d*.22,s*(w/2+.0015),0),(d*.34,.004,L-.004),0xa99da0,.001,cell=.3)
        for k in range(n+1):
            z=a-l*k/n;e=k in (0,n);zc=z+(-.02 if k==0 else .02 if k==n else 0);member((zc,1.02),(zc,T(zc)),.040 if e else .046,.070,X+(.0 if k%2 else .012))
        for k in range(n):
            z0=a-l*k/n;z1=a-l*(k+1)/n;x=X+(.012 if k%2 else 0)
            member((z0,LINE),(z1,LINE),.040,.060,x);member((z0,1.045),(z1,1.045),.050,.060,x);member((z0,T(z0)-.022),(z1,T(z1)-.022),.044,.066,x)
            surf('frost',lambda u,v:(x+0*u,1.07+(LINE-.02-1.07)*v,z0+(z1-z0)*u),3,4,WHITE,to=(-1,0,0))
            surf('glass',lambda u,v:(x+0*u,LINE+.02+(T(z0+(z1-z0)*u)-.044-LINE-.02)*v,z0+(z1-z0)*u),3,3,WHITE,to=(-1,0,0))
        # crescent locks where the sashes meet
        for k in range(1,n):
            z=a-l*k/n
            with at((X-.047,1.30,z)):
                box('metal',(0,0,0),(.014,.062,.022),STEEL,.003);cyl('metal',(-.010,.004,0),.011,.011,.010,CHROME,(0,0,pi/2),14);tube('metal',spline([(-.016,.004,0),(-.022,.018,.004),(-.024,.040,.012)],4),[.0045,.0035],CHROME,8)
                for s in (-1,1):screw((-.007,s*.024,0),(0,0,pi/2),.0032)

@piece
def lamps():
    for z in G['LAMPS']:
        c=float(lid(z));sl=math.atan((lid(z+.4)-lid(z-.4))/.8)
        with at((-.42,c,z),(-sl,0,0)):
            q=[(-.095,-.008),(.095,-.008),(.095,-.020),(.048,-.050),(-.048,-.050),(-.095,-.020)]
            loft('paint',[[(x,y,s*.63) for x,y in q] for s in np.linspace(-1,1,13)],WHITE);box('paint',(0,-.028,.636),(.150,.050,.012),0xf2e6e6,.004);box('paint',(0,-.028,-.636),(.150,.050,.012),0xf2e6e6,.004)
            for x in (-.047,.047):
                for s in (-1,1):
                    box('plain',(x,-.066,s*.602),(.030,.048,.022),WHITE,.004);cyl('metal',(x,-.080,s*.583),.0142,.0142,.018,CHROME,(pi/2,0,0),16)
                tube('neon',[(x,-.080,-.575),(x,-.080,.575)],.0132,WHITE,14,True,.10)
                for s in (-1,1):cyl('plain',(x,-.080,s*.5705),.0134,.0134,.010,0xcfc3c6,(pi/2,0,0),14)
            cyl('plain',(0,-.062,.36),.010,.010,.030,0xf5eef0,seg=12)
            for s in (-1,1):screw((0,-.0505,s*.44),(pi,0,0))
@piece
def fans():
    for z,x in ((2.0,.72),(-9.9,.72)):
        c=float(lid(z))
        lathe('paint',[(0,.0),(.070,0),(.070,-.012),(.052,-.045),(.018,-.060),(0,-.060)][::-1],WHITE,24,(x,c,z));tube('paint',[(x,c-.05,z),(x,c-.215,z)],.0115,WHITE,12)
        lathe('paint',[(0,-.115),(.045,-.115),(.062,-.108),(.098,-.092),(.112,-.066),(.112,-.044),(.096,-.018),(.050,-.004),(.018,0),(0,0)],WHITE,30,(x,c-.205,z));torus('paint',(x,c-.258,z),.1125,.003,PINK,seg=30)
        for k in range(3):
            with at((x,c-.292,z),(0,k*2.094+z,0)):
                box('metal',(.150,0,0),(.13,.0035,.036),STEEL,.001);
                for e in (.105,.185,.202):
                    for s in ((0,) if e<.15 else (-1,1)):screw((e,-.002,s*.011),(pi,0,0),.0042)
                def blade(u,v,o=0):
                    w=.058+.012*u;return .165+.475*u-.02*np.abs(v-.5)**4*16*u,.004+o+(v-.5)*(-.034)-.010*(v-.5)**2*4,(v-.5)*2*w*np.where(u>.985,.9,1)
                surf('paint',lambda u,v:blade(u,v),14,6,MILK,to=(0,1,0));surf('paint',lambda u,v:blade(u,v,-.005),14,6,MILK,to=(0,-1,0));tube('paint',np.stack([np.array(blade(np.array([u]),np.array([v]),-.0025))[:,0] for u,v in [(0,0),(.25,0),(.5,0),(.75,0),(.985,0),(1,.12),(1,.5),(1,.88),(.985,1),(.75,1),(.5,1),(.25,1),(0,1),(0,.5),(0,0)]]),.0031,MILK,6,False)

@piece
def desk(x,z,yaw,h=.70,stick=0,raised=False):
    w=wood(z);f=frame(z)
    with at((x,0,z),(0,yaw,0)):
        g=.022
        def top(u,v):   # the board follows the round corner of its edging
            a,b=(u-.5)*.592,(v-.5)*.392;ca,cb=np.maximum(np.abs(a)-.274,0),np.maximum(np.abs(b)-.174,0);k=np.where((ca>0)&(cb>0),np.minimum(1,.022/np.maximum(np.hypot(ca,cb),1e-9)),1)
            return np.sign(a)*(np.abs(a)-ca+ca*k),h+.012+0*u,np.sign(b)*(np.abs(b)-cb+cb*k)
        surf('wood',top,16,11,w*U(.94,1.04),to=(0,1,0),uv=lambda u,v,o=U(0,3):(v*.392+o,u*.592+o));surf('wood',lambda u,v:((u-.5)*.592,h-.010+0*u,(v-.5)*.392),6,4,w*.92,to=(0,-1,0))
        edging(.592,.392,h,mixc(ROSE,PINK,.25+.5*fade(z)))
        # pressed tray: floor, back, two sides, a rolled lip
        y=h-.105;box('paint',(0,y,.0),(.50,.0025,.33),f,.0008,cell=.09)
        for s in (-1,1):box('paint',(s*.25,y+.046,0),(.0025,.094,.33),f,.0008,cell=.09)
        box('paint',(0,y+.046,-.165),(.50,.094,.0025),f,.0008,cell=.09);tube('paint',[(-.25,y+.003,.166),(.25,y+.003,.166)],.0042,f,8);
        for k in (-.14,0,.14):box('paint',(k,y+.0022,0),(.012,.0022,.30),f,.0008,cell=.3)
        for s in (-1,1):
            X=s*.268
            # outer sleeves, welded to the tray; inner legs slide in them
            lo=h-.36
            for e in (-1,1):
                tube('paint',[(X,h-.012,e*.140),(X,lo,e*.140)],.0142,f,12);torus('paint',(X,lo,e*.140),.0142,.0014,f,seg=12,sub=4)
                box('paint',(X-s*.010,h-.013,e*.140),(.050,.003,.034),f,.001,cell=.2);screw((X-s*.028,h-.0148,e*.140),(pi,0,0))
                for k in range(5):disc('plain',(X+s*.0147,h-.10-k*.05,e*.140),.0044,0x7c5661,(0,0,-s*pi/2))
                for k in ((3,4) if raised else (1,2)):
                    p=(X+s*.0128,h-.10-k*.05,e*.140);disc('metal',p,.0095,STEEL,(0,0,-s*pi/2),12,.0014);disc('metal',p,.0078,CHROME,(0,0,-s*pi/2),6,.0062,.0010)
            leg=bend([(X,lo+.03,-.140),(X,.018,-.140),(X,.018,.140),(X,lo+.03,.140)],.045,5);tube('paint',leg,.0112,f,10)
            for e in (-1,1):
                torus('paint',(X-s*.0,.165,e*.140),.0118,.0022,f,(0,0,0),10,4)
                with at((X,.0155,e*.098)):loft('rubber',[[(a*k,yy,b*1.4*k) for a,b in rrect(.030,.034,.010,3)] for yy,k in ((-.0155,.86),(-.013,1),(.006,1),(.012,.8))],mixc(MILK,PINK,.25))
            tube('paint',[(X,.165,-.140),(X,.165,.140)],.0085,f,10)
        tube('paint',[(-.268,.165,-.140),(.268,.165,-.140)],.0085,f,10)
        tube('metal',spline([(-.272,h-.060,.05),(-.296,h-.064,.05),(-.330,h-.082,.05),(-.352,h-.074,.05)],4),.0027,CHROME,7);disc('metal',(-.2510,h-.060,.05),.0085,STEEL,(0,0,pi/2),12,.0030,.0010);ball('metal',(-.352,h-.074,.05),.0032,CHROME,8)
        for k in range(stick):
            i=int(r.integers(16));s=U(.030,.050);sheet('stickers.png',(U(-.24,.24),h+.0126,U(-.15,.15)),s,s,'up',(i%4/4,i//4/4,i%4/4+.25,i//4/4+.25),U(-3,3),n=(2,2))
@piece
def chair(x,z,yaw,label=None,cushion=False):
    w=wood(z);f=frame(z)
    with at((x,0,z),(0,yaw,0)):
        def ply(F,nu,nv,t,o,d,under=1):
            k=dict(uv=lambda u,v:(u*.36+o,v*.34+o))
            surf('wood',lambda u,v:F(u,v,t/2),nu,nv,w,to=d,**k);surf('wood',lambda u,v:F(u,v,-t/2),nu//under,nv//under,w*.93,to=[-q for q in d],**k)
            e=[(u,0) for u in np.linspace(0,1,nu+1)]+[(1,v) for v in np.linspace(0,1,nv+1)[1:]]+[(u,1) for u in np.linspace(1,0,nu+1)[1:]]+[(0,v) for v in np.linspace(1,0,nv+1)[1:]]
            tube('wood',[[float(np.squeeze(c)) for c in F(np.array([a]),np.array([b]),0.)] for a,b in e],t*.5,w*.80,5,False,None,None,True)
        def sq(u,v,a,b,n=.10): # rounded corners
            U_=(u-.5)*2;V_=(v-.5)*2;m=1-n*np.abs(U_)**3*np.abs(V_)**3;return U_*a*m,V_*b*m
        def seat(u,v,o):
            a,b=sq(u,v,.188,.178);return a,.437+o-.010*np.exp(-((b-.02)/.10)**2)*(1-(a/.2)**2)-.020*np.clip((-b-.13)/.05,0,1)**2,b
        def back(u,v,o):
            a,b=sq(u,v,.188,.095,.13);return a,.725+b,.182+.030*(1-(a/.19)**2)+o+b*.10
        ply(seat,14,12,.012,U(0,2),(0,1,0),2);ply(back,14,8,.011,U(0,2),(0,0,1))
        for s in (-1,1):
            X=s*.165
            # a ring close above the rubber: what is dark inside the foot ends there and does not climb the leg
            tube('paint',[*bend([(X,.815,.2115),(X,.62,.190),(X,.40,.172),(X,.060,.2012)],.09,5),(X,.0295,.2038),(X,.014,.205)],.0108,f,10)
            tube('paint',[*bend([(X,.4245,.165),(X,.4245,-.150),(X,.060,-.1695)],.035,5),(X,.0295,-.1712),(X,.014,-.172)],.0108,f,10);tube('paint',[(X,.150,.190),(X,.150,-.163)],.0080,f,8);torus('paint',(X,.4245,.168),.0112,.0024,f,(pi/2,0,0),10,4)
            for zz in (-.174,.2055):lathe('rubber',[(0,0),(.0125,0),(.0145,.003),(.0145,.022),(.0125,.026),(.0112,.026)],mixc(MILK,PINK,.25),12,(X,0,zz))
            cyl('plain',(X,.8155,.2116),.0100,.0092,.006,mixc(MILK,PINK,.25),(-.1,0,0),12)
            for yy,zz in ((.690,.1870),(.765,.1945)):screw((s*.150,yy,zz-.004+.030*(1-(.150/.19)**2)-.0065),(-pi/2-.1,0,0),.0052)
            for zz in (-.10,.10):screw((X,.4440,zz),(0,0,0),.0050)
        tube('paint',[(-.165,.4245,-.120),(.165,.4245,-.120)],.0080,f,8);tube('paint',[(-.165,.30,.1805),(.165,.30,.1805)],.0075,f,10)
        if label is not None:
            u,v=label%8/8,label//8/4;R=rot(-.10,0,0)
            surf('print:labels.png',lambda a,b:((a-.5)*.19,.735+(b-.5)*.087,.1820+.030*(1-((a-.5)*1.0)**2)+(b-.5)*.0087+.0072),8,3,WHITE,uv=lambda a,b:(u+a/8,1-(v+(1-b)/4)),flip=False)
        if cushion:
            surf('cloth',lambda a,b:((a-.5)*.36*(1-.12*(2*b-1)**2),.450+.034*np.clip(1-(2*a-1)**4,0,1)**.5*np.clip(1-(2*b-1)**4,0,1)**.5-.012*np.exp(-(((a-.5)*.36)**2+((b-.5)*.34)**2)/.0012),(b-.5)*.34*(1-.12*(2*a-1)**2)),20,20,0xf7a9c0,to=(0,1,0))
            ball('cloth',(0,.476,0),(.010,.004,.010),ROSE,8)

@piece
def bow(p,k,c,rr=(0,0,0),mat='satin',tail=1.,knot=None):
    with at(p,rr,k):
        for s in (-1,1):
            surf(mat,lambda u,v:(s*(.10+u*.90),(v-.5)*(.30+1.0*np.sin(u*pi*.62)**1.2)*(1-.25*u**6),.30*np.sin(u*pi)*np.cos((v-.5)*2.2)+.045*np.sin(v*15)*np.exp(-3*u)),14,10,c,to=(0,0,1))
            surf(mat,lambda u,v:(s*(.10+u*.90),(v-.5)*(.30+1.0*np.sin(u*pi*.62)**1.2)*(1-.25*u**6),-.10*np.sin(u*pi)),10,6,mixc(c,0x000000,.12),to=(0,0,-1))
            surf(mat,lambda u,v:(s*(.06+.42*u+.10*np.sin(u*3))+(v-.5)*(.26+.22*u),-u*1.35*tail-.16*u*np.abs(v-.5)*2*np.where(u>.9,1,0),.06+.07*np.sin(u*7+s)),14,5,c,to=(0,0,1))
        ball(mat,(0,0,.10),(.17,.21,.13),c if knot is None else knot,10)
@piece
def bunting(z,x0,x1,y,n,cs,sag=.16):
    p=lambda t:(x0+(x1-x0)*t,y-sag*4*t*(1-t),z);tube('cloth',[p(t) for t in np.linspace(0,1,25)],.0016,WHITE,5,False,None)
    for i in range(n):
        t=(i+.5)/n;q=p(t);s=.058;c=cs[i%len(cs)];e=U(-.35,.35)
        with at((q[0],q[1]-.004,q[2]),(U(-.15,.15),e,(.5-t)*.35)):
            a=np.linspace(0,2*pi,33);hx=s*.0625*16*np.sin(a)**3;hy=s*.0625*(13*np.cos(a)-5*np.cos(2*a)-2*np.cos(3*a)-np.cos(4*a))-s*.35
            for d in (1,-1):P=np.concatenate([[[0,-s*.35,.0004*d]],np.stack([hx,hy,.0004*d+.004*np.abs(hx/s)],1)]);emit('paper',P,np.tile([0,0,d],(34,1)),P[:,:2],[[0,k+1,k+2] for k in range(32)],c)
HOOK=(-.3340,.0796,.05)   # where the desk's hook carries: across, below the desk's top, along
@piece
def bag(x,z,yaw,c,kind,h=.70):
    """what somebody brought. It hangs from the hook, the front to the aisle"""
    U(-.05,.05),U(-.03,.03);b=pick([PINK,BLACK,ROSE]) if U(0,1)<.55 else None;K.rng.random(8)   # the dice as they were always thrown
    with at((x,0,z),(0,yaw,0)):
        with at((HOOK[0]-(.0055 if kind==0 else .0022),h-HOOK[1],HOOK[2]),(0,-pi/2,0)):[things.daypack,things.skuba,things.randoseru,things.satchel_hung][kind](c,charm=b)
CASE=[0xf7b6c8,0xfce3e8,0xcfc3ea,0xbfe0e6,0xf7e2a8,0xe9809f,0xfdf1ee]
@piece
def books(n,x=0,y=0,z=0):
    for j in range(n):
        h=U(.007,.017);c=pick(CASE);w,l=(.182,.257) if U(0,1)<.7 else (.148,.21)
        with at((x+U(-.012,.012),y,z+U(-.012,.012)),(0,U(-.16,.16),0)):
            K.rng.random(6);things.notebook(w,h,l,c,(n+3*j+int(x*1e4))%3,.0035 if j==n-1 else 0.)
        y+=h
    return y
@piece
def pencil(p,c,l=.17,yaw=0,rr=None):
    with at(p,rr if rr is not None else (0,yaw,pi/2)):
        lathe('paint',[(0,-l/2),(.0036,-l/2),(.0036,l/2-.016)],c,6);lathe('wood',[(.0036,l/2-.016),(.0011,l/2-.003)],0xe6c59a,6);lathe('plain',[(.0011,l/2-.003),(0,l/2)],0x4a4046,6);lathe('metal',[(.0038,-l/2+.004),(.0038,-l/2+.014)],CHROME,8);cyl('rubber',(0,-l/2-.002,0),.0035,.0035,.011,ROSE,seg=8)
CASES=[3,0,1,2,4,0,3,1,4,2,0]
@piece
def pouch(c):
    k=CASES[(K.COUNT['pouch']-1)%11]
    with at((0,(.0010,.0012,.0004,.0028,.0006)[k],0),(0,pi*(k in(1,2)),0)):things.tin_case(c) if k==4 else things.pouch(c,k)
@piece
def bottle(c):
    """a lacquered steel flask: one drawn body, a rubber foot, a screwed cap with a loop to carry it by"""
    t=spline([(.0305,.0065,0),(.0318,.0100,0),(.0320,.030,0),(.0320,.118,0),(.0312,.130,0),(.0278,.1425,0),(.0238,.151,0),(.0225,.158,0)],4);lathe('paint',[(a,b) for a,b,_ in t][::2],c,28,crease=-1)
    lathe('rubber',[(0,0),(.0285,0),(.0308,.0012),(.0312,.0060),(.0305,.0070)],mixc(c,0x3a2a38,.35),32);lathe('metal',[(.0228,.1560),(.0232,.1575),(.0232,.1600),(.0226,.1610)],CHROME,30)
    a=np.arange(49)/48*2*pi;g=lambda r_,y:np.stack([(r_+.00045*np.cos(24*a))*np.cos(a),np.full(49,y),(r_+.00045*np.cos(24*a))*np.sin(a)],1)[:-1]
    loft('plain',[g(.0240,.1615),g(.0252,.1625),g(.0254,.1800)],WHITE,(False,False));t=spline([(.0258,.1800,0),(.0254,.1860,0),(.0225,.1905,0),(.0120,.1925,0),(0,.1930,0)],2);lathe('plain',[(a,b) for a,b,_ in t],WHITE,28,crease=-1)
    things.strap('rubber',spline([(-.0130,.1905,0),(-.0185,.2010,.0010),(-.0060,.2110,.0015),(.0060,.2110,.0015),(.0185,.2010,.0010),(.0130,.1905,0)],4),[[0,1,0]]*21,.0080,.0022,ROSE)
    for s_ in(-1,1):cyl('metal',(s_*.0130,.1918,0),.0034,.0034,.0022,CHROME,seg=12)
@piece
def tin(p,yaw=0,down=False,straw=True):
    with at(p,(0,yaw,pi/2) if down else (0,yaw,0)):
        lathe('metal',[(0,.004),(.022,.004),(.0255,0),(.027,.003),(.0305,.012)],STEEL,24)
        a=np.linspace(0,1,2);surf('print:tin.jpg',lambda u,v:(.0305*np.cos(u*2*pi),.012+.122*v,.0305*np.sin(u*2*pi)),40,6,WHITE,uv=lambda u,v:(1-u,v),flip=True)
        lathe('metal',[(.0305,.134),(.0268,.146),(.0272,.1485),(.0255,.1495),(.0245,.1452),(.0232,.1447),(.0222,.1462),(0,.1462)],CHROME,40)
        a=np.arange(17)/16*2*pi;P=np.stack([-.0095+.0062*np.cos(a),0*a+.14635,.0082*np.sin(a)],1);emit('polish',np.concatenate([[[-.0095,.14635,0]],P]),np.tile([0,1.,0],(18,1)),np.zeros((18,2)),[[0,k+1,k+2] for k in range(16)],0x3a262c)   # opened: the hole, the ring pull lying back
        loft('metal',[[(.0050+x_*k_,y_,z_*k_*(1-.15*x_/.0105)) for x_,z_ in rrect(.0215,.0142,.0066,4)] for y_,k_ in ((.1466,.96),(.1470,1),(.1476,1),(.1479,.95))],STEEL,(False,True));torus('metal',(.0098,.1479,0),.0036,.0006,CHROME,seg=14,sub=4,sq=(1.05,1,1.2));cyl('polish',(.0098,.1480,0),.0033,.0033,.0002,0x5b4a50,seg=12);cyl('metal',(-.0012,.1482,0),.0021,.0021,.0010,CHROME,seg=10)
        if straw:tube('plain',bend([(-.0075,.03,0),(-.0105,.185,.003),(-.045,.215,.014)],.010,5),.0030,PINK,10);[torus('plain',(-.0105-.0022*k,.1835+.0024*k-.0004*k*k*.5,.003+.0006*k),.0031,.0005,PINK,(0,0,.25*k),10,4) for k in range(4)]
@piece
def candy(p,c):
    with at(p,(0,U(0,6),0)):things.sweet(c)

DESK=.7125
def clutter(x,z,yaw,n,i):
    with at((x,DESK,z),(0,yaw,0)):
        used=[((rot(0,-yaw,0)@np.array([v[0]-x,0,v[2]-z]))[[0,2]],.034) for v in G['LOOSE'] if abs(v[0]-x)<.3 and abs(v[2]-z)<.22]
        for k in range(n):
            q=U(0,1);t=U(-.4,.4);ra=.150 if q<.36 else .108 if q<.56 else .036 if q<.80 else .055 if q<.90 else .130;ok=False
            for _ in range(90):
                a,b=U(-1,1)*max(.0,.285-ra),U(-1,1)*max(.02,.190-ra)
                if all(math.hypot(a-u[0],b-u[1])>ra+w_ for u,w_ in used):ok=True;break
            if not ok:continue
            used.append(((a,b),ra))
            with at((a,0,b),(0,t,0)):
                if q<.36:
                    y=books(1+int(r.integers(3)))
                    if U(0,1)<.5:pencil((U(-.02,.02),y+.0042,0),pick([PINK,0xcfc3ea,0xf4d77c]),.16,U(0,3))
                elif q<.56:pouch(pick(CASE[:4]))
                elif q<.70:bottle(pick([PINK,0xbfe0e6,0xfdf1ee]))
                elif q<.80:tin((0,0,0),U(0,6))
                elif q<.90:
                    for k_ in range(4):candy((.040*cos(k_*1.57+t),0,.040*sin(k_*1.57+t)),pick([ROSE,PINK,0xcfc3ea,0xf4d77c]))
                else:
                    for j in range(3):surf('paper',lambda u,v,j=j:((u-.5)*.148+j*.012,.0006+j*.0012+.010*np.clip(u+v-1.6,0,1)**1.5*3,(v-.5)*.21+j*.008),6,8,0xfffaf6,to=(0,1,0))
                    pencil((.02,.007,.02),ROSE,.15,.6)

@piece
def stall():
    C=G['STALL'];x0,x1,z0,z1,gap,top=C['x0'],C['x1'],C['z0'],C['z1'],C['gap'],C['top'];h=top-gap;y=(top+gap)/2;xm=(x0+x1)/2;zm=(z0+z1)/2;L=z0-z1
    pc=lin(0xfbd6df)
    def rail(p,q,w=.026,d=.030):
        p,q=np.array(p,float),np.array(q,float);v=np.abs(q-p);box('metal',(p+q)/2,np.where(v>1e-4,v,0)+np.where(v>1e-4,0,[w,d if v[1]<1e-4 else w,w]),STEEL,.003,cell=.12)
    for x in (x0,x1):
        box('paint',(x,y,zm),(.020,h,L-.03),pc,.0012,atlas=True);rail((x,gap,z0-.012),(x,top,z0-.012),.024);rail((x,gap,z1+.012),(x,top,z1+.012),.024);rail((x,top+.004,z0),(x,top+.004,z1),.026,.020)
        for z in (z0-.05,z1+.05):  # adjustable pedestal: plate, stud, sleeve, set screw
            lathe('metal',[(0,0),(.030,0),(.030,.005),(.012,.008),(.0115,gap*.7),(.017,gap*.7),(.017,gap+.012),(0,gap+.012)],CHROME,18,(x,0,z));cyl('metal',(x,.048,z),.0165,.0165,.010,STEEL,seg=6)
            for a in range(3):screw((x+.022*cos(a*2.09),.0052,z+.022*sin(a*2.09)),(0,0,0),.0034)
        for yy in (gap+.12,y,top-.12):
            for s in (-1,1):screw((x+s*.0135,yy,z0-.012),(0,0,-s*pi/2),.004)
    d=C['door'];dx0=xm-d/2;dx1=xm+d/2
    for a,b in ((x0+.012,dx0-.004),(dx1+.004,x1-.012)):
        box('paint',((a+b)/2,y,z0),(b-a,h,.020),pc,.0012,atlas=False,cell=.07);
        for e in (a,b):rail((e,gap,z0),(e,top,z0),.010)
        lathe('metal',[(0,0),(.028,0),(.028,.005),(.012,.008),(.0115,gap*.7),(.017,gap*.7),(.017,gap+.012),(0,gap+.012)],CHROME,18,((a+b)/2,0,z0))
    rail((x0,top+.016,z0),(x1,top+.016,z0),.034,.030)
    # the door, a hair out of true, held shut from this side
    dc=mixc(0xfaccd7,0xffffff,.16)
    with at((dx0,0,z0+.001),(0,-.012,0)):
        box('paint',(d/2,y-.012,0),(d-.010,h-.055,.020),dc,.002,atlas=True)
        for yy in (gap+.22,top-.25):
            box('metal',(.020,yy,.0125),(.052,.085,.004),CHROME,.001,cell=.3);cyl('metal',(-.004,yy,.017),.0075,.0075,.092,CHROME,seg=14)
            for a in (-1,1):
                for b in (-1,1):screw((.022+a*.012,yy+b*.028,.0146),(pi/2,0,0),.0040)
        lx=d-.055
        box('metal',(lx,1.02,.0125),(.060,.110,.005),CHROME,.002,cell=.3);cyl('metal',(lx,1.045,.018),.0170,.0165,.009,STEEL,(pi/2,0,0),24)
        # the little window in the lock: half of it is red
        a=np.linspace(0,pi,13);P=np.concatenate([[[0,0,0]],np.stack([.0118*np.cos(a),.0118*np.sin(a),0*a],1)])+np.array([lx,1.045,.0229]);emit('polish',P,np.tile([0,0,1],(14,1)),P[:,:2],[[0,k+1,k+2] for k in range(12)],0xd8264f)
        for k in (-1,1):screw((lx,1.02+k*.045,.0150),(pi/2,0,0),.0040)
        # pull handle
        tube('metal',bend([(lx-.012,.80,.010),(lx-.012,.80,.058),(lx-.012,.965,.058),(lx-.012,.965,.010)],.014,5),.0070,CHROME,12)
        for yy in (.80,.965):cyl('metal',(lx-.012,yy,.0125),.0150,.0145,.005,CHROME,(pi/2,0,0),18)
        box('plain',(d/2,1.475,.0122),(.156,.156,.004),MILK,.0015,cell=.05);sheet('sign.png',(d/2,1.475,.0146),.150,.150,'+z',n=(3,3));[screw((d/2+a*.060,1.475+b*.060,.0148),(pi/2,0,0),.0034) for a in (-1,1) for b in (-1,1)]
        for (px,py,s,i,t) in ((.14,1.24,.085,0,.2),(.22,1.17,.065,6,-.3),(.12,1.12,.060,14,.5),(.50,1.30,.070,2,.1),(.36,.60,.070,13,-.4)):sheet('stickers.png',(px,py,.0104),s,s,'+z',(i%4/4,i//4/4,i%4/4+.25,i//4/4+.25),t,n=(2,2))
    mark('broken pole')
    # a broomstick was put through the handle. It has been broken from the inside:
    # one piece has slid down behind the handle, the other lies in the water with its head on
    hx=dx0+lx-.012
    def splinters(q,dr,c=0xf6dfc0):
        dr=np.array(dr,float);dr/=np.linalg.norm(dr);a=np.cross(dr,[0,0,1.]);a/=np.linalg.norm(a);b=np.cross(dr,a)
        for k in range(11):
            t=k/11*2*pi+U(-.2,.2);o=a*cos(t)*.0082+b*sin(t)*.0082;l=U(.012,.058);tube('wood',[tuple(np.array(q)+o-dr*.012),tuple(np.array(q)+o*.95+dr*l*.5),tuple(np.array(q)+o*.8+dr*l)],[.0042,.0032,.0006],mixc(c,0xe8c39c,U(0,.5)),5)
    p=np.array([hx-.2786,.012,z0+.062]);q=np.array([hx+.0205,.944,z0+.0285]);tube('wood',[tuple(p),tuple(q)],.0118,0xe8c39c,12);splinters(q,q-p)
    cyl('plain',tuple(p+(q-p)*.012),.0128,.0120,.030,ROSE,(0,0,-math.atan2(q[0]-p[0],q[1])),12)
    mark('mop')
    p=np.array([x1-.13,.0135,z0+.17]);q=np.array([x1+.10,.026,z0+.52]);tube('wood',[tuple(q),tuple(p)],.0118,0xe8c39c,12);splinters(p,p-q)
    with at(tuple(q),(0,math.atan2(-(q[2]-p[2]),q[0]-p[0]),0)):
        cyl('plain',(0,0,0),.020,.024,.055,PINK,(0,0,pi/2),16);box('metal',(.030,0,0),(.012,.045,.060),STEEL,.003)
        for k in range(54):   # wet, so it lies where it fell
            b=U(-.027,.027);a=U(-.012,.012);l=U(.15,.27);w_=b*U(3.2,6.5);e=U(-.03,.03);tube('cloth',spline([(.034,a,b),(.065,a*.6-.004,b*1.5),(.105,-.019+U(0,.010),b*2+w_*.25),(.105+l*.5,-.021+U(0,.008),w_*.7+e),(.105+l,-.0215,w_+e*2.2)],4),[.0042,.0040,.0030],mixc(0xf3dfe0,0xc9a9ae,U(.1,.8)),5,True,None)
    mark('bucket')
    # bucket, thrown, on its side; its handle down in the water
    def bucket(c):
        lathe('plain',[(0,.003),(.092,.003),(.096,0),(.098,.004),(.126,.235),(.134,.238),(.135,.250),(.129,.252),(.122,.240),(.094,.010),(0,.008)],c,36)
        for yy in (.20,.215):torus('plain',(0,yy,0),.1235,.0022,c,seg=36,sub=6)
        for s in (-1,1):box('plain',(s*.134,.222,0),(.016,.030,.034),c,.004);cyl('metal',(s*.143,.222,0),.0045,.0045,.010,CHROME,(0,0,pi/2),10)
    with at((.02,.1315,z0+.50),rot(0,.75,0)@rot(pi/2-.112,0,0)):bucket(0xf39ab4);tube('metal',[(.146*cos(t),.222-.03*sin(t)+.0,.150*sin(t)) for t in np.linspace(0,pi,15)],.0026,CHROME,8)
    mark('cubicle')
    # the wall behind
    box('paint',(xm,y,z1),(x1-x0-.028,h,.020),pc,.0012,atlas=True);rail((x0,top+.016,z1),(x1,top+.016,z1),.034,.030)
    for xx in (x0+.30,x1-.30):lathe('metal',[(0,0),(.030,0),(.030,.005),(.012,.008),(.0115,gap*.8),(.017,gap*.8),(.017,gap+.012),(0,gap+.012)],CHROME,18,(xx,0,z1))
    mark('toilet')
    # ---- inside: what shows under the door
    cx,bz=xm+.03,z0-.47;cer=0xfbc9d5;cw=0xfddde4
    def sec(y,w,l,o,p=2.6,n=32):
        a=np.arange(n)/n*2*pi;c,s=np.cos(a),np.sin(a);return np.stack([np.sign(c)*np.abs(c)**(2/p)*w/2,np.full(n,y),np.sign(s)*np.abs(s)**(2/p)*l/2+o],1)
    with at((cx,0,bz),(0,pi,0)):
        # faces the door
        loft('ceramic',[sec(0,.205,.40,.02,3.4),sec(.012,.212,.41,.02,3.4),sec(.03,.195,.385,.025,3),sec(.14,.185,.36,.04,2.6),sec(.24,.235,.42,.015,2.4),sec(.32,.325,.49,-.015,2.3),sec(.372,.362,.52,-.03,2.3),sec(.392,.366,.524,-.03,2.3),sec(.400,.352,.51,-.03,2.3),sec(.400,.262,.38,-.055,2.2),sec(.372,.246,.36,-.055,2.2),sec(.30,.205,.30,-.04,2.2),sec(.265,.18,.26,-.03,2.2)],cer,(True,True))
        for k,(yy,c) in enumerate(((.404,cw),(.414,cw))):pass
        def ring(y0,y1,c):
            loft('polish',[sec(y0,.372,.47,-.055,2.3),sec(y1-.004,.378,.476,-.055,2.3),sec(y1,.366,.464,-.055,2.3),sec(y1,.256,.345,-.065,2.2),sec(y1-.005,.244,.332,-.065,2.2),sec(y0,.246,.334,-.065,2.2)],c,(False,False))
        ring(.402,.424,cw)
        with at((0,.428,.190),(1.42,0,0)):  # lid up, leaning on the tank
            q=sec(0,.372,.45,-.225,2.3);loft('polish',[q,q+[0,.010,0],q*[.96,1,.97]+[0,.018,-.006]],0xfde4e8)
        box('ceramic',(0,.555,.300),(.400,.330,.165),cer,.018,cell=.08);box('ceramic',(0,.735,.298),(.424,.036,.190),cer,.012,cell=.10);cyl('metal',(0,.756,.298),.020,.019,.010,CHROME,seg=20);cyl('metal',(0,.762,.298),.0165,.0160,.004,STEEL,seg=20)
        for s in (-1,1):ball('polish',(s*.082,.018,.11),(.012,.009,.012),WHITE,10);cyl('metal',(s*.075,.416,.182),.012,.012,.030,CHROME,(0,0,pi/2),12)
        # full to the brim and over it: a skin of water, runs down the glaze
        q=sec(.4025,.262,.38,-.055,2.2);emit('water',np.concatenate([[[0,.4028,-.055]],q]),np.tile([0,1,0],(33,1)),np.concatenate([[[0,-.055]],q[:,[0,2]]]),[[0,k+1,(k+1)%32+1] for k in range(32)],WHITE)
        lev=[(.402,.362,.52,-.03),(.372,.366,.524,-.03),(.32,.329,.494,-.015),(.24,.239,.424,.015),(.14,.189,.364,.04),(.03,.199,.389,.025),(.004,.216,.414,.02)]
        for k in range(15):
            an=k/15*2*pi+U(-.15,.15);w0=U(.05,.17)
            def run(u,v,an=an,w0=w0,k=k):
                i=np.linspace(0,1,7);g=lambda j:np.interp(u,i,[l[j] for l in lev]);t=an+(v-.5)*w0*(1+.5*np.sin(u*8+k))+.10*np.sin(u*5+k);c_,s_=np.cos(t),np.sin(t);e=1+.012*(1-(2*v-1)**2)
                return np.sign(c_)*np.abs(c_)**.8*g(1)/2*e,g(0),np.sign(s_)*np.abs(s_)**.8*g(2)/2*e+g(3)
            surf('water',run,22,4,WHITE)
    mark('wet book')
    with at((x1-.27,.006,z0+.035),(0,.40,0)):   # half out from under the door
        for s in (-1,1):
            for j in range(5):surf('paper',lambda u,v:(s*(.006+.098*u),.006+j*.003+(.022+.004*j)*np.sin(u*pi*.8)*(1-.3*u)+.005*np.sin(v*9+j)*u,(v-.5)*.165*(1-.02*j)),8,8,mixc(0xf3e6d8,0xe3cfc4,.12*j),to=(0,1,0))
            box('paper',(s*.053,.002,0),(.108,.003,.172),0xc4626b,.001,cell=.06)
    mark('valve')
    with at((cx,0,bz),(0,pi,0)):
        # stop cock, a braided hose, the leak
        with at((-.24,.18,.36)):
            cyl('metal',(0,0,.020),.024,.022,.010,CHROME,(pi/2,0,0),20);cyl('metal',(0,0,-.010),.0105,.0105,.055,CHROME,(pi/2,0,0),14);cyl('metal',(0,.014,-.030),.0125,.0125,.034,CHROME,seg=8);ball('metal',(0,-.024,-.030),(.022,.010,.014),CHROME,12)
            tube('metal',spline([(0,.03,-.030),(.004,.11,-.034),(.045,.17,-.050),(.075,.21,-.055)],6),.0062,STEEL,10)
    mark('paper roll')
    # the end of a roll, carried out under the door by the water
    p=np.array(spline([(xm-.17,.0050,z0-.20),(xm-.18,.0054,z0-.02),(xm-.15,.0050,z0+.10),(xm-.20,.0058,z0+.21),(xm-.17,.0050,z0+.31)],9));m=len(p)-1
    surf('paper',lambda u,v:(np.interp(u,np.linspace(0,1,m+1),p[:,0])+(v-.5)*.108,np.interp(u,np.linspace(0,1,m+1),p[:,1])+.002*np.sin(u*31+v*3)+.0015*np.sin(v*9),np.interp(u,np.linspace(0,1,m+1),p[:,2])+.010*np.sin(v*5)*u),50,6,WHITE,to=(0,1,0))

def sheer(q,t,s):
    """least height of the points q over (s=1) or under (s=-1) the triangles t, straight up and down"""
    a,b,c=t[:,0],t[:,1],t[:,2];d=(b[:,2]-c[:,2])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,2]-c[:,2]);k=np.abs(d)>1e-12;a,b,c,d=a[k],b[k],c[k],d[k];m=np.inf
    for i in range(0,len(q),400):
        x,z=q[i:i+400,0:1],q[i:i+400,2:3];u=((b[:,2]-c[:,2])*(x-c[:,0])+(c[:,0]-b[:,0])*(z-c[:,2]))/d;v=((c[:,2]-a[:,2])*(x-c[:,0])+(a[:,0]-c[:,0])*(z-c[:,2]))/d;h=(u>=0)&(v>=0)&(u+v<=1)
        if h.any():m=min(m,(s*(q[i:i+400,1:2]-(u*a[:,1]+v*b[:,1]+(1-u-v)*c[:,1])))[h].min())
    return m
@piece
def crumple(p,k,c,rest=None,drop=False):
    """a sheet closed in a fist, see trauma_paper.py"""
    q=np.random.default_rng(int(abs(p[0]*7919+p[2]*104729+k*1e6)));A,N,uv=things.crushed(q,k)
    if rest is not None:   # what is let go over others falls until it touches one of them
        T=(A+[p[0],0,p[2]]).reshape(-1,3,3)
        if drop:
            low=np.concatenate([t for t in rest if math.hypot(*(t.mean((0,1))-[p[0],0,p[2]])[[0,2]])<.14]);p=(p[0],max(0,-min(sheer(T.reshape(-1,3),low,1),sheer(low.reshape(-1,3),T,-1)))-.0008,p[2])
        rest.append(T+[0,p[1],0])
    with at(p):things.weld(A,N,uv,c,'crease')
PAPER=[WHITE,WHITE,0xfffaf0,0xfde3e8,0xfbd3dc,0xfdf6e2]
@piece
def crane(p,yaw=0,k=1,c=0xfde0e6,bank=0,string=0):
    with at(p,rot(0,yaw,0)@rot(0,0,bank),k):things.folded_crane(c,K.COUNT['crane'])
    if string:tube('cloth',[(p[0],p[1]+.03*k,p[2]),(p[0],p[1]+string,p[2])],.0007,WHITE,4,False,.3)
@piece
def compact(p,yaw,open_):
    a=np.arange(40)/40*2*pi;q=np.stack([.040*np.sin(a)**3,.0025*(13*np.cos(a)-5*np.cos(2*a)-2*np.cos(3*a)-np.cos(4*a))],1)
    shell_=lambda c:loft('polish',[[(u*k,o,v*k) for u,v in q] for o,k in ((0,.94),(.0012,1),(.0055,1),(.0068,.95))],c)
    def glass(yy):
        P=np.concatenate([[[0,yy,0]],np.stack([q[:,0]*.86,np.full(40,yy),q[:,1]*.86],1)]);emit('mirror',P,np.tile([0,1,0],(41,1)),P[:,[0,2]],[[0,k+1,(k+1)%40+1] for k in range(40)],0xf4f1f3)
    with at(p,(0,yaw,0)):
        shell_(PINK)
        if open_:
            glass(.0070)
            with at((0,.0060,-.0405),(-1.92,0,0)):
                with at((0,0,.0405)):shell_(ROSE)
                with at((0,0,.0405),(0,0,pi)):glass(.0004)
        else:
            with at((0,.0072,0)):shell_(ROSE)
        box('metal',(0,.0066,-.036),(.016,.008,.006),CHROME,.002,cell=1)
@piece
def lace_cloth(x,z,y,w,d):
    surf('cloth',lambda u,v:(x-w/2+w*u,y+.0014+.0010*np.sin(u*30)*np.sin(v*21),z-d/2+d*v),16,16,0xfff4f3,to=(0,1,0))
    for (ax,az),(bx_,bz_),n in (((x+w/2,z-d/2),(x+w/2,z+d/2),(1,0)),((x-w/2,z+d/2),(x+w/2,z+d/2),(0,1)),((x-w/2,z-d/2),(x+w/2,z-d/2),(0,-1)),((x-w/2,z-d/2),(x-w/2,z+d/2),(-1,0))):
        L=abs(bx_-ax)+abs(bz_-az);surf('lace',lambda u,v:(ax+(bx_-ax)*u+n[0]*.030*v,y+.0016+.0012*np.sin(u*L*180)*v,az+(bz_-az)*u+n[1]*.030*v),40,3,WHITE,uv=lambda u,v:(u*L/.24,1-v),to=(0,1,0))
DESK=.7125
@piece
def her_seat():
    """where it starts. glue on the chair, paper round it, a flower for the dead on the desk"""
    s=[q for q in G['seats'] if q['i']==G['HER']][0];x,z=s['x'],s['z'];desk(x,z,s['yaw'],.70,0);cx,cz,cy=x-.10,z+.52,.38
    chair(cx,cz,cy,G['HER'])
    with at((cx,.4405,cz),(0,cy,0)):   # a pool of it, pulled into threads, and the tube
        for (a,b,w_,h_) in ((.01,-.01,.085,.0050),(-.07,.045,.034,.0034),(.085,.05,.026,.0030),(.05,-.075,.030,.0032)):
            ph=U(0,6);surf('gel',lambda u,v:(a+v*w_*(1+.22*np.sin(3*u*2*pi+ph)+.10*np.sin(5*u*2*pi))*np.cos(u*2*pi),-.0065+h_*np.sqrt(np.clip(1-v**2,0,1))+.001,b+v*w_*(1+.22*np.sin(3*u*2*pi+ph)+.10*np.sin(5*u*2*pi))*np.sin(u*2*pi)),36,8,WHITE,to=(0,1,0))
        tube('gel',spline([(.01,-.003,-.01),(-.03,.001,.02),(-.07,-.004,.045)],8),[.0035,.0012,.0030],WHITE,6);tube('gel',spline([(.03,-.003,.0),(.06,.002,.03),(.085,-.004,.05)],8),[.003,.0010,.0028],WHITE,6)
        with at((-.075,.0095,-.060),(0,-.75,0)):   # squeezed aluminium tube: crimp, dents, shoulder, nozzle
            n=20;rg=[]
            for t in np.linspace(0,1,15):
                w_=.0165+.0030*(1-t);h_=.0012+.0128*np.clip(t*1.25,0,1)**1.3*(1-.38*np.exp(-((t-.55)/.13)**2));a=np.arange(n)/n*2*pi;rg.append(np.stack([np.full(n,-.055+.105*t),h_*np.sin(a)-.002*(1-t),w_*np.cos(a)*(1-.10*np.exp(-((t-.55)/.13)**2)+.0*a)],1))
            loft('paint',rg[:4],0xf7d667);loft('paint',rg[3:12],PINK,(False,False));loft('paint',rg[11:],0xf7d667,(False,True))
            box('metal',(-.058,-.002,0),(.010,.0028,.040),STEEL,.0008,cell=1);lathe('metal',[(.0135,0),(.0062,.006),(.0055,.008),(.0055,.016),(.0030,.019),(.0016,.034),(0,.034)],STEEL,14,(.050,0,0),(0,0,-pi/2))
            tube('gel',spline([(.085,0,0),(.100,-.004,.010),(.118,-.0085,.012)],6),[.0016,.0022,.0034],WHITE,6)
        lathe('plain',[(0,0),(.0088,0),(.0075,.020),(.0060,.022),(0,.022)],ROSE,14,(.115,.003,-.095),(pi/2-.12,.6,0))
    with at((x,DESK,z),(0,s['yaw'],0)):
        compact((-.15,0,.06),.5,False);pouch_at=(.0,0,0)
        for (a,b) in ((-.02,.11),(.03,.00),(-.19,-.09),(.215,.11)):crumple((a,0,b),U(.028,.040),pick(PAPER))
        with at((-.03,.0015,-.05),(0,.25,0)):sheet('stickers.png',(.0,0,0),.05,.05,'up',(0,.5,.25,.75),.4,n=(2,2))
    # all round her: nobody stands closer than this
    n=0;pts=[];heap=[];prev=[q for q in G['seats'] if q['i']==G['HER']-1][0];nxt=[q for q in G['seats'] if q['i']==G['HER']+1][0]
    def seg(px,pz,a,b):
        a,b,p_=np.array(a),np.array(b),np.array([px,pz]);t=np.clip(np.dot(p_-a,b-a)/np.dot(b-a,b-a),0,1);return float(np.linalg.norm(p_-a-(b-a)*t))
    rails=[]
    for q in (s,prev,nxt):
        R_=rot(0,q['yaw'],0)
        for e in (-1,1):rails.append([(R_@[e*.268,0,f])[[0,2]]+[q['x'],q['z']] for f in (-.145,.145)])
    for (ax,az,ay) in ((cx,cz,cy),(prev['x'],prev['z']+.42,prev['yaw']),(nxt['x'],nxt['z']+.42,nxt['yaw'])):
        for e in (-1,1):
            for f in (-.174,.2055):v=(rot(0,ay,0)@[e*.165,0,f])[[0,2]]+[ax,az];rails.append([v,v+1e-4])
    ax_=rot(0,-.5,0)@np.array([0,0,1.]);bin_=[np.array([x-.74,z+1.02])+ax_[[0,2]]*t for t in (0.,.32)]
    while n<88:
        a=U(0,2*pi);d=.44+.60*U(0,1)**1.35;px,pz=cx+d*cos(a)*1.05,cz-.12+d*sin(a)*.98;k=U(.032,.052)
        if px>1.36 or (abs(px-x)<.32 and abs(pz-z)<.22 and U(0,1)<.5) or any(math.hypot(px-u,pz-v)<(k+w_)*1.10 for u,v,w_ in pts):n+=.02;continue
        if min(seg(px,pz,*l) for l in rails)<k*1.12+.020 or seg(px,pz,*bin_)<k*1.12+.150 or math.hypot(px-x+.52,pz-z-1.12)<k*1.12+.112:continue
        pts.append((px,pz,k));crumple((px,0,pz),k,pick(PAPER),heap);n+=1
    top=0
    for i,(a0,a1,ak) in enumerate(pts):
        for b0,b1,bk in pts[i+1:]:
            g_=math.hypot(a0-b0,a1-b1);k=U(.030,.042)
            if g_<(ak+bk)*1.25 and top<13:
                mx,mz=(a0+b0)/2,(a1+b1)/2
                if any(math.hypot(mx-u,mz-v)<w_+k*.9 for u,v,w_ in pts if (u,v) not in((a0,a1),(b0,b1))) or min(seg(mx,mz,*l) for l in rails)<k*1.1+.02:continue
                crumple((mx,0,mz),k,pick(PAPER),heap,True);top+=1;break
    mark('bin')
    # the bin, on its side; a box with a ribbon came out of it
    with at((x-.74,.1415,z+1.02),rot(0,-.5,0)@rot(pi/2-.12,0,0)):
        lathe('plain',[(0,.004),(.105,.004),(.110,0),(.112,.005),(.140,.300),(.147,.304),(.147,.312),(.139,.313),(.134,.302),(.107,.012),(0,.010)],0xfce4e8,34)
        for k in range(9):torus('plain',(0,.05+k*.027,0),.1155+.0026*k,.0016,0xf9d3da,seg=34,sub=5)
    mark('ribbon box')
    with at((x-.52,.047,z+1.12),(0,.6,.0)):
        box('paper',(0,0,0),(.15,.090,.15),0xfbd0da,.003,cell=.05);box('satin',(0,0,0),(.022,.0925,.1525),ROSE,.001,cell=.05);box('satin',(0,0,0),(.1525,.0925,.022),ROSE,.001,cell=.05);bow((0,.052,0),.050,ROSE,(-pi/2,0,.4))
@piece
def corner():
    """where it ends. her back to the wall, the sky in front, a desk that fits"""
    C=G['CORNER'];x,z,h=C['x'],C['z'],C['h'];desk(x,z,C['yaw'],h,3,True);chair(x-.41,z-.03,C['yaw']+.10,None,True);y=h+.0125;Y=y+.002
    lace_cloth(x+.01,z,y,.32,.46)
    compact((x-.06,Y,z+.10),-pi/2+.25,True);tin((x+.10,Y,z-.235),1.0,straw=True)
    # one of the crumpled sheets, smoothed out again. the creases do not go away
    n=11;r.uniform(0,.0050,(n,n)),r.normal(0,.0016,(n,n)),r.normal(0,.0016,(n,n)),r.uniform(.94,1.03,(2*(n-1)**2,1))
    with at((x-.03,Y,z-.09),(0,.3,0)):things.smoothed_sheet(0xfde9ec)
    with at((-HALF+.077,0,z-.66),(0,pi/2,0)):things.satchel_floor(0xd98a9d)
    crane((x+.07,Y,z+.02),2.5,.95,0xfffaf6);crane((x-.085,Y,z-.215),.8,.80,0xfbd3dc)
    for k,(a,b) in enumerate(((.155,.125),(.120,.165),(.165,.175))):candy((x+a-.02,Y,z+b-.03),[ROSE,PINK,0xcfc3ea][k])
    # in her vase: one long stem, taller than it needs to be
    with at((x+.09,Y,z+.225)):
        lathe('ceramic',[(q[0],q[1]) for q in spline([(.024,.0015,0),(.0275,0,0),(.032,.006,0),(.0405,.030,0),(.0435,.058,0),(.0385,.088,0),(.0245,.112,0),(.0178,.130,0),(.0185,.140,0),(.0222,.1465,0),(.0205,.1475,0),(.0160,.138,0),(.0150,.120,0)],3)],WHITE,40,crease=-1)
        st=spline([(0,.10,0),(.006,.24,-.004),(.018,.40,-.012),(.044,.545,-.022)],10);tube('leaf',st,[.0042,.0036,.0034],0x9cc48e,9)
        for (t,a,l) in ((.30,.6,.19),(.42,3.4,.22),(.60,1.9,.15)):
            b=st[int(t*(len(st)-1))]
            with at(b,rot(0,a,0)):surf('leaf',lambda u,v:(l*np.sin(u*1.15)*.62,l*(u*.95-.42*u*u),(2*v-1)*.021*np.sin(np.clip(u,0,1)**.8*pi)+.004*np.sin(u*6)),12,5,0xa9cf98,to=(-.4,1,0))
        with at(st[-1],rot(.10,0,-.42)):
            things.tulip_head(0xf08fae)
    mark('crane strings')
    # what became of the paper: cranes, out of the same crumpled sheets
    for i,(a,b,n) in enumerate(((-2.03,-9.55,8),(-1.72,-9.85,6),(-2.05,-10.95,9),(-1.62,-11.05,7),(-1.98,-11.50,9),(-1.30,-11.55,6),(-1.72,-11.95,9),(-2.05,-12.20,8),(-1.10,-12.20,8),(-1.38,-12.05,7),(-.92,-11.85,4))):
        top=float(lid(b))-.02;lo=(1.98,2.05,1.30,1.72,1.05,1.92,1.32,1.62,1.45,1.78,2.12)[i];ys=np.linspace(top-.35,lo,n);tube('cloth',[(a,top,b),(a,lo+.02,b)],.0008,WHITE,4,False,.25);ball('polish',(a,lo-.012,b),.0055,ROSE,8)
        for k,yy in enumerate(ys):crane((a,yy-.03,b),U(0,6),U(.95,1.25),PAPER[(i+k)%6],U(-.10,.10));ball('polish',(a,yy+.075,b),.0040,pick([PINK,0xcfc3ea,WHITE]),6)
    mark('wall stickers')
    W=-HALF+.0025
    for k in range(20):
        i=int(r.choice([0,2,3,4,6,7,11,12,14,1,5]));w=U(.070,.120);a=k/20*2*pi;sheet('stickers.png',(W+.0003*k,1.30+.29*sin(a)+U(-.05,.05),z+.54*cos(a)+U(-.06,.06)),w,w,'+x',(i%4/4,i//4/4,i%4/4+.25,i//4/4+.25),U(-.4,.4),n=(2,2))
    # her own line, drawn by herself, and nothing drawn through it
    bow((W+.012,OWN+.085,z-.80),.060,ROSE,(0,pi/2,0),knot=PINK);tube('paint',[(W,OWN+.030,z-.88),(W,OWN+.031,z-.72)],.0016,ROSE,5);sheet('stickers.png',(W,OWN+.075,z-.96),.055,.055,'+x',(.75,0,1,.25),.2,n=(2,2))
    
    with at((x-.41,0,z-.03),(0,C['yaw']+.10,0)):   # a ribbon round the backrest, tied in front
        f=lambda a,o:.182+.030*(1-(a/.19)**2)+o;a0=.105;q=[(a0,.832,f(a0,.0095)),(a0,.8315,f(a0,.0145)),(a0,.822,f(a0,.0162)),(a0,.735,f(a0,.0080)),(a0,.6275,f(a0,-.0030)),(a0,.6185,f(a0,-.0085)),(a0,.6195,f(a0,-.0185)),(a0,.630,f(a0,-.0205)),(a0,.735,f(a0,-.0085)),(a0,.820,f(a0,.0000)),(a0,.8315,f(a0,.0035)),(a0,.832,f(a0,.0095))];n_=[(0,1,0),(0,.9,.5),(0,.1,1),(0,0,1),(0,-.2,1),(0,-1,.4),(0,-1,-.4),(0,-.2,-1),(0,0,-1),(0,0,-1),(0,.9,-.5),(0,1,0)];things.strap('satin',q,n_,.020,.0010,BLACK,closed=True);bow((a0,.752,f(a0,-.0125)),.058,BLACK,(0,pi,0),knot=PINK)
    mark('broom locker')
    # the class keeps its brooms here
    lx,lz=-HALF+.18,-9.80;STACK.append(STACK[-1]);STACK[-1]=(rot(0,pi/2,0),np.array([1.875,0,BACK-.18])-rot(0,pi/2,0)@np.array([lx,0,lz]));pc=lin(0xf9cdd7)
    box('paint',(lx,.022,lz),(.30,.043,.41),pc*.8,.002)
    for b in (1.52,.050):box('paint',(lx,b,lz),(.34,.012,.44),pc,.002)
    box('paint',(lx,1.77,lz),(.34,.014,.44),pc,.003);box('paint',(-HALF+.012,.92,lz),(.004,1.70,.44),pc,.001)
    for s in (-1,1):box('paint',(lx,.92,lz+s*.219),(.34,1.70,.003),pc,.001,cell=.14)
    with at((-HALF+.352,0,lz+.218),(0,-.95,0)):
        box('paint',(0,.92,-.215),(.016,1.68,.425),mixc(0xf9cdd7,0xffffff,.15),.004,cell=.10)
        for k in range(6):box('plain',(.0082,1.56+k*.022,-.215),(.001,.007,.20),0x8a4a5c,0,cell=.3);tube('paint',[(.0095,1.566+k*.022,-.315),(.0095,1.566+k*.022,-.115)],.003,pc,6)
        box('metal',(.012,.95,-.385),(.012,.075,.026),CHROME,.003);sheet('stickers.png',(.0086,1.30,-.13),.07,.07,'+x',(.25,.5,.5,.75),.2,n=(2,2))
    for k,(a,b,c) in enumerate(((-.03,-.10,0xe8c39c),(.04,.02,PINK),(-.05,.12,0xbfe0e6))):
        tube('wood' if k==0 else 'paint',[(lx+a,.10,lz+b),(lx+a*2,1.45,lz+b*1.2)],.0110,c,10)
        for j in range(50):
            u,v=U(-.09,.09),U(-.022,.022);tube('cloth',[(lx+a+v*.5,.16,lz+b+u*.45),(lx+a+v,.03,lz+b+u)],.0014,pick([0xd9a873,0xe7bd8b]) if k==0 else mixc(c,0xffffff,.3),4,False,None)
        box('plain',(lx+a,.165,lz+b),(.035,.05,.10),c,.008)
    STACK.pop()
    mark('last umbrella')
    # wrung mop bucket and an umbrella that is still wet
    with at((-HALF+.10,0,-12.18),(0,0,0)):
        with at((.02,.02,.0),(.02,0,-.10)):
            things.furled(0,0xf6a7bd);tube('plain',bend([(0,.68,0),(0,.86,0),(.075,.86,0),(.075,.79,0)],.036,6),.0085,BLACK,10);bow((.043,.408,0),.040,BLACK,(0,pi/2,0))

def vertebra(p,s,long=1,tilt=0,c=0xf1e6d3):
    def tp(k0,k1,l):return [(0,-l/2),(k0,-l/2),(k0*.8+k1*.2,-l*.15),(k1,l/2),(0,l/2)]
    with at(p,(tilt,0,0),s):
        q=[(.40+.17*abs(u)**2.4,u*.36*long) for u in np.linspace(-1,1,7)];lathe('bone',[(0,-.36*long),*q,(0,.36*long)],c,12,sq=(1,1,.82));torus('bone',(0,.03,.52),.30,.10,c,(0,0,0),12,5,(1,1.5*long,1))
        lathe('bone',tp(.17,.10,1),c,7,(0,-.12*long,1.02),(1.95,0,0),(.62,1.35,.62) if 0 else (.62,1.35,.62),-1)
        for k in (-1,1):lathe('bone',tp(.17,.11,1),c,7,(k*.72,.04,.36),(.25,0,-k*1.42),(1,.8,.66),-1);ball('bone',(k*1.03,.08,.44),(.11,.10,.11),c,6);ball('bone',(k*.27,.30*long,.56),(.13,.15*long,.12),c,6);ball('bone',(k*.27,-.30*long,.60),(.12,.15*long,.12),c,6)
@piece
def framed(tex,p,w,h,c,lean=0,ry=pi/2):
    with at(p,rot(0,ry,0)@rot(lean,0,0)):
        f=.022
        for k in (-1,1):box('wood',(0,k*(h/2+f/2),.010),(w+2*f,f,.024),c,.004,cell=.08);box('wood',(k*(w/2+f/2),0,.010),(f,h,.024),c,.004,cell=.08)
        box('paper',(0,0,-.002),(w+.02,h+.02,.003),0xd9c6b8,.001,cell=.1);surf('print:'+tex,lambda u,v:((u-.5)*w,(v-.5)*h,.004+0*u),8,10,WHITE,uv=lambda u,v:(u,v),to=(0,0,1));surf('glass',lambda u,v:((u-.5)*w,(v-.5)*h,.010+0*u),1,1,WHITE,to=(0,0,1))
@piece
def book(x,y,z,d,h,w,c,rz=0,spine=None):
    """boards, rounded back, page block set in from the edge"""
    with at((x,y,z),(rz,0,0)):
        for s in (-1,1):box('paper',(0,h/2,s*(w/2-.0011)),(d,h,.0022),c,0,cell=.17)
        box('paper',(-.003,h/2,0),(d-.007,h-.008,w-.0042),0xf8eedf,0,cell=.11,skip='XzZ')
        a=np.linspace(-1,1,6);b=.18*w
        surf('paper' if spine is None else 'print:spines.png',lambda u,v:(d/2+b*(1-(2*u-1)**2),h*v,w/2-w*u),5,4,c if spine is None else WHITE,uv=(lambda u,v:((spine+.03+.94*u)/20,v)) if spine is not None else None,to=(1,0,0))
@piece
def shelves():
    S=G['SHELF'];sx,dp,T,Z=S['x'],S['depth'],S['tiers'],S['uprights'];x=sx+dp/2;zm=(Z[0]+Z[-1])/2;L=Z[0]-Z[-1];c=wood(zm)
    x+=.0035;LOW=2.005   # the first bay stops where the ceiling still slopes
    for i,z in enumerate(Z):
        H_=LOW+.012 if i==0 else 2.18;box('wood',(x,H_/2,z),(dp,H_,.024),c*U(.96,1.03),.0015,cell=.09)
        for t in T[1:-1]:   # pin holes, brass pins
            for e in (-.10,.10):
                for s in ((-1,) if i==0 else (1,) if i==len(Z)-1 else (-1,1)):cyl('metal',(x+e,t-.0175,z+s*.0155),.0026,.0026,.009,0xf4e4ae,(pi/2,0,0),8)
    for k,t in enumerate(T):
        for a,b in zip(Z,Z[1:]):
            if k in (0,len(T)-1):continue
            box('wood',(x+.002,t-.002,(a+b)/2),(dp-.010,.022,a-b-.027),c*U(.95,1.04),.0014,cell=.05)
    box('wood',(x,T[0],zm),(dp+.006,.024,L+.03),c*U(.96,1.03),.0015,cell=.05)
    box('wood',(x,T[-1]-.002,(Z[1]+Z[-1])/2),(dp+.006,.024,Z[1]-Z[-1]+.03),c*U(.96,1.03),.0015,cell=.05);box('wood',(x+.002,LOW,(Z[0]+Z[1])/2+.007),(dp+.002,.024,Z[0]-Z[1]-.010),c*U(.96,1.03),.0015,cell=.05)
    box('wood',(x-.02,.014,zm),(dp-.05,.028,L-.03),c*.8,.001,cell=.2);box('wood',(sx+.0055,1.08,(Z[1]+Z[-1])/2),(.006,2.11,Z[1]-Z[-1]-.02),c*.93,0,cell=.10);box('wood',(sx+.0055,LOW/2,(Z[0]+Z[1])/2),(.006,LOW-.03,Z[0]-Z[1]-.02),c*.93,0,cell=.10)
    x-=.0035
    mark('shelf small')
    cool=[0xb9cbe0,0xfdf1ee,0xc9d9d2,0xcfc3ea,0xe3e6ee,0xf4e6d2,0xa9c6d3,0xf3ccd6];warm=[0xf0a3b5,0xfdf0e2,0xf3cf9c,0xf7c3cf,0xd98a9d,0xf5e3cf,0xc994a8,0xe9b6a2,0xfbdde2]
    def row(t,z0,z1,cols,slack=0):
        z=z0-.014;y=T[t]+(.0125 if t==0 else .010);end=z1+.014+slack
        while True:
            w=U(.013,.044);h=U(.19,.295);d=U(.14,.21)
            if z-w<end:break
            book(sx+.040+d/2+U(0,.012),y,z-w/2,d,h,w*.96,mixc(pick(cols),0xffffff,U(.05,.30)))
            if U(0,1)<.6:box('paper',(sx+.040+d+.012+.18*w,y+.034,z-w/2),(.0008,.024,w*.55),WHITE,0,cell=1)
            z-=w
        if slack>.10:book(sx+.13,y+.002,z-.052,.17,.235,.022,pick(cols),-.30)
        return z
    COL=[0xc4626b,0xe3b36c,0x86a892,0xd98a9d,0xb07f74,0xa94f5a,0x7fae84,0x7aa0bf,0xe6dcc4,0x6e6470,0xc2a06a,0x99ab7c,0xeaa765,0x93a7bd,0x7d86a6,0x7fb0c4,0x86b8a4,0xe8e4d2,0x7f9cbc,0xf0cf80]
    def named(t,z,L_):
        for i in L_:w=.030+(i*7%5)*.002;h=.215+(i*5%7)*.011;d=.165;book(sx+.040+d/2,T[t]+.010,z-w/2,d,h,w*.97,COL[i],0,i);z-=w
        return z
    a,b,d,e=Z
    row(0,a,b,cool);row(1,a,b,cool);row(2,a,b,cool,.12);row(0,d,e,warm);row(1,d,e,warm);row(0,b,d,cool+warm);z=named(1,b-.013,[15,16,17,18]);row(1,z+.013,d,cool+warm,.13)
    z=named(3,a-.013,[19]);row(3,z+.013,a-.50,cool);z=named(2,d-.013,[5,6,7,8,9]);row(2,z+.013,e,warm);z=named(3,d-.40,[11,10,12]);row(3,z+.013,e,warm,.06);named(2,b-.02,[0,1,3,2,4]);row(4,d,e,warm,.30)
    with at((sx+.115,T[4]+.010,-8.70),(0,0,0)):box('paper',(0,.012,0),(.175,.024,.128),0x8a90b0,.001,cell=.06);sheet('knight.jpg',(0,.0246,0),.125,.172,'up')
    gz,gy=-6.98,T[3]+.010
    lathe('wood',[(0,0),(.066,0),(.066,.010),(.060,.018),(.052,.022),(0,.022)],0xb98262,28,(x,gy,gz));cyl('metal',(x,gy+.19,gz),.004,.004,.36,CHROME,seg=10);ball('metal',(x,gy+.374,gz),.007,CHROME,10)
    for i in range(7):vertebra((x,gy+.060+i*.0475,gz),.034-.0010*i,1.75,.04*(i%2*2-1))
    sy,sz=T[2]+.010,-7.72
    lathe('plain',[(0,0),(.076,0),(.078,.003),(.074,.016),(.066,.020),(0,.020)],0xf3b7c6,28,(x+.02,sy,sz));tube('metal',spline([(x+.02,sy+.02,sz-.05),(x+.02,sy+.20,sz-.055),(x+.02,sy+.385,sz-.03)],6),.0035,CHROME,8)
    for i in range(24):u=i/23;vertebra((x+.02,sy+.040+.336*(u*.93+.07*u*u),sz+.020*sin(u*6.2+.5)-.004),.0215-.0095*u,.62,-.42*cos(u*6.2+.5))
    bow((x+.055,sy+.31,sz+.012),.030,ROSE,(0,pi/2,0))
    framed('longneck.jpg',(sx+.115,T[4]+.205,-7.36),.255,.34,0xe5c48f,-.10);framed('poppy.jpg',(sx+.135,T[3]+.165,-8.17),.195,.26,MILK,-.10)
    crane((x+.03,T[4]+.012,-7.78),.7,1.25,0xfffaf6,.16)   # the first one, a little crooked
    lathe('ceramic',[(0,0),(.032,0),(.035,.004),(.038,.10),(.040,.103),(.036,.104),(.033,.010),(0,.008)],PINK,24,(x+.05,T[2]+.010,-7.90))
    for i in range(7):pencil((x+.05+cos(i*.898)*.0215,T[2]+.113,-7.90+sin(i*.898)*.0215),pick([0xf4d77c,ROSE,0xa9c6d3,0xcfc3ea]),.17,0,(sin(i*.898)*.085,0,-cos(i*.898)*.085))
    for z,w,h_,c_ in ((-8.46,.32,.20,0xfbdde2),(-7.62,.40,.17,0xf4e3d6)):   # cartons with lids
        y=T[5]+.012;box('paper',(x,y+h_/2,z),(.22,h_,w),c_,.002,cell=.09);box('paper',(x,y+h_-.02,z),(.228,.045,w+.008),mixc(c_,0xffffff,.3),.002,cell=.09)
    bow((x+.118,T[5]+.14,-8.46),.05,BLACK,(0,pi/2,0),knot=PINK)

@piece
def table():
    t=G['TABLE'];c=wood(t['z']);x,z,h,w,d=t['x'],t['z'],t['h'],t['w'],t['d']
    n=4
    for k in range(n):box('wood',(x-w/2+w*(k+.5)/n,h,z),(w/n-.0012,.026,d),c*U(.95,1.04),.0022,cell=.035)
    for i in (-1,1):
        for j in (-1,1):
            q=[(x+i*(w/2-.038),z+j*(d/2-.038))][0];loft('wood',[[(q[0]+a*k,yy,q[1]+b*k) for a,b in rrect(.046,.046,.005,2)] for yy,k in ((0,.62),(.004,.68),(.30,.86),(h-.10,1),(h-.013,1))],c*.97)
            for s in (0,1):cyl('wood',(q[0]+(i*.0232 if s else 0),h-.058,q[1]+(0 if s else j*.0232)),.0042,.0042,.002,c*.7,(0,0,pi/2) if s else (pi/2,0,0),8)
    for i in (-1,1):box('wood',(x+i*(w/2-.038),h-.055,z),(.018,.075,d-.12),c*.95,.0015);box('wood',(x,h-.055,z+i*(d/2-.038)),(w-.12,.075,.018),c*.95,.0015)
    by=h+.0135;bx,bz=x+.03,z-.30
    with at((bx,by,bz),(0,.07,0)):   # the open book: boards, two swelling page blocks, a sunk gutter
        for s in (-1,1):box('paper',(0,.0016,s*.087),(.248,.0032,.172),0xc4626b,.0012,cell=.05)
        H=lambda q:.0040+.0165*np.clip(np.abs(q)/.012,0,1)**.5*(1-.30*(np.abs(q)/.168)**2)
        surf('print:book.jpg',lambda u,v:(-(v-.5)*.231,H((.5-u)*.336)+.0006*np.sin(v*7)*u,(.5-u)*.336),44,12,WHITE,uv=lambda u,v:(u,v),to=(0,1,0))
        for s in (-1,1):
            for j in range(5):tube('paper',[(-.115,.0045+j*.0022,s*(.1685-.0004*j)),(.115,.0045+j*.0022,s*(.1685-.0004*j))],.0011,0xf4e8da,4,False,.12)
            surf('paper',lambda u,v:(s*.1158,.003+(H((.5-u)*.336)-.003)*v,(.5-u)*.336),44,1,0xf4e8da,to=(s,0,0))
        tube('satin',spline([(-.115,.012,.001),(-.02,.0125,.002),(.08,.0125,-.003),(.128,.004,.004),(.170,.002,.018)],7),.0024,ROSE,6,flat=(1,.25))
    sheet('cards.png',(x+.17,by+.0205,bz+.09),.076,.120,'up',(0,0,1,1),-.32,.004);pencil((x+.22,by+.0037,z+.03),0xf4d77c,.13,1.1)
    chair(-.90,-8.02,-1.15)

@piece
def tv():
    V=G['TV'];x,y,z,w,h,d=(V[k] for k in 'xyzwhd');c=0xf8dfe2;zf=z+d/2-.02
    q=rrect(w,h,.030,5)
    def ring(k,zz,dy=0,s=1):return [(x+a*k,y+b*k*s+dy,zz) for a,b in q]
    loft('plain',[ring(1,zf+.008),ring(1,zf-.05),ring(.985,zf-.055),ring(.985,zf-.10),ring(.93,zf-.20,-.004),ring(.72,zf-.31,-.012,.95),ring(.60,zf-.385,-.015,.92),ring(.56,zf-.390,-.015,.9)],c,(False,True))
    # bezel: outer lip, slope, seat of the glass
    iw,ih=w-.122,h-.122;q2=rrect(iw,ih,.050,5)
    m=[[(x+a,y+b,zf+.008) for a,b in q],[(x+a*.985,y+b*.985,zf+.0145) for a,b in q],[(x+a*1.05,y+.022+b*1.055,zf+.0145) for a,b in q2],[(x+a,y+.022+b,zf-.006) for a,b in q2]]
    for a,b in zip(m,m[1:]):
        P=np.array([a+a[:1],b+b[:1]]);n=len(a)+1;N=np.cross(np.gradient(P,axis=1),(P[1]-P[0])[None]).reshape(-1,3);N*=np.where(N[:,2:]<0,-1,1);emit('plain',P.reshape(-1,3),N,P.reshape(-1,3)[:,:2],gridf(1,n-1),c)
    for k in range(6):cyl('plain',(x+.075+k*.032,y-h/2+.040,zf+.017),.0085,.0080,.008,ROSE if k==5 else MILK,(pi/2,0,0),16)
    cyl('lit',(x+.285,y-h/2+.040,zf+.0155),.0034,.0034,.004,0xff4a6a,(pi/2,0,0),10);cyl('plain',(x-.235,y-h/2+.040,zf+.022),.0165,.0150,.018,MILK,(pi/2,0,0),24);box('plain',(x-.235,y-h/2+.049,zf+.0315),(.002,.010,.001),ROSE,0,cell=1)
    for k in range(9):box('plain',(x-.14+k*.013,y-h/2+.040,zf+.0148),(.005,.034,.002),0x9b6b78,0,cell=1)
    for k in range(13):box('plain',(x-.20+k*.033,y+h/2*.93+.004,zf-.16),(.016,.004,.075),0x9b6b78,.0008,cell=1,rx=.10)
    for (px,py,i,s,t) in ((-.285,.19,1,.055,.2),(.287,.17,10,.050,-.3),(.285,-.02,0,.034,.2),(-.29,-.13,15,.045,.1)):sheet('stickers.png',(x+px,y+py,zf+.0152),s,s,'+z',(i%4/4,i//4/4,i%4/4+.25,i//4/4+.25),t,n=(1,1))
    X=w/2+.022
    for i in (-1,1):
        for j,zz in ((0,z+.17),(1,z-.13)):
            top=float(min(lid(zz-.045),lid(zz+.045)))-.001;box('paint',(x+i*X,(top+y-h/2-.03)/2,zz),(.028,top-y+h/2+.03,.028),MILK,.003,cell=.1);box('metal',(x+i*X,top-.006,zz),(.080,.010,.080),STEEL,.002)
            for a in (-1,1):
                for b in (-1,1):cyl('metal',(x+i*X+a*.028,top-.014,zz+b*.028),.0062,.0062,.007,CHROME,seg=6)
            cyl('metal',(x+i*(X+.0165),y-h/2-.015,zz),.0070,.0070,.006,CHROME,(0,0,pi/2),6)
        box('paint',(x+i*X,y-h/2-.016,z+.02),(.028,.028,.30),MILK,.003);box('paint',(x+i*X,y+.06,z+.02),(.020,.020,.28),MILK,.003)
    for zz in (z+.17,z-.13):box('paint',(x,y-h/2-.016,zz),(w+.03,.028,.028),MILK,.003)
    box('paint',(x,y-h/2-.0025,z+.02),(w-.02,.005,.34),MILK,.001,cell=.1)
    tube('rubber',spline([(x-.05,y-.06,zf-.39),(x-.05,y-.10,zf-.45),(x-.02,y+.10,zf-.47),(x-.02,float(lid(z-.42))-.03,zf-.46)],8),.0042,0xf2d9dc,7);box('plain',(x-.02,float(lid(zf-.50))-.021,zf-.46),(.075,.040,.075),WHITE,.004)

@piece
def basketball(p,R_,c,seam,ribbon=False):
    with at(p,R_):
        k=.119;ball('ball',(0,0,0),k,c,48)
        def groove(q):   # a dark channel, its lips a little proud of the leather
            q=q/np.linalg.norm(q,axis=1,keepdims=True);T=np.gradient(q,axis=0);T[0]=T[-1]=q[1]-q[-2];B=np.cross(q,T);B/=np.linalg.norm(B,axis=1,keepdims=True);w_=[(-.0036,-.0006,-.5),(-.0027,.0007,-.2),(0,.0003,0),(.0027,.0007,.2),(.0036,-.0006,.5)];P=np.stack([q*(k+h_)+B*o_ for o_,h_,_ in w_],1);N=np.stack([q+B*e_ for *_,e_ in w_],1);emit('rubber',P.reshape(-1,3),N.reshape(-1,3),P.reshape(-1,3)[:,:2],gridf(len(q)-1,4),seam)
        t=np.linspace(0,2*pi,57);groove(np.stack([np.cos(t),0*t,np.sin(t)],1));groove(np.stack([0*t,np.cos(t),np.sin(t)],1))
        for s in (-1,1):q=np.stack([s*(.60+.20*np.cos(2*t)),np.cos(t),np.sin(t)],1);q[:,1:]*=np.sqrt(1-q[:,:1]**2);groove(q)
        cyl('rubber',(0,k*.998,.02),.0035,.0035,.002,seam,(.17,0,0),8)
    if ribbon:
        for a in (0,pi/2):
            with at(p):torus('satin',(0,0,0),k+.0010,.0020,ROSE,(0,a,pi/2),44,8,(1,4.2,1)) if a==0 else torus('satin',(0,0,0),k+.0010,.0020,ROSE,(pi/2,0,0),44,8,(1,4.2,1))
        bow((p[0],p[1]+k+.006,p[2]),.062,ROSE,(-pi/2+.27,.5,0))
@piece
def stage():
    """a step up in front of the board: boards on a frame, a worn aluminium nosing"""
    S=G['STAGE'];x0,x1,z0,z1,h=S['x0']+.0165,S['x1'],S['z0'],S['z1'],S['h'];c=mixc(0xd9b08c,0xe9c9ab,.45);n=6;w=(x1-.016-x0)/n
    for k in range(n):
        cut=[z0,z0-(z0-z1)*(.38 if k%2 else .63),z1]
        for a,b in zip(cut,cut[1:]):
            box('wood',(x0+(k+.5)*w,h-.011,(a+b)/2),(w-.0014,.022,a-b-.0014),c*U(.90,1.05),.0016,cell=.055)
            for e in (a-.03,b+.03):
                for f in (-.3,.3):cyl('wood',(x0+(k+.5+f)*w,h+.0001,e),.0042,.0042,.0010,c*.62,seg=10)
    box('wood',(x1-.010,(h-.022)/2,(z0+z1)/2),(.020,h-.022,z0-z1),c*.80,.0015,cell=.08)
    for z in (z0-.010,z1+.010):box('wood',((x0+x1-.022)/2,(h-.022)/2,z),(x1-x0-.022,h-.022,.020),c*.80,.0015,cell=.08)
    box('metal',(x1-.003,h-.0065,(z0+z1)/2),(.026,.013,z0-z1),ALU,.003,cell=.08)
    for k in range(2):box('metal',(x1-.010+k*.0095,h+.0005,(z0+z1)/2),(.0055,.0012,z0-z1-.004),ALU,.0004,cell=.12)
    for k in range(9):screw((x1+.0102,h-.0070,z0-.10-k*(z0-z1-.2)/8),(0,0,-pi/2),.0036)
@piece
def lectern():
    """the teacher's desk. A closed front towards the class, open behind"""
    L=G['LECTERN'];x,z,w,d,h=L['x'],L['z'],L['w'],L['d'],L['h'];c=mixc(0xe0b48e,0xecccad,.5);y0=G['STAGE']['h']
    with at((x,y0,z)):
        for s in (-1,1):
            box('wood',(-.004,h/2-.012,s*(w/2-.010)),(d-.030,h-.028,.020),c*U(.95,1.02),.0016,cell=.07)
            box('wood',(0,.020,s*(w/2-.012)),(d-.02,.040,.032),c*.78,.002,cell=.1)
        fx=d/2-.022   # frame and panel
        for s in (-1,1):box('wood',(fx,h/2-.012,s*(w/2-.052)),(.022,h-.028,.062),c*U(.95,1.02),.002,cell=.07)
        for y,k in ((.055,.080),(h-.066,.080)):box('wood',(fx,y,0),(.022,k,w-.168),c*U(.95,1.02),.002,cell=.07)
        box('wood',(fx-.004,h/2-.006,0),(.010,h-.19,w-.160),c*.93,.0008,cell=.05)
        box('wood',(-.012,.52,0),(d-.060,.018,w-.044),c*.94,.0015,cell=.07)
        box('wood',(0,h-.012,0),(d+.03,.026,w+.04),c,.004,cell=.030)
        box('wood',(d/2+.003,h+.016,0),(.016,.030,w+.02),c*.96,.003,cell=.04)   # a ledge, so that nothing slides off
        for s in (-1,1):screw((-.10,h/2+.2,s*(w/2+.0004)),(s*pi/2,0,0),.0045)
        for (py,pz,s_,i,t) in ((.63,.18,.085,0,.2),(.55,.10,.060,4,-.3),(.70,-.20,.075,6,.3)):sheet('stickers.png',(fx+.0014,py,pz),s_,s_,'+x',(i%4/4,i//4/4,i%4/4+.25,i//4/4+.25),t,n=(2,2))
        bow((fx+.020,h-.066,0),.052,ROSE,(0,pi/2,0),knot=PINK)
    t=y0+h+.0015
    with at((x-.03,t,z-.21),(0,.10,0)):   # homework, handed in
        y=0
        for j in range(11):
            hh=U(.0045,.0075);cc=[PINK,0xfce3e8,0xcfc3ea,PINK,0xfdf1ee,0xf7b6c8][j%6]
            with at((U(-.006,.006),y,U(-.006,.006)),(0,U(-.05,.05),0)):
                for q in (.0005,hh-.0005):box('paper',(0,q,0),(.255,.0010,.180),cc,.0003,cell=.06)
                box('paper',(.001,hh/2,0),(.251,hh-.0012,.176),WHITE,0,cell=.06,skip='yY');tube('paper',[(-.127,hh/2,-.0895),(-.127,hh/2,.0895)],hh/2,cc,8,True,.09,(.35,1))
            y+=hh+.0002
    # the register; on it a pair of glasses, folded
    with at((x-.02,t,z+.055),(0,-.12,0)):
        box('paper',(0,.0060,0),(.300,.0120,.215),0xc98298,.0016,cell=.05);box('paper',(.002,.0060,.001),(.296,.0085,.216),WHITE,0,cell=.06);box('cloth',(-.139,.0061,0),(.024,.0128,.2156),0x9a5a70,.0012,cell=.05)
        with at((.02,.0125,.01),(0,.55,0)):glasses()
        pencil((.095,.0163,-.045),0xd8264f,.15,1.35)
    # a box of chalk, a mug
    with at((x+.055,t,z+.285),(0,.12,0)):
        for (a,b,c_,d_) in ((0,-.0355,.110,.002),(0,.0355,.110,.002),(-.054,0,.002,.069),(.054,0,.002,.069)):box('paper',(a,.026,b),(c_,.052,d_),0xf7e2a8,.0004,cell=.1)
        box('paper',(0,.0010,0),(.106,.002,.069),0xf7e2a8,0,cell=.1);box('paper',(0,.0525,-.066),(.110,.002,.060),0xf7e2a8,.0004,cell=.1,rx=.42)
        for i in range(8):
            for j in range(4):
                if (i*5+j*3)%7:lathe('chalk',[(0,0),(.0046,0),(.0050,.0008),(.0050,.0605),(.0044,.062),(0,.062)],[WHITE,WHITE,PINK,WHITE,0xf7e2a8][(i+j)%5],10,(-.0455+i*.0128,.0022,-.0240+j*.0160))
    with at((x-.115,t,z+.300),(0,2.2,0)):
        lathe('ceramic',[(0,.002),(.026,.002),(.028,0),(.031,.002),(.037,.012),(.0385,.085),(.0375,.088),(.0355,.087),(.0350,.014),(.030,.008),(0,.007)],MILK,40);tube('ceramic',bend([(.036,.068,0),(.062,.068,0),(.062,.024,0),(.036,.022,0)],.018,6),[.0050,.0046,.0050],MILK,12)
        lathe('polish',[(0,.060),(.0350,.060)][::-1],0x9b5a3a,36);bow((0,.052,.0385),.012,ROSE,(0,0,0))
@piece
def glasses():
    c=0x7a4a58
    for s in (-1,1):
        t=np.linspace(0,2*pi,33);w=np.stack([s*.034+.0245*np.sign(np.cos(t))*np.abs(np.cos(t))**.82,.0205+.0195*np.sign(np.sin(t))*np.abs(np.sin(t))**.86,0*t],1);tube('polish',w,.0017,c,8,False,None,None,True)
        P=np.concatenate([[[s*.034,.0205,0]],w[:-1]]);emit('glass',P,np.tile([0,0,1.],(33,1)),P[:,:2],[[0,k+1,(k+1)%32+1] for k in range(32)],WHITE)
        tube('polish',spline([(s*.0590,.031,0),(s*.0620,.031,-.004),(s*.055,.0305,-.0075-.0035*(s>0)),(-s*.020,.0300,-.0085-.0035*(s>0)),(-s*.052,.0235,-.0085-.0035*(s>0)),(-s*.064,.0060,-.0085-.0035*(s>0))],6),[.0018,.0016,.0014,.0020],c,8);box('metal',(s*.0605,.031,-.002),(.004,.005,.003),CHROME,.0006,cell=1)
    tube('polish',spline([(-.0105,.0265,0),(0,.0300,.0010),(.0105,.0265,0)],6),.0016,c,8)
@piece
def cardigan(y):
    """left on the back of the chair"""
    things.cardigan_worn(0xcfc3ea)
@piece
def stool(x,z,y0):
    """somebody needed something to stand on, to draw her that tall"""
    c=mixc(0xe3b890,0xecccad,.4)
    with at((x,y0,z),(0,.14,0)):
        box('wood',(0,.226,0),(.230,.022,.330),c,.005,cell=.03)
        for i in (-1,1):
            for j in (-1,1):loft('wood',[[(i*(.080+.020*(1-t))+a,t*.215,j*(.125+.020*(1-t))+b) for a,b in rrect(.026,.026,.004,2)] for t in (0,.03,.97,1.0)],c*.95)
            box('wood',(i*.0905,.095,0),(.014,.026,.255),c*.93,.002,cell=.08)
        for j in (-1,1):box('wood',(0,.120,j*.1345),(.165,.026,.014),c*.93,.002,cell=.08)
        lathe('chalk',[(0,0),(.0046,0),(.0050,.001),(.0050,.024),(.0030,.028),(0,.028)],PINK,10,(.045,.2422,-.06),(pi/2,0,.5))
@piece
def wire_basket(x,z,y0):
    R0,R1,H=.150,.185,.300
    with at((x,y0,z)):
        for y in (.004,.10,.20):torus('metal',(0,y,0),R0+(R1-R0)*y/H,.0021,ALU,seg=40,sub=6)
        torus('metal',(0,H,0),R1,.0036,ALU,seg=44,sub=8)
        for k in range(22):
            a=k/22*2*pi;tube('metal',[(.02*cos(a),.004,.02*sin(a)),(R0*cos(a),.004,R0*sin(a)),(R1*cos(a),H,R1*sin(a))],.0017,ALU,6,False,.12)
        cyl('metal',(0,.004,0),.024,.024,.0040,ALU,seg=20)
@piece
def set_square(x,y,z):
    """for the board: beech, with a turned knob. It hangs from a nail"""
    c=0xe8c08e;q=[np.array([0,0.,.0]),np.array([0,-.46,.0]),np.array([0,-.46,.245])]
    with at((x,y,z)):
        for a,b in zip(q,q[1:]+q[:1]):
            m=(a+b)/2;v=b-a;L=np.linalg.norm(v);box('wood',m,(.011,.034,L+.030),c,.0016,cell=.05,rx=math.atan2(-v[1],v[2]))
        for k in range(43):box('plain',(.0058,-.4705,.012+k*.005),(.0006,.010 if k%10==0 else .006 if k%5==0 else .004,.0007),0x6a4a56,0,cell=1)
        lathe('wood',[(0,0),(.010,0),(.008,.012),(.016,.022),(.015,.032),(0,.036)],ROSE,20,(.0055,-.46,.12),(0,0,-pi/2));cyl('metal',(.006,.010,.0),.0022,.0022,.030,CHROME,(0,0,pi/2),10)
@piece
def metre(x,y,z):
    with at((x,y,z)):
        box('wood',(0,-.50,0),(.008,1.00,.036),0xf0cf9a,.0012,cell=.06)
        for k in range(100):box('plain',(.0043,-.997+k*.01,-.0115 if k%10==0 else -.0135),(.0005,.0009,.013 if k%10==0 else .009 if k%5==0 else .006),0x6a4a56 if k%10 else 0xd05a78,0,cell=1)
        cyl('metal',(.003,-.012,0),.0022,.0022,.022,CHROME,(0,0,pi/2),10);torus('metal',(.0045,-.012,0),.0042,.0009,CHROME,(0,0,pi/2),16,6)
def front_of_class():
    A=G['STAGE'];y=A['h'];stage();lectern()
    # the teacher's chair, turned to the board: its back is to the class
    with at((0,y,0)):chair(-1.775,-.62,pi/2+.10,None,True)
    with at((-1.775,y,-.62),rot(0,pi/2+.10,0)):
        with at((0,.8225,.208),(.10,0,0)):cardigan(0)
    stool(-1.93,-1.31,y);wire_basket(-1.80,-2.05,y)
    basketball((-1.80,y+.137,-2.05),rot(.5,.3,.2),0xe9896b,0x6a4048);basketball((-1.80,y+.3705,-1.985),rot(-.5,1.1,.4),0xf6c9d2,0xc9788c,True)
    set_square(-HALF+.0095,1.98,.408);metre(-HALF+.0085,2.02,.700)

@piece
def left_wall():
    W=-HALF;cz=3.35;c=wood(3)
    mark('cupboard')
    # low cupboard: carcase, two inset doors on concealed gaps, plinth, turned knobs
    box('wood',(W+.189,.80,cz),(.375,.022,.80),c,.003,cell=.035);box('wood',(W+.17,.030,cz),(.31,.06,.76),c*.8,.001)
    for s in (-1,1):box('wood',(W+.175,.425,cz+s*.379),(.345,.73,.018),c*.97,.0015)
    box('wood',(W+.175,.069,cz),(.345,.018,.74),c*.95,.0015);box('wood',(W+.02,.425,cz),(.006,.70,.74),c*.6,0)
    for s in (-1,1):
        dz=cz+s*.1875
        for k in (-1,1):box('wood',(W+.349,.425,dz+k*.159),(.020,.706,.050),c*U(.97,1.03),.002,cell=.07);box('wood',(W+.349,.425+k*.328,dz),(.020,.050,.268),c*U(.97,1.03),.002,cell=.07)
        box('wood',(W+.342,.425,dz),(.008,.61,.272),c*.94,.0008,cell=.07);lathe('ceramic',[(0,0),(.007,0),(.006,.010),(.015,.018),(.016,.024),(.011,.031),(0,.033)],PINK,18,(W+.359,.44,cz+s*.035),(0,0,-pi/2))
        for yy in (.16,.69):cyl('metal',(W+.360,yy,cz+s*.372),.0042,.0042,.050,0xf4e4ae,seg=10)
    mark('plants')
    def plant(x,y,z,s,n):
        with at((x,y,z),(0,0,0),s):
            lathe('ceramic',[(.060,.004),(.064,0),(.067,.004),(.0728,.038),(.0785,.072),(.0843,.106),(.090,.140),(.0975,.1405),(.0990,.1425),(.1000,.1635),(.0985,.1662),(.0935,.1665),(.0910,.1640),(.0850,.146)],PINK,40);ball('cloth',(0,.146,0),(.084,.010,.084),0x6b4e48,12)
            for i in range(n):
                a=i*2.4+U(0,.5);l=U(.10,.32);l*=min(1,max(.12,(x+HALF-.10)/s-.10)/max(1e-6,-cos(a)*l)) if cos(a)<0 else 1;hh=U(.17,.41);dr=U(0,.18)*(-1.6 if i%4==0 else 1);e=np.array([cos(a)*l,hh-abs(dr)*.5,sin(a)*l]);tube('leaf',spline([(cos(a)*.02,.150,sin(a)*.02),(e[0]*.5,hh,e[2]*.5),tuple(e)],5),[.0028,.0015],0x86ab78,5,False,None)
                g=pick([0x7fae78,0x98c08c,0x6f9f70,0xafcf9f]);L_=U(.075,.115);wd=U(.030,.044)
                # heart at the stalk, a drip tip, the halves folded up from a pale midrib, the rim a little restless
                vein=np.array([lin(mixc(g,0xe6efcf,k)) for k in (.0,.10,.42,.10,.0)]);ph=i*1.7%6
                with at(e,rot(0,-a,0)@rot(0,0,-dr*1.5-.25)):surf('leaf',lambda u,v:(u*L_-.16*L_*np.abs(2*v-1)**1.5*(1-u)**3,-.35*u*u*L_+.30*wd*np.abs(2*v-1)*np.sin(np.clip(u,0,1)**.7*pi)+.0022*np.sin(u*8+ph)*np.abs(2*v-1)**2,(2*v-1)*wd*(np.sin(np.clip(u,0,1)**.52*pi)*(1-.28*u)+.035*(1-u))),11,4,g,to=(0,1,0),tint=lambda P:np.tile(vein,(len(P)//5,1)))
    plant(-1.98,.811,3.60,1,24);plant(-2.03,.811,3.10,.80,18)
    with at((-1.98,.811,3.36)):y=books(3);
    mark('posters')
    # posters: paper with a little lift at the corners, washi tape
    sheet('heights.png',(W+.0030,1.25,2.45),.80,1.38,'+x')
    def poster(t,p,w,h,d):
        sheet(t,p,w,h,d,(0,0,1,1),U(-.01,.01),.010,(16,20))
        for a in (-1,1):
            for b in (-1,1):
                dx=a*(w/2-.010);q=(p[0]+(.0045 if d=='+x' else dx if d[1]=='z' else 0),p[1]+b*(h/2-.006),p[2]+(-dx if d=='+x' else (.0045 if d=='+z' else -.0045)))
                with at(q,rot(0,{'+x':pi/2,'+z':0,'-z':pi}[d],0)@rot(0,0,a*b*.8+U(-.2,.2))):surf('paper',lambda u,v:((u-.5)*.060,(v-.5)*.018,.0012+.0012*np.cos((u-.5)*6)),6,2,pick([PINK,0xf7e2a8,0xcfc3ea]),to=(0,0,1))
    poster('katy.jpg',(W+.004,1.47,1.56),.60,.80,'+x');poster('duckling.jpg',(1.42,1.70,FRONT+.004),.54,.72,'+z');poster('alice.jpg',(.20,1.56,BACK-.004),.54,.72,'-z')
    mark('lists')
    for k in range(3):sheet('lists.png',(W+.0035,1.505-(.05*k),-2.98-k*.62),.325,.70,'+x',(k*2/7+.002,0,k*2/7+.137,1),U(-.02,.02),.012,(10,18));[box('metal',(W+.007,1.835-(.05*k),-2.98-k*.62+s*.13),(.010,.011,.011),pick([ROSE,PINK,0xf4d77c]),.004,cell=1) for s in (-1,1)]
    mark('blackboard')
    # blackboard: enamelled steel in an aluminium section, mitred; tray, chalk
    by,bz=1.50,-.95;surf('print:board.jpg',lambda u,v:(W+.030+0*u,by-.5+v,bz+1.3-2.6*u),52,20,WHITE,to=(1,0,0),uv=lambda u,v:(u,v))
    for s in (-1,1):
        for e,o in ((.042,0),(.034,.012)):box('metal',(W+e/2,by+s*(.515-o*.6),bz),(e,.030-o,2.66-o*2),ALU,.003);box('metal',(W+e/2,by,bz+s*(1.315-o*.6)),(e,1.06-o*2,.030-o),ALU,.003)
    q=[(0,0),(.094,-.004),(.100,.004),(.100,.017),(.095,.017),(.094,.005),(0,.010)]
    loft('metal',[[(W+.004+a,.958+b,zz) for a,b in q] for zz in np.linspace(bz-1.30,bz+1.30,24)],ALU)
    for s in (-1,1):box('plain',(W+.054,.966,bz+s*1.302),(.106,.026,.006),PINK,.002,cell=1)
    for k in range(9):lathe('chalk',[(0,0),(.0046,0),(.0050,.001),(.0044,(l:=U(.025,.075))-.003),(.0025,l),(0,l)],pick([WHITE,WHITE,PINK,0xf7e2a8,0xbfe0e6]),9,(W+.050+U(-.02,.02),.9665,-1.95+k*.19),(pi/2,0,U(-.2,.2)))
    with at((W+.056,.984,.10),(0,.1,0)):box('plain',(0,.012,0),(.050,.018,.135),PINK,.005,cell=.05);box('cloth',(0,-.006,0),(.052,.018,.138),0xf3e6e6,.004,cell=.05)
    mark('speaker')
    # speaker over the board, wire in a steel conduit; switches
    zc=-.95;yc=float(lid(zc))-.24
    box('wood',(W+.055,yc,zc),(.11,.20,.30),0xf6dcd8,.004,cell=.06);box('cloth',(W+.1105,yc+.004,zc),(.002,.165,.265),0xf3b3c4,.001,cell=.04)
    for yy in (1.20,):
        box('plain',(W+.006,yy,3.86),(.012,.12,.075),WHITE,.004,cell=.04)
        for k in range(2):box('plain',(W+.0135,yy+.022-k*.044,3.86),(.008,.032,.030),MILK,.003,cell=1,rz=.10*(1-2*k))
    tube('paint',bend([(W+.011,1.265,3.86),(W+.011,float(lid(3.86))-.13,3.86),(W+.011,float(lid(3.86))-.13,3.2)],.05,6),.0080,WHITE,8)
    for yy in (1.5,2.0,2.45):torus('metal',(W+.011,yy,3.86),.0092,.0022,STEEL,seg=12,sub=5);
    framed('engraving.jpg',(W+.006,1.20,-5.10),.36,.48,0xe5c48f)
    mark('height stand')
    # measuring stand from the sick room. It bends where the ceiling does
    box('paint',(-1.90,.052,-4.42),(.46,.086,.42),WHITE,.016,cell=.06);box('rubber',(-1.88,.0965,-4.40),(.34,.004,.32),PINK,.0015,cell=.05)
    for k in range(12):box('rubber',(-1.88,.0990,-4.545+k*.026),(.32,.002,.006),ROSE,.0006,cell=.2)
    for a in (-1,1):
        for b in (-1,1):cyl('rubber',(-1.90+a*.19,.006,-4.42+b*.17),.018,.020,.012,0xd9b6bd)
    px,py,pa=-1.98,.095,0.;N_=34;pts=[(px,py,-4.56)]
    for i in range(N_):
        t=i/N_;pa=1.78*(0 if t<.32 else ((t-.32)/.68)**1.5);l=.0535;nx,ny=px+sin(pa)*l,py+cos(pa)*l;m=((px+nx)/2,(py+ny)/2);pts.append((nx,ny,-4.56))
        for j in range(5):
            f=(j+.5)/5;w_=.026 if (i%2==0 and j==0) else .013 if j==0 else .008;box('plain',(px+(nx-px)*f+cos(pa)*(.024-w_/2),py+(ny-py)*f-sin(pa)*(.024-w_/2),-4.5488),(w_,.0014,.0006),0xd05a78 if j==0 else 0x9b7a84,0,cell=1,rz=-pa)
        px,py=nx,ny
    pp=np.array(pts);T_=np.gradient(pp,axis=0);T_/=np.linalg.norm(T_,axis=1,keepdims=True);Nn=np.stack([T_[:,1],-T_[:,0],0*T_[:,0]],1);sec_=rrect(.052,.020,.004,3)
    loft('paint',[[tuple(p+n*a+np.array([0,0,b])) for a,b in sec_] for p,n in zip(pp,Nn)],WHITE)
    e=len(pp)-3;ang=1.60
    with at(pp[e],(0,0,-ang)):box('plain',(0,0,.012),(.075,.050,.050),PINK,.006,cell=.05);box('plain',(-.05,0,.10),(.020,.012,.17),PINK,.004,cell=.05);cyl('metal',(.044,0,.012),.009,.008,.016,CHROME,(0,0,pi/2),12)
    mark('clock')
    # a clock with no numbers you can read from the door
    with at((.95,1.62,BACK),(0,pi,0)):
        lathe('plain',[(0,0),(.158,0),(.162,.004),(.162,.026),(.154,.038),(.146,.038),(.144,.026),(0,.026)],PINK,44,(0,0,0),(pi/2,0,0));lathe('paper',[(0,.0262),(.1435,.0262)][::-1],WHITE,44,(0,0,0),(pi/2,0,0))
        for i in range(60):a=i/60*2*pi;b=i%5==0;box('plain',(sin(a)*.126,cos(a)*.126,.0268),(.0045 if b else .0015,.016 if b else .007,.0008),0x6a4a56,0,cell=1,rz=-a)
        for a,l,w_,zz,c_ in ((-2.40,.075,.0090,.0290,0x4b3640),(1.90,.112,.0062,.0305,0x4b3640),(.55,.120,.0020,.0320,ROSE)):box('plain',(-sin(a)*l*.42*-1,cos(a)*l*.42,zz),(w_,l,.0010),c_,.0004,cell=1,rz=-a)
        cyl('metal',(0,0,.031),.0065,.0060,.008,CHROME,(pi/2,0,0),14)
    mark('umbrella stand')
    o=(-2.06,0,.62)
    with at((-2.07,0,1.12)):   # umbrella stand
        lathe('paint',[(0,.004),(.092,.004),(.096,0),(.098,.004),(.098,.30),(.101,.303),(.098,.306),(.095,.303),(.095,.010),(0,.008)],0xf3b7c6,30)
        for (a,b,t,u,c_) in ((.03,.02,.10,.05,0xf6a7bd),(-.03,.03,-.03,-.10,0xfdf1ee),(.0,-.04,.04,.10,0xcfc3ea)):
            with at((a,.032,b),(t,0,u)):things.furled(0,c_);tube('plain',bend([(0,.68,0),(0,.86,0),(.07,.86,0),(.07,.80,0)],.034,6),.0085,pick([BLACK,WHITE,ROSE]),9)

def soft_places():
    """where the three modelled soft things go: (file, position, rotation, height)"""
    C=G['CORNER'];S=G['STALL'];y=C['h']+.0135
    q=[v for v in G['seats'] if v['i']==G['HER']][0]
    return [('flower',(q['x']+.13,.7125,q['z']-.07),(0,.8,0),.33),('shoe',(-.30,.003,S['z0']+.23),(0,2.2,0),.085),('bunny',(-1.98,.001,C['z']+.52),(0,1.25,0),.36),('shoe',(C['x']-.12,.001,C['z']-.50),rot(0,-1.9,0)@np.diag([-1.,1,1]),.085)]

def build():
    shell();windows();lamps();fans()
    for s in G['seats']:
        if s['gone'] or s['i']==G['HER']:continue
        i=s['i'];desk(s['x'],s['z'],s['yaw'],.70,int(r.integers(4)));chair(s['x'],s['z']+(.42 if i else .235)+U(-.03,.03)*(i>0),s['yaw']+U(-.05,.05)*(i>0),i)
        if i<11:clutter(s['x'],s['z'],s['yaw'],[3,3,2,3,2,1,2,1,1,2,1][i] if i<11 else 0,i)
        if i<10 and i!=7:bag(s['x'],s['z'],s['yaw'],[0xe08ba3,0x8f8ab0,0xeab4c2,0xb3acd0,0xe596ab,0x8f8ab0,0xf2ccd6,0,0xf0aabd,0xc3b7d8][i],[2,0,1,0,3,0,2,0,1,3][i])
    for s in G['others']:
        i=s['i'];desk(s['x'],s['z'],0,.70,int(r.integers(5)));chair(s['x'],s['z']+.42+U(-.04,.04),U(-.05,.05),16+i);clutter(s['x'],s['z'],0,1+int(r.integers(3)) if s['z']>-5.6 else int(U(0,1)<.6),i)
        if i%3 and s['z']>-9:c=pick([0x8f8ab0,0xefa6b9,0xe9b3c1,0xb3acd0]);bag(s['x'],s['z'],0,c,{1:1,2:3,4:0,5:2,7:1,8:0,10:3,11:2}[i])
    for s in G['seats']:
        if s['i']==10 and False:
            for k in range(30):box('paper',(s['x']+U(-.012,.012),DESK+.001+k*.0022,s['z']+U(-.01,.01)),(.297,.0014,.21),0xfffaf6 if k%7 else 0xfbd9e0,0,cell=.11,ry=s['yaw']+U(-.05,.05))
    stall();her_seat();corner();shelves();table();tv();left_wall();front_of_class()
    P=[0xf59ab4,0xfff3f3,0xfbc9d5,0xfff3f3]
    for z,y in ((2.75,2.62),(1.25,2.60),(-.35,2.42),(-9.9,2.75),(-11.6,2.95)):bunting(z,-HALF+.01,HALF-.01,min(y,float(lid(z))-.10),22,P,.17)
    for x,z,c in ((-.35,-6.75,0xf4d77c),(-1.3,-9.2,0xa9c6d3)):pencil((x,.0038,z),c,.15,U(0,6))
    for x,z in ((-1.02,-7.0),(-.2,-9.6),(.9,2.2)):box('rubber',(x,.0075,z),(.042,.014,.021),0xfdf1ee,.004,cell=1,ry=U(0,6))
    for x,z in ((.1,-8.2),(-.6,1.9),(.2,-11.1)):candy((x,0,z),pick([ROSE,0xcfc3ea]))
    return pack()
