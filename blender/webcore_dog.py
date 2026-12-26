"""blender -b -P blender/webcore_dog.py : joints for the robot dog (after blender/webcore_y2k.py -- dog).
Its shells are hard, so every point belongs to one joint, and gives way only in the seam. -> public/webcore/y2k/dog.glb
Test pictures: .work/things/dog_*.png. The steps themselves are in src/webcoreDog.js"""
import bpy,math,numpy as np
from pathlib import Path
from mathutils import Vector,Euler
ROOT=Path(__file__).resolve().parents[1];bpy.ops.wm.open_mainfile(filepath=str(ROOT/'.work/things/y2k/dog.blend'));S=bpy.context.scene;o=bpy.data.objects['dog'];K=.34
v=np.zeros(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',v);v=v.reshape(-1,3);L=v[:,0]/K;F=-v[:,1]/K;H=v[:,2]/K   # across, forward, up, in lengths of the dog
print('##',L.min().round(2),L.max().round(2),F.min().round(2),F.max().round(2),H.min().round(2),H.max().round(2))
st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
side=np.abs(L);out=st(.095,.125,side)*(1-st(.42,.46,H));low=1-st(.255,.30,H);leg=np.maximum(out,low)*(1-st(.50,.54,H));front=st(-.0,.06,F)
head=st(.47,.52,H)*st(.02,.08,F);leg*=1-head;tail=st(.40,.44,H)*(1-st(-.25,-.21,F));leg*=1-tail;knee=1-st(.185,.225,H)
W={'head':head,'tail':tail};body=1-np.clip(head+tail+leg,0,1);W['body']=body
for s,n in ((1,'L'),(-1,'R')):
    m=(np.sign(L)==s)*1.
    for f,q in ((front,'F'),(1-front,'B')):W[q+n]=leg*m*f*(1-knee);W[q+n+'2']=leg*m*f*knee
t=sum(W.values());W={k:w/np.maximum(t,1e-6) for k,w in W.items()}
P={'body':(0,-.0,.40),'head':(0,.17,.50),'tail':(0,-.25,.45)}
for s,n in ((1,'L'),(-1,'R')):
    for f,q,kz in ((.18,'F',.16),(-.10,'B',-.20)):P[q+n]=(s*.16,f,.395);P[q+n+'2']=(s*.17,kz,.205)
a=bpy.data.armatures.new('rig');A=bpy.data.objects.new('rig',a);S.collection.objects.link(A);bpy.context.view_layer.objects.active=A;bpy.ops.object.mode_set(mode='EDIT');B={}
for k,(l,f,h) in P.items():b=a.edit_bones.new(k);b.head=Vector((l,-f,h))*K;b.tail=b.head+Vector((0,0,.05*K*4));b.roll=0;B[k]=b
for k,b in B.items():
    if k!='body':b.parent=B[k[:2]] if k.endswith('2') else B['body']
bpy.ops.object.mode_set(mode='OBJECT')
for k,w in W.items():
    g=o.vertex_groups.new(name=k);print('##',k,int((w>.5).sum()))
    for i in np.nonzero(w>.01)[0]:g.add([int(i)],float(w[i]),'REPLACE')
m=o.modifiers.new('a','ARMATURE');m.object=A;o.parent=A
bpy.ops.object.select_all(action='DESELECT');o.select_set(True);A.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/webcore/y2k/dog.glb'),use_selection=True,export_format='GLB',export_yup=True,export_image_format='WEBP',export_image_quality=84,export_animations=False,export_draco_mesh_compression_enable=True,export_draco_position_quantization=14)
print('## written',(ROOT/'public/webcore/y2k/dog.glb').stat().st_size//1024,'KB')
S.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT';S.render.resolution_x=S.render.resolution_y=440;w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.6,.7,1)
l=bpy.data.lights.new('l','SUN');l.energy=2.5;q=bpy.data.objects.new('l',l);q.rotation_euler=(.9,0,.5);S.collection.objects.link(q)
c=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',c);S.collection.objects.link(cam);S.camera=cam;c.type='ORTHO';c.ortho_scale=K*1.35
bpy.context.view_layer.objects.active=A;bpy.ops.object.mode_set(mode='POSE')
for p in A.pose.bones:p.rotation_mode='XYZ'
for i,(az,rots) in enumerate(((-60,{}),(0,{'FL':.45,'FL2':-.6,'BR':.4,'BR2':-.5,'FR':-.35,'BL':-.3,'head':.0}),(-60,{'head':(0,.6,0),'tail':(0,0,.6),'FL':.7,'FL2':-.9}))):
    for p in A.pose.bones:p.rotation_euler=(0,0,0)
    for k,r in rots.items():A.pose.bones[k].rotation_euler=r if isinstance(r,tuple) else (r,0,0)
    x=math.radians(az);d=Vector((math.cos(x),math.sin(x),.25)).normalized();cam.location=Vector((0,0,.48*K))+d*2;cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();S.render.filepath=str(ROOT/f'.work/things/peek/dogr_{i}.png');bpy.ops.render.render(write_still=True)
import shutil;shutil.copy(ROOT/'.work/things/peek/dogr_2.png',ROOT/'.work/things/peek/dogr_3.png')
