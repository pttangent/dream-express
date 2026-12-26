"""blender -b -P blender/webcore_things.py -- [spp] [look]
Everything in carriage 07 that exists in life, at the size it has in life.
Measurements come from tools/webcore-measure.mjs, the modelling kernel from room 06.
Writes public/webcore/things.glb: one mesh 'static', and a node for each thing that can move.
Material names are the keys of src/webcoreMatter.js, which holds how each one shines, weighs, slides and bounces."""
import bpy,sys,json,math,time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import numpy as np, trauma_kit as K
from trauma_kit import *
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];PL=json.load(open(ROOT/'.work/things/plan.json'));LB=json.load(open(ROOT/'src/webcoreLabels.json'));A=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
T0=time.time();say=lambda *a:print('##',round(time.time()-T0,1),*a,flush=True)
TO,FU,LO=PL['TOYS'],PL['FURNITURE'],PL['LONG'];HW=PL['WIDTH']/2;r=np.random.default_rng(2000);U=lambda a,b:float(r.uniform(a,b))
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def cycles(spp):
    S.render.engine='CYCLES';pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type='METAL';pr.get_devices()
    for d in pr.devices:d.use=d.type=='METAL'
    c=S.cycles;c.device='GPU';c.samples=spp;c.use_adaptive_sampling=False;c.use_denoising=False;return c
NODES=[]
class node:
    """a thing with its own place: movable, or drawn on its own"""
    def __init__(s,name,p=(0,0,0),yaw=0,ao=True):s.a=(name,p,yaw,ao)
    def __enter__(s):s.keep=dict(K.parts);K.parts.clear();s.st=list(K.STACK);K.STACK[:]=[(np.eye(3),np.zeros(3))]
    def __exit__(s,*e):NODES.append((*s.a,dict(K.parts)));K.parts.clear();K.parts.update(s.keep);K.STACK[:]=s.st
def uvof(n):x,y,w,h=LB[n];k=LB['size'];return (x/k,y/k,(x+w)/k,(y+h)/k)
def page(n):x,y,w,h=PL['PAGES'][n][:4];k=PL['ATLAS'];j=PL['HIGH'];return (x/k,y/j,(x+w)/k,(y+h)/j)
label=lambda name_,c,w,h,d,**k:sheet('labels',c,w,h,d,uvof(name_),**k)
printed=lambda name_,c,w,h,d,**k:sheet('pages',c,w,h,d,page(name_),**k)
WHITE,CREAM,BEIGE,GREY,DARK=0xf4f3ee,0xf3ead9,0xd9d0b8,0x8b8d92,0x1c1d22
OAK,BIRCH,WALNUT=0xb98a5c,0xd9b88e,0x5d3d2a
VIOLET,PINK,SKY,YOLK=0x8a63d8,0xf08fc0,0x7fc4e8,0xf2c230
def rail(mat,a,b,s,col,rr=.003):
    """a square bar from a to b"""
    a,b=np.array(a,float),np.array(b,float);d=b-a;l=np.linalg.norm(d);d/=l;u=np.cross(d,[0,0,1] if abs(d[2])<.9 else [0,1,0]);u/=np.linalg.norm(u);v=np.cross(d,u);q=rrect(s[0],s[1],rr,2)
    loft(mat,[[a+d*l*t+u*x*k+v*y*k for x,y in q] for t,k in ((0,.86),(min(.02,rr/l),1),(1-min(.02,rr/l),1),(1,.86))],col)
def screw(c,d,rad=.0035,col=0xb8b8ba):cyl('steel',c,rad,rad*.92,.0016,col,{'y':(0,0,0),'z':(pi/2,0,0),'x':(0,0,pi/2)}[d],14)
def cushion(mat,c,s,col,e=.42,seam=None,ry=0,rx=0,dent=0):
    """a stuffed thing: superellipsoid, tight at the seam"""
    w,h,d=s;f=lambda a,p:np.sign(a)*np.abs(a)**p
    def g(u,v):
        a=u*2*pi;b=(v-.5)*pi;x=f(np.cos(a),e)*np.cos(b)**.55;z=f(np.sin(a),e)*np.cos(b)**.55;y=np.sin(b);q=np.maximum(np.abs(x),np.abs(z));y=y*(1-.5*q**5)-np.where(y>0,dent*np.exp(-(x*x+z*z)*3),0)
        k=1+.012*np.sin(a*9+2)*q**4;return x*w/2*k,y*h/2,z*d/2*k
    with at(c,(rx,ry,0)):
        surf(mat,g,56,22,col,to=None,uv=lambda u,v:(np.cos(u*2*pi)*w*.5*np.cos((v-.5)*pi),np.sin(u*2*pi)*d*.5*np.cos((v-.5)*pi)))
        if seam is not None:
            t=np.linspace(0,1,65);p=np.stack(g(t,t*0+.5),1);tube(mat,p,.0035,seam,6,False,None,None,True)
# ---- cloth that has really fallen -------------------------------------------------------
def B2(P):P=np.asarray(P,float);return np.stack([P[:,0],-P[:,2],P[:,1]],1)
def G2(P):return np.stack([P[:,0],P[:,2],-P[:,1]],1)
def bmesh_of(name,P,F):m=bpy.data.meshes.new(name);m.from_pydata(B2(P).tolist(),[],[list(map(int,f)) for f in F]);m.update();o=bpy.data.objects.new(name,m);S.collection.objects.link(o);return o
def drape(P,F,solids,frames=60,pressure=0,shrink=0,mass=.25,stiff=8,bend=.4,pin=None,smooth=1,thick=.006,gravity=1,friction=12):
    """solids: (P,F) lists. returns the settled points, same order"""
    # settled once, kept: the same cloth on the same things falls the same way
    import hashlib
    key=hashlib.md5(b''.join(np.round(np.asarray(q,float),4).tobytes() for q in (P,F,*[v for t in solids for v in t]))+repr((frames,pressure,shrink,mass,stiff,bend,smooth,thick,gravity,friction)).encode()).hexdigest()[:12];kept=ROOT/f'.work/things/cloth-{key}.npy'
    if kept.exists():return np.load(kept)
    obs=[]
    for i,(p,f) in enumerate(solids):
        o=bmesh_of('solid%d'%i,p,f);c=o.modifiers.new('c','COLLISION');o.collision.thickness_outer=thick;o.collision.cloth_friction=friction;obs.append(o)
    o=bmesh_of('cloth',P,F);c=o.modifiers.new('cloth','CLOTH');s=c.settings;s.quality=8;s.mass=mass;s.tension_stiffness=s.compression_stiffness=stiff;s.shear_stiffness=stiff*.6;s.bending_stiffness=bend;s.effector_weights.gravity=gravity
    s.air_damping=2;c.collision_settings.distance_min=thick;c.collision_settings.collision_quality=4;c.collision_settings.use_self_collision=True;c.collision_settings.self_distance_min=thick*.8
    if pressure:s.use_pressure=True;s.uniform_pressure_force=pressure;s.shrink_min=shrink
    if pin is not None:g=o.vertex_groups.new(name='pin');[g.add([int(i)],float(w),'REPLACE') for i,w in pin];s.vertex_group_mass='pin'
    c.point_cache.frame_start=1;c.point_cache.frame_end=frames+1;S.frame_end=frames+1
    for f in range(1,frames+1):S.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg).to_mesh();q=np.zeros(len(e.vertices)*3);e.vertices.foreach_get('co',q);q=G2(q.reshape(-1,3)).copy()
    for x in (*obs,o):bpy.data.objects.remove(x)
    S.frame_set(1)
    # one pass of smoothing takes away the grid
    for _ in range(smooth):
        a=np.zeros_like(q);n=np.zeros(len(q));FF=np.asarray(F);k=FF.shape[1]
        for i in range(k):np.add.at(a,FF[:,i],q[FF[:,(i+1)%k]]);np.add.at(n,FF[:,i],1)
        q=q*.6+a/np.maximum(n,1)[:,None]*.4
    np.save(kept,q)
    return q
def normals(P,F):
    F=np.asarray(F);N=np.zeros_like(P);T=F if F.shape[1]==3 else np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]);n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    for i in range(3):np.add.at(N,T[:,i],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12),T
def quads(a,b,o=0):i,j=np.mgrid[:a,:b];q=(i*(b+1)+j).ravel()+o;return np.stack([q,q+1,q+b+2,q+b+1],1)
def solid_box(c,s,n=6):
    """a box as a grid, for cloth to lie on"""
    P=[];F=[];k=0;c=np.array(c,float);h=np.array(s,float)/2
    for ax in range(3):
        for sg in (-1,1):
            a,b=(ax+1)%3,(ax+2)%3;t=np.linspace(-1,1,n+1);X,Y=np.meshgrid(t,t,indexing='ij');p=np.zeros(((n+1)**2,3));p[:,ax]=sg*h[ax];p[:,a]=X.ravel()*h[a];p[:,b]=Y.ravel()*h[b];P.append(p+c);q=quads(n,n,k);F.append(q if sg<0 else q[:,::-1]);k+=len(p)
    return np.concatenate(P),np.concatenate(F)
def bag(w,d,nx,nz,y,x=0,z=0):
    """two sheets sewn together at the edge"""
    t=np.linspace(-.5,.5,nx+1);s=np.linspace(-.5,.5,nz+1);X,Z=np.meshgrid(t*w,s*d,indexing='ij');top=np.stack([X.ravel()+x,X.ravel()*0+y+.004,Z.ravel()+z],1);bot=top-[0,.008,0];n=len(top);idx=np.arange(n).reshape(nx+1,nz+1);edge=np.zeros_like(idx,bool);edge[[0,-1]]=True;edge[:,[0,-1]]=True
    mp=np.where(edge.ravel(),np.arange(n),-1);keep=np.where(~edge.ravel())[0];mp[keep]=n+np.arange(len(keep));F=quads(nx,nz);P=np.concatenate([top,bot[keep]]);uv=np.stack([X.ravel(),Z.ravel()],1);return P,np.concatenate([F,mp[F][:,::-1]]),np.concatenate([uv,uv[keep]+7]),n
def cloth_out(mat,P,F,uv,col):
    N,T=normals(P,F);c=P.mean(0);out=np.sign(np.einsum('ij,ij->i',P[T[:,0]]-c,np.cross(P[T[:,1]]-c,P[T[:,2]]-c)).sum());N=N*out;emit(mat,P,N,uv,T,col)   # a closed bag: outside is out
    return N
# ---- small things used in many places ----------------------------------------------------
def violet_flower(p,k,face=(0,0,0),c=0x6f49c4,dry=False,nu=6,nv=4):
    """Viola odorata: two petals up, two to the sides with a beard, one below with the lines that lead in"""
    base=lin(c)
    with at(p,face,k):
        for a,l,w,lift in ((2.02,.95,.92,.10),(1.12,.95,.92,.10),(3.28,.92,.86,-.02),(-.14,.92,.86,-.02),(-pi/2,1.05,1.12,.05)):
            def f(u,v):
                s=u*l;t=(v-.5)*2;hw=w*.5*np.sin(np.clip(u*1.06,0,1)*pi)**.6*(.55+.6*u);x=s;y=t*hw*(1-.1*(u>.9));z=lift*u+.10*np.sin(u*pi)-.16*u*u*(1+t*t*.8)+(.05*np.sin(t*5+a)*u*u if not dry else .16*np.sin(t*7+a)*u);return x*np.cos(a)-y*np.sin(a),x*np.sin(a)+y*np.cos(a),z
            u,v=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1),indexing='ij');u=u.ravel();v=v.ravel();near=np.clip(1-u*2.6,0,1)[:,None];vein=(np.abs(np.sin((v-.5)*19))<.35)*np.clip(1-u*1.5,0,1)*(a<0)
            col=base*(.80+.35*u[:,None])*(1-near)+lin(0xf3eed8)*near;col=col*(1-.55*vein[:,None]);surf('petal',f,nu,nv,col)
        ball('petal',(0,-.02,.05),(.075,.09,.07),0xf0b43a,6)
def leaf(p,k,rr,c=0x4f7d3c):
    with at(p,rr,k):
        def f(u,v):t=(v-.5)*2;hw=.52*np.sin(np.clip(u*.96+.04,0,1)*pi)**.75*(1.2-.5*u)+.012*np.sin(u*46)*np.abs(t)**6;return t*hw,.05*np.abs(t)+.10*np.sin(u*3)-.05*np.abs(np.sin(u*13-np.abs(t)*4))*.35,u
        surf('leaf',f,8,4,c,to=(0,1,0))
def crumpled(k,seed):
    """a sheet a hand has closed on"""
    q=np.random.default_rng(seed);t=(1+5**.5)/2;V=np.array([(-1,t,0),(1,t,0),(-1,-t,0),(1,-t,0),(0,-1,t),(0,1,t),(0,-1,-t),(0,1,-t),(t,0,-1),(t,0,1),(-t,0,-1),(-t,0,1)],float);F=[(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
    V=list(V/np.linalg.norm(V[0]));
    for _ in range(3):
        c={};G=[]
        def mid(a,b):
            e=(min(a,b),max(a,b))
            if e not in c:m=V[a]+V[b];c[e]=len(V);V.append(m/np.linalg.norm(m))
            return c[e]
        for a,b,d in F:x,y,z=mid(a,b),mid(b,d),mid(d,a);G+=[(a,x,z),(b,y,x),(d,z,y),(x,y,z)]
        F=G
    V=np.array(V);h=np.ones(len(V))
    for i in range(34):n=q.normal(size=3);n/=np.linalg.norm(n);d=q.uniform(.55,.95);s=V@n;h=np.minimum(h,np.where(s>.05,d/np.maximum(s,.05),9))
    h=h+.10*np.abs(np.sin(V@q.normal(size=3)*5))+.07*np.abs(np.sin(V@q.normal(size=3)*9));P=V*h[:,None]*k*.86;F=np.array(F);T=P[F].reshape(-1,3);n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);soft,_=normals(P,F);n/=np.linalg.norm(n,axis=1,keepdims=True);N=np.repeat(n,3,0)*.75+soft[F].reshape(-1,3)*.25
    emit('crease',T,N,T[:,[0,1]]+T[:,[2,2]]*.5,np.arange(len(T)).reshape(-1,3),0xf4f1ea)
def window(w,c,rr,n,m):
    """a carriage window: enamelled steel, one fixed light and one that slides, a sill to lean on"""
    x=(-1 if w=='L' else 1)*HW;z=PL['BACK']-(c+n/2)*.6;W=n*.6;H=m*.6;y=rr*.6;s=1 if w=='L' else -1
    with at((x,y,z),(0,s*pi/2,0)):   # local: x along the wall, +z into the room
        c0=0xf1ece2
        for sx in (-1,1):box('enamel',(sx*(W/2-.028),H/2,-.05),(.056,H,.13),c0,.008);box('enamel',(sx*(W/2+.012),H/2,.013),(.075,H+.12,.022),c0,.006)
        for sy in (0,1):box('enamel',(0,.028+sy*(H-.056),-.05),(W-.11,.056,.13),c0,.008)
        box('enamel',(0,H+.030,.013),(W+.10,.075,.022),c0,.006);box('enamel',(0,-.020,.045),(W+.16,.034,.15),c0,.012);box('enamel',(0,-.075,.013),(W+.10,.07,.020),c0,.006)
        hy=H/2+.18
        box('enamel',(0,hy,-.045),(W-.10,.036,.05),c0,.006)
        for i in range(1,n):box('enamel',((i/n-.5)*W,H/2,-.055),(.030,H-.10,.036),c0,.006)
        box('rubber',(0,H/2,-.082),(W-.105,.006,.006),DARK,.001)
        for sx in (-1,1):   # latches
            box('chrome',(sx*W*.25,hy+.030,-.018),(.052,.020,.016),0xdadcdf,.004);cyl('chrome',(sx*W*.25,hy+.030,-.006),.006,.006,.014,0xdadcdf,(pi/2,0,0),14)
        for sx in (-1,1):
            for q in (.12,.5,.88):screw((sx*(W/2+.030),H*q,.0245),'z')
    with node('pane'+str(len(NODES)),(x-s*.075,y+H/2,z),s*pi/2,False):box('pane',(0,0,0),(W-.10,H-.10,.005),0xffffff,0,cell=9)
# =========================================================================================
def bed():
    x,z,hx,hz,_=FU['bed'];w=hx*2;d=hz*2
    with at((x,0,z)):
        for sx in (-1,1):
            lathe('wood',[(0,0),(.020,0),(.024,.01),(.021,.10),(.027,.13),(.027,.30),(.022,.34),(.027,.38),(.027,.78),(.020,.80),(.031,.83),(.034,.862),(.026,.893),(0,.90)],OAK,20,(sx*(hx+.005),0,hz+.015))
            lathe('wood',[(0,0),(.020,0),(.024,.01),(.021,.10),(.027,.13),(.027,.30),(.022,.34),(.027,.37),(.027,.46),(.020,.48),(.031,.505),(.026,.54),(0,.548)],OAK,20,(sx*(hx+.005),0,-hz-.015))
            box('wood',(sx*(hx+.008),.24,0),(.024,.14,d),OAK,.004)
        box('wood',(0,.24,-hz-.015),(w,.14,.022),OAK,.004);box('wood',(0,.40,-hz-.015),(w,.045,.020),OAK,.006)
        box('wood',(0,.80,hz+.015),(w,.055,.024),OAK,.008);box('wood',(0,.50,hz+.015),(w,.045,.022),OAK,.006)
        for i in range(9):lathe('wood',[(.007,.52),(.0105,.60),(.012,.65),(.0105,.70),(.007,.775)],OAK,12,((i/8-.5)*(w-.16),0,hz+.015))
        for i in range(8):box('wood',(0,.262,(i/7-.5)*(d-.16)),(w-.01,.016,.07),BIRCH,.002)
        # mattress with its piping and tufts
        top=.455;box('cloth',(0,.365,0),(w-.02,.185,d-.02),0xf4efe6,.030,cell=.12)
        # the sheet: tucked in this morning, sat on since
        cr=[(U(-.5,.5),U(-.5,.5),U(0,3.14),U(.12,.34),U(.030,.075)) for _ in range(30)]
        def sheet_(u,v):
            X=(u-.5)*(w-.05);Z=(v-.5)*(d-.05);h=0*X
            for a,b,q,l,t in cr:
                p=(X-a*w)*np.cos(q)+(Z-b*d)*np.sin(q);e=-(X-a*w)*np.sin(q)+(Z-b*d)*np.cos(q)+.03*np.sin(p*14+a*9);h=h+.0012*np.exp(-(e/t)**2)*np.exp(-(p/l)**4)
            k=np.clip(np.minimum(w/2-.025-abs(X),d/2-.025-abs(Z))/.05,0,1);return X,.4580+h*k*.6,Z
        surf('cloth',sheet_,96,150,0xf1eee8,to=(0,1,0),uv=lambda u,v:(u*w,v*d))
        for y in (.285,.440):q=np.array([(a*(w/2-.012),y,b*(d/2-.012)) for a,b in rrect(2,2,.09,5)]);tube('cloth',np.concatenate([q,q[:1]]),.005,0xd9cfe6,6,False,None,None,True)
    # two pillows, one with the hollow a head has left; a quilt pushed back on her side
    mat=solid_box((x,.36,z),(w-.03,.19,d-.03),10);wall=solid_box((-HW-.05,.7,z),(.1,1.6,3),6);board=solid_box((x,.45,z+hz+.03),(w,.9,.05),6);say('cloth: pillows')
    pil=[]
    for sx,hd in ((-1,1),(1,0)):
        P,F,uv,n=bag(.60,.42,34,24,.62,x+sx*.30,z+hz-.27);pin=None;sol=[mat,board]
        q=drape(P,F,sol,46,pressure=16,shrink=-.04,mass=.30,stiff=16,bend=.5)
        if hd:   # press
            c=np.array([x+sx*.30+.02,q[:,1].max(),z+hz-.29]);dd=np.hypot((q[:,0]-c[0])/1.25,q[:,2]-c[2]);q[:,1]-=np.where(q[:,1]>.50,.050*np.exp(-(dd/.105)**2)*np.clip((q[:,1]-.48)/.06,0,1),0)
        cloth_out('cloth',q,F,uv,0xf6f1f4 if hd else 0xf4eef6);pil.append((q,F))
        t=np.linspace(0,1,2)
    P1=pil[1][0];c=np.array([x+.27,0,z+hz-.27]);c[1]=P1[np.hypot(P1[:,0]-c[0],P1[:,2]-c[2])<.05][:,1].max()+.030;say('handset',c.round(4).tolist())
    nx_,nz_=FU['night'][:2];nh=FU['night'][4];path=spline([c+[-.10,-.018,.045],(x+.02,.66,z+hz-.14),(x-.10,.60,z+hz+.02) if False else (x+.02,.98,z+hz+.015),(x-.10,.62,z+hz+.10),(nx_+.20,nh+.02,nz_-.10),(nx_+.10,nh+.03,nz_-.06)],40);L_=np.linalg.norm(np.diff(path,axis=0),axis=1).sum();n_=int(L_/.0011);t=np.linspace(0,1,len(path));q=np.stack([np.interp(np.linspace(0,1,n_),t,path[:,i]) for i in range(3)],1);T_=np.gradient(q,axis=0);T_/=np.linalg.norm(T_,axis=1,keepdims=True);X_=np.cross(T_,[.3,.9,.3]);X_/=np.linalg.norm(X_,axis=1,keepdims=True);Y_=np.cross(T_,X_);a=np.arange(n_)*.70;tube('vinyl',q+(X_*np.cos(a)[:,None]+Y_*np.sin(a)[:,None])*.0085,.0019,0xe85fae,5,False,None)
    say('cloth: quilt')
    # over the foot of the bed and down the open side, its edge turned back once, by hand
    W,D=1.50,.98;nx,nz=84,56;z0=z-hz+.035;P,F,uv,n=bag(W,D,nx,nz,.482,x-.60+W/2,z0+D/2);zf=z0+.74;over=np.clip(P[:,2]-zf,0,None);q0=P.copy();q0[:,2]-=2*over;q0[:,1]+=np.minimum(over/.03,1)*.040
    q0[:,1]+=.010*np.sin(P[:,0]*13+np.sin(P[:,2]*9))*np.sin(P[:,2]*11+1.3);foot_=solid_box((x,.30,z-hz-.012),(w+.06,.44,.05),6)
    q=drape(q0,F,[mat,wall,foot_],64,pressure=2.6,shrink=-.05,mass=.42,stiff=14,bend=1.0,thick=.006,smooth=2,friction=60,pin=[(i,1.) for i in np.where((P[:,0]<x-.56)&(over<=0))[0]]);q[:,1]=np.maximum(q[:,1],.015);top_=np.arange(len(P))<n;flip=over>.004;uv=uv.copy();uv[flip&top_]+=7;uv[flip&~top_]-=7;cloth_out('quilt',q,F,uv,0xf6f3fa)
def phone_receiver(c,yaw,col,rx=0):
    with at(c,(rx,yaw,0)):
        t=np.linspace(-1,1,17);loft('abs',[[(a*.094,(1-a*a)*.020+w*np.cos(0),d) for d,w in rrect(.034*(1+.25*abs(a)**4),.020,.008,3)] for a in t],col)
        for s in (-1,1):lathe('abs',[(0,-.030),(.022,-.030),(.0275,-.026),(.030,-.010),(.027,.004),(.014,.012),(0,.013)],col,26,(s*.086,.002,0),(0,0,s*.12));lathe('abs',[(0,0),(.0205,0),(.0205,.0012),(0,.0012)],0x2a2530,22,(s*.0895,-.0305,0),(0,0,s*.12))
def night():
    x,z,hx,hz,h=FU['night']
    with at((x,0,z),(0,pi/2,0)):
        w,d=hz*2,hx*2;box('wood',(0,h-.012,0),(w+.03,.024,d+.02),OAK,.006)
        for s in (-1,1):box('wood',(s*(w/2-.010),h/2-.02+.03,0),(.020,h-.09,d-.01),OAK,.003)
        box('wood',(0,h/2+.01,-d/2+.012),(w-.04,h-.10,.012),OAK,.001);box('wood',(0,.075,0),(w-.03,.018,d-.02),OAK,.002)
        for i in range(2):
            y=.36-i*.165;box('wood',(0,y,d/2-.012),(w-.048,.150,.018),BIRCH,.003,cell=.028);lathe('ceramic',[(0,0),(.006,0),(.006,.008),(.013,.014),(.0145,.021),(.010,.027),(0,.029)],0xf5f0e8,20,(0,y,d/2-.004),(pi/2,0,0))
        for sx in (-1,1):
            for sz in (-1,1):loft('wood',[[(sx*(w/2-.024)+a*k,y,sz*(d/2-.03)+b*k) for a,b in rrect(.036,.036,.006,2)] for y,k in ((0,.62),(.004,.70),(.075,1))],OAK)
    P=(x+.08,h,z)
    with at((x-.10,h,z+.10)):  # lava lamp: spun aluminium, a flask between
        lathe('alu',[(0,0),(.054,0),(.056,.004),(.050,.030),(.036,.085),(.034,.098),(.037,.104),(0,.104)],0xe3e4e6,32);lathe('alu',[(0,.352),(.0225,.352),(.024,.350),(.0245,.356),(.017,.400),(.0155,.405),(0,.406)],0xe3e4e6,28)
        lathe('flask',[(.035,.104),(.0405,.150),(.0415,.175),(.036,.250),(.027,.330),(.0235,.352)],0xb487f0,30,crease=-1)
pick2=lambda l:l[int(r.integers(len(l)))]
def rug():
    n=160;a=np.linspace(0,2*pi,n+1);R=.52+.24*np.abs(np.cos(a*2.5+.3))**.8
    with at((-.72,.002,5.75),(0,.3,0)):
        def f(u,v):b=u*2*pi;q=(.52+.24*np.abs(np.cos(b*2.5+.3))**.8);k=np.clip(v,0,1);return q*k*.985*np.cos(b),.008*(1-k**14)+.002,-q*k*.985*np.sin(b)
        surf('cloth',f,160,10,0x4a2f86,to=(0,1,0),uv=lambda u,v:(v*np.cos(u*2*pi)*.7,v*np.sin(u*2*pi)*.7))
        tube('cloth',np.stack([R*.985*np.cos(a),0*a+.005,-R*.985*np.sin(a)],1),.005,0x4a2f86,6,False,None,None,True)
def air_chair():
    x,z=FU['air'][:2]
    with node('air',(x,0,z),-1.2):
        c=0xa94fe0;blow=lambda p,s,**k:cushion('candy',p,s,c,.34,**k)
        blow((0,.17,.02),(.80,.33,.76));blow((0,.37,.09),(.52,.19,.54));blow((0,.60,-.28),(.82,.66,.25),rx=-.16)
        for s in (-1,1):blow((s*.335,.42,.05),(.21,.27,.70));torus('vinyl',(s*.335,.42,.398),.017,.004,0xe9d2f5,(pi/2,0,0),24,8);cyl('vinyl',(s*.335,.42,.402),.011,.010,.014,0xe9d2f5,(pi/2,0,0),18)
        for i in range(-2,3):   # welds
            for s in (-1,1):t=np.linspace(-.23,.23,20);tube('vinyl',np.stack([t*0+i*.09,.462-.012*np.abs(t)/.23+0*t,.09+t],1),.0022,0xd9b0f0,6)
    with node('air/seat',(x,0,z),-1.2,False):cushion('cloth',(.02,.50,.08),(.36,.10,.34),0xf3e3a0,.36,0xe3cf80,.12)
def chair_at(x,z,yaw,pad):
    with at((x,0,z),(0,yaw,0)):
        for sx in (-1,1):
            rail('wood',(sx*.175,0,.17),(sx*.165,.425,.155),(.032,.032),BIRCH,.007);rail('wood',(sx*.175,0,-.20),(sx*.165,.44,-.165),(.032,.032),BIRCH,.007);rail('wood',(sx*.165,.43,-.165),(sx*.160,.90,-.235),(.030,.030),BIRCH,.008)
            box('wood',(sx*.168,.20,-.008),(.016,.026,.32),BIRCH,.003)
        box('wood',(0,.27,.160),(.32,.026,.016),BIRCH,.003);box('wood',(0,.40,.0),(.33,.045,.32),BIRCH,.004)
        def seat(u,v):a=(u-.5)*2;b=(v-.5)*2;return a*(.200+.012*b),.452-.010*np.exp(-((np.abs(a)-.42)**2*8+(b+.1)**2*2))-.010*np.maximum(np.abs(a),np.abs(b))**10,b*.190
        surf('wood',seat,20,20,BIRCH,to=(0,1,0),uv=lambda u,v:(u*.4,v*.38));box('wood',(0,.433,0),(.39,.018,.372),BIRCH,.007)
        for y,h in ((.84,.085),(.70,.045),(.60,.045)):
            q=(y-.43)/.47;zz=-.165-.07*q
            loft('wood',[[(a*.160,y+v,zz-.022*(1-a*a)+w) for v,w in rrect(h,.016,.005,2)] for a in np.linspace(-1,1,13)],BIRCH)
        if pad:cushion('cloth',(0,.485,0),(.37,.075,.35),0xe89ac4,.30,0xd77fb0)
def desk():
    x,z,hx,hz,Y=FU['desk'];w=hz*2
    with at((x,0,z),(0,-pi/2,0)):
        box('wood',(0,Y-.0125,0),(w+.01,.025,.62),OAK,.005,cell=.1);box('wood',(-.655,Y/2-.0125,0),(.022,Y-.025,.57),OAK,.003);box('wood',(.0,.56,-.275),(w-.06,.30,.014),OAK,.002)
        for s in (0,1):box('wood',(.255+s*.40,Y/2-.0125,0),(.022,Y-.025,.57),OAK,.003)
        for i,(y,h) in enumerate(((.625,.150),(.460,.165),(.215,.310))):box('wood',(.455,y,.283),(.372,h-.006,.018),BIRCH,.003);tube('chrome',bend([(.405,y+h*.24,.292),(.405,y+h*.24,.314),(.505,y+h*.24,.314),(.505,y+h*.24,.292)],.008),.0042,0xd8dadd,10)
        # what stands here is one machine with everything in it: src/webcoreY2K.js
        for lx,lz,n,t in ((-.40,-.02,'note0',.3),(-.33,.075,'note1',-.2)):label(n,(lx,Y+.0009,lz),.066,.066,'up',turn=t)
        # keyboard: every key its own
        with at((-.05,Y,.20),(0,.05,0)):
            loft('abs',[[(a,y+b*-.10,b) for a,b in rrect(w_,d_,.010,4)] for y,w_,d_ in ((.004,.452,.168),(.012,.456,.172),(.020,.454,.170),(.024,.446,.162))],BEIGE)
            rows=[[1]*13+[1.9],[1.5]+[1]*12+[1.4],[1.8]+[1]*11+[2.1],[2.3]+[1]*10+[2.6],[1.5,1.2,1.2,6.4,1.2,1.2,2.2]];ux=.0288
            for j,row in enumerate(rows):
                x0=-.2146
                for i,k in enumerate(row):
                    kw=k*ux;zz=-.056+j*.0288;yy=.0245-zz*.10;g=GREY if False else (0xc4bba4 if i in(0,len(row)-1) and j<4 or j==4 and i!=3 else 0xece5d2);w0,w1=kw-.0022,kw-.0085
                    loft('abs',[[(x0+kw/2+a*s0,yy+h,zz+b*s1+dz) for a,b in rrect(1,1,.10,2)] for s0,s1,h,dz in ((w0,.0262,-.002,0),(w1,.0195,.0075,-.0016),(w1-.0016,.0180,.0082,-.0016))],g,(False,True))
                    x0+=kw
            label('keys',(0,.0345,-.0016),.4320,.1440,'up',n=(1,1),turn=-pi/2) if False else None
        with at((.33,Y,.20),(0,-.12,0)):   # mouse and mat
            loft('foam',[[(a,y,b) for a,b in rrect(.215,.185,.014,4)] for y in (0,.0035,.0045)],0x8a72c8)
            def ms(u,v):a=u*2*pi;b=v*pi/2;c_,s_=np.cos(a),np.sin(a);e=.72;X=np.sign(c_)*np.abs(c_)**e*.031*(1+.08*s_);Z=np.sign(s_)*np.abs(s_)**e*.055;return X*np.cos(b)**.6,.0055+.034*np.sin(b)*(1-.22*s_*np.cos(b)),Z*np.cos(b)**.6
            surf('abs',ms,40,12,0xe6decb,to=(0,1,0));t=np.linspace(-.050,-.006,14);tube('abs',np.stack([t*0,.0400-7*(t+.0)**2+.000,t],1),.0009,0x6b6555,5);cyl('rubber',(0,.0385,-.030),.0085,.0085,.006,0x4a4640,(0,0,pi/2),20)
        tube('rubber',spline([(.336,Y+.012,.146),(.32,Y+.004,.09),(.24,Y+.004,-.06),(.12,Y+.004,-.20),(.08,Y-.02,-.262)],8),.0022,0xcfc6ae,8)
        # cases, a mug, violets in a tumbler
        for i in range(7):
            with at((.545+U(-.006,.006),Y+.0052+i*.0106,-.14+U(-.006,.006)),(0,.2+U(-.05,.05),0)):box('acrylic',(0,0,0),(.142,.0100,.125),0xffffff,.0012);box('card',(0,-.0012,0),(.136,.0052,.118),[0xe8c9dc,0x9fb8e0,0xf0ead8,0xb79be0][i%4],.0003)
        with at((-.44,Y,.16),(0,.6,0)):
            lathe('ceramic',[(0,.001),(.030,.001),(.032,.004),(.0335,.010),(.0405,.030),(.0410,.088),(.0400,.0925),(.0375,.0905),(.0372,.034),(.028,.010),(0,.009)],0xf09cc6,40);cyl('water',(0,.070,0),.0368,.0368,.0006,0x3a2012,seg=32)
            tube('ceramic',spline([(.040,.074,0),(.056,.076,0),(.066,.060,0),(.062,.036,0),(.040,.026,0)],7),.0052,0xf09cc6,12,True,None,(.75,1.35))
        with at((.56,Y,.17)):
            lathe('glass',[(0,.004),(.025,.004),(.031,.108),(.0318,.110),(.0325,.108),(.0268,.001),(0,0)],0xffffff,36);cyl('water',(0,.040,0),.0268,.0290,.066,0xe8f2ee,seg=28)
            for i in range(13):
                a=i*2.4;d=.010+.013*(i%4);h=.150+.016*(i%3);e=(d*2.2*sin(a),h,d*2.2*cos(a));tube('leaf',spline([(d*.4*sin(a+2),.012,d*.4*cos(a+2)),(d*.8*sin(a),.09,d*.8*cos(a)),e],6),.0011,0x6a9a4a,5);violet_flower(e,.0165,(-.35,a,0))
            for i in range(5):leaf((.010*sin(i*1.26),.106,.010*cos(i*1.26)),.056,(-.25,i*1.26,0))
def dresser():
    x,z,hx,hz,h=FU['dresser'];w=hz*2;d=hx*2;c=0xf0e8de
    with at((x,0,z),(0,-pi/2,0)):
        for s in (-1,1):box('enamel',(s*(w/2-.010),h/2+.03,0),(.020,h-.085,d),c,.003)
        box('enamel',(0,.095,0),(w-.03,.020,d-.01),c,.002);box('enamel',(0,h/2+.03,-d/2+.006),(w-.03,h-.10,.010),c,.001);box('wood',(0,h-.012,.004),(w+.035,.024,d+.030),OAK,.006,cell=.1)
        for sx in (-1,1):
            for sz in (-1,1):loft('wood',[[(sx*(w/2-.045)+a*k+sx*o,y,sz*(d/2-.05)+b*k+sz*o) for a,b in rrect(.044,.044,.02,4)] for y,k,o in ((0,.50,.012),(.004,.58,.012),(.088,1,0))],OAK)
        for j in range(3):
            for s in ((-1,1) if j==0 else (0,)):
                W=w/2-.030 if j==0 else w-.050;y=h-.130-j*.232;hh=.180 if j==0 else .222;y=h-.120 if j==0 else h-.120-.206-(j-1)*.228
                box('enamel',(s*(w/4-.006),y,d/2-.004),(W,hh,.020),0xf6efe6,.005,cell=.028)
                for k in ((0,) if j==0 else (-.24,.24)):lathe('ceramic',[(0,0),(.007,0),(.006,.008),(.014,.015),(.0165,.023),(.012,.030),(0,.032)],0xa98ae0,26,(s*(w/4-.006)+k,y,d/2+.006),(pi/2,0,0))
        with at((0,h,0)):   # what she uses to be herself
            Z=lambda a:a
            with at((-.36,0,.03)):lathe('candy',[(0,.002),(.026,.002),(.028,.006),(.028,.052),(.024,.060),(.010,.064)],0xf29ccb,30);lathe('brass',[(.0105,.062),(.0125,.064),(.0125,.094),(.0115,.097),(0,.097)],0xd9b45a,24)
            with at((-.29,0,-.05)):lathe('glass',[(0,.002),(.020,.002),(.023,.008),(.021,.046),(.009,.052)],0xe6dcff,28);cyl('water',(0,.022,0),.0195,.0195,.032,0xbfa2f0,seg=24);ball('chrome',(0,.066,0),.0155,0xe6e4ea,20)
            with at((-.25,0,.07)):lathe('brass',[(0,0),(.0095,0),(.0100,.001),(.0100,.030),(.0085,.031),(.0085,.040),(0,.040)],0xd9b45a,24);loft('polish',[[(a*.0072,.040+t+ (b*.45*.0072 if t>.012 else 0),b*.0072) for a,b in [(cos(q),sin(q)) for q in np.linspace(0,2*pi,18)[:-1]]] for t in (0,.012,.0165)],0xc22a48)
            for i,(px,pz,cc,R0) in enumerate(((.08,.08,0x7a4ad0,.024),(.125,.05,0xf09ac8,.021))):torus('cloth',(px,.006,pz),R0,.0062,cc,seg=30,sub=8)
            with at((-.10,.009,.05),(0,1.9,0)):   # hairbrush
                loft('abs',[[(a*w0,b*.007,zz) for a,b in [(cos(q),sin(q)) for q in np.linspace(0,2*pi,18)[:-1]]] for zz,w0 in ((-.11,.004),(-.105,.008),(-.03,.0075),(-.005,.010),(.015,.024),(.05,.030),(.085,.024),(.098,.008))],0xf08cc0)
                for i in range(7):
                    for j in range(-3,4):
                        if abs(j)*.007<.024-abs(i-3)*.002:cyl('abs',(j*.0066,.012,.018+i*.0105),.0006,.0005,.012,0x3a3040,seg=5)
            # the box her letters go into
            with at((.30,0,.0)):box('card',(0,.040,0),(.220,.080,.160),0xe2d3ef,.002);box('card',(0,.088,0),(.226,.030,.166),0xb495e2,.003);box('satin',(0,.052,0),(.012,.1045,.1665),0xf2b5d2,.0004);box('satin',(0,.052,0),(.2265,.1045,.012),0xf2b5d2,.0004)
def corkboard():
    x,z=FU['dresser'][:2]
    with at((HW-.008,1.62,z),(0,-pi/2,0)):
        W,H=.96,.66;box('cork',(0,0,.010),(W-.06,H-.06,.012),0xc49a68,.001,cell=.1)
        for s in (-1,1):box('wood',(s*(W/2-.018),0,.014),(.036,H,.026),OAK,.006);box('wood',(0,s*(H/2-.018),.014),(W-.07,.036,.026),OAK,.006)
        def pin(px,py,n,w,h,t,c=0xffffff,kind='labels'):
            (label if kind=='labels' else printed)(n,(px,py,.0175),w,h,'+z',turn=t,curl=.016,col=c);lathe('polish',[(0,0),(.0042,0),(.0030,.004),(.0024,.009),(.0052,.012),(.0050,.0145),(0,.016)],pick2([0xc43a4a,0x3f6fd0,0xe8b83a,0x4a9a5a]),16,(px,py+h/2-.012,.0178),(pi/2,0,0))
        pin(-.30,.12,'photo0',.150,.112,.07);pin(.27,.14,'photo1',.150,.112,-.05);pin(-.05,.08,'letter',.148,.210,-.05);pin(-.28,-.15,'ticket',.180,.075,.09);pin(.30,-.13,'note1',.080,.080,.08);pin(.12,-.20,'note0',.080,.080,-.1)
        violet_flower((.02,-.15,.020),.030,(0,0,.4),0x5a3f9a,True);tube('leaf',spline([(.02,-.17,.019),(.028,-.22,.019),(.022,-.262,.019)],5),.0012,0x6d7a4a,5)
def shelf():
    with at((-HW+.105,1.5,8.0),(0,pi/2,0)):
        box('wood',(0,-.012,0),(.94,.022,.20),OAK,.004)
        for s in (-1,1):loft('wood',[[(s*.34+t,yy,zz) for yy,zz in ((-.024,-.092),(-.024,.070),(-.036,.076),(-.070,.020),(-.118,-.070),(-.130,-.092))] for t in (-.009,.009)],OAK)
        x0=-.42
        for i,(w,h,c) in enumerate(((.034,.205,0x5e3d6e),(.024,.180,0xc27a94),(.042,.225,0x345a74),(.028,.195,0xd0ab52),(.030,.178,0x74906a),(.038,.215,0x9c3e4e),(.022,.186,0xe3cdb6),(.032,.208,0x4a4a80))):
            with at((x0+w/2,0,0)):
                box('paper',(0,h/2,-.003),(w-.006,h-.008,.132),0xe9dfc9,.001)
                for s in (-1,1):box('card',(s*(w/2-.0014),h/2,0),(.0028,h,.142),c,.0008)
                loft('card',[[(a*w/2,yy,.070+.0045*(1-a*a)+k) for a,k in ((-1,0),(-.5,0),(0,0),(.5,0),(1,0),(1,-.003),(0,-.003),(-1,-.003))] for yy in (0,h)],c);label('spine%d'%(i%6),(0,h*.53,.0752),w*.70,h*.80,'+z',n=(1,1))
            x0+=w+.0015
        with at((x0+.040,.004,0),(0,0,.24)):box('paper',(0,.095,-.002),(.022,.182,.13),0xe9dfc9,.001);[box('card',(s*.0135,.096,0),(.0028,.192,.14),0xb07ab8,.0008) for s in (-1,1)]
        with at((.32,0,.01)):
            lathe('earth',[(0,0),(.030,0),(.033,.002),(.043,.058),(.0475,.058),(.0485,.062),(.0485,.076),(.0465,.078),(.042,.074),(.040,.064),(0,.064)],0xc07a56,36)
            for i in range(11):a=i*2.4;leaf((.006*sin(a),.066,.006*cos(a)),.060+.012*(i%3),(-.75+.05*i,a,0),0x5c8a4c)
    with at((-HW+.012,1.62,6.75) if False else (-HW+.012,1.42,6.98),(0,pi/2,0)):   # flowers she pressed herself
        W,H=.36,.46;box('paper',(0,0,.010),(W-.04,H-.04,.004),0xf3ead2,.0005)
        for s in (-1,1):box('wood',(s*(W/2-.011),0,.012),(.022,H,.024),WALNUT,.004);box('wood',(0,s*(H/2-.011),.012),(W-.043,.022,.024),WALNUT,.004)
        for px,py,k in ((-.06,.09,.040),(.07,.07,.034),(.0,-.04,.044)):violet_flower((px,py,.0135),k,(0,0,px*3),0x4f3a86,True);tube('leaf',spline([(px,py-.03,.0135),(px*.6,py-.09,.0132),(px*.4,-.16,.0132)],5),.0011,0x7d8a5a,5)
    with node('pane-frame',(-HW+.012+.021,1.42,6.98),pi/2,False):box('pane',(0,0,0),(.32,.42,.002),0xffffff,0,cell=9)
def skirting():
    z0,z1=PL['ROOM']['z0'],PL['ROOM']['z1'];L=z1-z0
    for s in (-1,1):box('enamel',(s*(HW-.009),.055,(z0+z1)/2),(.018,.11,L),0xf1ece6,.005,cell=.3)
    side=HW-.98
    for s in (-1,1):box('enamel',(s*(HW-side/2),.055,z1-.009),(side,.11,.018),0xf1ece6,.005,cell=.3)
def dried():
    x,z=FU['old'][:2]
    with at((x,0,z),(0,pi/2,0)):
        box('wood',(0,.462,0),(1.12,.022,.37),WALNUT,.006,cell=.1);box('wood',(0,.405,.150),(1.0,.075,.018),WALNUT,.003);box('wood',(0,.405,-.150),(1.0,.075,.018),WALNUT,.003)
        for sx in (-1,1):
            box('wood',(sx*.505,.405,0),(.018,.075,.29),WALNUT,.003)
            for sz in (-1,1):lathe('wood',[(0,0),(.010,0),(.013,.006),(.016,.10),(.0215,.19),(.016,.24),(.0225,.27),(.0225,.45),(0,.45)],WALNUT,20,(sx*.510,0,sz*.150))
        for i in range(7):   # seven, in the order of the picture above
            q=-(i-3)*.145;h=.205+.03*sin(i*2.3);a=U(-.35,.35)
            with at((q,.473,.0)):
                lathe('glass',[(0,.003),(.030,.003),(.033,.010),(.033,.070),(.022,.100),(.0225,.128),(.0255,.131),(.0245,.133),(.0205,.128),(.0200,.100),(.031,.070),(.031,.010),(.029,.005),(0,.005)],0xffffff,30);cyl('water',(0,.012+.004*(i%3),0),.0298,.0298,.014+.007*(i%3),0xb8a878,seg=24)
                e=(.03*sin(a*3),h,.02);tube('leaf',spline([(-.010,.012,0),(-.004,.09,.0),(0,.15,.004),(e[0],h+.018,e[2]-.006),e],6),.0014,0x6a5a38,6);violet_flower((e[0],h-.008,e[2]+.006),.030,(.95-.07*i,a,.2),0x5a4432,True);label('tag',(.0,.052,.0337),.040,.020,'+z',n=(2,1))
            if i%2:violet_flower((q+U(-.03,.03),.4765,.10+U(0,.04)),.018,(-1.5,U(0,6),0),0x4c3a2c,True)
def dining():
    x,z,hx,hz,_=FU['table'];G=[0xaeb0b6,0x9b9da4,0xc3c4ca,0x84868d];y=.74
    with at((x,0,z)):
        box('wood',(0,y-.014,0),(hx*2,.028,hz*2),G[0],.006,cell=.1)
        for s in (-1,1):box('wood',(s*(hx-.075),y-.070,0),(.020,.085,hz*2-.18),G[1],.003);box('wood',(0,y-.070,s*(hz-.075)),(hx*2-.18,.085,.020),G[1],.003)
        for sx in (-1,1):
            for sz in (-1,1):loft('wood',[[(sx*(hx-.06)+a*k,q,sz*(hz-.06)+b*k) for a,b in rrect(.052,.052,.008,3)] for q,k in ((0,.60),(.004,.66),(y-.10,1),(y-.028,1))],G[1])
        for s in (-1,1):
            q=s*(hz-.25);lathe('ceramic',[(0,.006),(.070,.006),(.072,0),(.078,0),(.080,.006),(.105,.016),(.130,.0215),(.131,.0235),(.104,.0195),(.082,.0105),(.074,.0095),(0,.0095)],0xd6d8dc,56,(0,y,q))
            loft('chrome',[[(a*w0,y+.003+.006*sin(t*pi*.9)+b*.0012,q-.180) for a,b in ()] or [(t*.20-.10,y+.004+b*.001+.007*max(0,t-.72)*3,q-.178*1+a*w0) for a,b in ((1,1),(-1,1),(-1,-1),(1,-1))] for t,w0 in ((0,.004),(.05,.0085),(.35,.0045),(.70,.005),(.80,.011),(.98,.010),(1,.007))],0xd2d4d8)
            loft('chrome',[[(t*.22-.11,y+.0036+b*.0011,q+.178+a*w0) for a,b in ((1,1),(-1,1),(-1,-1),(1,-1))] for t,w0 in ((0,.005),(.04,.0095),(.42,.0065),(.50,.0095),(.93,.0100),(1,.002))],0xd2d4d8)
            lathe('glass',[(0,.004),(.029,.004),(.037,.120),(.0378,.122),(.0385,.120),(.031,.001),(0,0)],0xffffff,36,(.20*-s,y,q-s*.15))
            fold=np.linspace(0,1,2);box('cloth',(-.235*0+.0,y+.0245,q),(.10,.007,.15),0xc9cbd1,.003,ry=.2)
        for s in (-1,1):
            q=s*(hz+.20);cc=G[0]
            for sx in (-1,1):rail('wood',(sx*.17,0,q-s*.16),(sx*.165,.43,q-s*.155),(.030,.030),G[1],.006);rail('wood',(sx*.17,0,q+s*.20),(sx*.165,.44,q+s*.165),(.030,.030),G[1],.006);rail('wood',(sx*.165,.43,q+s*.165),(sx*.16,.92,q+s*.225),(.028,.028),G[1],.006)
            box('wood',(0,.44,q),(.385,.024,.37),cc,.008);[box('wood',(0,yy,q+s*(.18+(yy-.45)*.12)),(.30,hh,.016),cc,.005) for yy,hh in ((.86,.08),(.72,.04),(.62,.04))]
    # what was delivered: the only thing here that has not gone grey
    # Pitch around the bottom fold seen from the aisle.
    pivot=np.array([0,-.15481,.04579])
    turn=rot(-math.radians(6),0,0)
    R=turn@rot(-.373,.3,0)
    origin=np.array([x+.06,y+.15481,z+.13])+pivot-turn@pivot
    with at(origin,R):
        for i in range(26):
            a=i*2.4;q=.098*sqrt((i+.5)/26);p=(q*cos(a),q*sin(a),.050*cos(q*15)+U(0,.02))
            violet_flower(p,.030+U(0,.007),(-p[1]*3,p[0]*3,U(-.5,.5)),0x7a4ede)
            # Past the tie, the stems spread and settle on the wood.
            end=origin+R@np.array([p[0]*.39,p[1]*.35,-.34])
            end[1]=y+.0016+.0032*(i%3)
            heel=end+np.array([.009,.001,.026])
            path=spline([p,(p[0]*.5,p[1]*.5,-.08),(p[0]*.15,p[1]*.15,-.22),R.T@(heel-origin),R.T@(end-origin)],6)
            path+=np.maximum(0,end[1]-origin[1]-path@R[1])[:,None]*R[1]
            tube('leaf',path,.0016,0x6a9a4a,5,maxl=None)
        for i in range(12):a=i*.5236;leaf((.055*cos(a),.055*sin(a),-.03),.085,(-.35-1.1,0,0) if False else rot(0,0,a-pi/2)@rot(-1.15+.2*(i%2),0,0),0x4f8a45)
        def wrap(u,v):a=u*2*pi;t=v;R0=.024+.128*t**1.5;rf=1+.09*np.sin(a*8)*t**2+.03*np.sin(a*19+t*5)*t;return R0*rf*np.cos(a),R0*rf*np.sin(a),-.225+.235*t+.022*np.sin(a*6)*t**4
        surf('paper',wrap,96,14,0xf4efe4);surf('paper',lambda u,v:(wrap(u,v)[0]*.985,wrap(u,v)[1]*.985,wrap(u,v)[2]),96,14,0xf0eadc,flip=True)
        torus('satin',(0,0,-.200),.030,.0045,VIOLET,(pi/2,0,0),28,8,(1,1.8,1))
        for s in (-1,1):t=np.linspace(0,2*pi,30);tube('satin',np.stack([s*(.030-.030*np.cos(t)),.036+.017*np.sin(t),-.200+.010*np.sin(t/2)],1),.005,VIOLET,8,True,None,(1.7,.35));tube('satin',spline([(0,.034,-.200),(s*.02,.030,-.17),(s*.035,.040,-.13)],6),.005,VIOLET,8,True,None,(1.7,.35))
def stand_pole():
    c=0x8a5a34;lathe('wood',[(.0165,.04),(.0165,1.60),(.019,1.615),(.013,1.63),(.021,1.65),(.024,1.675),(.017,1.70),(0,1.705)],c,24)
    for i in range(3):
        a=i*2.094;p=spline([(.012*sin(a),.20,.012*cos(a)),(.09*sin(a),.155,.09*cos(a)),(.17*sin(a),.055,.17*cos(a)),(.225*sin(a),.012,.225*cos(a))],7);tube('wood',p,[.016,.015,.013,.012],c,12,True,.05,(.8,1.35));ball('wood',(.225*sin(a),.013,.225*cos(a)),.0155,c,14)
    for i in range(4):
        a=i*pi/2+.4;tube('wood',spline([(.012*sin(a),1.52,.012*cos(a)),(.07*sin(a),1.50,.07*cos(a)),(.115*sin(a),1.545,.115*cos(a)),(.125*sin(a),1.60,.125*cos(a))],7),[.011,.0095,.009,.008],c,12);ball('wood',(.125*sin(a),1.605,.125*cos(a)),.0125,c,14)
def mirror_():
    M=PL['MIRROR'];w,h,y=M['w'],M['h'],M['y'];E=.045;c=0x9a6a40
    with at((M['x'],0,M['z']),(0,M['yaw'],0)):
        with at((0,y+E+h/2,0),(-.045,0,0)):
            q=rrect(w+E,h+E,.13+E/2,14);p=np.array([(a,b,0) for a,b in q]);p=np.concatenate([p,p[:1]]);prof=rrect(E+.012,.030,.010,3)
            T_=np.roll(p[:-1],-1,0)-np.roll(p[:-1],1,0);T_/=np.linalg.norm(T_,axis=1,keepdims=True);N_=np.stack([T_[:,1],-T_[:,0],0*T_[:,0]],1);R_=[[p[i]+N_[i]*a+np.array([0,0,b]) for a,b in prof] for i in range(len(p)-1)];R_.append(R_[0]);loft('wood',R_,c,(False,False))
            loft('wood',[[(a,b,zz) for a,b in rrect(w+.02,h+.02,.13,10)] for zz in (-.020,-.012)],c*1 if False else 0x7d5534)
        X=w/2+E+.045;top=y+h*.62
        for s in (-1,1):
            lathe('wood',[(.018,.02),(.021,.05),(.016,.08),(.0185,.12),(.0165,top*.5),(.0185,top-.04),(.014,top-.02),(.023,top+.004),(.026,top+.028),(.018,top+.050),(0,top+.056)],c,22,(s*X,0,0))
            for q in (-1,1):tube('wood',spline([(s*X,.060,0),(s*X,.052,q*.08),(s*X,.020,q*.17),(s*X,.014,q*.235)],7),[.018,.017,.014,.012],c,12,True,.05,(.8,1.2));ball('wood',(s*X,.0145,q*.237),.0145,c,12)
            cyl('brass',(s*(X-.030),y+E+h/2,0),.0065,.0065,.075,0xc9a24a,(0,0,pi/2),16);lathe('brass',[(0,0),(.018,0),(.0205,.004),(.019,.011),(0,.014)],0xc9a24a,24,(s*(X+.018),y+E+h/2,0),(0,0,-s*pi/2))
        tube('wood',[(-X,.10,0),(X,.10,0)],.0115,c,14)
def fairy():
    p=[];
    for k in range(13):
        a=8.35-k*1.1
        for i in range(10):u=i/10;p.append((-HW+.34,2.53-.17*4*u*(1-u),a-1.1*u))
    p=np.array(p);t=np.linspace(0,1,len(p)*2);q=np.stack([np.interp(t,np.linspace(0,1,len(p)),p[:,i]) for i in range(3)],1);w=np.arange(len(q))*.9
    for s in (0,pi):tube('rubber',q+np.stack([0*w,.0022*np.cos(w+s),.0022*np.sin(w+s)],1),.0016,0x3f5a48,5,maxl=None)
    for k in range(len(p)):
        if k%10%2:lathe('rubber',[(0,0),(.0055,0),(.0055,-.014),(.0045,-.016)],0x3f5a48,10,tuple(p[k]))
# ---- in the open part of the room --------------------------------------------------------
def at_sign():
    x,z=TO['at'][:2]
    with at((x,0,z)):
        lathe('steel',[(0,0),(.200,0),(.205,.004),(.202,.016),(.060,.024),(.024,.040),(.020,.050),(.020,.40),(0,.40)],0xc9ccd2,44);cyl('steel',(0,.415,0),.030,.030,.03,0xb0b4bc,seg=28)
    with node('at',(x,0,z)):
        cyl('steel',(0,.445,0),.014,.014,.05,0xc9ccd2,seg=20);t=np.linspace(0,1,120);a=-1.15+t*(2*pi*1.02+1.9);c0=(0,.72)
        # the letter as one bent tube of lit acrylic in an aluminium channel
        ring=[(.245*cos(q),c0[1]+.245*sin(q)) for q in np.linspace(-.95,-.95-(2*pi-.72),70)][::-1];eye=[(.105*cos(q)-.01,c0[1]+.115*sin(q)) for q in np.linspace(0,2*pi,40)]
        tail=[(x_,y_) for x_,y_ in spline([(.105,c0[1]+.125,0),(.100,c0[1]-.02,0),(.108,c0[1]-.105,0),(.150,c0[1]-.128,0),(.205,c0[1]-.080,0),(.245,c0[1]+.0,0)],8)[:,:2]]
        for pts,cl in ((ring,False),(eye,True),(tail,False)):
            q=np.array([(a_,b_,0) for a_,b_ in pts])
            for zz,mm,cc,rr,fl in ((.018,'lit-blue',0xffffff,.024,(1,.45)),(-.012,'alu',0xd9dbdf,.029,(1,.95))):tube(mm,q+[0,0,zz],rr,cc,14,not cl,None,fl,cl)
def mailbox():
    x,z=TO['mail'][:2]
    with at((x,0,z),(0,pi+.10,0)):   # its mouth towards the chest of drawers, and what stands behind it
        box('wood',(0,.40,.02),(.070,.80,.070),0x9a8468,.006,cell=.1);box('wood',(0,.012,.02),(.24,.024,.24),0x8a7458,.004);box('wood',(0,.806,0),(.150,.020,.40),0x9a8468,.004)
        sec=lambda k,o=0:[(a,b) for a,b in ([(-.095*k,0),(.095*k,0)]+[(.095*k*cos(q),(.115+.098*sin(q))*k+(1-k)*.05) for q in np.linspace(0,pi,19)])]
        E=0xc4356e;loft('enamel',[[(a,.818+b,zz) for a,b in sec(k)] for zz,k in ((-.235,.96),(-.232,1),(.236,1))],E,(True,False));loft('steel',[[(a,.8205+b,zz) for a,b in sec(.965)] for zz in (.236,-.225)],0x5b4a52,(False,True))
        for zz in (-.10,.12):q=np.array([(a,.818+b,zz) for a,b in sec(1.012)[1:]+sec(1.012)[:1]]);tube('enamel',q,.0032,E,8,False,None)
        for s in (-1,1):screw((s*.0965,.86,.02),'x',.004)
    with node('mail/door',(x-.236*sin(.10)*1,.822,z-.236*cos(.10)),pi+.10):
        sec=[(-.095,0),(.095,0)]+[(.095*cos(q),.115+.098*sin(q)) for q in np.linspace(0,pi,19)];loft('enamel',[[(a*k,b*k+(1-k)*.08,zz) for a,b in sec] for zz,k in ((0,1.02),(.006,1.03),(.010,1.01),(.0125,.90),(.0125,.10))],0xc4356e);box('enamel',(0,.205,.016),(.034,.018,.014),0xc4356e,.004);tube('steel',[(-.09,.004,.002),(.09,.004,.002)],.004,0xb8b8bc,10)
    with node('mail/flag',(x+.101*cos(pi+.10),.872,z-.101*sin(pi+.10)),pi+.10):
        cyl('chrome',(.002,0,0),.0075,.0075,.008,0xd0d2d6,(0,0,pi/2),18);box('enamel',(.004,.075,0),(.003,.150,.016),0xe0a62a,.001);box('enamel',(.004,.128,.030),(.003,.046,.075),0xe0a62a,.001)
def friend():
    """the little figure from a list of friends, blown in glass"""
    x,z=TO['buddy'][:2]
    with node('friend',(x,0,z)):
        prof=[(0,.055),(.150,.055),(.180,.062),(.196,.085),(.196,.125),(.180,.190),(.145,.260),(.100,.315),(.060,.345),(.040,.362),(.036,.372),(.048,.386),(.078,.404),(.104,.434),(.119,.474),(.121,.510),(.112,.551),(.090,.588),(.055,.615),(.020,.627),(0,.629)]
        p=np.array(prof);t=np.linspace(0,1,len(p));tt=np.linspace(0,1,70);sm=[];
        from numpy import interp
        d=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]);q=spline(np.concatenate([p,np.zeros((len(p),1))],1),5)[:,:2];q[:,0]=np.maximum(q[:,0],0)
        lathe('pearl',q,0xffffff,64,sq=(1,1,.84),crease=-2)
    with at((x,0,z)):lathe('polish',[(0,0),(.225,0),(.230,.004),(.230,.036),(.222,.046),(.205,.050),(0,.050)],0xf2f0f4,60)
def works():
    x,z=TO['works'][:2]
    with node('works',(x,0,z),.75):
        for s in (-1,1):
            for q in (-1,1):rail('abs',(s*.30,0,q*.16),(s*.285,.80,q*.022),(.032,.022),0xe06a24,.004);cyl('rubber',(s*.30,.008,q*.162),.020,.020,.016,DARK,seg=16)
            box('abs',(s*.292,.36,0),(.018,.020,.19),0xe06a24,.003);cyl('steel',(s*.286,.775,0),.006,.006,.07,0xb8bac0,(pi/2,0,0),12)
        for y in (.66,.40):
            for q in (-1,1):zz=q*(.022+(.80-y)*.173+.013);box('abs',(0,y,zz),(.70,.130,.012),0xf0efe9,.003,rx=q*.17,cell=.1);label('stripes',(0,y,zz+q*.0066),.692,.122,'+z' if q>0 else '-z',n=(1,1))
        with at((-.24,.80,0)):lathe('abs',[(0,0),(.034,0),(.036,.004),(.036,.022),(.028,.030)],0x2a2a2e,28);lathe('amber',[(.030,.030),(.0375,.036),(.0385,.060),(.034,.080),(.020,.092),(0,.095)],0xf08a1a,30,crease=-1)
def cone():
    lathe('vinyl',[(.036,.448),(.032,.452),(.026,.450),(.024,.440)],0xe8571c,34);lathe('vinyl',[(.125,.024),(.118,.030),(.0915,.150)],0xe8571c,40);lathe('sheen',[(.0915,.150),(.0690,.260)],0xf0efec,40);lathe('vinyl',[(.0690,.260),(.0590,.310)],0xe8571c,40);lathe('sheen',[(.0590,.310),(.0455,.375)],0xf0efec,40);lathe('vinyl',[(.0455,.375),(.036,.448)],0xe8571c,40)
    loft('rubber',[[(a*k,y,b*k) for a,b in rrect(.300,.300,.045,5)] for y,k in ((0,.985),(.003,1),(.018,1),(.024,.96))],0x3a3634)
def done():
    x,z=TO['works'][:2]
    with node('done',(x,0,z),.75):
        lathe('earth',[(0,0),(.120,0),(.126,.004),(.165,.230),(.180,.230),(.184,.236),(.184,.285),(.178,.290),(.160,.286),(.156,.255),(0,.255)],0xb96f4a,52);lathe('soil',[(0,.262),(.10,.268),(.157,.258)],0x3a2a1c,30)
        for i in range(26):a=i*2.4;q=.13*sqrt((i+.5)/26);leaf((q*.5*sin(a),.262,q*.5*cos(a)),.13+.03*(i%3),(-.75+q*3,a,0),pick2([0x4f7d3c,0x5b8a45,0x45703a]))
        for i in range(17):a=i*2.4+1;q=.12*sqrt((i+.5)/17);h=.40+U(0,.10);e=(q*1.35*sin(a),h,q*1.35*cos(a));tube('leaf',spline([(q*.4*sin(a),.262,q*.4*cos(a)),(q*sin(a),h-.06,q*cos(a)),(e[0],h+.014,e[2]),e],6),.0020,0x6a9a4a,6,maxl=None);violet_flower((e[0]+.010*sin(a),h-.012,e[2]+.010*cos(a)),.036,(-.15,a,0),pick2([0x6f49c4,0x7d58d6,0x5f3cb0]))
BOXES=['mm','violets','discs','worlds','stream','acts','hands']
def software(n,i):
    w,h,d=.200,.245,.046;c=[0x5b3fa0,0x2b57c4,0xc2417c,0x3a8fae,0x7a4fc0,0xd08a2a,0x40307a][i]
    with node('box%d'%i):
        box('card',(0,0,0),(w,h,d),c,.0014,cell=.08);x0,y0,x1,y1=page(n);a=PL['PAGES'][n][2]/PL['PAGES'][n][3];t=.196/.241;wd=(x1-x0)*t/a;x0,x1=((x0+x1)/2-wd/2,(x0+x1)/2+wd/2) if a>t else (x0,x1)
        if a<=t:m=(y0+y1)/2;hh=(y1-y0)*a/t/2;y0,y1=m-hh,m+hh
        for dd,s in (('+z',1),('-z',-1)):sheet('pages',(0,0,s*(d/2+.0003)),.196,.241,dd,(x0,y0,x1,y1),n=(2,2))
        for dd,s in (('+x',1),('-x',-1)):label('spine%d'%(i%6),(s*(w/2+.0003),0,0),d-.004,h-.004,dd,n=(1,2))
def papers():
    x,z=TO['folder'][:2]
    with at((x,0,z),(0,1.25,0)):   # an archive box, a folder that will not close
        w,h,d=.42,.27,.33;c=0xc9a878
        for s in (-1,1):box('card',(s*(w/2-.0025),h/2,0),(.005,h,d),c,.001,cell=.08);box('card',(0,h/2,s*(d/2-.0025)),(w-.008,h,.005),c,.001,cell=.08);box('card',(s*(w/2+.055),h-.045,0),(.004,.16,d-.01),c,.001,rz=s*.85)
        box('card',(0,.003,0),(w,.006,d),c,.001);[cyl('rubber',(s*(w/2+.0004),h*.62,0),.030,.030,.0012,0x3a2c1c,(0,0,pi/2),24) for s in (-1,1)]
        for i in range(9):
            t=-.13+i*.030;lean=.10+U(-.05,.10)
            with at((U(-.008,.008),.010,t),(-lean,0,U(-.03,.03))):
                box('card',(0,.150,0),(.330,.300 if i%3 else .312,.0016),0xe6c98c,.0004);box('card',((i%3-1)*.10,.312,0),(.080,.026,.0016),0xe6c98c,.0004);label('files',((i%3-1)*.10,.313,.0012),.066,.018,'+z',n=(1,1))
                if i%2:box('paper',(U(-.01,.01),.146+U(0,.03),-.005),(.297,.29,.004),0xf4f1e8,.0004,rz=U(-.05,.05))
        for i,(px,pz,a) in enumerate(((.40,.12,.4),(.36,.30,-.5),(.13,.37,1.2),(-.18,.34,2.2),(.52,-.06,.9))):
            label('letter' if i%2 else 'envelope',(px,.0025+.0012*i,pz),.21 if i%2 else .22,.297 if i%2 else .146,'up',turn=a,curl=.022,n=(5,7))
def ball_smile():
    with node('smile'):
        R0=.24;n=6;pal=[0xf5c61e,0xf5c61e]
        t=np.linspace(-pi/2,pi/2,33);lathe('vinyl',[(R0*max(0,cos(a)),R0*sin(a)) for a in t],0xf6c51c,64,crease=-2)
        for i in range(6):a=i*pi/3+pi/6;q=np.linspace(-1.45,1.45,40);tube('vinyl',np.stack([R0*1.0005*np.cos(q)*sin(a),R0*1.0005*np.sin(q),R0*1.0005*np.cos(q)*cos(a)],1),.0016,0xe0ad12,6,False,None)
        def face(u,v):a=(u-.5)*1.5;b=(v-.5)*1.5;return R0*1.0015*np.sin(a)*np.cos(b),R0*1.0015*np.sin(b),R0*1.0015*np.cos(a)*np.cos(b)
        x0,y0,x1,y1=uvof('smile');surf('decal:labels',face,28,28,0xffffff,to=(0,0,1),uv=lambda u,v:(x0+(x1-x0)*u,1-(y1+(y0-y1)*v)));lathe('vinyl',[(0,.0015),(.010,.0015),(.012,0)],0xe0ad12,20,(0,R0,0));cyl('vinyl',(0,-R0+.001,0),.007,.007,.005,0xe8e4d8,seg=16)
def stick():
    x,z=TO['stick'][:2]
    with at((x,0,z),(0,-1.0,0)):   # a low stool with a stick for two hands on it
        box('wood',(0,.392,0),(.52,.030,.36),BIRCH,.008,cell=.1)
        for sx in (-1,1):
            for sz in (-1,1):rail('wood',(sx*.225,0,sz*.150),(sx*.195,.378,sz*.120),(.034,.034),BIRCH,.008)
            box('wood',(sx*.212,.16,0),(.016,.028,.25),BIRCH,.003)
        box('wood',(0,.16,0),(.40,.028,.016),BIRCH,.003)
        with at((0,.407,0)):
            W,D=.44,.27;loft('abs',[[(a,y+(b/D)*-sl*D,b) for a,b in rrect(W*k,D*k,.016,5)] for y,k,sl in ((.006,.985,0),(.010,1,0),(.062,1,.055),(.068,.985,.055))],0xe9e8ec)
            for sx in (-1,1):
                for sz in (-1,1):cyl('rubber',(sx*.19,.003,sz*.11),.012,.012,.006,DARK,seg=16)
            with at((0,.0688,0),(.055,0,0)):
                label('panel',(0,.0010,0),.412,.236,'up',turn=pi/2 if False else 0,n=(1,1)) if False else box('polish',(0,.0006,0),(.420,.0022,.245),0x4a34a0,.001)
                lathe('rubber',[(0,.006),(.010,.0065),(.022,.0035),(.024,.0015)],DARK,30,(-.120,0,.01))
                for i,(bx,bz,cc) in enumerate(((.005,.030,0xf0c230),(.045,.000,0xe85aa0),(.090,-.008,0x3a9ae0),(.012,-.022+.012,0) if False else (.135,.006,0x58b868),(.010,.074,0xf4f4f6),(.052,.046,0xe0503a),(.097,.038,0x8a5ae0),(.142,.052,0xf4f4f6))):lathe('polish',[(0,.0068),(.0115,.0068),(.0125,.0055),(.0130,.0025),(.0165,.0020),(.0172,.0008)],cc,28,(bx,.0012,bz-.02))
                cyl('polish',(.18,.004,-.100),.008,.008,.006,0x2a2a30,seg=18)
    c,s=cos(-1.0),sin(-1.0);lx,lz=-.120,.01
    with node('stick/grip',(x+c*lx+s*lz,.407+.0700,z-s*lx+c*lz),-1.0):cyl('chrome',(0,.024,0),.0042,.0042,.052,0xd8dade,seg=18);lathe('rubber',[(.0050,.004),(.0125,.006),(.0125,.0085),(.0050,.010)],DARK,20);ball('polish',(0,.062,0),.0175,0xd82a4a,28)
def arcade():
    x,z=TO['blocks'][:2];W,D=.62,.60
    with at((x,0,z),(0,-pi/2,0)):   # an upright cabinet, 1.62 m
        side=[(-.30,0),(.24,0),(.24,.76),(.30,.80),(.30,.86),(.14,.93),(.045,1.38),(.10,1.43),(.10,1.60),(-.30,1.60)]
        for s in (-1,1):
            loft('polish',[[(s*(W/2-.009)+t,b,a) for a,b in side] for t in (-.009,.009)],0x5a3cb8);p=np.array([(s*(W/2-.009),b,a) for a,b in side+side[:1]]);tube('rubber',p,.0105,0xe85aa0,8,False,None,None,False)
            pts=np.array([(b,a) for a,b in side])
            printed('stream',(s*(W/2+.0012),.40,-.03),.40,.60,'+x' if s>0 else '-x',n=(2,2)) 
        I=W-.036
        box('polish',(0,.385,.225),(I,.75,.018),0x241c3a,.002,cell=.1);box('polish',(0,.80,-.29),(I,1.60,.016),0x241c3a,.002,cell=.1);box('polish',(0,1.592,-.10),(I,.016,.40),0x241c3a,.002)
        with at((0,.876,.215),(.41,0,0)):box('polish',(0,-.006,0),(I,.016,.185),0x2e2450,.002);lathe('rubber',[(0,.010),(.012,.010),(.020,.004),(.022,.002)],DARK,26,(-.13,0,.0));cyl('chrome',(-.13,.034,0),.0042,.0042,.055,0xd8dade,seg=16);ball('polish',(-.13,.070,0),.0175,0xe03050,26);[lathe('polish',[(0,.010),(.0115,.010),(.0125,.0085),(.0130,.0055),(.0165,.0050),(.0172,.002)],cc,26,(q,0,.0)) for q,cc in ((.06,0xf0c230),(.105,0x3a9ae0),(.15,0xf4f4f6))]
        # bezel round the tube, set back
        tilt=.21;hh=.42
        with at((0,1.145,.050),(-tilt,0,0)):
            o=[(-I/2,-.235),(I/2,-.235),(I/2,.235),(-I/2,.235)];g=[(a*.235,b*.205) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))];loft('polish',[[(a,b,.02) for a,b in o],[(a,b,-.045) for a,b in g]],0x15121f,(False,False));loft('abs',[[(a,b,-.045) for a,b in g],[(a*.96,b*.96,-.055) for a,b in g]],0x3a3450,(False,False))
        box('polish',(0,1.405,.070),(I,.014,.10),0x241c3a,.002)
        label('marquee',(0,1.515,.0985),I-.01,.150,'+z',n=(1,1)) if False else None
        for y in (1.436,1.594):box('chrome',(0,y,.098),(I,.010,.014),0xcfd1d6,.002)
        with at((0,.44,.2345)):box('steel',(0,0,.002),(.30,.34,.006),0x2c2c34,.004);[(box('steel',(q,.05,.0065),(.072,.105,.006),0x8a8c94,.003),box('steel',(q,.075,.0102),(.022,.0035,.002),0x111114,.0003),box('lit-red',(q,.035,.0102),(.018,.026,.003),0xffffff,.002)) for q in (-.06,.06)];cyl('steel',(0,-.09,.006),.011,.011,.006,0xb8bac0,(pi/2,0,0),20)
    with node('marquee',(x-.0995,1.515,z),-pi/2,False):sheet('glow:labels',(0,0,0),.574,.146,'+z',uvof('marquee'),n=(1,1))
def bell():
    x,z=TO['bell'][:2]
    with at((x,0,z)):   # a turned plinth, a bracket, a ship's bell
        for w,y,h,c in ((.40,.03,.06,0xf1ece2),(.34,.075,.03,0xf1ece2),(.27,.40,.62,0xf1ece2),(.33,.725,.03,0xf1ece2),(.37,.750,.022,0xf1ece2)):box('enamel',(0,y,0),(w,h,w),c,.006,cell=.12)
        with at((0,.761,0),(0,.4,0)):
            box('wood',(0,.010,0),(.26,.020,.17),WALNUT,.006);tube('brass',spline([(.085,.02,0),(.088,.15,0),(.082,.27,0),(.050,.325,0),(.0,.335,0)],9),[.0085,.008,.008,.0075,.007],0xc9983a,16);lathe('brass',[(0,0),(.028,0),(.030,.003),(.026,.008),(.012,.012)],0xc9983a,28,(.085,.020,0));ball('brass',(-.006,.335,0),.0105,0xc9983a,16)
    with node('bell/cup',(x,.761+.326,z),.4):
        torus('brass',(0,-.010,0),.0085,.0026,0xc9983a,(pi/2,0,0),20,8);lathe('brass',[(0,-.018),(.007,-.018),(.009,-.026),(.030,-.030),(.043,-.040),(.049,-.058),(.053,-.095),(.062,-.128),(.080,-.152),(.0835,-.160),(.0800,-.163),(.0745,-.158),(.057,-.130),(.048,-.095),(.044,-.060),(.036,-.044),(0,-.040)],0xd2a144,56,crease=.3)
    with node('bell/tongue',(x,.761+.326-.045,z),.4):cyl('steel',(0,-.045,0),.0022,.0022,.09,0x8a7a5a,seg=8);ball('brass',(0,-.098,0),.0135,0xb0842e,18);tube('cloth',spline([(0,-.110,0),(.001,-.16,.002),(0,-.215,0)],8),.0032,VIOLET,8);ball('cloth',(0,-.222,0),.0075,VIOLET,12)
def capsules():
    x,z=TO['egg'][:2]
    with at((x,0,z),(0,1.2,0)):   # a machine that gives an egg for a coin
        loft('enamel',[[(a*k,y,b*k) for a,b in rrect(.36,.34,.03,5)] for y,k in ((0,.94),(.006,.98),(.03,1),(.40,1),(.42,.98))],0xd84a92);loft('chrome',[[(a*k,y,b*k) for a,b in rrect(.37,.35,.035,5)] for y,k in ((.42,1),(.436,1))],0xd4d6da)
        for s in (-1,1):box('chrome',(s*.173,.66,.0),(.014,.45,.33),0xd4d6da,.004)
        loft('enamel',[[(a*k,y,b*k) for a,b in rrect(.37,.35,.035,5)] for y,k in ((.884,1),(.93,1),(.955,.90),(.958,.6))],0xd84a92)
        with at((0,.30,.171)):lathe('chrome',[(.052,0),(.056,.004),(.054,.012),(.040,.014),(0,.014)],0xd8dade,40,(0,0,0),(pi/2,0,0));box('chrome',(0,0,.026),(.086,.020,.018),0xd8dade,.007,rz=.5);box('steel',(.0,.068,.004),(.050,.014,.008),0x9a9ca4,.003);box('steel',(0,.069,.0085),(.026,.0035,.002),0x101014,.0002)
        box('polish',(0,.125,.171),(.130,.120,.012),0x241c3a,.006);box('abs',(0,.128,.177),(.108,.098,.006),0x0e0c14,.004);label('capsules',(0,.905,.1762),.24,.040,'+z',n=(1,1)) if False else None
        for sx in (-1,1):
            for sz in (-1,1):cyl('rubber',(sx*.13,.0,sz*.12),.018,.018,.012,DARK,seg=16)
        # eggs, all of them already somebody's
        pal=[0xe86ab0,0x6ab4e8,0xf0cc4a,0x9a6ae0,0x6ad0a0,0xf09a6a];pts=[]
        for _ in range(5000):
            if len(pts)>=74:break
            p=np.array([U(-.133,.133),U(.468,.79),U(-.128,.128)])
            if all(np.linalg.norm(p-q)>.054 for q in pts):pts.append(p)
        pts=sorted(pts,key=lambda p:p[1])
        for _ in range(60):   # let them settle
            for i,p in enumerate(pts):
                p[1]-=.004
                for j,q in enumerate(pts):
                    if i!=j:
                        d=p-q;l=np.linalg.norm(d)
                        if l<.0555:p+=d/max(l,1e-6)*(.0555-l)*.55;q-=d/max(l,1e-6)*(.0555-l)*.45
                p[0]=np.clip(p[0],-.137,.137);p[2]=np.clip(p[2],-.130,.130);p[1]=max(p[1],.464)
        for i,p in enumerate(pts):capsule(p,(U(0,6),U(0,6),U(0,6)),pal[i%6],False)
    with node('machine-glass',(x,0,z),1.2,False):
        for a in (0,pi):
            with at((0,0,0),(0,a,0)):box('pane',(0,.66,.160),(.332,.448,.003),0xffffff,0,cell=9)
def capsule(p,rr,c,fine=True):
    with at(p,rr):
        n=26 if fine else 14;t=np.linspace(0,pi/2,7 if fine else 5);lathe('candy',[(.0275*cos(a),.0275*sin(a)*1.05) for a in t],c,n,crease=-2);lathe('abs',[(.0275*cos(a),-.0275*sin(a)*1.05) for a in t][::-1],0xf4f2ee,n,crease=-2);torus('abs',(0,0,0),.0275,.0014,0xf4f2ee,seg=n,sub=6)
def pet_egg(i,c,c2):
    """the pet that has to be fed, five centimetres of it"""
    with node('pet%d'%i):
        def f(u,v):a=u*2*pi;b=(v-.5)*pi;y=np.sin(b);w=np.cos(b)**.92*(1-.10*y);return .0265*w*np.cos(a),.0300*y,.0105*np.sign(np.sin(a))*np.abs(np.sin(a)*w)**.85
        surf('polish',f,44,24,c);box('abs',(0,.002,.0098),(.0275,.0260,.0022),c2,.004);sheet('labels',(0,.002,.0111),.0200,.0190,'+z',uvof('pet'),n=(1,1))
        for q in (-1,0,1):lathe('polish',[(0,.0022),(.0022,.0020),(.0028,0)],0xf0c23a,16,(q*.0085,-.0172+abs(q)*.0018,.0080),(pi/2,0,0))
        torus('chrome',(0,.0325,0),.0042,.0009,0xd8dade,(pi/2,0,0),18,6);t=np.linspace(0,1,40);tube('chrome',np.stack([.004+t*.05,.034-.012*np.sin(t*3),.006*np.sin(t*9)],1),.0013,0xd8dade,6,True,None)
def floppy(i,c):
    with node('disc%d'%i):
        w=.090;t=.0033;pts=[(-.045,-.047),(.045,-.047),(.045,.042),(.040,.047),(-.045,.047)];q=[(a,b) for a,b in pts];loft('abs',[[(a*k,y,b*k) for a,b in q] for y,k in ((-t/2,.985),(-t/2+.0005,1),(t/2-.0005,1),(t/2,.985))],c)
        for s in (-1,1):box('steel',(-.004,s*(t/2+.0002),.0325),(.050,.0004,.0290),0xc4c6cc,.0001);box('rubber',(.008,s*(t/2+.0004),.0325),(.0115,.0002,.0225),0x15151a,0)
        label('floppy%d'%(i%4),(0,t/2+.0003,-.0165),.070,.055,'up',turn=pi/2 if False else -pi/2+pi,n=(2,2));cyl('steel',(0,-t/2-.0001,-.003),.0125,.0125,.0004,0xb8bac0,seg=26)
def disc(i):
    with node('cd%d'%i):
        lathe('disc',[(.0225,.0006),(.0588,.0006),(.0600,.0002),(.0600,-.0002),(.0588,-.0006),(.0225,-.0006)],0xe9eaee,72);lathe('acrylic',[(.0075,.0006),(.0225,.0006),(.0225,-.0006),(.0075,-.0006),(.0075,.0006)],0xffffff,40)
        x0,y0,x1,y1=uvof('cd')
        def f(u,v):a=u*2*pi;q=.0232+(.0585-.0232)*v;return q*np.cos(a),0*u+.0009,q*np.sin(a)
        if i%2:surf('print:labels',f,60,2,0xffffff,to=(0,1,0),uv=lambda u,v:(x0+(x1-x0)*(.5+(.0232+.0353*v)/.0585*.5*np.cos(u*2*pi)),1-(y0+(y1-y0)*(.5+(.0232+.0353*v)/.0585*.5*np.sin(u*2*pi)))))
def spindle():
    x,z=TO['discs'][:2]
    with at((x,0,z)):
        lathe('abs',[(0,0),(.066,0),(.068,.003),(.068,.010),(.064,.014),(.0085,.014),(.0072,.020),(.0072,.150),(.004,.156),(0,.157)],0x1c1c22,48)
        for i in range(38):lathe('disc',[(.0225,.0155+i*.0026),(.0600,.0155+i*.0026),(.0600,.0167+i*.0026),(.0225,.0167+i*.0026)],0xe4e6ec,48)
        lathe('candy',[(.0655,.016),(.0660,.150),(.0630,.158),(.012,.160),(.012,.166),(0,.167)],0xdfe6f4,48) if False else None
def hourglass():
    x,z=TO['glass'][:2]
    with node('glass',(x,.26,z)):
        c=0x7a4a2c
        for s in (-1,1):lathe('wood',[(0,.255*s),(.105,.255*s),(.112,.249*s),(.112,.237*s),(.104,.232*s),(.098,.222*s),(0,.222*s)],c,46)
        for i in range(3):
            a=i*2.094+.5;prof=[(.0070,-.224),(.0110,-.205),(.0080,-.180),(.0100,-.10),(.0130,-.02),(.0085,-.004),(.0150,0)];lathe('wood',prof+[(q,-y) for q,y in prof[::-1][1:]],c,16,(.088*sin(a),0,.088*cos(a)))
        g=[(.030,.222),(.060,.212),(.0705,.185),(.0720,.150),(.0640,.100),(.0400,.045),(.0140,.012),(.0055,.0)];lathe('glass',g+[(q,-y) for q,y in g[::-1][1:]],0xffffff,48,crease=-2)
def modem():
    x,z=TO['modemR'][:2]
    with at((x,0,z),(0,-.95,0)):
        lathe('wood',[(0,.400),(.185,.400),(.192,.404),(.194,.416),(.186,.424),(0,.424)],OAK,48)   # a telephone table
        for i in range(3):a=i*2.094+.4;rail('wood',(.165*sin(a),0,.165*cos(a)),(.120*sin(a),.402,.120*cos(a)),(.026,.026),OAK,.010)
        lathe('wood',[(0,.150),(.115,.150),(.118,.156),(.112,.164),(0,.164)],OAK,40)
        with at((0,.424,.0),(0,.1,0)):
            loft('abs',[[(a*k,y+.004,b*k-(1-k)*.02) for a,b in rrect(.170,.130,.014,5)] for y,k in ((0,.96),(.004,1),(.026,1),(.036,.955),(.040,.86))],0xdad4c2);box('abs',(0,.018,.0655),(.150,.017,.004),0x2a2630,.002);label('modem',(0,.0185,.0678),.146,.015,'+z',n=(1,1))
            for i in range(9):box('abs',((i-4)*.013,.0445,-.012),(.005,.002,.052),0x8f8a7c,.0006)
            for sx in (-1,1):
                for sz in (-1,1):cyl('rubber',(sx*.068,.002,sz*.050),.007,.007,.004,DARK,seg=14)
    return (x,.424+.02,z)
def bin_():
    with node('bin'):
        R0,R1,H=.112,.142,.300;col=0x4a5058;rr=lambda y:R0+(R1-R0)*y/H
        for y,w in ((.004,.0030),(H-.004,.0040)):torus('steel',(0,y-H/2,0),rr(y),w,col,seg=52,sub=8)
        for s in (-1,1):   # expanded wire, both ways round
            for i in range(30):a=i/30*2*pi;t=np.linspace(0,1,14);y=.004+t*(H-.008);b=a+s*t*1.25;q=R0+(R1-R0)*y/H;tube('steel',np.stack([q*np.cos(b),y-H/2,q*np.sin(b)],1),.00085,col,4,False,None)
        lathe('steel',[(0,.002-H/2),(R0,.002-H/2),(R0,.006-H/2),(0,.006-H/2)],col,40)
def wads():
    for i in range(7):
        with node('wad%d'%i):crumpled([.038,.034,.042,.036,.031,.040,.035][i],i+5)
def meters():
    x,z,d,l,h=LO['bar']
    with at((x,0,z)):   # a counter of light behind acrylic
        for s in (-1,1):box('alu',(0,h/2,s*(l-.012)),(d*2,h,.024),0xd8dade,.004)
        for y in (.013,h-.013):box('alu',(0,y,0),(d*2,.026,l*2-.05),0xd8dade,.004,cell=.3)
        box('abs',(d-.012,h/2,0),(.012,h-.05,l*2-.05),0x1c1a28,.001,cell=.3)
        for i in range(17):box('abs',(.01,h/2,-l+.06+i*(l*2-.12)/16),(d*1.5,h-.052,.004),0x1c1a28,.0005)
    with node('bar-glass',(x-d+.010,h/2,z),-pi/2,False):box('pane',(0,0,0),(l*2-.05,h-.052,.004),0xffffff,0,cell=9)
    x,z,_,l,_=LO['meter']
    with at((x,0,z)):
        box('alu',(0,.022,0),(.17,.044,l*2+.10),0xd8dade,.006,cell=.3)
        for i in range(24):lathe('chrome',[(.040,.044),(.044,.046),(.044,.056),(.036,.060)],0xd4d6da,24,(0,0,((i+.5)/24*2-1)*l))
    with node('tubes',(x,0,z),0,False):
        for i in range(24):lathe('tube',[(.033,.056),(.033,1.07),(.030,1.092),(.018,1.106),(0,1.110)],0xffffff,20,(0,0,((i+.5)/24*2-1)*l),crease=-2)
def spare_jacket():
    """his jacket over the back of the second chair, one shoulder lower than the other"""
    x,z,yaw=FU['chairs'][1]
    with at((x,.905,z),(0,yaw,0)):
        with at((0,0,-.232),(0,0,.035)):
            def body(u,v):   # from the hem inside, over the rail, to the hem behind
                l=v-.36;a=np.abs(l);th=np.clip(a/.055,0,1)*pi/2;g=np.maximum(0,a-.055);sg=np.where(l<0,-1.,1.);w=.205+.040*np.clip(g*3,0,1)+.006*np.sin(l*17);q=(u-.5)*2;f=(.010*np.sin(u*15+1.2)+.006*np.sin(u*29+l*6))*np.clip(g*5,0,1)
                y=.026*np.cos(th)-np.where(l<0,.62,.92)*g-.020*np.abs(q)**3-.008*np.abs(q)**8;return q*w,y,-sg*(.030*np.sin(th)+np.abs(f)+np.where(l<0,-.02,.075)*g+.006)
            surf('wool',body,60,76,0x222d58,to=(0,1,0),uv=lambda u,v:(u*.45,v*.95))
            for v0 in (0.,1.):t=np.linspace(0,1,44);tube('wool',np.stack(body(t,t*0+v0),1),.0042,0x1d274e,7,False,None)
            for u0 in (0.,1.):t=np.linspace(0,1,60);tube('wool',np.stack(body(t*0+u0,t),1),.0040,0x1d274e,7,False,None)
            t=np.linspace(.42,1,30);tube('wool',np.stack(body(t*0+.5,t),1)-[0,0,.0012],.0016,0x1a2246,5,False,None)   # the seam down the back
            col=lambda u,v:(((u-.5)*.20),.034+.022*np.sin(v*pi)-.045*v*(1-.6*v)-.05*np.abs(u-.5)**2*4,-.012-.046*v-.010*np.sin(v*pi));surf('wool',col,24,8,0x2a3666,to=(0,1,-1));surf('wool',lambda u,v:tuple(q-(.003 if i==1 else 0) for i,q in enumerate(col(u,v))),24,8,0x2a3666,flip=True)
            for s_ in (-1,1):   # sleeves: empty, so they fold flat
                p=spline([(s_*.200,.004,-.010),(s_*.236,-.060,-.034),(s_*.247,-.20,-.052),(s_*.240,-.36,-.050),(s_*.250,-.52,-.066),(s_*.246,-.585,-.070)],9);n=len(p);rings=[]
                for i,c in enumerate(p):
                    k=i/(n-1);w=.078-.020*k+.0025*sin(i*.6);d=.024-.004*k+.0025*sin(i*.8+s_);rings.append([(c[0]+d*cos(q)*(1+.18*sin(q*5+i*.4)),c[1]+.006*sin(q*3+i),c[2]+w*sin(q)) for q in np.linspace(0,2*pi,25)[:-1]])
                loft('wool',rings,0x222d58,(False,False));loft('satin',[[tuple(np.array(c)*[1,1,1]) for c in rings[-1]],[tuple(np.array(rings[-1]).mean(0)+(np.array(c)-np.array(rings[-1]).mean(0))*.85+[0,.05,0]) for c in rings[-1]]],0x5b4a78,(False,True))
                for j in range(3):lathe('brass',[(0,.0035),(.0058,.0030),(.0066,0)],0xc8a04a,16,(s_*.268,-.500-j*.020,-.115),(0,0,-s_*pi/2))
def growing():
    with node('violet1',ao=False):violet_flower((0,0,0),1,(0,0,0),0x7d58d6,nu=4,nv=2)
    with node('ivy1',ao=False):
        # five points, a pale vein to each
        a=np.linspace(-pi,pi,27);pt=[(0,1.0,.46),(1.0,.80,.42),(-1.0,.80,.42),(1.95,.60,.46),(-1.95,.60,.46)];R=.50+0*a
        for c,l,w in pt:R=np.maximum(R,l*np.exp(-((a-c)/w)**2)*(1-.15*np.abs((a-c)/w)))
        R*=np.clip(1-np.exp(-((np.abs(a)-pi)/.25)**2)*.65,0,1);P=[];C=[];U_=[]
        for k in (0,1.):
            v=np.max([np.exp(-((a-c)/.055/(.25+k))**2)*(1-k*.8) for c,_,_ in pt],0);P.append(np.stack([R*k*np.sin(a),R*k*np.cos(a),.12*k*np.cos(a*5)*k-.10*k*k],1));C.append(lin(0xffffff)*(.80+.10*k)*(1-v[:,None])+lin(0xf4ffe0)*1.35*v[:,None]);U_.append(P[-1][:,:2])
        P,C,U_=map(np.concatenate,(P,C,U_));F=gridf(1,26);N,_=normals(P,F);N=N*np.sign((N[:,2:]).sum());emit('leaf',P,N,U_,F,C)
    for i in range(3):
        with node('chunk%d'%i,ao=False):
            q=np.random.default_rng(40+i);n=8;u,v=np.meshgrid(np.linspace(0,1,2*n+1),np.linspace(0,1,n+1),indexing='ij');u=u.ravel();v=v.ravel();D=np.stack([np.sin(v*pi)*np.cos(u*2*pi),np.cos(v*pi),np.sin(v*pi)*np.sin(u*2*pi)],1);h=np.full(len(D),1.05)
            for _ in range(11):m=q.normal(size=3);m/=np.linalg.norm(m);h=np.minimum(h,np.where(D@m>.08,q.uniform(.55,.9)/np.maximum(D@m,.08),9))
            f1,f2=q.normal(size=(2,3))*4;h=h*(1+.045*np.sin(D@f1*2.3)+.035*np.sin(D@f2*4.1)+.02*np.sin(D@f1*9+D@f2*7));P=D*h[:,None];F=gridf(2*n,n);N,_=normals(P,F);N*=np.sign((N*P).sum(1))[:,None];face=np.clip(np.abs(N).max(1),0,1);emit('plaster',P,N,P[:,[0,1]]+P[:,[2,2]]*.6,F,lin(0xd8cfbf)*(.80+.25*(h/h.max()))[:,None])
def balcony_():
    B=PL['BALCONY'];X0,z0,z1=B['x'],B['z0'],B['z1'];mid=(z0+z1)/2;L=z1-z0;W0=-HW-.2;iron=0xeeebe2
    with node('balcony',ao=True):
        i=0;x=W0+.03
        while x>X0:box('wood',(x,-.040,mid),(.130,.040,L),[0x9a7a56,0x8b6c4a,0xa38460,0x7f6243][i*7%4],.005,cell=.5);x-=.142;i+=1
        box('enamel',(X0,-.10,mid),(.10,.18,L+.1),iron,.008,cell=.6)
        def fence(a,b):
            a,b=np.array(a,float),np.array(b,float);l=np.linalg.norm(b-a);d=(b-a)/l;ry=atan2(d[0],d[2]);c=(a+b)/2
            box('wood',(c[0],1.0,c[2]),(.070,.030,l+.05),0xa07a50,.010,ry=ry,cell=.5);box('enamel',(c[0],.962,c[2]),(.030,.030,l),iron,.005,ry=ry,cell=.6);box('enamel',(c[0],.150,c[2]),(.030,.030,l),iron,.005,ry=ry,cell=.6);n=6   # rails lie flat: upright bars go past a walker 7.5 times a second, which is a flicker
            for k in range(n):y=.262+k*.112;q0,q1=a+d*.01,b-d*.01;tube('enamel',[(q0[0],y,q0[2]),(q1[0],y,q1[2])],.0075,iron,10,False,None)
            for k in range(0,int(l/1.5)+1):q=a+d*min(l,k*1.5);box('enamel',(q[0],.50,q[2]),(.044,1.0,.044),iron,.007)
        fence((X0+.04,0,z0+.02),(X0+.04,0,z1-.02));fence((X0+.04,0,z0+.03),(W0,0,z0+.03));fence((X0+.04,0,z1-.03),(W0,0,z1-.03))
        tx,tz=-4.05,-11.5   # a table for two, still warm
        lathe('wood',[(0,.700),(.290,.700),(.305,.706),(.310,.716),(.304,.727),(0,.727)],0xa9774a,56,(tx,0,tz));lathe('enamel',[(0,0),(.17,0),(.175,.006),(.165,.016),(.045,.030),(.022,.060),(.018,.12),(.018,.60),(.030,.66),(.10,.690),(0,.698)],iron,36,(tx,0,tz))
        for s in (-1,1):
            z=tz+s*.62
            for a in (-1,1):
                tube('enamel',spline([(tx+a*.17,.002,z+s*.19),(tx+a*.165,.42,z-s*.12),(tx+a*.165,.445,z-s*.16)],8),.009,iron,10);tube('enamel',spline([(tx+a*.17,.002,z-s*.17),(tx+a*.165,.42,z+s*.13),(tx+a*.160,.66,z+s*.185),(tx+a*.150,.86,z+s*.215)],8),.009,iron,10)
            for i in range(6):box('wood',(tx,.452,z-.150+i*.060),(.36,.016,.050),0xb08050,.004)
            for i in range(3):box('wood',(tx,.62+i*.085,z+s*(.180+i*.016)),(.32,.050,.014),0xb08050,.004,rx=s*.16)
        def scarf(u,v):   # hers, left over the back of her chair
            l=v-.42;a=np.abs(l);th=np.clip(a/.05,0,1)*pi/2;g=np.maximum(0,a-.05);sg=np.where(l<0,-1.,1.);q=(u-.5)*2;f=.010*np.sin(u*14+l*4)+.006*np.sin(u*25);return tx+.02+q*(.095+.025*g),.868+.022*np.cos(th)-g*.98,tz+.62+.215+sg*(.026*np.sin(th)+np.abs(f)+.01)-(.08*g)
        surf('wool',scarf,30,54,0x8d84c8,to=(0,1,0),uv=lambda u,v:(u*.22,v*1.0))
        for k in range(16):
            for e in (0.,1.):p=np.array(scarf(np.array([k/15]),np.array([e])))[:,0];tube('wool',[p,p-[U(-.006,.006),.045,U(-.006,.006)]],.0022,0x8d84c8,5)
        for a,b in ((.12,.13),(-.10,-.14)):
            with at((tx+a,.727,tz+b),(0,a*9,0)):lathe('ceramic',[(0,.003),(.030,.003),(.032,0),(.036,.001),(.062,.009),(.071,.0135),(.0715,.0150),(.060,.0115),(.030,.0055),(0,.0055)],0xf6f3ec,40);lathe('ceramic',[(0,.007),(.022,.007),(.024,.009),(.038,.030),(.0415,.060),(.0410,.062),(.0395,.060),(.0360,.032),(.021,.012),(0,.012)],0xf6f3ec,40);cyl('water',(0,.052,0),.0385,.0385,.0006,0x2c160c,seg=28);tube('ceramic',spline([(.040,.050,0),(.058,.052,0),(.060,.032,0),(.036,.024,0)],7),.0035,0xf6f3ec,10);loft('chrome',[[(t*.115-.045,.0165+a_*.0008,.050+b_*w) for b_,a_ in ((1,1),(-1,1),(-1,-1),(1,-1))] for t,w in ((0,.003),(.65,.0022),(.78,.008),(.95,.0085),(1,.003))],0xd8dade)
        with at((tx,.727,tz)):
            lathe('glass',[(0,.004),(.026,.004),(.030,.085),(.0308,.087),(.0315,.085),(.0275,.001),(0,0)],0xffffff,30)
            for i in range(9):a=i*2.4;q=.012+.022*sqrt(i/9);e=(q*1.5*cos(a),.125+.012*(i%3),q*1.5*sin(a));tube('leaf',spline([(0,.01,0),(q*.6*cos(a),.07,q*.6*sin(a)),e],5),.001,0x6a9a4a,5);violet_flower(e,.019,(-.5,U(0,6),0))
        for x_,z_,k in ((-4.45,-12.75,1),(-4.4,-13.15,.8),(-4.5,-10.35,.9),(-3.15,-14.15,1.1),(-4.4,-8.6,1.2)):
            with at((x_,0,z_),(0,0,0),k):lathe('earth',[(0,0),(.090,0),(.096,.004),(.122,.160),(.136,.160),(.140,.165),(.140,.205),(.135,.210),(.120,.207),(.116,.185),(0,.185)],0xb5684a,44);lathe('soil',[(0,.190),(.08,.194),(.117,.187)],0x3a2a1c,24)
        cx,cz=-3.75,-9.05   # an old machine, emptied, makes a good flower pot
        with at((cx,0,cz)):
            box('wood',(0,.300,0),(.52,.030,.50),0x8a6a48,.005)
            for a in (-1,1):
                for b in (-1,1):box('wood',(a*.22,.143,b*.20),(.040,.286,.040),0x8a6a48,.005)
            o=rrect(.40,.44,.05,5);loft('abs',[[(a*k,y,b*k) for a,b in o] for y,k in ((.316,.96),(.322,1),(.66,1),(.672,.98),(.672,.88),(.60,.86))],0xd6cdb8,(True,False));box('soil',(0,.600,0),(.34,.02,.38),0x3a2a1c,.002)
            for i in range(10):box('abs',(.201,.36+i*.018,0),(.004,.007,.26),0x6b6555,.001)
            for i in range(20):a=i*2.4;q=.15*sqrt((i+.5)/20);e=(q*1.15*cos(a),.72+U(0,.07),q*1.2*sin(a));tube('leaf',spline([(q*cos(a),.605,q*sin(a)),(q*1.05*cos(a),.67,q*1.05*sin(a)),e],5),.0014,0x6a9a4a,5);violet_flower(e,.024,(-.5,U(0,6),0));leaf((q*cos(a),.61,q*sin(a)),.08,(-.7,a,0))
        with at((-4.3,0,-13.6)):   # watering can, zinc
            lathe('steel',[(0,.004),(.096,.004),(.100,0),(.102,.004),(.090,.165),(.092,.172),(.088,.174),(.086,.168),(.096,.01),(0,.01)],0xa9b4b2,44);tube('steel',spline([(.0,.040,.092),(0,.10,.16),(0,.20,.235),(0,.235,.262)],7),[.017,.013,.010,.009],0xa9b4b2,14);lathe('steel',[(0,.012),(.030,.008),(.010,-.020)],0xa9b4b2,22,(0,.243,.270),(.85,0,0));tube('steel',spline([(0,.165,.080),(0,.245,.050),(0,.262,-.030),(0,.20,-.115),(0,.075,-.118),(0,.040,-.098)],8),.0055,0xa9b4b2,10)
        for zz in (z0+.1,z1-.1):tube('enamel',[(-4.56,0,zz),(-4.56,2.2,zz)],.016,iron,14)
        tube('cloth',[(-4.56,2.14,z0+.1),(-4.56,2.14,z1-.1)],.003,0xdcd8cc,6,False,.5)
# One light over everything: what belongs to the net is blue, what belongs to her room leans that way.
# Wood, leaves, clay and brass stay what they are.
COOL=[0.];LEAVE={'wood','leaf','petal','cork','earth','soil','plaster','brass','water','ceramic','pages','labels'};RAMP=np.array([[0,.004,.007,.034],[.05,.012,.035,.26],[.16,.035,.12,.72],[.42,.20,.45,.98],[1,.86,.94,1.]])
def cool(C):
    C=np.asarray(C,float);l=C@[.3,.55,.15];hi=C.max(-1);sat=1-C.min(-1)/np.maximum(hi,1e-5);w=(np.clip((sat-.10)/.25,0,1)*COOL[0])[...,None];T=np.stack([np.interp(l,RAMP[:,0],RAMP[:,i]) for i in (1,2,3)],-1);return C*(1-w)+T*w
_emit=K.emit
def emit(mat,P,N,U_,F,col,*a,**k):
    if COOL[0] and mat.split(':')[0] not in LEAVE:col=cool(col if isinstance(col,np.ndarray) and col.ndim==2 else np.tile(lin(col),(len(P),1)))
    return _emit(mat,P,N,U_,F,col,*a,**k)
K.emit=emit
NET={'at_sign','mailbox','works','done','papers','ball_smile','stick','arcade','bell','capsules','spindle','modem','bin_','meters'}
ONLY=[a for a in A if not a.isdigit() and a not in('look','bake')]
for f in (skirting,bed,night,rug,air_chair,desk,dresser,corkboard,shelf,dried,dining,mirror_,fairy,at_sign,mailbox,friend,works,done,papers,ball_smile,stick,arcade,bell,capsules,spindle,hourglass,modem,bin_,wads,meters,spare_jacket,growing,balcony_):
    if ONLY and f.__name__ not in ONLY:continue
    COOL[0]=.95 if f.__name__ in NET else 0 if f.__name__ in('growing','balcony_','dining','stand_pole','friend','mirror_') else .72
    f();say(f.__name__)
COOL[0]=.72
for i,(x,z,yaw) in enumerate(FU['chairs']):chair_at(x,z,yaw,i==0)
for w in PL['WINDOWS']:window(*w)
COOL[0]=0
with node('stand',(TO['stand'][0],0,TO['stand'][1]),-.46):stand_pole()
with at((FU['last'][0],0,FU['last'][1]),(0,-.5,0)):stand_pole()
COOL[0]=.95
with node('cone'):cone()
for i,n in enumerate(BOXES):software(n,i)
for i,c in enumerate((0x2b57c4,0xe06aa8,0x2a2a32,0xe8b83a,0x7a4fc8,0x3aa0b8)):floppy(i,c)
for i in range(4):disc(i)
for i,c in enumerate((0xe86ab0,0x6ab4e8,0xf0cc4a)):
    with node('capsule%d'%i):capsule((0,0,0),(0,0,0),c)
with node('envelope'):sheet('labels',(0,0,.0006),.220,.146,'+z',uvof('envelope'),n=(4,3));sheet('labels',(0,0,-.0006),.220,.146,'-z',uvof('letter'),n=(4,3))
def zones(parts,cuts=(4.3,.2,-7.9)):
    out=[{} for _ in range(len(cuts)+1)]
    for k,b in parts.items():
        P,N,U_,C,F=(np.concatenate(b[q]) for q in 'PNUCF');z=P[F][:,:,2].mean(1);w=sum((z<c).astype(int) for c in cuts)
        for i in range(len(out)):
            f=F[w==i]
            if len(f):u,inv=np.unique(f,return_inverse=True);out[i][k]=dict(P=[P[u]],N=[N[u]],U=[U_[u]],C=[C[u]],F=[inv.reshape(-1,3)])
    return out
for i,q in enumerate(zones(K.parts)):NODES.insert(i,('static%d'%i,(0,0,0),0,True,q))
# ---- into Blender -------------------------------------------------------------------------
mats={};objs=[]
def material(n):
    if n not in mats:m=bpy.data.materials.new(n);m.use_nodes=True;mats[n]=m
    return mats[n]
def mesh(name,parts):
    P,N,U_,C,F,M,ms=[],[],[],[],[],[],[];n=0
    for j,(k,b) in enumerate(sorted(parts.items())):
        p=np.concatenate(b['P']);f=np.concatenate(b['F']);P.append(p);N.append(np.concatenate(b['N']));U_.append(np.concatenate(b['U']));C.append(np.concatenate(b['C']));F.append(f+n);M.append(np.full(len(f),j));n+=len(p);ms.append(material(k[1]))
    P,N,U_,C,F,M=map(np.concatenate,(P,N,U_,C,F,M));a=np.linalg.norm(np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]),axis=1);ok=a>1e-13;F=F[ok];M=M[ok]
    m=bpy.data.meshes.new(name);m.vertices.add(len(P));m.vertices.foreach_set('co',B2(P).ravel());m.loops.add(F.size);m.loops.foreach_set('vertex_index',F.ravel());m.polygons.add(len(F));m.polygons.foreach_set('loop_start',np.arange(0,F.size,3));m.polygons.foreach_set('material_index',M)
    for x in ms:m.materials.append(x)
    m.update();i=F.ravel();m.uv_layers.new(name='metric').data.foreach_set('uv',U_[i].ravel());c=m.color_attributes.new('Color','FLOAT_COLOR','POINT');c.data.foreach_set('color',np.concatenate([C,np.ones((len(C),1))],1).ravel())
    N=np.nan_to_num(N);bad=np.linalg.norm(N,axis=1)<.5;N[bad]=[0,1,0];m.normals_split_custom_set_from_vertices(B2(N).tolist());m.validate(clean_customdata=False)
    o=bpy.data.objects.new(name,m);S.collection.objects.link(o);return o,len(F)
total=0;PLACED={}
for name,p,yaw,ao,parts in NODES:
    o,n=mesh(name,parts);o.location=(p[0],-p[2],p[1]);o.rotation_euler=(0,0,yaw);o['ao']=int(ao);objs.append(o);total+=n;PLACED[name]=[*p,yaw]
say(len(objs),'things',total,'triangles',{o.name:len(o.data.polygons) for o in sorted(objs,key=lambda o:-len(o.data.polygons))[:14]})
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'.work/things/things.blend'))
# ---- things that grew rather than were made: modelled elsewhere, cut down here --------------
SOFT={'uniform':(16000,1024),'rabbit':(9000,512),'suitcase':(11000,1024)}
BEADS=[]
def soft(name):
    tri,px=SOFT[name];before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(ROOT/f'.work/things/tripo/{name}.glb'));new=[o for o in set(bpy.data.objects)-before];ms=[o for o in new if o.type=='MESH']
    bpy.ops.object.select_all(action='DESELECT');[o.select_set(True) for o in ms];bpy.context.view_layer.objects.active=ms[0]
    if len(ms)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM');bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    # the picture's seams cut the surface into scraps: sew them up, or thinning tears it open
    if name=='rabbit':
     import bmesh as bm_;b_=bm_.new();b_.from_mesh(o.data);bm_.ops.remove_doubles(b_,verts=b_.verts,dist=max(o.dimensions)*2e-5);b_.to_mesh(o.data);b_.free();o.data.update()
    if name=='rabbit':
        im=next(nd.image for nd in o.data.materials[0].node_tree.nodes if nd.type=='TEX_IMAGE' and nd.image and any(l.to_socket.name=='Base Color' for l in o.data.materials[0].node_tree.links if l.from_node==nd));W_,H_=im.size;px_=np.zeros(W_*H_*4,np.float32);im.pixels.foreach_get(px_);px_=px_.reshape(H_,W_,4)
        me=o.data;uv_=np.zeros(len(me.loops)*2);me.uv_layers.active.data.foreach_get('uv',uv_);uv_=uv_.reshape(-1,2);vi=np.zeros(len(me.loops),int);me.loops.foreach_get('vertex_index',vi);co=np.zeros(len(me.vertices)*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)
        lum=px_[np.clip((uv_[:,1]*H_).astype(int),0,H_-1),np.clip((uv_[:,0]*W_).astype(int),0,W_-1),:3].mean(1);P_=co[np.unique(vi[lum<.22])];BEADS.clear()
        while len(P_):
            near=np.linalg.norm(P_-P_[0],axis=1)<.06;q_=P_[near];P_=P_[~near];say('dark spot',len(q_),q_.mean(0).round(3),(q_.max(0)-q_.min(0)).round(3));BEADS.append((len(q_),q_.mean(0),(q_.max(0)-q_.min(0)).max()))
    high=o.copy();high.data=o.data.copy();high.name='high';S.collection.objects.link(high)
    n=sum(len(p.vertices)-2 for p in o.data.polygons);d=o.modifiers.new('d','DECIMATE');d.ratio=min(1,tri/n);d.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.mesh.customdata_custom_splitnormals_clear();bpy.ops.object.shade_smooth()
    out=ROOT/'public/webcore/soft';out.mkdir(parents=True,exist_ok=True);m=o.data.materials[0];pick={}
    for nd in m.node_tree.nodes:
        if nd.type!='TEX_IMAGE' or not nd.image:continue
        to=[l.to_node for l in m.node_tree.links if l.from_node==nd];k='normal' if any(t.type=='NORMAL_MAP' for t in to) else 'rm' if any(t.type in('SEPARATE_COLOR','SEPRGB') for t in to) else 'color';pick[k]=nd.image
    # the folds that went with the triangles come back as a picture of themselves
    keep=ROOT/f'.work/things/{name}_normal.png';sig=ROOT/f'.work/things/{name}_normal.for'
    if not(keep.exists() and sig.exists() and sig.read_text()==f'{tri} {px} '+('sewn' if name=='rabbit' else 'b')):
        cycles(4);bpy.data.images.remove(pick.pop('normal')) if 'normal' in pick else None;im=bpy.data.images.new('n',px,px);im.colorspace_settings.name='Non-Color';m2=bpy.data.materials.new('b');m2.use_nodes=True;nd=m2.node_tree.nodes.new('ShaderNodeTexImage');nd.image=im;m2.node_tree.nodes.active=nd;o.data.materials.clear();o.data.materials.append(m2)
        for pl in o.data.polygons:pl.use_smooth=True
        size=max(high.dimensions);bpy.ops.object.select_all(action='DESELECT');high.select_set(True);o.select_set(True);bpy.context.view_layer.objects.active=o;S.render.bake.target='IMAGE_TEXTURES';bpy.ops.object.bake(type='NORMAL',use_selected_to_active=True,cage_extrusion=.006*size,max_ray_distance=.02*size,margin=8);im.filepath_raw=str(keep);im.file_format='PNG';im.save();sig.write_text(f'{tri} {px} '+('sewn' if name=='rabbit' else 'b'))
    pick.pop('normal',None);bpy.data.objects.remove(high)
    for k,im in pick.items():
        im=im.copy();im.scale(px,px);q=ROOT/f'.work/things/{name}_{k}.png';im.filepath_raw=str(q);im.file_format='PNG';im.save()
    for x in new:
        if x!=o and x.name in bpy.data.objects:bpy.data.objects.remove(x)
    o.name=name;o.data.materials.clear();o.data.materials.append(material('soft:'+name));o['ao']=0
    v=np.zeros(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',v);v=v.reshape(-1,3);say(name,n,'->',len(o.data.polygons),'maps',sorted(pick),'size',(v.max(0)-v.min(0)).round(3));return o
def place(o,height,p,yaw,origin='bottom'):
    """scale to a real height, then put its origin where it is held"""
    v=np.zeros(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',v);v=v.reshape(-1,3);lo,hi=v.min(0),v.max(0);k=height/(hi[2]-lo[2]);c=np.array([(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2] if origin=='bottom' else hi[2]]);v=(v-c)*k;o.data.vertices.foreach_set('co',v.ravel())
    if o.name=='rabbit':two=sorted(BEADS,key=lambda b:abs(b[1][2]-.78))[:2];o['eyes']=[float(w) for b in two for p_ in [(b[1]-c)*k] for w in (p_[0],p_[2],-p_[1])]
    o.data.update();o.location=(p[0],-p[2],p[1]);o.rotation_mode='XYZ';o.rotation_euler=(0,0,yaw);objs.append(o);PLACED[o.name]=[*p,yaw]
if not ONLY:
    bx,bz,hx,hz,_=FU['bed'];t=TO['stand']
    place(soft('uniform'),.92,(t[0],1.60,t[1]),-.46-pi/2,'top');place(soft('rabbit'),.27,(bx-.30,.50,bz-hz+.30),-.93);c=FU['case'];place(soft('suitcase'),.46,(c[0]-.02,0,c[1]),-.2)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'.work/things/things.blend'))
# ---- how much sky each point sees, kept in the colour; then out ------------------------------
if 'bake' in A:
    spp=next((int(a) for a in A if a.isdigit()),64);cycles(spp);w=bpy.data.worlds.new('w');S.world=w;w.light_settings.distance=.55
    ghosts=[]
    for c,s in (((0,-.05,-3),(12,.1,30)),((-HW-.05,1.8,-3),(.1,3.6,30)),((HW+.05,1.8,-3),(.1,3.6,30))):p,f=solid_box(c,s,1);ghosts.append(bmesh_of('ghost',p,f))
    aside=[]
    for i,o in enumerate(objs):
        if o['ao'] and tuple(round(v,4) for v in o.location)==(0,0,0) and not o.name.startswith(('static','balcony')):aside.append(o);o.location=(60+i*2,0,3)
        if any(m.name in('glass','flask','pane','candy','acrylic','amber','tube','water') for m in o.data.materials) and len(o.data.materials)==1:o.hide_render=True
    S.render.bake.target='VERTEX_COLORS'
    for o in objs:
        if not o['ao'] or o.hide_render:continue
        a=o.data.color_attributes.new('ao','FLOAT_COLOR','POINT');o.data.color_attributes.active_color_name='ao';bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='AO',target='VERTEX_COLORS')
        n=len(o.data.vertices);v=np.zeros(n*4,np.float32);o.data.color_attributes['ao'].data.foreach_get('color',v);v=np.clip(v.reshape(-1,4)[:,0],0,1);k=.22+.78*v**.85;soft_=np.zeros(n,bool);mi=np.zeros(len(o.data.polygons),int);o.data.polygons.foreach_get('material_index',mi);li=np.zeros(len(o.data.loops),int);o.data.loops.foreach_get('vertex_index',li);is_=np.array([m.name in('cloth','wool','paper','petal','leaf') for m in o.data.materials]);soft_[li[np.repeat(is_[mi],3)]]=True;k=np.where(soft_,.55+.45*v**.7,k)
        c=np.zeros(n*4,np.float32);q=o.data.color_attributes['Color'].data;q.foreach_get('color',c);c=c.reshape(-1,4);c[:,:3]*=k[:,None];q.foreach_set('color',c.ravel());o.data.color_attributes.remove(o.data.color_attributes['ao']);o.data.color_attributes.active_color_name='Color';o.data.color_attributes.render_color_index=0
    for o in aside:o.location=(0,0,0)
    for g in ghosts:bpy.data.objects.remove(g)
    say('occlusion')
    out=ROOT/'public/webcore';bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.hide_render=False;o.select_set(True)
    for m in mats.values():
        t=m.node_tree;t.nodes.clear();a=t.nodes.new('ShaderNodeOutputMaterial');b=t.nodes.new('ShaderNodeBsdfPrincipled');t.links.new(b.outputs[0],a.inputs[0])
    bpy.ops.export_scene.gltf(filepath=str(out/'things.glb'),export_format='GLB',export_extras=True,use_selection=True,export_yup=True,export_apply=False,export_animations=False,export_skins=False,export_materials='EXPORT',export_vertex_color='NAME',export_vertex_color_name='Color',export_all_vertex_colors=False,export_attributes=False,export_normals=True,export_texcoords=True,
        export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,export_draco_position_quantization=16,export_draco_normal_quantization=10,export_draco_texcoord_quantization=14,export_draco_color_quantization=8)
    say('written',(out/'things.glb').stat().st_size//1024,'KB')
