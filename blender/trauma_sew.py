"""blender -b -P blender/trauma_sew.py [-- name ...]
The soft things of room 06, sewn from flat panels and left to hang, sag and settle under Blender's cloth solver, and
the crushed paper. Slow and not quite the same twice, so what comes out is kept: blender/trauma_soft/sewn.npz.
Axes as in trauma_kit: x right, y up, z towards whoever looks at the front. Metres."""
import bpy,sys,math,time,numpy as np
from math import sin,cos,pi
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import trauma_paper as paper
OUT=Path(__file__).resolve().parent/'trauma_soft/sewn.npz';BIG=10   # the solver likes things to be large
B=lambda P:np.stack([P[:,0],-P[:,2],P[:,1]],1)*BIG
G=lambda P:np.stack([P[:,0],P[:,2],-P[:,1]],1)/BIG
def cube(n,place):
    """six panels of quads, sewn along the edges. place(face,a,b) -> xyz for a,b in -1..1. -> P, quads, panel of each quad, uv of each corner"""
    P=[];Q=[];S=[];W=[];ids={};GR={}
    for face,(na,nb) in {'front':(n[0],n[1]),'back':(n[0],n[1]),'left':(n[2],n[1]),'right':(n[2],n[1]),'top':(n[0],n[2]),'bottom':(n[0],n[2])}.items():
        a,b=np.meshgrid(np.linspace(-1,1,na+1),np.linspace(-1,1,nb+1),indexing='ij');c={'front':(a,b,1+0*a),'back':(a,b,-1+0*a),'left':(-1+0*a,b,a),'right':(1+0*a,b,a),'top':(a,1+0*a,b),'bottom':(a,-1+0*a,b)}[face]
        c=np.stack([q.ravel() for q in c],1);k=[]
        for q in c:
            t=tuple(np.round(q,6)+0.)
            if t not in ids:ids[t]=len(P);P.append(q)
            k.append(ids[t])
        k=np.array(k).reshape(na+1,nb+1);GR['g_'+face]=k;q=np.stack([k[:-1,:-1],k[1:,:-1],k[1:,1:],k[:-1,1:]],-1).reshape(-1,4)
        if face in('back','right','bottom'):q=q[:,::-1]
        Q.append(q);S+=[face]*len(q)
    P=np.array(P);R=place(P);Q=np.concatenate(Q);S=np.array(S);ax={'front':(0,1),'back':(0,1),'left':(2,1),'right':(2,1),'top':(0,2),'bottom':(0,2)}
    W=np.stack([R[Q][:,:,ax[s]] if 0 else R[q][:,ax[s]] for q,s in zip(Q,S)]);T=R[Q];N=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);out=((T.mean(1)-R.mean(0))*N).sum(1)<0
    for s in np.unique(S):
        m=S==s
        if out[m].mean()>.5:Q[m]=Q[m][:,::-1];W[m]=W[m][:,::-1]
    return R,Q,S,W,GR,P
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.fps=24;return s
def body(name,P,F):
    m=bpy.data.meshes.new(name);m.from_pydata(B(P).tolist(),[],[list(map(int,f)) for f in F]);m.update();o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o);return o
def wall(P,F,name='wall',dist=.02,friction=6):
    """something the cloth cannot go through"""
    o=body(name,P,F);bpy.context.view_layer.objects.active=o;q=o.modifiers.new('c','COLLISION');o.collision.thickness_outer=dist;o.collision.thickness_inner=.03;o.collision.cloth_friction=friction;return o
def settle(P,F,frames=70,pin=None,pressure=None,stiff=15,bend=.6,mass=.3,shrink=0.,self_=True,air=1.,gravity=1.,volume=None,move=None,quality=10,plastic=False):
    s=bpy.context.scene;s.gravity=(0,0,-9.81*gravity);o=body('cloth',P,F);bpy.context.view_layer.objects.active=o;c=o.modifiers.new('cloth','CLOTH');q=c.settings;q.quality=quality;q.mass=mass;q.tension_stiffness=q.compression_stiffness=stiff;q.shear_stiffness=stiff*.4;q.bending_stiffness=bend;q.bending_damping=.5;q.tension_damping=q.compression_damping=5;q.shear_damping=5;q.air_damping=air;q.shrink_min=shrink
    if pin is not None:
        g=o.vertex_groups.new(name='pin')
        for i,w in enumerate(pin):
            if w>0:g.add([i],float(w),'REPLACE')
        q.vertex_group_mass='pin';q.pin_stiffness=8
    if pressure is not None:q.use_pressure=True;q.uniform_pressure_force=pressure
    k=c.collision_settings;k.use_collision=True;k.distance_min=.02;k.use_self_collision=self_;k.self_distance_min=.02;k.collision_quality=4;c.point_cache.frame_start=1;c.point_cache.frame_end=frames;s.frame_start=1;s.frame_end=frames
    for f in range(1,frames+1):
        if move:move(f,o)
        s.frame_set(f)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=e.to_mesh();v=np.zeros(len(m.vertices)*3);m.vertices.foreach_get('co',v);return G(v.reshape(-1,3))
def relax(P,Q,n=1,k=.5):
    """take the solver's jitter out, not its folds"""
    e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]);e=np.unique(np.sort(e,1),axis=0);i=np.concatenate([e[:,0],e[:,1]]);j=np.concatenate([e[:,1],e[:,0]]);d=np.bincount(i,minlength=len(P))
    for _ in range(n):P=P*(1-k)+k*np.stack([np.bincount(i,P[j,a],len(P)) for a in range(3)],1)/d[:,None]
    return P
def rounded(x,y,w,h,rt,rb):
    """square -> rounded rectangle, a radius for the top corners and one for the bottom"""
    X=x*w/2;Y=y*h/2;r=np.where(y>0,rt,rb);cx=np.maximum(np.abs(X)-(w/2-r),0);cy=np.maximum(np.abs(Y)-(h/2-r),0);l=np.maximum(np.hypot(cx,cy),1e-9);m=np.maximum(cx,cy);k=np.where((cx>0)&(cy>0),m/l,1);return np.sign(X)*(np.abs(X)-cx+cx*k),np.sign(Y)*(np.abs(Y)-cy+cy*k)
DONE={}
def keep(name,**k):DONE.update({name+'.'+a:(v.astype(np.float32) if v.dtype.kind=='f' else v) for a,v in k.items()})

def paper_balls():
    n=0;s=0
    while n<10:
        s+=1;P,U,F=paper.fold(s);e=P.max(0)-P.min(0)
        if not 900<len(F)<2300 or e.min()/e.max()<.80:continue
        T,N,U=paper.ball(s)
        if len(T)>980:continue
        keep(f'ball{n}',T=T,N=N,U=U);print('## ball',n,s,len(T),e.round(3),flush=True);n+=1
    # the one that was smoothed out again: the same creases, hardly any height left in them
    P,U,F=paper.fold(7,w=.148,h=.21,steps=9);h=P@np.array([.35,.9,.25]);A=np.stack([U[:,0],U[:,1],1+0*h],1);h=h-A@np.linalg.lstsq(A,h,rcond=None)[0];keep('sheet',P=np.stack([U[:,0]*.985,h*.20,U[:,1]*.985],1),U=U,F=F);print('## sheet',len(F),h.min()*.2,h.max()*.2,flush=True)

def slab(x0,x1,y0,y1,z0,z1):return cube((2,2,2),lambda c:np.stack([(x0+x1)/2+c[:,0]*(x1-x0)/2,(y0+y1)/2+c[:,1]*(y1-y0)/2,(z0+z1)/2+c[:,2]*(z1-z0)/2],1))[:2]
def block(w,h,d,at,r=.012,n=(10,10,5)):return cube(n,lambda c:np.stack([rounded(c[:,0],c[:,1],w,h,r,r)[0]+at[0],rounded(c[:,0],c[:,1],w,h,r,r)[1]+at[1],c[:,2]*d/2*np.where((np.abs(c[:,0])>.99)|(np.abs(c[:,1])>.99),.8,1)+at[2]],1))[:2]
def report(n,P,Q):print('##',n,len(P),P.min(0).round(3),P.max(0).round(3),flush=True)
def daypack():
    """nylon, half full. Hangs by its loop, its back against the desk"""
    reset();w,h,d=.262,.335,.115
    def place(c):x,y=rounded(c[:,0],c[:,1],w,h,.085,.03);return np.stack([x,y,c[:,2]*d/2*(1-.20*np.clip(c[:,1],0,1)**2)],1)
    P,Q,S,W,g,C=cube((38,52,16),place)
    wall(*block(.215,.25,.046,(.004,-.045,-.022)),dist=.03);wall(*block(.12,.13,.028,(-.03,-.10,.022)),dist=.03);wall(*slab(-.3,.3,-.4,.4,-.12,-.0605),dist=.02)
    pin=np.where((C[:,1]>.999)&(np.abs(C[:,0])<.17)&(C[:,2]<-.5),1,np.where((C[:,1]>.45)&(np.abs(np.abs(C[:,2])-1)<.01)&((np.abs(C[:,0])>.99)|(C[:,1]>.99)),.16,0))   # the piping keeps the arch
    P=settle(P,Q,90,pin,pressure=.8,stiff=22,bend=.45,mass=.22,shrink=-.012);P=relax(P,Q,1,.35);keep('daypack',P=P,Q=Q,S=S,W=W,**g);report('daypack',P,Q)
def pocket():
    """the outer pocket of the daypack: a panel gathered onto the front"""
    reset();w,h,d=.205,.165,.030;P,Q,S,W,g,C=cube((32,26,5),lambda c:np.stack([*rounded(c[:,0],c[:,1],w,h,.03,.03),c[:,2]*d/2],1));pin=np.where(C[:,2]<-.99,1,0);wall(*block(.14,.09,.012,(.01,-.02,.004)),dist=.02);P=settle(P,Q,50,pin,pressure=.8,stiff=20,bend=.3,mass=.2,shrink=-.025);P=relax(P,Q,1,.35);keep('pocket',P=P,Q=Q,S=S,W=W,**g);report('pocket',P,Q)
def skuba():
    """the wide nylon bag every other girl has: two long handles, a zip along the top, a flat pocket in front"""
    reset();w,h,d=.35,.24,.10;P,Q,S,W,g,C=cube((50,34,14),lambda c:np.stack([*rounded(c[:,0],c[:,1],w,h,.012,.02),c[:,2]*d/2*(1-.45*np.clip(c[:,1],0,1)**1.5)],1))
    wall(*block(.262,.182,.040,(-.012,-.022,-.010)),dist=.03);wall(*block(.15,.10,.030,(.06,-.062,.022)),dist=.03);wall(*slab(-.4,.4,-.4,.4,-.12,-.053),dist=.02)
    pin=np.where((C[:,1]>.999)&(np.abs(np.abs(C[:,0])-.46)<.075)&(np.abs(C[:,2])>.99),1,0);P=settle(P,Q,90,pin,pressure=.45,stiff=22,bend=.40,mass=.24,shrink=-.012);P=relax(P,Q,1,.35);keep('skuba',P=P,Q=Q,S=S,W=W,**g);report('skuba',P,Q)
def satchel():
    """thick cowhide, so it mostly keeps its shape. The flap is laid over it afterwards"""
    reset();w,h,d=.29,.215,.074;P,Q,S,W,g,C=cube((40,30,12),lambda c:np.stack([*rounded(c[:,0],c[:,1],w,h,.022,.030),c[:,2]*d/2*(1-.25*np.clip(c[:,1],0,1)**2)],1))
    wall(*block(.225,.165,.034,(.008,-.016,-.006)),dist=.03);wall(*slab(-.4,.4,-.4,.4,-.12,-.041),dist=.02)
    pin=np.where((C[:,1]>.999)&(np.abs(np.abs(C[:,0])-.36)<.08)&(C[:,2]<.3),1,np.where((np.abs(np.abs(C[:,2])-1)<.01)&(np.abs(C[:,:2]).max(1)>.99),.12,0));P=settle(P,Q,80,pin,pressure=.55,stiff=35,bend=3.5,mass=.5,shrink=-.012);P=relax(P,Q,2,.4);keep('satchel',P=P,Q=Q,S=S,W=W,**g);report('satchel',P,Q)
def flat_case():
    # a flat one, zipped along one long edge, lying on its side
    reset();w,h,d=.205,.090,.030;P,Q,S,W,g,C=cube((44,20,7),lambda c:np.stack([*rounded(c[:,0],c[:,1],w,h,.006,.012),c[:,2]*d/2*(1-.55*np.clip(c[:,1],0,1)**2)],1));T=np.stack([P[:,0],P[:,2]+.02,-P[:,1]],1);wall(*slab(-.3,.3,-.05,0,-.2,.2),dist=.01);wall(*block(.170,.016,.052,(.004,.016,.018),r=.006),dist=.015)
    P=settle(T,Q,80,None,pressure=1.1,stiff=18,bend=.45,mass=.25,shrink=-.012);P=relax(P,Q,1,.35);P[:,1]-=P[:,1].min();keep('case3',P=P,Q=Q,S=S,W=W,**g);report('case3',P,Q)
def pencil_cases():
    # round ones: a roll of cloth between two sewn-in discs, the zip on top, each filled differently
    for k,(pr,load,sq) in enumerate(((2.2,((.15,.022,.026,.0),),1.),(.30,((.165,.012,.030,0.),),.92),(.8,((.09,.026,.026,-.035),(.13,.010,.024,.02)),.96))):
        reset();R=.031
        def place(c):y,z=c[:,1],c[:,2];return np.stack([c[:,0]*.098,y*np.sqrt(1-z*z/2)*R*sq+.034,z*np.sqrt(1-y*y/2)*R],1)
        P,Q,S,W,g,C=cube((44,12,12),place);wall(*slab(-.3,.3,-.05,0,-.2,.2),dist=.01)
        for i,(l,hh,dd,x) in enumerate(load):wall(*block(l,hh,dd,(x,.020+.004*i,.002*(1-2*i)),r=.004,n=(12,4,4)),dist=.012)
        P=settle(P,Q,70,None,pressure=pr,stiff=18,bend=.25,mass=.25,shrink=-.012);P=relax(P,Q,1,.35);P[:,1]-=P[:,1].min();keep(f'case{k}',P=P,Q=Q,S=S,W=W,**g);report(f'case{k}',P,Q)
def cardigan():
    """the chair wears it: two layers, sewn at the shoulders, the sides and along the sleeves, open in front. Origin: the
    middle of the top of the backrest, z- towards the seat"""
    reset();g=.0135;bw,bl,sl,sw=.216,.459,.378,.1485
    X=np.arange(-round((bw+sl)/g),round((bw+sl)/g)+1);Y=np.arange(-round(bl/g),1);inside=lambda i,j:(abs(i+.5)*g<bw) or (-(j+.5)*g<sw-.10*max(0,abs(i+.5)*g-bw))
    cells=[(i,j) for i in X[:-1] for j in Y[:-1] if inside(i,j)];C=set(cells);ends=max(abs(i+.5) for i,_ in cells);P=[];ids={};Q=[];S=[];W=[]
    def shut(i,j):   # sewn to the other layer here?
        near=[(i-1,j-1),(i,j-1),(i-1,j),(i,j)]
        if all(n in C for n in near):return False
        if abs(i)*g>bw+sl-g*.6 or j*g<-bl+g*.6:return False    # cuffs, hem
        return not(j==0 and abs(i)*g<.068)                      # neck
    def vert(i,j,l):
        k=(i,j,0 if shut(i,j) else l,0)
        if l==-1 and i==0:raise ValueError
        if k not in ids:ids[k]=len(P);y=j*g+.012;x=i*g;P.append((x,y-max(0,abs(x)-bw)*.55,k[2]*.034-(.0 if k[2] else 0)))
        return ids[k]
    for l in(1,-1):
        for i,j in cells:
            if l==1:c=[vert(a,b,1) for a,b in((i,j),(i+1,j),(i+1,j+1),(i,j+1))]
            else:   # the front is cut down the middle, a V at the neck
                if j*g>-.10 and abs(i+.5)*g<.068*(1+(j+.5)*g/.115):continue
                c=[]
                for a,b in((i,j),(i,j+1),(i+1,j+1),(i+1,j)):
                    side=0
                    if a==0:side=1 if i>=0 else -1
                    k=(a,b,0 if shut(a,b) else -1,side)
                    if k not in ids:ids[k]=len(P);y=b*g+.012;x=a*g+side*.004;P.append((x,y-max(0,abs(x)-bw)*.55,k[2]*.034))
                    c.append(ids[k])
            Q.append(c);S.append('back' if l==1 else 'front');q=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)] if l==1 else [(i,j),(i,j+1),(i+1,j+1),(i+1,j)];W.append([(a*g,b*g) for a,b in q])
    P=np.array(P);Q=np.array(Q);S=np.array(S);W=np.array(W)
    wall(*cube((16,8,2),lambda c:np.stack([c[:,0]*.188,-.0975+c[:,1]*.0975,-.004-.026*c[:,0]**2+c[:,2]*.006],1))[:2],dist=.03)
    for x in(-.165,.165):wall(*slab(x-.010,x+.010,-.82,.0,-.008,.013),dist=.03)
    wall(*slab(-.19,.19,-.40,-.383,-.40,-.035),dist=.03);wall(*slab(-.165,.165,-.53,-.515,-.012,.003),dist=.03);wall(*slab(-1,1,-.86,-.8225,-1,1),dist=.02)
    P=settle(P,Q,150,None,None,stiff=12,bend=.25,mass=.35,shrink=-.02,air=1.5);P=relax(P,Q,1,.3)
    e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]);u,n=np.unique(np.sort(e,1),axis=0,return_counts=True);keep('cardigan',P=P,Q=Q,S=S,W=W,edge=u[n==1]);report('cardigan',P,Q)
JOBS=dict(cardigan=cardigan,paper=paper_balls,daypack=daypack,pocket=pocket,skuba=skuba,satchel=satchel,cases=pencil_cases,flat=flat_case)
if __name__=='__main__':
    want=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    for k,f in JOBS.items():
        if want and k not in want:continue
        t=time.time();f();old=dict(np.load(OUT)) if OUT.exists() else {};old.update(DONE);np.savez_compressed(OUT,**old);print('##',k,round(time.time()-t,1),'s, kept',len(old),OUT.stat().st_size//1024,'KB',flush=True)
