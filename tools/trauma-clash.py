"""What passes through what in room 06. Every object made by blender/trauma_room.py is
tested against every other, against the shell, and against the loose jigsaw pieces.
  blender -b -P tools/trauma-clash.py -- [millimetres, default 1.5]
A sample of one object is 'inside' another when at least four of five rays agree
that they have crossed more outward faces than inward ones."""
import bpy,sys,json,math,time,numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'blender'))
import trauma_kit as K,trauma_room as R
from trauma_kit import at,lin
A=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [];MIN=float(A[0])/1000 if A else .0015;T0=time.time();G=R.G
soft={}
for name,pos,rr,height in R.soft_places():
    if name not in soft:
        old=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(ROOT/'blender/trauma_soft'/(name+'.glb')));P=[];F=[];n=0
        for o in set(bpy.data.objects)-old:
            if o.type!='MESH':continue
            m=o.data;m.calc_loop_triangles();v=np.zeros(len(m.vertices)*3);m.vertices.foreach_get('co',v);M=np.array(o.matrix_world);v=v.reshape(-1,3)@M[:3,:3].T+M[:3,3];t=np.zeros(len(m.loop_triangles)*3,int);m.loop_triangles.foreach_get('vertices',t);P.append(v);F.append(t.reshape(-1,3)+n);n+=len(v)
        P=np.concatenate(P);P=np.stack([P[:,0],P[:,2],-P[:,1]],1);lo,hi=P.min(0),P.max(0);soft[name]=((P-[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])/(hi[1]-lo[1]),np.concatenate(F))
    P,F=soft[name]
    with at(pos,rr):S,t=K.STACK[-1];K.LOG.append((f'{name}@{pos[2]:.1f}','cloth',P*height@S.T+t,F))
R.build()
objs={}
for tag,mat,P,F in K.LOG:
    if len(F) and not tag.startswith(('shell','room')) :objs.setdefault(tag,[]).append((mat,P,F))
for k,(x,y,z,a) in enumerate(G['LOOSE']):
    V=np.array([[i,j,l] for i in(-1,1) for j in(-1,1) for l in(-1,1)],float)*[.0165,.0014,.0165]@np.array([[math.cos(a),0,-math.sin(a)],[0,1,0],[math.sin(a),0,math.cos(a)]])+[x,y+.0014,z]
    Q=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)];objs[f'jigsaw {k}']=[('paper',V,np.array([t for q in Q for t in((q[0],q[1],q[2]),(q[0],q[2],q[3]))]))]
SKIP=('print:','lace','glass','water','gel')
class Ob:pass
O=[]
for n,L in objs.items():
    o=Ob();o.n=n;L=[l for l in L if not l[0].startswith(SKIP)]
    if not L:continue
    P=[];F=[];k=0
    for _,p,f in L:P.append(p);F.append(f+k);k+=len(p)
    o.P=np.concatenate(P);o.F=np.concatenate(F);T=o.P[o.F];nn=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);ar=np.linalg.norm(nn,axis=1);ok=ar>1e-12;o.F=o.F[ok];T=T[ok];o.N=nn[ok]/ar[ok][:,None]
    o.lo,o.hi=o.P.min(0),o.P.max(0);o.t=None
    # samples: corners, edge middles, centres, pulled a hair inwards so that contact is not a clash
    S=np.concatenate([T.reshape(-1,3),(T+np.roll(T,1,1)).reshape(-1,3)/2,T.mean(1)]);M=np.concatenate([np.repeat(o.N,3,0),np.repeat(o.N,3,0),o.N]);_,i=np.unique(np.round(S*2000),axis=0,return_index=True);o.S=S[i]-M[i]*.0002
    O.append(o)
def tree(o):
    if o.t is None:o.t=BVHTree.FromPolygons(o.P.tolist(),o.F.tolist())
    return o.t
D=[Vector(v).normalized() for v in((.31,.87,.38),(-.72,.21,.66),(.55,-.35,-.76),(-.27,-.81,.52),(.83,.44,-.33))]
def inside(o,p):
    t=tree(o);v=0
    for d in D:
        q=Vector(p);c=0
        for _ in range(60):
            h=t.ray_cast(q,d)
            if h[0] is None:break
            c+=1 if d.dot(Vector(o.N[h[2]]))>0 else -1;q=h[0]+d*1e-5
        v+=c>0
    return v>=4
def depth(a,b):
    lo=np.maximum(a.lo,b.lo)-1e-4;hi=np.minimum(a.hi,b.hi)+1e-4;S=a.S[((a.S>lo)&(a.S<hi)).all(1)];best=(0,None,0);hits=0
    if len(S)>1500:S=S[np.random.default_rng(0).choice(len(S),1500,False)]
    for p in S:
        n=tree(b).find_nearest(Vector(p))
        if n[0] is None or n[3]<MIN:continue
        if inside(b,p):
            hits+=1
            if n[3]>best[0]:best=(n[3],p,0)
    return best[0],best[1],hits
print('## objects',len(O),round(time.time()-T0,1));out=[]
for i,a in enumerate(O):
    for b in O[i+1:]:
        if (a.lo>b.hi-MIN).any() or (b.lo>a.hi-MIN).any():continue
        if not tree(a).overlap(tree(b)):
            if not((a.lo>b.lo).all() and (a.hi<b.hi).all() or (b.lo>a.lo).all() and (b.hi<a.hi).all()):continue
        x=depth(a,b);y=depth(b,a);d,p,h=max((x,y),key=lambda q:q[0])
        if d>MIN:out.append((d,a.n,b.n,p,h))
lid=R.lid
for o in O:
    P=o.P
    for what,v in (('floor',-P[:,1]),('left wall',-R.HALF-P[:,0]),('right wall',np.where((P[:,1]<.94)|(P[:,1]>lid(P[:,2])-.15),P[:,0]-R.HALF,-1)),('ceiling',P[:,1]-lid(P[:,2])),('end wall',R.FRONT-P[:,2]),('rear wall',P[:,2]-R.BACK)):
        k=int(np.argmax(v))
        if v[k]>MIN and not(o.n.startswith(('windows','lamps','fans')) and what in('ceiling','right wall')):out.append((v[k],o.n,what,P[k],int((v>MIN).sum())))
    if P[:,1].min()>.0025 and not o.n.startswith(('book','cardigan','basketball','glasses','set_square','metre','crane','bag','lace','bow','bunting','windows','lamps','fans','framed')) and all(k not in o.n for k in('tv','poster','lists','speaker','clock','board','strings','stickers')):
        # does it hang in the air? look for anything within 4 mm underneath
        i=np.argsort(P[:,1])[:12];g=min((h[3] for q in O if q is not o and (q.lo<o.hi+.01).all() and (q.hi>o.lo-.01).all() for v in P[i] for h in [tree(q).find_nearest(Vector(v),.05)] if h[0] is not None),default=9)
        if g>.004:out.append((min(g,1),o.n,'NOTHING UNDER IT',P[i[0]],0))
out.sort(key=lambda q:-q[0])
for d,a,b,p,h in out:print(f'## {d*1000:6.1f} mm  {a:26s} {b:26s} at {np.round(p,2).tolist()}  {h}')
print('## done',len(out),round(time.time()-T0,1))
