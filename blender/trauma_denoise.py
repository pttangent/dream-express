"""chart.npy -> OpenImageDenoise -> light.webp. The store is (v/4)^(1/4), as in surface.js"""
import bpy,sys,numpy as np
from pathlib import Path
R=Path(__file__).resolve().parents[1];W=R/'.work/bake6'
a=np.load(W/'chart.npy').astype(np.float32);n=a.shape[0]
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
S.render.engine='CYCLES';S.render.resolution_x=S.render.resolution_y=n;S.render.resolution_percentage=100
im=bpy.data.images.new('a',n,n,float_buffer=True,alpha=False);im.colorspace_settings.name='Non-Color';im.pixels.foreach_set(np.concatenate([a,np.ones((n,n,1),np.float32)],2).ravel());im.filepath_raw=str(W/'raw.exr');im.file_format='OPEN_EXR';im.save()
t=bpy.data.node_groups.new('c','CompositorNodeTree');S.compositing_node_group=t;t.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor')
i=t.nodes.new('CompositorNodeImage');i.image=im;d=t.nodes.new('CompositorNodeDenoise');o=t.nodes.new('NodeGroupOutput')
for k in d.inputs:
    if k.name=='HDR':k.default_value=True
t.links.new(i.outputs[0],d.inputs[0]);t.links.new(d.outputs[0],o.inputs[0])
S.camera=bpy.data.objects.new('c',bpy.data.cameras.new('c'));S.collection.objects.link(S.camera)
S.render.use_compositing=True;S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_depth='32';S.view_settings.view_transform='Standard';S.render.filepath=str(W/'clean.exr');bpy.ops.render.render(write_still=True)
q=bpy.data.images.load(str(W/'clean.exr'));q.colorspace_settings.name='Non-Color';p=np.zeros(n*n*4,np.float32);q.pixels.foreach_get(p);p=p.reshape(n,n,4)[...,:3];print('## before/after mean',a.mean(),p.mean(),'max',p.max());np.save(W/'clean.npy',p)
