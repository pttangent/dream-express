"""blender -b -P blender/trauma_bake.py -- blender/trauma_soft 4096 64 bake 128   (or: small, export, views)
Path-traces room 06 with Cycles. Two passes: sky, frosted glass and tubes
(direct + bounced); and the bounced part alone of the sun, whose direct light
is cast live. Written as one 4096 chart and one value per vertex."""
import bpy,sys,math,json,time,numpy as np
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import trauma_room as R, trauma_kit as K
from trauma_kit import *
A=sys.argv[sys.argv.index('--')+1:];SOFT=Path(A[0]);SIZE=int(A[1]) if len(A)>1 else 4096;SPP=int(A[2]) if len(A)>2 else 256;MODE=A[3] if len(A)>3 else 'all';VSPP=int(A[4]) if len(A)>4 and A[4].isdigit() else SPP
ROOT=R.ROOT;OUT=ROOT/'public/trauma';W=ROOT/'.work/bake6';W.mkdir(parents=True,exist_ok=True);T0=time.time()
say=lambda *a:print('##',round(time.time()-T0,1),*a,flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;G=R.G
B2=lambda P:np.stack([P[:,0],-P[:,2],P[:,1]],1)
# soft things come in first, so that they are packed, lit and exported like the rest
(OUT/'soft').mkdir(exist_ok=True);soft=[]
for name,pos,rr,height in R.soft_places():
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(SOFT/(name+'.glb')));new=[o for o in set(bpy.data.objects)-before if o.type=='MESH'];P=[];N=[];U_=[];F=[];n=0
    for o in new:
        m=o.data;m.calc_loop_triangles();L=np.zeros(len(m.loops),int);m.loops.foreach_get('vertex_index',L);v=np.zeros(len(m.vertices)*3);m.vertices.foreach_get('co',v);v=v.reshape(-1,3);M=np.array(o.matrix_world);v=v@M[:3,:3].T+M[:3,3]
        nn=np.zeros(len(m.loops)*3);m.corner_normals.foreach_get('vector',nn);nn=nn.reshape(-1,3)@np.linalg.inv(M[:3,:3]);u=np.zeros(len(m.loops)*2);m.uv_layers[0].data.foreach_get('uv',u);u=u.reshape(-1,2);t=np.zeros(len(m.loop_triangles)*3,int);m.loop_triangles.foreach_get('loops',t)
        key=np.concatenate([L[:,None],np.round(u*8192),np.round(nn*20)],1);_,i,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);P.append(v[L[i]]);N.append(nn[i]);U_.append(u[i]);F.append(inv.ravel()[t].reshape(-1,3)+n);n+=len(i)
    P,N,U_,F=map(np.concatenate,(P,N,U_,F));g=lambda q:np.stack([q[:,0],q[:,2],-q[:,1]],1);P=g(P);N=g(N);lo,hi=P.min(0),P.max(0);P=(P-[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])*height/(hi[1]-lo[1])
    soft.append((name,pos,rr,P,N,U_,F))
    for im in list(bpy.data.images):
        for k in ('basecolor','normal'):
            if im.name.startswith(name+'_'+k) and not (OUT/'soft'/f'{name}_{k}.jpg').exists():   # another Blender would only write the same picture a little differently
                im.file_format='JPEG';S.render.image_settings.file_format='JPEG';S.render.image_settings.quality=88;im.save_render(str(OUT/'soft'/f'{name}_{k}.jpg'),scene=S) if 0 else None
                q=im.copy();q.filepath_raw=str(OUT/'soft'/f'{name}_{k}.jpg');q.file_format='JPEG';q.save()
    for o in new:bpy.data.objects.remove(o)
for o in list(bpy.data.objects):bpy.data.objects.remove(o)
for name,pos,rr,P,N,U_,F in soft:
    with at(pos,rr):emit('soft:'+name,P,N,U_,F,0xffffff)
dens=R.build();say('built',round(dens*SIZE/4096),'texel/m')
# materials ----------------------------------------------------------------
EM={'frost':G['frost'],'neon':G['neon'],'optic':G['optic'],'lit':[1.6,.15,.2]};TILE=dict(wall='wall',bone='wall',leaf='wall',chalk='wall',ball='paint',wood='wood',paint='paint',plain='paint',rubber='paint',ceramic='paint',polish='paint',metal='metal',chrome='metal',alu='metal',cloth='cloth',satin='cloth',paper='paper',crease='crease',nylon='cloth',leather='leather',wax='paper')
def mean(t):   # what the tile really reflects, on average
    i=bpy.data.images.load(str(OUT/f'tex/{t}.jpg'),check_existing=True);p=np.zeros(len(i.pixels),np.float32);i.pixels.foreach_get(p);p=p.reshape(-1,4)[::7,:3];return tuple(float(v) for v in np.where(p<=.04045,p/12.92,((p+.055)/1.055)**2.4).mean(0))
AVG={k:mean(t) for k,t in TILE.items()}
img=bpy.data.images.new('light',SIZE,SIZE,float_buffer=True,alpha=False);img.colorspace_settings.name='Non-Color';emitters=[]
def material(name,atlas):
    flat=name.startswith('print:') and not atlas and not name.endswith(('board.jpg','tin.jpg')) or name in('lace','glass','water','gel')   # lit, never seen by other surfaces: a neutral white
    m=bpy.data.materials.new(name+('~' if atlas else ''));m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');d=t.nodes.new('ShaderNodeBsdfDiffuse');c=t.nodes.new('ShaderNodeVertexColor');c.layer_name='tint';src=c.outputs[0]
    f=OUT/(name[6:] if name.startswith('print:') else 'soft/'+name[5:]+'_basecolor.jpg') if ':' in name and not flat else (OUT/'tex/floor.jpg' if name=='floor' else None)
    if f is not None or name in AVG:
        x=t.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;t.links.new(src,x.inputs[6])
        if f is not None:
            i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(str(f),check_existing=True);u=t.nodes.new('ShaderNodeUVMap');u.uv_map='metric';l=u.outputs[0]
            if name=='floor':k=t.nodes.new('ShaderNodeVectorMath');k.operation='SCALE';k.inputs[3].default_value=1/1.2;t.links.new(l,k.inputs[0]);l=k.outputs[0]
            t.links.new(l,i.inputs[0]);t.links.new(i.outputs[0],x.inputs[7])
        else:x.inputs[7].default_value=(*AVG[name],1)
        src=x.outputs[2]
    if flat:d.inputs[0].default_value=(.8,.8,.8,1)
    else:t.links.new(src,d.inputs[0])
    out=d.outputs[0]
    if name in EM:
        e=t.nodes.new('ShaderNodeEmission');q=max(EM[name]);e.inputs[0].default_value=(*[v/q for v in EM[name]],1);e.inputs[1].default_value=q;a=t.nodes.new('ShaderNodeAddShader');t.links.new(out,a.inputs[0]);t.links.new(e.outputs[0],a.inputs[1]);out=a.outputs[0];emitters.append((e.inputs[1],q))
    t.links.new(out,o.inputs[0])
    if atlas:n=t.nodes.new('ShaderNodeTexImage');n.image=img;u=t.nodes.new('ShaderNodeUVMap');u.uv_map='light';t.links.new(u.outputs[0],n.inputs[0]);t.nodes.active=n;n.select=True
    return m
def mesh(name,keys,atlas=False):
    P,N,U_,L,C,F,M,mats=[],[],[],[],[],[],[],[];n=0
    for j,k in enumerate(keys):
        b=K.parts[k];p=np.concatenate(b['P']);f=np.concatenate(b['F']);P.append(p);N.append(np.concatenate(b['N']));U_.append(np.concatenate(b['U']));L.append(np.concatenate(b['L']));C.append(np.concatenate(b['C']));F.append(f+n);M.append(np.full(len(f),j));n+=len(p);mats.append(material(k[1],atlas))
    P,N,U_,L,C,F,M=map(np.concatenate,(P,N,U_,L,C,F,M));a=np.linalg.norm(np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]),axis=1);ok=a>1e-12;F=F[ok];M=M[ok]
    m=bpy.data.meshes.new(name);m.vertices.add(len(P));m.vertices.foreach_set('co',B2(P).ravel());m.loops.add(F.size);m.loops.foreach_set('vertex_index',F.ravel());m.polygons.add(len(F));m.polygons.foreach_set('loop_start',np.arange(len(F))*3);m.polygons.foreach_set('material_index',M);m.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    for x in mats:m.materials.append(x)
    m.update();i=F.ravel()
    for nm,D in (('metric',U_),('light',L)):m.uv_layers.new(name=nm).data.foreach_set('uv',D[i].ravel())
    c=m.color_attributes.new('tint','FLOAT_COLOR','POINT');c.data.foreach_set('color',np.concatenate([C,np.ones((len(C),1))],1).ravel())
    N=np.nan_to_num(N);bad=np.linalg.norm(N,axis=1)<.5;N[bad]=[0,1,0];m.normals_split_custom_set_from_vertices(B2(N).tolist());m.validate(clean_customdata=False)
    o=bpy.data.objects.new(name,m);S.collection.objects.link(o);say(name,len(P),'verts',len(F),'tris','bad normals',int(bad.sum()));return o
thin=lambda k:k.startswith('print:') and k!='print:tin.jpg' or k in ('lace','glass','water','gel')
ks=sorted(K.parts);oa=mesh('atlas',[k for k in ks if k[0]=='a'],True);ov=mesh('vert',[k for k in ks if k[0]=='v' and not thin(k[1])]);ot=mesh('thin',[k for k in ks if k[0]=='v' and thin(k[1])])
for a in ('visible_diffuse','visible_glossy','visible_transmission','visible_shadow'):setattr(ot,a,False)
# only for the light: the end wall and its doors, which another module draws
balls=[];n=0
for k in [k for k in ks if k[0]=='v' and not thin(k[1])]:
    for q in K.parts[k]['P']:
        if k[1]=='crease':balls.append((n,n+len(q)))
        n+=len(q)
K.parts.clear();K.charts.clear();H,FR=R.HALF,R.FRONT;dw,dh=G['door']
with at((0,0,0)):
    box('wall',(0,2,FR-.048),(2*H+.4,4,.1),0xfff0f0,0,cell=9);box('paint',(0,dh/2,FR-.005),(dw,dh,.05),0xef93ab,0,cell=9)
    for s in (-1,1):box('optic',(s*dw/4,1.65,FR+.022),(.34,1.0,.004),0xffffff,0,cell=9)
    box('wall',(0,2,R.BACK+.055),(2*H+.4,4,.1),0xfbdde2,0,cell=9)
    q=G['GATE'];box('paint',(q['x'],q['height']/2+.02,R.BACK),(dw,q['height'],.035),0xef93ab,0,cell=9)
    for s in (-1,1):box('paint',(q['x']+s*(dw/2+.04),q['height']/2,R.BACK-.016),(.08,q['height'],.11),0xfdf3f1,0,cell=9);box('optic',(q['x']+s*dw/4,1.46,R.BACK-.03),(.34,.80,.004),0xffffff,0,cell=9)
    box('paint',(q['x'],q['height']+.04,R.BACK-.015),(dw+.16,.08,.112),0xfdf3f1,0,cell=9)
ghost=mesh('ghost',sorted(K.parts))
# light --------------------------------------------------------------------
w=bpy.data.worlds.new('sky');S.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];q=max(G['sky']);bg.inputs[0].default_value=(*[v/q for v in G['sky']],1);bg.inputs[1].default_value=q
from mathutils import Vector
sun=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN'));S.collection.objects.link(sun);x,y,z=G['sun'];sun.rotation_euler=Vector((x,-z,y)).to_track_quat('Z','Y').to_euler();q2=max(G['sunRGB']);sun.data.color=[v/q2 for v in G['sunRGB']];sun.data.energy=q2;sun.data.angle=.01
S.render.engine='CYCLES';bpy.ops.preferences.addon_enable(module='cycles') if 'cycles' not in bpy.context.preferences.addons else None;pr=bpy.context.preferences.addons['cycles'].preferences
for GPU in ('METAL','OPTIX','CUDA','HIP'):   # whichever this computer has
    try:pr.compute_device_type=GPU
    except TypeError:continue
    pr.get_devices()
    if any(d.type==GPU for d in pr.devices):break
for d in pr.devices:d.use=d.type==GPU
say('traced on',GPU,[d.name for d in pr.devices if d.use])
c=S.cycles;c.device='GPU';c.samples=SPP;c.use_adaptive_sampling=False;c.max_bounces=8;c.diffuse_bounces=8;c.caustics_reflective=c.caustics_refractive=False;c.use_denoising=False;S.view_settings.view_transform='Standard'
def only(sky):
    bg.inputs[1].default_value=q if sky else 0;sun.hide_render=sky
    for s,v in emitters:s.default_value=v if sky else 0
if MODE in('views','all'):
    cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));S.collection.objects.link(cam);S.camera=cam;cam.data.sensor_fit='VERTICAL';cam.data.angle=math.radians(57);S.render.resolution_x,S.render.resolution_y=960,540;c.samples=48 if MODE=='views' else 128;c.use_denoising=True;S.view_settings.view_transform='AgX';S.view_settings.exposure=-.4
    C=G['CORNER'];Z=G['STALL']
    V={'enter':((-1.04,1.69,3.42),(-.34,1.24,-5)),'stall':((-.95,1.55,-1.3),(.45,.75,-3.6)),'behind':((.35,1.62,-6.6),(.60,.72,-4.0)),'corner':((-.75,1.62,-10.0),(-1.95,1.0,-11.4)),'desk':((-1.3,1.35,2.6),(.62,.55,2.4)),'shelf':((-.3,1.66,-6.4),(-2.0,1.1,-7.8)),'paper':((-.55,.95,1.0),(-.10,.03,1.0))}
    for n,(e,t) in V.items():
        if len(A)>4 and n not in A[4].split(','):continue
        e=Vector((e[0],-e[2],e[1]));t=Vector((t[0],-t[2],t[1]));cam.location=e;cam.rotation_euler=(t-e).to_track_quat('-Z','Y').to_euler();S.render.filepath=str(W/(n+'.png'));bpy.ops.render.render(write_still=True);say('view',n)
    c.samples=SPP;c.use_denoising=False;S.view_settings.view_transform='Standard';S.view_settings.exposure=0
if MODE in('bake','all','small','export'):   # small: only the vertex light; the flats keep their chart
    B=S.render.bake;B.margin=12;B.use_clear=True;acc=np.zeros((SIZE,SIZE,3),np.float32);lights={}
    for o in (ov,ot):o.data.color_attributes.new('_light','FLOAT_COLOR','POINT');o.data.color_attributes.active_color_name='_light';lights[o]=0
    oa.data.uv_layers.active=oa.data.uv_layers['light'];oa.data.uv_layers['light'].active_render=True
    def go(o,target,passes):
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;B.target=target;bpy.ops.object.bake(type='DIFFUSE',pass_filter=passes,target=target,use_clear=True,margin=12)
    for sky,passes in () if MODE=='export' else ((True,{'DIRECT','INDIRECT'}),(False,{'INDIRECT'})):
        only(sky);c.samples=SPP
        if MODE!='small':go(oa,'IMAGE_TEXTURES',passes)
        p=np.zeros(SIZE*SIZE*4,np.float32);img.pixels.foreach_get(p);acc+=p.reshape(SIZE,SIZE,4)[...,:3];say('chart',sky,float(acc.mean()))
        c.samples=VSPP
        for o in (ov,ot):
            go(o,'VERTEX_COLORS',passes);a=o.data.color_attributes['_light'];p=np.zeros(len(a.data)*4,np.float32);a.data.foreach_get('color',p);lights[o]=lights[o]+p.reshape(-1,4);say('vertices',o.name,sky,float(p.mean()))
    if MODE in('bake','all'):np.save(W/'chart.npy',acc)
    oa.data.uv_layers.active=oa.data.uv_layers['metric'];oa.data.uv_layers['metric'].active_render=True
    for o in (ov,ot):
        if MODE=='export':lights[o]=np.load(W/(o.name+'.npy'))   # light already traced, geometry unchanged
        else:np.save(W/(o.name+'.npy'),lights[o])
    from mathutils.bvhtree import BVHTree
    HARD=('paint','metal','wood','plain','rubber','chrome','polish','ceramic','bone','leather','cloth','nylon');bare=lambda s:s.split('.')[0]
    def mesh_of(o):
        m=o.data;co=np.zeros(len(m.vertices)*3);m.vertices.foreach_get('co',co);p=np.zeros(len(m.polygons)*3,np.int64);m.polygons.foreach_get('vertices',p);k=np.zeros(len(m.polygons),np.int64);m.polygons.foreach_get('material_index',k);return co.reshape(-1,3),p.reshape(-1,3),k
    skins=[mesh_of(o)[:2] for o in (oa,ov)];TREE=BVHTree.FromPolygons(np.concatenate([a for a,_ in skins]).tolist(),np.concatenate([skins[0][1],skins[1][1]+len(skins[0][0])]).tolist(),all_triangles=True)
    def shut(o):
        """the ends of tubes and boards that stand inside something solid: looking out from there one meets the back of a surface first, whichever way"""
        co,p,k=mesh_of(o);names=[m.name for m in o.data.materials];hard=np.array([bare(q) in HARD for q in names]);v=np.unique(p[hard[k]]);N=np.zeros_like(co);q=np.zeros(len(o.data.loops)*3);o.data.corner_normals.foreach_get('vector',q);N[p.ravel()]=q.reshape(-1,3);out=np.zeros(len(co),bool)
        def back(a,d):
            h=TREE.ray_cast(a,d,.6);return h[0] is not None and h[1].dot(d)>0
        for u in v:
            n=Vector(N[u]);a=Vector(co[u])+n*3e-4
            if not back(a,n):continue
            t=n.orthogonal().normalized();b=n.cross(t)
            out[u]=sum(back(a,(n+f*.9).normalized()) for f in (t,-t,b,-b))>=3
        say('inside something',o.name,int(out.sum()),'of',len(v));SHUT[o.name]=out;return out
    SHUT={}
    def audit(o,L,was=None):
        """what is left of light that falls off along a long edge of paint, metal or wood, seen from outside"""
        co,p,k=mesh_of(o);names=[bare(m.name) for m in o.data.materials];g=np.array([q in ('paint','metal','wood','chrome') for q in names]);e=np.unique(np.sort(np.concatenate([p[g[k]][:,c] for c in ([0,1],[1,2],[2,0])]),1),axis=0);l=np.linalg.norm(co[e[:,0]]-co[e[:,1]],axis=1);a,b=L.mean(1)[e].T;lo=np.where(a<b,e[:,0],e[:,1]);bad=(l>.04)&(np.minimum(a,b)<.2*np.maximum(a,b))&~SHUT[o.name][lo]
        say('dark ends',o.name,int(bad.sum()),'of',int((l>.04).sum()));np.save(W/(o.name+'-dark.npy'),np.concatenate([co[lo[bad]],np.stack([l[bad],np.minimum(a,b)[bad],np.maximum(a,b)[bad]],1)],1))
    def settle(o,L):
        """vertices buried in another part take their neighbours' light; then an edge-stopping blur over the mesh"""
        m=o.data;n=len(m.vertices);m.calc_loop_triangles();t=np.zeros(len(m.loop_triangles)*3,np.int64);m.loop_triangles.foreach_get('vertices',t);t=t.reshape(-1,3);co=np.zeros(n*3);m.vertices.foreach_get('co',co);co=co.reshape(-1,3)
        N=np.zeros((n,3));q=np.zeros(len(m.loops)*3);m.corner_normals.foreach_get('vector',q);lv=np.zeros(len(m.loops),np.int64);m.loops.foreach_get('vertex_index',lv);N[lv]=q.reshape(-1,3)
        e=np.unique(np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1),axis=0);i=np.concatenate([e[:,0],e[:,1]]);j=np.concatenate([e[:,1],e[:,0]])
        near=np.exp(-((N[i]-N[j])**2).sum(1)/.12)*np.exp(-np.linalg.norm(co[i]-co[j],axis=1)/.10);sm=lambda w,v:np.stack([np.bincount(i,w*v[j,k],n) for k in range(3)],1)
        L=L.astype(float);ok=(L.mean(1)>.022).astype(float);ok[shut(o)]=0
        for _ in range(24):
            w=np.exp(-((N[i]-N[j])**2).sum(1)/.6)*ok[j];s=np.bincount(i,w,n);f=(ok==0)&(s>1e-4)
            if not f.any():break
            L[f]=(sm(w,L)/np.maximum(s,1e-9)[:,None])[f];ok[f]=1
        dead=np.nonzero(ok==0)[0]
        if len(dead):   # whole faces shut in, a page block between its boards: ask the nearest open surface
            from mathutils.kdtree import KDTree
            live=np.nonzero(ok)[0];kd=KDTree(len(live));[kd.insert(co[v],int(v)) for v in live];kd.balance()
            for v in dead:
                near_=kd.find_n(co[v],10);ix=[a[1] for a in near_];wt=np.array([(.15+max(0,float(N[v]@N[a[1]])))/(a[2]+.004) for a in near_]);L[v]=(L[ix]*wt[:,None]).sum(0)/wt.sum()*.7
            say('shut in',o.name,len(dead))
        # two bands of one turned pot meet in vertices that are there twice: same place, same way out, so the same light
        _,at_,k_=np.unique(np.concatenate([np.round(co*2e4),np.round(N*6)],1).astype(np.int64),axis=0,return_inverse=True,return_counts=True);at_=at_.ravel();one=lambda v:np.stack([np.bincount(at_,v[:,k])/k_ for k in range(3)],1)[at_];L=one(L)
        for _ in range(3):   # a single corner that disagrees with all its neighbours is noise, or tucked under something thinner than itself
            g=np.log(L.mean(1)+.02);w=np.exp(-((N[i]-N[j])**2).sum(1)/.05);s=np.bincount(i,w,n);m_=np.bincount(i,w*g[j],n)/np.maximum(s,1e-9);v_=np.sqrt(np.maximum(0,np.bincount(i,w*(g[j]-m_[i])**2,n)/np.maximum(s,1e-9)));odd=(s>1.5)&(np.abs(g-m_)>np.maximum(.16,1.6*v_));L[odd]=(sm(w,L)/np.maximum(s,1e-9)[:,None])[odd]
        for _ in range(5):
            g=np.log(L.mean(1)+.02);w=near*np.exp(-(g[i]-g[j])**2/.32);s=np.bincount(i,w,n)[:,None];L=one((L+sm(w,L))/(1+s))
        far=np.linalg.norm(co[i]-co[j],axis=1)>.04;fi,fj=i[far],j[far]
        for _ in range(4):   # real shade in a corner stays, but one vertex cannot carry it further than a fifth of the light at the other end of a long edge
            g=L.mean(1);need=np.zeros(n);np.maximum.at(need,fi,.22*g[fj]);L=one(L*np.maximum(1,need/np.maximum(g,1e-6))[:,None])
        return L
    raw={o:lights[o][:,:3].copy() for o in (ov,ot)}
    for o in (ov,ot):lights[o]=settle(o,lights[o][:,:3])
    say('as traced:');audit(ov,raw[ov]);say('as it leaves:');audit(ov,lights[ov])
    for a,b in balls:   # light goes through a thin sheet and round inside a crushed one: its folds are never as dark as solid ones
        m=lights[ov][a:b].mean(0);lights[ov][a:b]=.62*lights[ov][a:b]+.38*m
    enc=lambda v:np.clip(v/4,0,1)**.25
    for o in (ov,ot):
        L=enc(lights[o]);a=o.data.attributes.new('_LIGHT','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',L[:,:3].astype(np.float32).ravel());o.data.color_attributes.remove(o.data.color_attributes['_light'])
    for o in (oa,ov,ot):o.data.color_attributes.active_color_name='tint';o.data.color_attributes.render_color_index=0
    bpy.ops.object.select_all(action='DESELECT')
    for o in (oa,ov,ot):o.select_set(True)
    for m in bpy.data.materials:   # names only: the browser builds its own
        m.node_tree.nodes.clear()
    bpy.ops.export_scene.gltf(filepath=str(OUT/'room.glb'),export_format='GLB',use_selection=True,export_yup=True,export_normals=True,export_texcoords=True,export_attributes=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_active_vertex_color_when_no_material=True,export_materials='EXPORT',export_animations=False,
        export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=7,export_draco_position_quantization=16,export_draco_normal_quantization=9,export_draco_texcoord_quantization=15,export_draco_color_quantization=8,export_draco_generic_quantization=10)
    say('exported',(OUT/'room.glb').stat().st_size//1024,'KB')
