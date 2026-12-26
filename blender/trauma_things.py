"""The things people brought to room 06: bags, pencil cases, paper, sweets. Built the way they are made: panels, piping,
webbing, stitches, a zip that has teeth. The soft bodies were sewn and hung in trauma_sew.py."""
import functools,numpy as np
from math import sin,cos,pi
from pathlib import Path
import trauma_kit as K
from trauma_kit import *
Z=dict(np.load(Path(__file__).resolve().parent/'trauma_soft/sewn.npz'))
CHROME,STEEL,BRASS=0xd3d8da,0xd6d1cb,0xe6cf9a
unit=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def own(used):
    """a thing with its own dice, so that remaking it moves nothing else. used: what its older self took from the common ones"""
    def deco(f):
        @functools.wraps(f)
        def g(*a,**k):
            common=K.rng;n=K.COUNT.get('own '+f.__name__,0);K.COUNT['own '+f.__name__]=n+1;K.rng=np.random.default_rng([n,*map(ord,f.__name__)])
            try:return f(*a,**k)
            finally:
                K.rng=common
                if used:common.random(used)
        return g
    return deco
def noise(P,s,seed=0):
    """soft, -1..1, s: size of a patch"""
    q=np.random.default_rng(seed);w=q.normal(size=(6,3))/s*1.4;return np.sin(P@w.T+q.uniform(0,6,6)).sum(1)/3
class Sewn:
    def __init__(s,name):
        s.P,s.Q,s.S,s.W=(Z[name+'.'+k] for k in 'PQSW');s.P=s.P.astype(float);s.g={k.split('.g_')[1]:v for k,v in Z.items() if k.startswith(name+'.g_')};s.smooth()
    def smooth(s):
        P,Q=s.P,s.Q;d=np.cross(P[Q[:,2]]-P[Q[:,0]],P[Q[:,3]]-P[Q[:,1]]);s.N=np.stack([np.bincount(Q.ravel(),np.repeat(d[:,k],4),len(P)) for k in range(3)],1);s.N=unit(s.N)
        e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]);i=np.concatenate([e[:,0],e[:,1]]);j=np.concatenate([e[:,1],e[:,0]]);c=np.bincount(i,minlength=len(P));l=np.bincount(i,((P[j]-P[i])*s.N[i]).sum(1),len(P))/c   # how hollow it is here
        for _ in range(2):l=.5*l+.5*np.bincount(i,l[j],len(P))/c
        s.hollow=l
    def stiffen(s,n=40,reach=.013,b=0.):
        """a zip does not crumple like the cloth it is sewn into: it draws the top straight"""
        g=s.g['top'];j=int(round((b+1)/2*(g.shape[1]-1)));l=s.P[g[:,j]];q=l.copy()
        for _ in range(n):q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
        d=q-l;o=np.argsort(l[:,0]);x=l[o,0];D=np.stack([np.interp(s.P[:,0],x,d[o,k]) for k in range(3)],1);L=np.stack([np.interp(s.P[:,0],x,l[o,k]) for k in range(3)],1);s.P=s.P+D*np.exp(-(np.linalg.norm((s.P-L)[:,1:],axis=1)/reach)**2)[:,None];s.smooth()
    def tint(s,P,h,c,wear=1,seed=0):
        """rubbed pale where it stands out, dark in the folds, a little dirty below"""
        h=np.clip(h/.0011,-1,1);y=(P[:,1]-s.P[:,1].min())/np.ptp(s.P[:,1]);k=1-.16*np.clip(h,0,1)+.09*wear*np.clip(-h,0,1)+.035*noise(P,.09,seed)-.10*wear*np.clip(1-y/.16,0,1)*(.6+.4*noise(P,.05,seed+1));return np.clip(lin(c)[None]*k[:,None]+.02*wear*np.clip(-h,0,1)[:,None],0,1)
    def skin(s,mat,c,cell=.0140,back=.030,wear=1,seed=0,only=None):
        """the panels, on as fine a grid as they need; the shading keeps the folds of the full one. c: one colour, or one for each panel"""
        size=np.ptp(s.P,axis=0);AX={'front':(0,1),'back':(0,1),'left':(2,1),'right':(2,1),'top':(0,2),'bottom':(0,2)}
        for f,g in s.g.items():
            if only and f not in only:continue
            k=back if f in('back','bottom') else cell;n,m=(max(3,int(round(size[a]/k))) for a in AX[f]);a,b=(q.ravel() for q in np.meshgrid(np.linspace(-1,1,n+1),np.linspace(-1,1,m+1),indexing='ij'));P,N=s.on(f,a,b);h=s.on(f,a,b,of=s.hollow[:,None])[:,0];G=P.reshape(n+1,m+1,3)
            u=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(G[:,m//2],axis=0),axis=1))]);v=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(G[n//2],axis=0),axis=1))]);U=np.stack(np.meshgrid(u,v,indexing='ij'),-1).reshape(-1,2)
            emit(mat,P,N,U,gridf(n,m),s.tint(P,h,c.get(f,c['front']) if isinstance(c,dict) else c,wear,seed))
    def on(s,f,a,b,lift=0.,of=None):
        """points on a panel, a,b in -1..1 -> P, N"""
        g=s.g[f];a,b=np.broadcast_arrays(np.asarray(a,float),np.asarray(b,float));x=np.clip((a.ravel()+1)/2*(g.shape[0]-1),0,g.shape[0]-1.0001);y=np.clip((b.ravel()+1)/2*(g.shape[1]-1),0,g.shape[1]-1.0001);i,j=x.astype(int),y.astype(int);u,v=(x-i)[:,None],(y-j)[:,None]
        L=lambda A:A[g[i,j]]*(1-u)*(1-v)+A[g[i+1,j]]*u*(1-v)+A[g[i,j+1]]*(1-u)*v+A[g[i+1,j+1]]*u*v
        if of is not None:return L(of)
        n=unit(L(s.N));return L(s.P)+n*lift,n
    def rim(s,f):
        """the seam round a panel, as a closed run of points"""
        g=s.g[f];return np.concatenate([g[:-1,0],g[-1,:-1],g[:0:-1,-1],g[0,::-1]])
def piping(s,f,r,c,mat='nylon',lift=.0008,step=.018,seg=5):
    """a covered cord sewn into the seam round a panel. It bends less than the cloth it holds"""
    i=s.rim(f)[:-1];p=s.P[i]+s.N[i]*lift
    for _ in range(3):p=(np.roll(p,1,0)+2*p+np.roll(p,-1,0))/4
    tube(mat,even(np.append(p,p[:1],0),step)[0],r,c,seg,False,None,None,True)
def even(p,step,*also):
    """the same line, with a point every so many metres"""
    p=np.asarray(p,float);l=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]);n=max(2,int(round(l[-1]/step))+1);t=np.linspace(0,l[-1],n);f=lambda a:np.stack([np.interp(t,l,np.asarray(a,float)[:,k]) for k in range(a.shape[1])],1);return (f(p),*(f(a) for a in also))
def frames(p,n,closed=False):
    T=np.gradient(p,axis=0)
    if closed:T[0]=T[-1]=p[1]-p[-2]
    T=unit(T);n=unit(n-T*(n*T).sum(1,keepdims=True));return T,n,np.cross(T,n)
def strap(mat,p,n,w,t,c,round_=True,wear=.5,closed=False,cap=True,taper=None):
    """a band of webbing or leather along p, its face towards n"""
    p=np.asarray(p,float);n=np.broadcast_to(np.asarray(n,float),p.shape);T,N,B=frames(p,n,closed);W=np.full(len(p),w) if taper is None else w*np.interp(np.linspace(0,1,len(p)),*taper)
    s=[(-1,0),(-.93,.42),(-.80,.5),(0,.54 if round_ else .5),(.80,.5),(.93,.42),(1,0),(.93,-.42),(.80,-.5),(-.80,-.5),(-.93,-.42),(-1,0)];sn=[(-1,0),(-.6,.8),(-.1,1),(0,1),(.1,1),(.6,.8),(1,0),(.6,-.8),(.1,-1),(-.1,-1),(-.6,-.8),(-1,0)]
    if t<.0070:s=[(-1,0),(-.88,.5),(.88,.5),(1,0),(.88,-.5),(-.88,-.5),(-1,0)];sn=[(-1,0),(-.25,1),(.25,1),(1,0),(.25,-1),(-.25,-1),(-1,0)]
    P=np.stack([p+B*(a*W[:,None]/2)+N*b*t for a,b in s],1);NN=np.stack([B*a+N*b for a,b in sn],1);l=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]);v=np.concatenate([[0],np.cumsum([math.hypot((a-e)*w/2,(b-f)*t) for (a,b),(e,f) in zip(s,s[1:])])])
    c_=lin(c)[None]*np.tile([(1.08 if abs(a)>.85 else 1) if b>=0 else .87 for a,b in s],len(p))[:,None];c_=c_*(1+.05*wear*noise(P.reshape(-1,3),.03))[:,None];emit(mat,P.reshape(-1,3),NN.reshape(-1,3),np.stack(np.broadcast_arrays(v[None],l[:,None]),-1).reshape(-1,2),gridf(len(p)-1,len(s)-1),np.clip(c_,0,1))
    if cap and not closed:
        for i,g in ((0,-1),(len(p)-1,1)):q=np.concatenate([[p[i]],P[i,:-1]]);emit(mat,q,np.tile(T[i]*g,(len(q),1)),q[:,:2],[[0,j+1,(j+1)%(len(q)-1)+1] for j in range(len(q)-1)],c)
def stitch(p,n,c,l=.0042,gap=.0024,w=.0010,lift=.00035):
    """thread: a row of short raised lozenges"""
    p,n=even(p,(l+gap)/2,np.broadcast_to(np.asarray(n,float),np.shape(p)));T,N,B=frames(p,n);i=np.arange(1,len(p)-1,2)
    if not len(i):return
    m,t,o,b=p[i],T[i],N[i],B[i];P=np.stack([m-t*l/2+o*lift*.2,m-b*w/2+o*lift*.6,m+o*lift*2.2,m+b*w/2+o*lift*.6,m+t*l/2+o*lift*.2],1).reshape(-1,3);NN=unit(np.stack([-t*.8+o,-b+o,o,b+o,t*.8+o],1)).reshape(-1,3);k=np.arange(len(i))[:,None]*5;F=np.concatenate([k+f for f in ([0,1,2],[0,2,3],[4,2,1],[4,3,2])]);emit('cloth',P,NN,P[:,:2]*0,F,c)
def zipper(p,n,tape,metal=CHROME,w=.0170,pitch=.0024,at_=.93,pull=True,fine=True,open_=0,turn=0,tab=None):
    """tape, two rows of teeth that mesh, a slider with its bridge, and the pull hanging off it"""
    p,n=even(p,.006,np.broadcast_to(np.asarray(n,float),np.shape(p)));strap('nylon',p,n,w,.0008,tape,False,0)
    q,m=even(p+n*.0004,pitch/2,n);T,N,B=frames(q,m);s=np.where(np.arange(len(q))%2==0,1.,-1.)[:,None];hw,hl,hh=.0017,pitch*.34,.0011;C=q+B*s*.0009
    top=[C+B*a*hw*.86+T*b*hl*.8+N*hh for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))];low=[C+B*a*hw+T*b*hl for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]
    P=np.stack(top+low,1);NN=np.stack([unit(N*1.3+B*a*.7+T*b*.7) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]+[unit(N*.3+B*a+T*b) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))],1);F=[[0,1,2],[0,2,3]]+[f for a,b in ((0,1),(1,2),(2,3),(3,0)) for f in ([a,a+4,b+4],[a,b+4,b])]
    if not fine:F=F[:2]+[F[2],F[3],F[6],F[7]]
    k=np.arange(len(q))[:,None]*8;emit('metal',P.reshape(-1,3),NN.reshape(-1,3),P.reshape(-1,3)[:,:2],np.concatenate([k+f for f in F]),metal)
    i=int(np.clip(at_,.02,.98)*(len(q)-1));R=np.stack([T[i],N[i],B[i]],1)
    with at(tuple(q[i]),R):
        loft('metal',[[(x*k,y,z*k*g) for (x,z),g in zip(rrect(.0125,.0088,.0030,3),[1]*16)] for y,k in ((-.0002,.96),(.0006,1),(.0022,1),(.0029,.90))],metal,(False,True))
        tube('metal',spline([(-.0040,.0026,0),(-.0030,.0046,0),(.0010,.0050,0),(.0036,.0028,0)],4),.0008,metal,6,True,None,(1.5,1))
        with at((-.0012,.0042,0),rot(0,turn,0)@rot(0,0,.06)):
            if tab is None:
                torus('metal',(.0032,0,0),.0030,.00065,metal,seg=12,sub=5);loft('metal',[[(x*k+.0168,y,z*k*(1-.22*(x/.011))) for x,z in rrect(.0220,.0062,.0026,3)] for y,k in ((-.0007,.93),(-.0004,1),(.0004,1),(.0007,.93))],metal);torus('polish',(.0068,.0004,0),.0012,.0004,0x4a3a40,seg=8,sub=4)
            else:torus('metal',(.0032,0,0),.0030,.00065,metal,seg=12,sub=5);strap('nylon',spline([(.0056,0,0),(.016,-.0006,.0004),(.030,-.0026,.0010)],4),(0,1,0),.0068,.0016,tab)
def ring_d(p,R,w=.020,h=.014,r=.0014,c=CHROME):
    """a D-ring: straight side up, at p"""
    with at(p,R):tube('metal',bend([(0,0,0),(w/2,0,0),(w/2,-h*.45,0),(w*.28,-h,0),(-w*.28,-h,0),(-w/2,-h*.45,0),(-w/2,0,0),(0,0,0)],.005,2),r,c,6,False,None,None,True)
def buckle(p,R,w=.024,h=.021,c=BRASS):
    """frame, bar, prong. x across the strap, y along it, z off it"""
    with at(p,R):
        tube('metal',np.append(q:=np.stack([rrect(w,h,.0042,2)[:,0],rrect(w,h,.0042,2)[:,1],np.full(12,.0022)],1),q[:1],0),.0015,c,6,False,None,None,True);tube('metal',[(-w/2,0,.0014),(w/2,0,.0014)],.0010,c,6);tube('metal',spline([(0,.0004,.0026),(0,-h*.3,.0040),(0,-h*.56,.0034)],3),[.0011,.0009],c,6)
def rivet(p,n,k=.0036,c=BRASS):
    n=unit(np.asarray(n,float));a=unit(np.cross(n,[.3,.1,.9]));dome('metal',tuple(p),k,k*.55,c,(0,0,0),10) if 0 else None
    with at(tuple(p),np.stack([a,n,np.cross(a,n)],1)):dome('metal',(0,0,0),k,k*.5,c,seg=10)
LOOP=lambda w,y,z:spline([(-w,y,z),(-w*.86,y*.55,z*.6),(-w*.42,y*.13,z*.15),(0,.0045,0),(w*.42,y*.13,z*.15),(w*.86,y*.55,z*.6),(w,y,z)],5)

# ---- the bags. Each hangs from (0,0,0), where the desk's hook carries it; front towards +z, back at z=-.040
@own(0)
def daypack(c,charm=None,seed=0,flip=1):
    s=Sewn('daypack');d=mixc(c,0x2a2030,.42);e=mixc(c,0x2a2030,.62);pipe=mixc(c,0x2a2030,.30);o=np.array([0,-.056-s.P[:,1].max(),.0205])
    with at((0,0,0),np.diag([flip,1.,1.])):
      with at(tuple(o)):
        s.skin('nylon',dict(front=c,back=d,bottom=d,left=c,right=c,top=c),seed=seed)
        for f in('front','back'):piping(s,f,.0022,pipe)
        # the big zip runs over the shoulders, a hand in from the front seam
        y=np.linspace(-.42,1,26);x=np.linspace(-1,1,30);L,ln=s.on('left',.30,y,.0024);M,mn=s.on('top',x[1:-1],.30,.0044);R_,rn=s.on('right',.30,y[::-1],.0024);p=np.concatenate([L,M,R_]);n=np.concatenate([ln,mn,rn])
        for _ in range(9):p[1:-1]=(p[:-2]+2*p[1:-1]+p[2:])/4;n=unit(n);n[1:-1]=(n[:-2]+2*n[1:-1]+n[2:])/4
        zipper(p,n,d,pitch=.0072,at_=.30,fine=False,w=.021,turn=pi,tab=e)
        # outer pocket, gathered; its back lies on the front panel wherever that is
        k=Sewn('pocket');u,v=k.P[:,0]/.131,(k.P[:,1]-.062)/.1675;b,bn=s.on('front',u,v);t=np.clip(k.P[:,2]+.015,0,None);k.P=b+bn*(t*.92-.001)[:,None];k.smooth();k.skin('nylon',c,.0115,seed=seed+3,only=('front','left','right','top','bottom'))
        piping(k,'front',.0017,pipe,lift=.0004);q,qn=k.on('top',np.linspace(-.93,.93,24),-.05,.0030);zipper(q,qn,d,pitch=.0072,at_=.08,fine=False,w=.013,tab=e)
        # a patch of leather with two slits, where one would tie something
        q,qn=s.on('front',0.,.50,.0010);R=np.stack([unit(np.cross([0,1,0],qn[0])),unit(np.cross(qn[0],np.cross([0,1,0],qn[0]))),qn[0]],1)
        with at(tuple(q[0]),R):
            q2=np.array([(.017,0),(0,.017),(-.017,0),(0,-.017)]);loft('leather',[[(a*g,b_*g,zz) for a,b_ in rrect(.026,.026,.006,3)@np.array([[.707,.707],[-.707,.707]])] for zz,g in ((0,1),(.0016,1),(.0021,.95))],mixc(c,0x5a3b30,.75),(False,True))
            for a in(-.0040,.0040):box('polish',(a,0,.0022),(.0014,.011,.0003),0x2b2228,0,cell=1)
        # daisy chain up each side of the pocket, compression strap with its buckle
        for g,f in((-1,'left'),(1,'right')):
            q,qn=s.on(f,np.linspace(-1,1,9),-.18,.0016);q0,n0=s.on('front',g*np.linspace(1,.80,4),-.18,.0018);q,qn=np.concatenate([q,q0]),np.concatenate([qn,n0]);strap('nylon',q,qn,.016,.0014,e);m=len(q)//2-1;T,N,B=frames(q,qn)
            with at(tuple(q[m]),np.stack([T[m],N[m],B[m]],1)):box('plain',(0,.0030,0),(.030,.0052,.021),0x4b3a45,.0018,cell=1);box('plain',(.004,.0060,0),(.010,.0012,.012),0x3a2c35,.0005,cell=1)
        # shoulder straps: padded above, webbing below, pushed out sideways by the desk's legs
        for g in(-1,1):
            q=spline([(g*.030,.150,-.060),(g*.085,.156,-.054),(g*.140,.085,-.046),(g*.160,-.010,-.040),(g*.150,-.085,-.036)],7);strap('nylon',q,np.array([g*.75,.25,-.35]) if 0 else [g*.9,.35,.10],.046,.0105,d,taper=([0,.25,.8,1],[.7,1,1,.62]));n_=np.array([g*.9,.35,.10]);T,N,B=frames(q,np.broadcast_to(n_,q.shape))
            for h in(-1,1):stitch(q[3:-2]+B[3:-2]*h*.0185+N[3:-2]*.0050,N[3:-2],mixc(d,0xffffff,.35))
            with at(tuple(q[-1]+[0,-.006,0]),rot(0,g*pi/2,0)):box('plain',(0,0,0),(.030,.020,.005),0x4b3a45,.0015,cell=1)
            q=spline([(g*.150,-.092,-.036),(g*.147,-.135,-.035),(g*.128,-.172,-.036),(g*.108,-.158,-.044)],6);strap('nylon',q,[g*.9,-.2,.10],.020,.0014,e);q=spline([(g*.153,-.090,-.035),(g*.160,-.125,-.030),(g*.157,-.165,-.024),(g*.163,-.192,-.020)],5);strap('nylon',q,[g*.9,.1,.25],.020,.0014,e)
      p=LOOP(.034,-.062,-.030);strap('nylon',p,np.stack([p[:,0]*1.0,p[:,1]*.25+.018,0*p[:,0]],1),.021,.0042,e)
      if charm is not None:hang_charm(tuple(s.on('left',.30,-.40)[0][0]+o+[-.004,0,.006]),charm)
@own(0)
def skuba(c,charm=None,seed=0):
    s=Sewn('skuba');d=mixc(c,0x2a2030,.55);trim=mixc(c,0xffffff,.45);o=np.array([0,-.128-s.P[:,1].max(),.0135])
    with at(tuple(o)):
        s.skin('nylon',dict(front=c,back=c,bottom=d,left=c,right=c,top=d),seed=seed)
        for f in('front','back'):piping(s,f,.0023,d)
        q,qn=s.on('top',np.linspace(-.95,.95,44),0,.0040)
        for _ in range(6):q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
        zipper(q,qn,d,pitch=.0072,at_=.93,fine=False,w=.024,turn=.2,tab=d)
        # the front pocket is one more layer: its seam, its zip, and the corner tabs
        a=np.concatenate([np.full(9,-.60),np.linspace(-.60,.60,22)[1:-1],np.full(9,.60)]);b=np.concatenate([np.linspace(.42,-.985,9),np.full(20,-.985),np.linspace(-.985,.42,9)]);q,qn=s.on('front',a,b,.0010);stitch(q,qn,mixc(c,0xffffff,.55));q,qn=s.on('front',np.linspace(-.325,.325,20),.40,.0018);zipper(q,qn,d,pitch=.0072,at_=.10,fine=False,w=.016,tab=d)
        for x in(-.42,.42):   # the webbing goes right round under the bag
            for f in('front','back'):q,qn=s.on(f,x,np.linspace(1,-1,20),.0022);strap('nylon',q,qn,.025,.0018,d);[stitch(q+np.array([h*.0100,0,0])+qn*.0011,qn,mixc(d,0xffffff,.38)) for h in((-1,1) if f=='front' else ())]
            q,qn=s.on('front',x,np.array([.60,.52]),.0036)
            for h in(-1,1):stitch(np.array([q[0]+[-.0095,0,0],q[1]+[.0095,0,0]])[::1] if h>0 else np.array([q[0]+[.0095,0,0],q[1]+[-.0095,0,0]]),qn[0],mixc(d,0xffffff,.38))
        # name tab: a slip of card behind clear plastic
        q,qn=s.on('left',.1,.35,.0020);R=np.stack([unit(np.cross([0,1,0],qn[0])),unit(np.cross(qn[0],np.cross([0,1,0],qn[0]))),qn[0]],1)
        with at(tuple(q[0]),R):box('leather',(0,0,.0004),(.030,.046,.0022),d,.0008,cell=1);box('paper',(0,-.002,.0017),(.022,.032,.0004),0xfff6ee,0,cell=1)
        E=[[s.on(f,x,1.)[0][0]+o for x in(-.42,.42)] for f in('front','back')]
    for k,(l,r_) in enumerate(E):   # two handles, one lying on the other over the hook
        y=.0040+.0052*k;p=spline([tuple(l+[0,-.012,.002*(1-2*k)]),tuple(l*[.93,.93,1]),tuple(l*[.60,.42,.62]),(-.022,y-.012,.004-.006*k),(0,y,.002-.003*k),(.022,y-.012,.004-.006*k),tuple(r_*[.60,.42,.62]),tuple(r_*[.93,.93,1]),tuple(r_+[0,-.012,.002*(1-2*k)])],6);t=np.linspace(-1,1,len(p));n=np.stack([p[:,0]*.4,.05+.8*np.exp(-(t/.18)**2),np.full(len(p),(1-2*k)*1.)*(1-np.exp(-(t/.18)**2))],1);strap('nylon',p,n,.024,.0030,d);m=slice(len(p)//2-7,len(p)//2+8)
        if k==0:strap('leather',p[m]+np.array([0,.0004,.0008]),n[m],.0275,.0052,mixc(d,0x2a2030,.2))
    if charm is not None:hang_charm(tuple(np.array(E[0][1])*[.96,.96,1]+[0,-.004,.006]),charm)
@own(0)
def randoseru(c,seed=0,charm=None):
    """boxed leather, held in shape by a frame. The flap goes over the top and all the way down"""
    e=mixc(c,0x000000,.22);th=mixc(c,0xffffff,.55);w,h,d=.228,.300,.100;o=(0,-.062-h/2,.0125)
    with at(o):
        prof=[(-.050,.965),(-.047,1),(-.040,1.004),(-.022,.985),(0,.975),(.020,.985),(.036,1.004),(.043,1),(.046,.965)];A=rrect(w,h,.026,5)
        def ring(z,k):q=A*k;y=q[:,1];return np.stack([q[:,0]*(1+.012*np.sin((y/h+.5)*pi)),y,np.full(len(q),z)],1)
        R=[ring(z,k) for z,k in prof];loft('leather',R,c,(True,True))
        for z in(-.0455,.0415):q=ring(z,1.010);tube('leather',np.append(q,q[:1],0),.0024,e,5,False,None,None,True)
        # what is under the flap: the front pocket, lower and thinner, with its own piping
        A2=rrect(w-.006,h*.74,.022,5);loft('leather',[np.stack([A2[:,0]*k,A2[:,1]*k-h*.115,np.full(len(A2),z)],1) for z,k in((.045,1),(.060,.995),(.072,1),(.0755,.965))],c,(False,True));q=np.stack([A2[:,0]*1.012,A2[:,1]*1.012-h*.115,np.full(len(A2),.0715)],1);tube('leather',np.append(q,q[:1],0),.0021,e,5,False,None,None,True)
        # flap
        path=spline([(.139,-.052),(.155,-.046),(.1605,-.020),(.1595,.020),(.152,.052),(.120,.0775),(.060,.0815),(-.020,.0830),(-.090,.0825),(-.134,.0800),(-.148,.0730)],4);l=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]);L=l[-1];hw=.1205;r_=.040
        def flap(u,v,off=0.):
            s=v*L;y=np.interp(s,l,path[:,0]);z=np.interp(s,l,path[:,1]);cy=np.maximum(s-(L-r_),0);ww=hw-r_+np.sqrt(np.maximum(r_**2-cy**2,0));ww=np.where(cy>0,ww,hw);x=(2*u-1)*ww;ty=np.gradient(path[:,0],l);tz=np.gradient(path[:,1],l);a=np.interp(s,l,ty);b=np.interp(s,l,tz);m=np.hypot(a,b);ny,nz=b/m,-a/m;sg=1;bow=.0035*(1-(x/hw)**2)*np.clip((v-.25)*3,0,1)+.0016*np.sin(x*31+1)*np.clip(v-.5,0,1);k=off+bow;return x,y-sg*0+ny*k,z+nz*k
        sgn=np.array(flap(np.array([.5]),np.array([.7]),.01))[2]-np.array(flap(np.array([.5]),np.array([.7]),0.))[2];g=1 if sgn[0]>0 else -1
        surf('leather',lambda u,v:flap(u,v,g*.0016),18,40,0,to=None,tint=None) if 0 else None
        uu,vv=np.meshgrid(np.linspace(0,1,13),np.linspace(0,1,27),indexing='ij');f=lambda off:np.stack(np.broadcast_arrays(*flap(uu.ravel(),vv.ravel(),g*off)),-1)
        P=f(.0016);dP=P.reshape(13,27,3);N=np.cross(np.gradient(dP,axis=0),np.gradient(dP,axis=1)).reshape(-1,3);N*=np.where((N*(f(.004)-P)).sum(1)<0,-1,1)[:,None];U=np.stack([P[:,0],vv.ravel()*L],1);wear=np.clip(1-np.minimum(np.abs(np.abs(P[:,0])-hw),(1-vv.ravel())*L)/.016,0,1);col=np.clip(lin(c)[None]*(1+.04*noise(P,.10,seed)+.10*wear*np.clip(noise(P,.03,seed+2),0,1))[:,None],0,1);emit('leather',P,N,U,gridf(12,26),col);emit('leather',f(-.0012),-N,U,gridf(12,26),mixc(c,0xf3e2d2,.75))
        # bound edge, two rows of thread, two studs at the foot, the tongue with its turn lock
        v=np.concatenate([np.linspace(.10,1-r_/L,20),1-(r_/L)*(1-np.sin(np.linspace(0,pi/2,9)[1:]))]);E=[np.stack([np.array(flap(np.array([u]),np.array([t]),g*.0002))[:,0] for t in v]) for u in(0,1)];q=np.concatenate([E[0],E[1][::-1]]);tube('leather',even(q,.014)[0],.0023,e,5,True,None)
        for k,c_ in((.0060,th),):
            i=lambda u,t:np.array(flap(np.array([u]),np.array([t]),g*.0022))[:,0];v2=np.concatenate([np.linspace(.12,1-r_/L,20),1-(r_/L)*(1-np.sin(np.linspace(0,pi/2,9)[1:])*(1-k/r_))]);E=[]
            for u in(0,1):
                pts=np.stack([i(u,t) for t in v2]);pts[:,0]*=1-k/hw;E.append(pts)
            q=np.concatenate([E[0],E[1][::-1]]);nn=np.zeros_like(q);nn[:,2]=1;nn[q[:,1]>.10]=[0,.6,.6];stitch(q+unit(nn)*.0004,nn,c_)
        for a in(-.075,.075):rivet((a,-.112,.0850),(0,0,1),.0050,CHROME)
        q=spline([(0,-.118,.0855),(0,-.136,.0850),(0,-.152,.0770),(0,-.160,.0560)],5);strap('leather',q,[0,-.3,1],.036,.0030,e);box('metal',(0,-.134,.0872),(.024,.015,.0026),CHROME,.0009,cell=1);cyl('metal',(0,-.134,.0898),.0050,.0046,.0030,CHROME,(pi/2,0,0),14);box('metal',(0,-.134,.0918),(.010,.0026,.0020),CHROME,.0006,cell=1)
        for g_ in(-1,1):   # swivel hook on a leather tab, both sides
            x=g_*.1160;box('leather',(x,.052,-.004),(.0032,.040,.020),e,.001,cell=1);ring_d((x+g_*.0024,.036,-.004),rot(0,pi/2,0),.017,.012,.0013);tube('metal',spline([(x+g_*.003,.024,-.004),(x+g_*.004,.014,-.004),(x+g_*.0045,.002,.002),(x+g_*.0045,-.004,-.004),(x+g_*.0045,.002,-.010),(x+g_*.004,.010,-.006)],4),.0013,CHROME,6)
            q=spline([(g_*.022,.128,-.052),(g_*.070,.142,-.050),(g_*.122,.100,-.046),(g_*.150,.010,-.043),(g_*.146,-.080,-.041),(g_*.112,-.140,-.044),(g_*.088,-.134,-.049)],7);nn=np.stack([np.full(len(q),g_*1.),np.linspace(.8,-.5,len(q)),np.zeros(len(q))],1);strap('leather',q,nn,.036,.0062,c,taper=([0,.2,.55,.7,1],[.8,1,1,.66,.6]));T,N,B=frames(q,nn)
            for a in(-1,1):stitch(q[4:22]+B[4:22]*a*.0145+N[4:22]*.0032,N[4:22],th)
            i=27;R=np.stack([B[i],T[i],N[i]],1);buckle(tuple(q[i]+N[i]*.0026),R,.030,.024,CHROME)
    p=LOOP(.030,-.066,-.034);nn=np.stack([p[:,0],p[:,1]*.25+.018,0*p[:,0]],1);strap('leather',p,nn,.019,.0050,e);box('metal',(0,-.066,-.034),(.074,.010,.0040),CHROME,.0012,cell=1)
    if charm is not None:hang_charm((-.120,-.176,.010),charm)
@own(0)
def satchel_body(c,metal=BRASS,seed=0):
    """origin: the middle of the top edge. Flap, two straps with buckles, gusset"""
    s=Sewn('satchel');e=mixc(c,0x2a1a18,.34);th=mixc(c,0xffffff,.60);top=s.P[:,1].max();s.P=s.P-[0,top,0]
    s.skin('leather',dict(front=c,back=c,bottom=e,left=e,right=e,top=e),seed=seed)
    for f in('front','back'):piping(s,f,.0021,e,'leather')
    # pocket seam low on the front
    q,qn=s.on('front',np.linspace(-.93,.93,26),-.62,.0008);stitch(q,qn,th)
    # the flap: from the back seam over the top and down, lying on whatever is under it
    n=20;vv=np.linspace(0,1,30);G_=[];
    for a in np.linspace(-1,1,n+1):
        A_,_=s.on('top',a*.985,np.linspace(-1,1,14),.0075);b_=np.linspace(.93,-.30,26);B_,m_=s.on('front',a*.985,b_,.0050);B_=B_+m_*(.0045*np.exp(-((1-b_)/.22)**2))[:,None];q=np.concatenate([A_,B_])
        for _ in range(4):q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
        G_.append(even(q,1)[0] if 0 else np.stack([np.interp(vv,np.linspace(0,1,len(q)),q[:,k]) for k in range(3)],1))
    F_=np.array(G_)
    for _ in range(3):F_[1:-1]=(F_[:-2]+2*F_[1:-1]+F_[2:])/4
    x=np.linspace(-1,1,n+1);r_=.030   # broader than the bag, its lower corners cut round, the edge lifting a little
    for j,t in enumerate(vv):
        F_[:,j,0]*=1.035
    H=F_[:,-1,1].mean();yy=F_[:,:,1];low=np.clip((H+r_-yy)/r_,0,1);k=1-(1-np.sqrt(np.clip(1-low**2*.96,0,1)))*(r_/.150);F_[:,:,0]*=k;F_[:,:,2]+=.0060*np.clip((.35-(1-vv))/.35,0,1)[None]**2*(np.abs(x)[:,None]**2)+.0012*np.sin(x*5+1)[:,None]*np.clip(vv-.55,0,1)[None]
    P=F_.reshape(-1,3);N=np.cross(np.gradient(F_,axis=0),np.gradient(F_,axis=1)).reshape(-1,3);N=unit(N);N*=np.where(N.reshape(F_.shape)[:,-8:,2].mean()<0,-1,1);l=np.linalg.norm(np.diff(F_[n//2],axis=0),axis=1);l=np.concatenate([[0],np.cumsum(l)]);U=np.stack([P[:,0],np.tile(l,n+1)],1);ed=np.clip(1-np.minimum(.152-np.abs(P[:,0]),np.tile(l[-1]-l,n+1))/.018,0,1);bend_=np.exp(-((np.tile(l,n+1)-.074)/.020)**2);col=np.clip(lin(c)[None]*(1+.045*noise(P,.09,seed)+.13*ed*np.clip(noise(P,.03,seed+2)+.3,0,1)+.09*bend_*np.clip(noise(P,.025,seed+5)+.4,0,1))[:,None],0,1)
    emit('leather',P,N,U,gridf(n,len(vv)-1),col);emit('leather',P-N*.0026,-N,U,gridf(n,len(vv)-1),mixc(c,0xe8cfb8,.7))
    q=np.concatenate([F_[0,2:],F_[1:-1,-1],F_[-1,:1:-1]]);m=np.concatenate([N.reshape(F_.shape)[0,2:],N.reshape(F_.shape)[1:-1,-1],N.reshape(F_.shape)[-1,:1:-1]]);tube('leather',even(q-m*.0013,.013)[0],.0017,e,5)
    inn=np.concatenate([F_[1,3:-1],F_[2:-2,-2],F_[-2,-2:2:-1]]);m=np.concatenate([N.reshape(F_.shape)[1,3:-1],N.reshape(F_.shape)[2:-2,-2],N.reshape(F_.shape)[-2,-2:2:-1]]);stitch(inn+m*.0005,m,th)
    NF=N.reshape(F_.shape)
    for i in(n//2-5,n//2+5):   # each strap is sewn under the flap's fold, runs over it, through its buckle on the body
        q=F_[i,5:]+NF[i,5:]*.0016;m=NF[i,5:];tip=q[-1];b,bn=s.on('front',x[i]*1.0,np.linspace(-.36,-.66,6),.0050);p=np.concatenate([q[:-1],b[1:]]);m=np.concatenate([m[:-1],bn[1:]])
        for _ in range(3):p[1:-1]=(p[:-2]+2*p[1:-1]+p[2:])/4
        p,m=even(p,.007,m);strap('leather',p,m,.0185,.0028,e,taper=([0,.93,1],[1,1,.45]));T,N2,B=frames(p,m)
        for a in(-1,1):stitch(p[1:-3]+B[1:-3]*a*.0072+N2[1:-3]*.0016,N2[1:-3],th)
        j=len(p)-7;R=np.stack([B[j],-T[j],N2[j]],1);R[:,0]*=np.sign(np.linalg.det(R));buckle(tuple(p[j]+N2[j]*.0010),R,.0265,.0205,metal)
        for a in(3.2,4.6):cyl('polish',tuple(p[-1]+(p[j]-p[-1])*(a/7)+N2[-2]*.0016),.0011,.0011,.0004,0x2b2228,(pi/2,0,0),6)
        q2,n2=s.on('front',x[i],np.linspace(-.50,-.90,5),.0014);strap('leather',q2,n2,.0215,.0022,e);k_=len(p)-3;strap('leather',np.array([p[k_]-B[k_]*.0125-N2[k_]*.001,p[k_]-B[k_]*.0105+N2[k_]*.0026,p[k_]+B[k_]*.0105+N2[k_]*.0026,p[k_]+B[k_]*.0125-N2[k_]*.001]),np.array([-B[k_]+N2[k_],N2[k_],N2[k_],B[k_]+N2[k_]]),.0062,.0018,e)
    return s
@own(0)
def satchel_hung(c,charm=None,seed=0,metal=BRASS):
    e=mixc(c,0x2a1a18,.34)
    with at((0,-.068,.0035)):
        s=satchel_body(c,metal,seed);S_=[]
        for g in(-1,1):   # the shoulder strap on its two rings, let down
            q,qn=s.on('left' if g<0 else 'right',0.,np.array([.93,.62]),.0024);strap('leather',np.array([q[1],(q[0]+q[1])/2,q[0]]),qn[[1,1,0]],.018,.0026,e);ring_d(tuple(q[0]+[g*.003,.004,0]),rot(0,pi/2,0)@rot(pi,0,0),.021,.015,.0015,metal);S_.append(q[0]+[g*.004,.013,0])
        q=spline([tuple(S_[0]),tuple(S_[0]+[-.020,-.030,.004]),(-.172,-.150,.004),(-.135,-.285,-.006),(-.045,-.352,-.010),(.050,-.348,-.012),(.140,-.276,-.006),(.174,-.140,.004),tuple(S_[1]+[.020,-.028,.004]),tuple(S_[1])],6);n=np.stack([q[:,0],q[:,1]+.13,0*q[:,0]],1);strap('leather',q,n,.0165,.0024,e);T,N,B=frames(q,n);i=15;R=np.stack([B[i],T[i],N[i]],1);buckle(tuple(q[i]+N[i]*.0012),R,.024,.022,metal)
        for a in(-.36,.36):ring_d((a*.145,-.002,-.018),rot(0,0,0)@rot(pi,0,0),.017,.012,.0015,metal);strap('leather',np.array([(a*.145,-.010,-.040),(a*.145,.0052,-.030),(a*.145,.0062,-.018),(a*.145,.0052,-.006)]),np.array([(0,.2,-1),(0,1,-.4),(0,1,0),(0,1,.2)]),.017,.0024,e);rivet((a*.145,.0072,-.010),(0,1,.1),.0030,metal)
    h=LOOP(.0522,-.054,-.0145);n=len(h);tube('leather',even(h,.006)[0],[.0034,.0046,.0060,.0066,.0060,.0046,.0034],e,9);tube('leather',even(h,.006)[0][5:-5]+[0,0,.0056],.0009,mixc(c,0xffffff,.5),5)
    if charm is not None:hang_charm(tuple(S_[1]+[0,-.068,.0035]+[.004,-.018,.004]),charm)
@own(0)
def satchel_floor(c):
    """put down against the wall by somebody who means to stay. Stands on its base, back to the wall; origin on the floor"""
    e=mixc(c,0x2a1a18,.34);s=Sewn('satchel');H=np.ptp(s.P[:,1]);t=-.13
    with at((0,.004,0),(t,0,.018)):
        with at((0,H,0)):
            s=satchel_body(c,CHROME,4);E=[];h=spline([(-.052,.004,-.018),(-.055,.022,-.010),(-.040,.034,.012),(0,.037,.024),(.040,.033,.012),(.055,.021,-.010),(.052,.004,-.018)],6);tube('leather',even(h,.006)[0],[.0034,.0046,.0060,.0066,.0060,.0046,.0034],e,9)
            for a in(-.052,.052):ring_d((a,-.002,-.018),rot(pi,0,0),.017,.012,.0015,CHROME);strap('leather',np.array([(a,-.010,-.040),(a,.0052,-.030),(a,.0062,-.018),(a,.0052,-.006)]),np.array([(0,.2,-1),(0,1,-.4),(0,1,0),(0,1,.2)]),.017,.0024,e)
            for g in(-1,1):   # the rings of the shoulder strap on their leather tabs, as on the ones that hang
                a_,an=s.on('left' if g<0 else 'right',0.,np.array([.93,.62]),.0024);strap('leather',np.array([a_[1],(a_[0]+a_[1])/2,a_[0]]),an[[1,1,0]],.018,.0026,e);ring_d(tuple(a_[0]+[g*.003,.004,0]),rot(0,pi/2,0)@rot(pi,0,0),.021,.015,.0015,CHROME);E.append(rot(t,0,.018)@(a_[0]+[g*.004,.013+H,0])+[0,.004,0])
    q=spline([tuple(E[0]),tuple(E[0]+[-.020,-.030,.006]),(-.182,H-.085,.012),(-.196,.090,.045),(-.200,.014,.085),(-.170,.0022,.135),(-.105,.0022,.168),(-.030,.0022,.150),(.040,.0022,.165),(.110,.0022,.190),(.180,.0022,.165),(.214,.0022,.105),(.206,.020,.055),(.186,.100,.030),(.178,H-.080,.008),tuple(E[1]+[.018,-.030,.005]),tuple(E[1])],7);n=np.zeros_like(q);n[:,1]=1;up=q[:,1]>.02;n[up]=np.stack([np.sign(q[up,0]),.35+0*q[up,0],.5+0*q[up,0]],1)
    for _ in range(6):n[1:-1]=(n[:-2]+n[1:-1]+n[2:])/3
    q[:,1]=np.maximum(q[:,1],.0022);strap('leather',q,n,.0165,.0024,e);T,N,B=frames(q,n);i=len(q)-26;buckle(tuple(q[i]+N[i]*.0012),np.stack([B[i],T[i],N[i]],1),.024,.022,CHROME)
def hang_charm(p,c):
    """a small satin bow on a loop of cord"""
    p=np.array(p);tube('satin',spline([tuple(p),tuple(p+[.006,-.018,.004]),tuple(p+[.001,-.036,.0055])],5),.0009,mixc(c,0xffffff,.3),4)
    with at(tuple(p+[.001,-.040,.0075]),(0,.15,.08),.022):
        for s in(-1,1):
            for d in(1,-1):surf('satin',lambda u,v:(s*(.10+u*.90),(v-.5)*(.30+1.0*np.sin(u*pi*.62)**1.2)*(1-.25*u**6),(.30 if d>0 else -.12)*np.sin(u*pi)*np.cos((v-.5)*2.2)+.045*np.sin(v*15)*np.exp(-3*u)),6,5,c if d>0 else mixc(c,0x000000,.12),to=(0,0,d))
            surf('satin',lambda u,v:(s*(.06+.42*u+.10*np.sin(u*3))+(v-.5)*(.26+.22*u),-u*1.35-.16*u*np.abs(v-.5)*2*np.where(u>.9,1,0),.06+.07*np.sin(u*7+s)),6,3,c,to=(0,0,1))
        ball('satin',(0,0,.10),(.17,.21,.13),c,8)

# ---- pencil cases, lying on y=0 along x
@own(4)
def pouch(c,kind=0,seed=0):
    d=mixc(c,0x3a2a38,.35);th=mixc(c,0xffffff,.5) if lin(c).mean()<.62 else mixc(c,0x7a4a58,.35);s=Sewn(f'case{kind}');s.stiffen()
    if kind<3:
        s.skin('nylon' if kind==1 else 'cloth',dict(front=c,back=c,top=c,bottom=c,left=d,right=d),.0062,.0085,seed=seed)
        for f in('left','right'):piping(s,f,.0017,d,'cloth',.0006,.0075,6)
        x=np.linspace(-.93,.93,40);q,n=s.on('top',x,0.,.0014);n=n*.4+[0,.6,0]
        for _ in range(8):q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
        zipper(q,n,d,BRASS if kind==2 else CHROME,at_=(.90,.12,.84)[kind],turn=(.5,pi-.4,-.35)[kind])
        for e in(-1,1):q,n=s.on('top',x,e*.40,.0006);stitch(q,n,th)
        q,n=s.on('left' if kind!=1 else 'right',0,np.linspace(.99,.2,6),.0012)   # a tab to hold on to
        g=-1 if kind!=1 else 1;t=q[2];p=spline([tuple(t+[0,.006,0]),tuple(t+[g*.012,.004,.001]),tuple(t+[g*.021,-.004,.002]),tuple(t+[g*.013,-.012,.002]),tuple(t+[0,-.010,0])],4);strap('cloth',p,np.stack([p[:,0]-t[0]-g*.008,p[:,1]-t[1]+.004,0*p[:,0]],1),.013,.0015,d)
    else:   # the flat one: zip along one long edge
        s.skin('cloth',dict(front=c,back=c,top=c,bottom=d,left=c,right=c),.0068,.020,seed=seed)
        for f in('front','back'):piping(s,f,.0015,d,'cloth',.0005,.009)
        x=np.linspace(-.95,.95,40);q,n=s.on('top',x,.1,.0018)
        for _ in range(12):q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4;n[1:-1]=(n[:-2]+2*n[1:-1]+n[2:])/4
        zipper(q,n,d,BRASS,at_=.88,w=.013,turn=.3,tab=d)
        q,n=s.on('front',x,.80,.0006);stitch(q,n,th);a=np.linspace(0,2*pi,25);q,n=s.on('front',.62+.095*np.sin(a)**3,-.20+.020*(13*np.cos(a)-5*np.cos(2*a)-2*np.cos(3*a)-np.cos(4*a)),.0008);stitch(q,n,0xd8264f if lin(c).mean()>.5 else 0xfdf1ee)
@own(4)
def tin_case(c,seed=0):
    """pressed tin with a hinged lid, a painted border, corners knocked bare"""
    W,D,H=.196,.074,.021;A=rrect(W,D,.0105,5);R=lambda k,y,dx=0:np.stack([A[:,0]+np.sign(A[:,0])*k,np.full(len(A),y),A[:,1]+np.sign(A[:,1])*k],1)
    bare=mixc(c,0xb9b3ae,.75);w=mixc(c,0xffffff,.55)
    loft('paint',[R(-.0022,.0002),R(-.0006,.0010),R(0,.0028),R(0,.0112)],c,(True,False));loft('metal',[R(.0002,.0108),R(.0002,.0122)],STEEL,(False,False))
    loft('paint',[R(.0011,.0116),R(.0012,.0112),R(.0013,.0190),R(.0004,.0203),R(-.0012,.0210),R(-.0046,.0212),R(-.0060,.0206),R(-.0080,.0207)],c,(False,False));q=R(-.0080,.0207);emit('paint',np.concatenate([[[0,.0209,0]],q]),np.tile([0,1.,0],(len(q)+1,1)),np.concatenate([[[0,0]],q[:,[0,2]]]),[[0,j+1,(j+1)%len(q)+1] for j in range(len(q))],w)
    torus_=lambda k,y,r,m,cc:tube(m,np.append(R(k,y),R(k,y)[:1],0),r,cc,5,False,None,None,True);torus_(.0013,.0120,.0006,'metal',STEEL);torus_(-.0104,.02095,.00035,'paint',c)
    for x in(-.055,.055):cyl('metal',(x,.0130,-D/2-.0018),.0015,.0015,.022,STEEL,(0,0,pi/2),8)
    box('metal',(0,.0125,D/2+.0016),(.016,.0050,.0022),STEEL,.0008,cell=1)
    from trauma_kit import sheet;sheet('stickers.png',(.052,.0213,.006),.040,.040,'up',(0,0,.25,.25),.35,n=(1,1));sheet('stickers.png',(-.058,.0213,-.008),.034,.034,'up',(.5,0,.75,.25),-.5,n=(1,1))
    q=np.random.default_rng(seed+9)
    for k in range(9):a=q.integers(len(A));p=R(.0010,.0196)[a];ball('metal',tuple(p+[0,0,0]),(q.uniform(.0012,.0030),.0007,q.uniform(.0010,.0022)),bare,6)

# ---- paper
def weld(P,N,U,c,mat):
    """flat facets: corners that share a place and a facing are one vertex"""
    k=np.concatenate([np.round(P*2e5),np.round(N*60)],1);_,i,v=np.unique(k,axis=0,return_index=True,return_inverse=True);emit(mat,P[i],N[i],U[i],v.ravel().reshape(-1,3),c)
def crushed(q,k):
    """one of the ten crushed sheets, turned any way up -> corners standing on 0, normals, flat uv"""
    n=int(q.integers(10));T,N,U=(Z[f'ball{n}.{a}'].astype(float) for a in 'TNU');a=unit(q.normal(size=4));w,x,y,z=a;R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*q.choice([-1,1])
    P=T.reshape(-1,3)@R.T*k/.034*q.uniform(.96,1.06);M=np.repeat(N,3,0)@R.T;P[:,1]*=.94;M[:,1]/=.94;P[:,1]-=P[:,1].min();return P,unit(M),U.reshape(-1,2)
def smoothed_sheet(c):
    """the same sheet, opened again and stroked flat. Lies on 0; A6, long side along z"""
    P,U,F=Z['sheet.P'].astype(float),Z['sheet.U'].astype(float),Z['sheet.F'];P=P*[.112/.148,1.,.158/.21];lift=.010*np.clip((np.abs(P[:,0])/.056)*(np.abs(P[:,2])/.079)-.45,0,1)**1.5*(1+.8*np.sign(P[:,0]*P[:,2]));P[:,1]+=lift-P[:,1].min();T=P[F];N=unit(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]));N*=np.sign(N[:,1:2]);q=np.random.default_rng(3);weld(T.reshape(-1,3),np.repeat(N,3,0),U[F].reshape(-1,2),c,'paper')
def folded_crane(c,seed=0):
    """the crane everybody can fold: a hollow body with its hump, two wings of two layers, a neck and a tail that are
    each a sheet folded thin, the head turned down. Stands on y=0"""
    q=np.random.default_rng(seed);j=lambda s=.0012:q.normal(0,s,3);c=lin(c)
    def tri(P,g=1.):
        P=np.array(P,float);n=np.cross(P[1]-P[0],P[2]-P[0]);n/=np.linalg.norm(n)
        for s,h in((1,1),(-1,.96)):emit('paper',P+n*s*.00012,np.tile(n*s,(3,1)),P[:,[0,2]],[[0,1,2]],np.clip(c*g*h,0,1))
    def quad(a,b,d,e,g=1.):tri([a,b,d],g);tri([a,d,e],g)
    K1,K2,F,B,H=(np.array(v,float) for v in((.011,0,0),(-.011,0,0),(.033,.019,0),(-.033,.019,0),(-.001,.0395,0)))
    for s in(-1,1):
        S=np.array([0,.0215,s*.0150]);tri([K1,F,S],.97);tri([K2,B,S],.95);tri([K1,K2,S],.96);tri([F,H,S],1.01);tri([B,H,S],.99)
        # the wing leaves the body along its top edge; one long crease, a tip that has been drawn out by hand
        a,b=np.array([.0245,.0232,s*.0075]),np.array([-.0245,.0232,s*.0075]);m=np.array([0,.0262,s*.0125]);u,v=np.array([.0125,.0345,s*.050]),np.array([-.0150,.0335,s*.050]);w=np.array([-.0008,.0368,s*.051]);t=np.array([-.0035,.0375+q.uniform(-.006,.006),s*.094])
        quad(a,u,w,m,1.02);quad(m,w,v,b,.99);tri([u,t,w],1.02);tri([w,t,v],.98)
        o=np.array([0,-.0016,0]);a2,b2=a*[.86,1,1]+o,b*[.86,1,1]+o;t2=t*[1,1,.90]+o*1.2;quad(a2,u*[.72,1,1]+o,v*[.72,1,1]+o,b2,.93);tri([u*[.72,1,1]+o,t2,v*[.72,1,1]+o],.93)
        # neck, head, tail: each side of the fold
        N0,N1=np.array([.0120,.0050,0]),np.array([.0760,.0800,0]);M0,M1=np.array([.0190,.0245,s*.0052]),np.array([.0722,.0826,s*.0010]);quad(N0,N1,M1,M0,1.0);tri([N1+[.0006,.0010,0],M1,np.array([.1000,.0660,0])],1.02);tri([M1,np.array([.0772,.0838,0]),np.array([.1000,.0660,0])],1.)
        N0,N1=np.array([-.0120,.0050,0]),np.array([-.0840,.0730,0]);M0,M1=np.array([-.0190,.0240,s*.0052]),np.array([-.0815,.0752,s*.0006]);quad(N0,N1,M1,M0,.98)
@own(0)
def sweet(c):
    """boiled sugar in a twist of waxed paper: gathered at both ends, turned once and a half, the fans left to open"""
    q=K.rng;c=lin(c);n=22;X=np.array([-.0265,-.0245,-.0205,-.0165,-.0140,-.0126,-.0108,-.0080,-.0040,0,.0040,.0080,.0108,.0126,.0140,.0165,.0205,.0245,.0265]);R=np.interp(np.abs(X),[0,.004,.008,.0108,.0126,.014,.0165,.0205,.0245,.0265],[.0092,.0088,.0068,.0042,.0021,.0022,.0044,.0072,.0088,.0090]);f=np.clip((np.abs(X)-.0100)/.012,0,1);a=np.arange(n+1)/n*2*pi;ph=q.uniform(0,6);tw=np.sign(X)*np.clip((np.abs(X)-.007)*150,0,1.6)
    A=a[None]+tw[:,None];pl=1+(.10+.36*f)[:,None]*np.sign(np.cos(np.arange(n+1)*pi))[None]*np.clip((np.abs(X)-.006)/.006,0,1)[:,None];r=R[:,None]*pl;flat=1-.62*f[:,None];y=r*np.cos(A)*flat;z=r*np.sin(A)*(1+.25*f[:,None]);x=X[:,None]+.0016*f[:,None]*np.sin(a*5+ph)[None]
    P=np.stack([x+0*y,y,z],-1);base=-(.0092);P[...,1]=np.maximum(P[...,1]-base-.0030*f[:,None],.0004);N=np.cross(np.gradient(P,axis=0),np.gradient(P,axis=1));N[:,0]=N[:,-1]=N[:,0]+N[:,-1];C=P.mean(1,keepdims=True);N*=np.where((N*(P-C)).sum(-1,keepdims=True)<0,-1,1)
    st=((np.arange(n+1)//2)%4<1)[None]&(np.abs(X)<.0127)[:,None];col=np.where(st[...,None],c*.35+.62,c[None,None]*(1-.10*f[:,None,None]));emit('wax',P.reshape(-1,3),N.reshape(-1,3),P.reshape(-1,3)[:,[0,2]],gridf(len(X)-1,n),np.clip(col.reshape(-1,3),0,1))
@own(0)
def tulip_head(c):
    """six petals: three stand inside, three close round them. Origin where the stem ends"""
    c=lin(c)
    for ring in(1,0):
        for k in range(3):
            with at((0,0,0),(0,(k+.5*ring)*2*pi/3+.10*ring,0)):
                H=.066-.004*ring+.0025*k;tip=.0035*(k-1);R0=.0235-.0026*ring;u,v=(g.ravel() for g in np.meshgrid(np.linspace(0,1,13),np.linspace(-1,1,11),indexing='ij'))
                r=R0*np.interp(u,[0,.06,.18,.36,.55,.74,.90,1],[.16,.52,.86,1.0,.98,.86,.70,.60]);w=1.16*np.interp(u,[0,.06,.2,.45,.68,.84,.94,1],[.9,.95,1,1,.88,.62,.34,.03]);A=v*w;rr=r*(1+.055*np.abs(v)**3*np.clip(u*2-.4,0,1)-.035*np.exp(-(v/.12)**2)*np.clip(1-np.abs(u-.5)*2,0,1))+.0010*(1-ring)*(1+.5*np.abs(v))
                P=np.stack([rr*np.cos(A),u*H-.0025*np.abs(v)**2*u+.0012*np.sin(v*9+k)*np.clip(u-.7,0,1),rr*np.sin(A)+tip*u*u],1);G=P.reshape(13,11,3);N=unit(np.cross(np.gradient(G,axis=0),np.gradient(G,axis=1)).reshape(-1,3));out=np.stack([np.cos(A),0*A+.15,np.sin(A)],1);N*=np.where((N*out).sum(1,keepdims=True)<0,-1,1)
                streak=.5+.5*np.sin(v*26+3*np.sin(u*3+k));base=np.clip(1-u/.16,0,1)[:,None];edge=np.clip(np.abs(v)*1.2-.45,0,1)[:,None]*np.clip(u*1.6,0,1)[:,None]*.45+.10*streak[:,None]*u[:,None];col=(c[None]*(1-edge)+lin(0xffe9ea)[None]*edge)*(1-base)+lin(0xe9ecc0)[None]*base
                for s in(1,-1):emit('leaf',P+N*s*.00035,N*s,np.stack([A*r,u*H],1),gridf(12,10),np.clip(col*(1 if s>0 else .90)+(0 if s>0 else .05),0,1))
@own(0)
def cardigan_worn(c):
    """knitted; the chair wears it. Bands at the hem, the cuffs and down both fronts"""
    P,Q,S,W,E=(Z['cardigan.'+k] for k in('P','Q','S','W','edge'));P=P.astype(float);band=mixc(c,0x5a4a78,.16)
    for s,g in(('back',1.),('front',.96)):
        q=Q[S==s];u=W[S==s];i,v=np.unique(q,return_inverse=True);v=v.reshape(q.shape);uv=np.zeros((len(i),2));uv[v.ravel()]=u.reshape(-1,2);d=np.cross(P[q[:,2]]-P[q[:,0]],P[q[:,3]]-P[q[:,1]]);n=np.stack([np.bincount(v.ravel(),np.repeat(d[:,k],4),len(i)) for k in range(3)],1);p=P[i];emit('cloth',p,n,uv,np.concatenate([v[:,:3],v[:,[0,2,3]]]),np.clip(lin(c)[None]*g*(1+.05*noise(p,.06,2))[:,None],0,1))
    near={}
    for a,b in E:near.setdefault(int(a),[]).append(int(b));near.setdefault(int(b),[]).append(int(a))
    seen=set()
    for s in near:
        if s in seen:continue
        run=[s];seen.add(s)
        while True:
            n=[k for k in near[run[-1]] if k not in seen]
            if not n:break
            run.append(n[0]);seen.add(n[0])
        if len(run)<8:continue
        p=P[run+[run[0]]]
        for _ in range(2):p[1:-1]=(p[:-2]+2*p[1:-1]+p[2:])/4
        tube('cloth',even(p,.016)[0],.0042,band,6,False,None,None,True)
@own(0)
def notebook(w,h,l,c,kind=0,lift=0.):
    """a school notebook, w x l, h thick, spine at x=-w/2, on y=0: board covers a little larger than the block, cloth
    over the spine, a panel for the name. Its top cover never lies quite flat again"""
    q=K.rng;cc=lin(c);t=.0011;dark=mixc(c,0x3a2630,.55);r=.0055 if kind!=2 else .002
    u,v=(g.ravel() for g in np.meshgrid(np.linspace(-1,1,9),np.linspace(-1,1,9),indexing='ij'))
    def corner(x,z):   # free corners cut round
        a,b=x*w/2,z*l/2;cx=np.maximum(a-(w/2-r),0);cz=np.maximum(np.abs(b)-(l/2-r),0);k=np.maximum(np.hypot(cx,cz),1e-9);m=np.maximum(cx,cz);s=np.where((cx>0)&(cz>0),m/k,1);return a-cx+cx*s,np.sign(b)*(np.abs(b)-cz+cz*s)
    x,z=corner(u,v);up=lift*np.clip((u+.6)/1.6,0,1)**2*(1+.35*v)
    for y,o in((0,0*up),(h-t,up)):
        for s in(1,-1):emit('paper',np.stack([x,y+o+(t if s>0 else 0),z],1),np.stack([-(s)*np.gradient(o.reshape(9,9),axis=0).ravel()*8/(w),np.full(81,s*1.),0*x],1),np.stack([x,z],1),gridf(8,8),np.clip(cc*(1+.03*noise(np.stack([x,0*x,z],1),.08,int(q.integers(99))))[:,None],0,1))
        ed=np.concatenate([np.stack([np.linspace(-1,1,9),-np.ones(9)],1),np.stack([np.ones(9),np.linspace(-1,1,9)],1)[1:],np.stack([np.linspace(1,-1,9),np.ones(9)],1)[1:]]);a,b=corner(ed[:,0],ed[:,1]);e=lift*np.clip((ed[:,0]+.6)/1.6,0,1)**2*(1+.35*ed[:,1])*(y>0);tube('paper',even(np.stack([a,y+t/2+e,b],1),.03)[0],t/2,mixc(c,0xffffff,.25),4,False,None)
    box('paper',(.0006,h/2,0),(w-.0062,h-2*t+.0001,l-.0066),0xf6eee4,0,cell=.09,skip='yY')
    for k in range(3):y=t+(h-2*t)*(k+1)/4;box('paper',(.0006,y,0),(w-.0050,.00025,l-.0054),0xe6d9cc,0,cell=.2)
    if kind==1:   # wire bound
        for k in range(int(l/.0125)):
            zz=-l/2+.010+k*.0125
            if zz<l/2-.006:tube('metal',[(-w/2+.004+(h/2+.0022)*cos(a)-.002,h/2+(h/2+.0022)*sin(a),zz+.0022*a/6.3) for a in np.linspace(0,2*pi,7)],.0006,STEEL,3,False,None)
    else:
        a=np.linspace(pi/2,3*pi/2,6);m=np.stack([-w/2+.001+np.cos(a)*h*.22,h/2+np.sin(a)*h/2*1.03],1);m=np.concatenate([[[-w/2+.021,h+.0002]],m,[[-w/2+.021,-.0001]]]);zz=np.linspace(-l/2-.0002,l/2+.0002,4);P=np.array([[(p[0],p[1],k) for k in zz] for p in m]);N=unit(np.array([[(p[0]+w/2-.004,(p[1]-h/2)*3,0)]*4 for p in m]));N[0]=[0,1,0];N[-1]=[0,-1,0];emit('cloth',P.reshape(-1,3),N.reshape(-1,3),P.reshape(-1,3)[:,[1,2]],gridf(len(m)-1,3),dark)
    # the panel for name and class: a border and three ruled lines, printed
    py=h+lift*.35+.0004;px=.014;W_,L_=w*.30,l*.40
    F=lambda a,b:h+.00035+lift*np.clip((a/(w/2)+.6)/1.6,0,1)**2*(1+.35*b/(l/2))
    def slip(x0,x1,z0,z1,o,k):a,b=(g.ravel() for g in np.meshgrid(np.linspace(x0,x1,4),np.linspace(z0,z1,3),indexing='ij'));emit('paper',np.stack([a,F(a,b)+o,b],1),np.tile([0,1.,0],(12,1)),np.stack([a,b],1),gridf(3,2),k)
    slip(px-W_/2-.0016,px+W_/2+.0016,-L_/2-.0016,L_/2+.0016,0,dark);slip(px-W_/2,px+W_/2,-L_/2,L_/2,.0002,0xfff8f0)
    for k in(-1,0,1):slip(px+k*W_*.27-.0004,px+k*W_*.27+.0004,-L_*.40,L_*.40,.0004,0xc9a4ae)
def furled(p0,c,lean=(0,0,0),h=.68):
    """a furled umbrella: the cloth pleated round its ribs, wound, and held by its own strap"""
    n=32;Y=np.array([0,.03,.10,.22,.34,.46,.55,.60,.635,.66,.68])*h/.68;R=np.array([.0060,.0105,.0170,.0245,.0300,.0335,.0335,.0290,.0190,.0110,.0070]);a=np.arange(n+1)/n*2*pi;fr=lambda t:(t*8/(2*pi))%1
    A=a[None]+(Y/h*1.5)[:,None];saw=np.interp(fr(a),[0,.75,1],[0,1,0]);r=R[:,None]*(.86+.22*saw[None]*np.clip(Y/h*3,.2,1)[:,None]);P=np.stack([r*np.cos(A),np.repeat(Y[:,None],n+1,1),r*np.sin(A)],-1);du=np.gradient(P,axis=0);dv=np.roll(P[:,:-1],-1,1)-np.roll(P[:,:-1],1,1);dv=np.concatenate([dv,dv[:,:1]],1);N=np.cross(du,dv);C=P.mean(1,keepdims=True);N*=np.where((N*(P-C)).sum(-1,keepdims=True)<0,-1,1);col=lin(c)[None,None]*(.84+.20*saw[None,:,None])*np.ones((len(Y),1,1))
    emit('nylon',P.reshape(-1,3),N.reshape(-1,3),np.stack([np.tile(a*.03,len(Y)),np.repeat(Y,n+1)],1),gridf(len(Y)-1,n),np.clip(col.reshape(-1,3),0,1))
    t=np.linspace(0,2*pi,21);q=np.stack([.0372*np.cos(t),np.full(21,h*.60),.0372*np.sin(t)],1);strap('nylon',q,np.stack([np.cos(t),0*t,np.sin(t)],1),.017,.0012,mixc(c,0x2a2030,.25),closed=True);ball('metal',(.0385,h*.60,0),(.002,.0045,.0045),CHROME,8);lathe('metal',[(0,-.022),(.0028,-.020),(.0036,0),(.0050,.004)],CHROME,10);lathe('plain',[(.0095,h-.012),(.0105,h-.004),(.0080,h+.012),(.0060,h+.016)],0x4a3a42,14)
