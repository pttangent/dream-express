"""blender -b -P blender/webcore_turns.py -- [names] : our own models turning round once, in 32 small grey pictures each.
src/webcoreLive.js breaks them into dots while they turn. Grey in red, where there is something in green.
Then: python3 tools/webcore-turns.py -> public/webcore/turns.webp"""
import bpy,sys,math,numpy as np
from pathlib import Path
from mathutils import Vector,Matrix
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'.work/things/turns';OUT.mkdir(parents=True,exist_ok=True);Y=ROOT/'public/webcore/y2k';T=ROOT/'.work/things/tripo'
A=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [];N=32;PX=160
# file, metal, height of the eye, first angle, how it moves: round, or to and fro (degrees about the vertical, about its own length)
J={'bust':(Y/'head.glb',1,4,-90,None),'computer':(Y/'computer.glb',0,14,-90,None),'player':(Y/'disc.glb',0,38,-90,None),'violet':(T/'violet.glb',0,16,0,None),'hand':(T/'hand.glb',0,6,0,(14,10)),'handm':(T/'hand.glb',1,10,8,(-14,12)),'handheld':(Y/'handheld.glb',0,8,-90,None),'phone':(Y/'phone.glb',0,8,-90,None)}
for n in A or J:
    f,metal,el,first,sway=J[n];bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=16;S.cycles.use_denoising=True;S.render.use_persistent_data=True;S.render.resolution_x=S.render.resolution_y=PX;S.render.film_transparent=True;S.view_settings.view_transform='Standard'
    p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='METAL';p.get_devices();[setattr(q,'use',True) for q in p.devices];S.cycles.device='GPU'
    bpy.ops.import_scene.gltf(filepath=str(f));ms=[o for o in bpy.data.objects if o.type=='MESH']
    for o in ms:
        m=o.modifiers.new('d','DECIMATE');k=len(o.data.polygons);m.ratio=min(1,60000/k)
    P=np.concatenate([[list(o.matrix_world@v.co) for v in o.data.vertices] for o in ms]);lo,up=P.min(0),P.max(0);c=Vector(((lo+up)/2).tolist());R=float(np.sqrt(((P-np.array(c))**2).sum(1)).max())
    if sway is None:c.x,c.y=[float(v) for v in (lo[:2]+up[:2])/2];R=max(float(np.hypot(P[:,0]-c.x,P[:,1]-c.y).max()),float(up[2]-lo[2])/2)
    if metal:
        m=bpy.data.materials.new('c');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Metallic'].default_value=1;b.inputs['Roughness'].default_value=.17;b.inputs['Base Color'].default_value=(.9,.9,.9,1)
        for o in ms:o.data.materials.clear();o.data.materials.append(m)
    W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.10,.10,.10,1) if metal else (.05,.05,.05,1)
    root=bpy.data.objects.new('r',None);S.collection.objects.link(root);root.location=c;bpy.context.view_layer.update()
    for o in [o for o in bpy.data.objects if o.parent is None and o is not root]:mw=o.matrix_world.copy();o.parent=root;o.matrix_parent_inverse=root.matrix_world.inverted();o.matrix_world=mw
    for a,e,sx,sy,k in ((60,30,.5,3,10),(-75,10,.35,3,14),(15,75,2,.6,7),(170,20,1.4,3,5),(-20,-35,2.4,.3,4)):
        l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size=sx*R*2;l.size_y=sy*R*2;l.energy=k*R*R*4*(12 if metal else 2.6 if n=='hand' else 5);o=bpy.data.objects.new('l',l);S.collection.objects.link(o);x=math.radians(a);E=math.radians(e);d=Vector((math.cos(x)*math.cos(E),math.sin(x)*math.cos(E),math.sin(E)));o.location=c+d*R*4.4;o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    e=math.radians(el);d=Vector((math.cos(e),0,math.sin(e)));cd=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',cd);S.collection.objects.link(cam);S.camera=cam;cd.lens=85;cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();cam.location=c+d*(R*1.04/math.tan(cd.angle/2));cd.clip_end=1000
    S.render.image_settings.file_format='PNG'
    for i in range(N):
        q=i/N*2*math.pi
        # models of the year 2000 face -y after import, the others +x
        if sway is None:root.rotation_euler=(0,0,q+math.radians(-first))
        else:s=math.sin(q);root.rotation_euler=(math.radians(0),math.radians(sway[1]*.5*math.cos(q)),math.radians(-first+sway[0]*s));
        S.render.filepath=str(OUT/f'{n}_{i:02d}.png');bpy.ops.render.render(write_still=True)
    print('##',n,round(R,3))
