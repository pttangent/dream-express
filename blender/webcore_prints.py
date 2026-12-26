"""blender -b -P blender/webcore_prints.py -- [names] : grey pictures of our own models for the posters of carriage 07.
tools/webcore/pages.js turns them into blue dots. -> tools/webcore/prints/*.png"""
import bpy,sys,math,numpy as np
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'tools/webcore/prints';OUT.mkdir(parents=True,exist_ok=True);Y=ROOT/'public/webcore/y2k'
A=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
# file, metal or as it is, seen from (azimuth, height), turn in the picture, pixels, what share of the frame it fills
J={'bust':(Y/'head.glb',True,(28,4),0,(900,1100),1.02),'profile':(Y/'head.glb',True,(82,2),0,(900,1100),1.02),'hand':(ROOT/'.work/things/tripo/hand.glb',False,(0,6),0,(1100,900),1.02),'handm':(ROOT/'.work/things/tripo/hand.glb',True,(20,14),0,(1100,900),1.02),
   'computer':(Y/'computer.glb',False,(35,16),0,(900,900),1.05),'player':(Y/'disc.glb',False,(20,62),0,(900,800),1.05),'handheld':(Y/'handheld.glb',False,(-24,10),0,(800,800),1.05),'gamepad':(Y/'gamepad.glb',False,(-20,28),0,(900,800),1.05),'phone':(Y/'phone.glb',False,(-28,8),0,(500,1000),1.05),'violet':(ROOT/'.work/things/tripo/violet.glb',False,(20,24),0,(1000,1000),1.05)}
def shoot(n):
    f,metal,(az,el),roll,(w,h),fill=J[n];bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=40;S.cycles.use_denoising=True;S.render.resolution_x,S.render.resolution_y=w,h;S.render.film_transparent=True;S.view_settings.view_transform='Standard'
    p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='METAL';p.get_devices();[setattr(q,'use',True) for q in p.devices];S.cycles.device='GPU'
    bpy.ops.import_scene.gltf(filepath=str(f));ms=[o for o in bpy.data.objects if o.type=='MESH'];P=np.concatenate([[list(o.matrix_world@v.co) for v in o.data.vertices] for o in ms])
    if metal:
        m=bpy.data.materials.new('c');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Metallic'].default_value=1;b.inputs['Roughness'].default_value=.17;b.inputs['Base Color'].default_value=(.9,.9,.9,1)
        for o in ms:o.data.materials.clear();o.data.materials.append(m)
    # a studio of strips: what gives chrome its edges
    W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=((.10,.10,.10,1) if metal else (.05,.05,.05,1))
    lo,up=P.min(0),P.max(0);c=Vector(((lo+up)/2).tolist());R=float((up-lo).max())
    for a,e,sx,sy,k in ((60,30,.5,3,10),(-75,10,.35,3,14),(15,75,2,.6,7),(170,20,1.4,3,5),(-20,-35,2.4,.3,4)):
        l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size=sx*R;l.size_y=sy*R;l.energy=k*R*R*(12 if metal else 2.6 if n=='hand' else 5);o=bpy.data.objects.new('l',l);S.collection.objects.link(o);A_=math.radians(a+az-90);E=math.radians(e);d=Vector((math.cos(A_)*math.cos(E),math.sin(A_)*math.cos(E),math.sin(E)));o.location=c+d*R*2.2;o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    front=-90 if 'y2k' in str(f) else 0
    a=math.radians(front+az);e=math.radians(el);d=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)));cd=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',cd);S.collection.objects.link(cam);S.camera=cam;cd.lens=85;q=(-d).to_track_quat('-Z','Y');cam.rotation_euler=q.to_euler()
    X=q@Vector((1,0,0));U=q@Vector((0,1,0));u=P@np.array(X);v=P@np.array(U);half=max((u.max()-u.min())/2/min(1,w/h),(v.max()-v.min())/2*max(1,w/h)*1.0);cen=Vector((np.array(X)*(u.max()+u.min())/2+np.array(U)*(v.max()+v.min())/2+np.array(d)*float(np.array(c)@np.array(d))).tolist())
    cam.location=cen+d*(half*fill/math.tan(cd.angle/2));cd.clip_end=1000;S.render.image_settings.file_format='PNG';S.render.filepath=str(OUT/f'{n}.png');bpy.ops.render.render(write_still=True);print('##',n)
for n in A or [k for k in J if k!='violet']:shoot(n)
