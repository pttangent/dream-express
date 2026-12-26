"""blender -b -P blender/webcore_y2k.py -- phone dog ... : things of the year 2000 that were grown as models
(.work/things/tripo/<name>.glb), thinned to what a room can carry. What went with the triangles is baked back as
pictures. -> public/webcore/y2k/<name>.glb. Every one is in metres, stands on its own ground, front towards +z."""
import bpy,sys,math,bmesh,numpy as np
from pathlib import Path
from mathutils import Vector,Matrix
ROOT=Path(__file__).resolve().parents[1];A=sys.argv[sys.argv.index('--')+1:];OUT=ROOT/'public/webcore/y2k';OUT.mkdir(parents=True,exist_ok=True);TMP=ROOT/'.work/things/y2k';TMP.mkdir(parents=True,exist_ok=True)
# triangles, picture, height in metres (or length along x/y when negative axis given), turn about the vertical in degrees
W={'phone':(5000,1024,('z',.113)),'ivy-hang':(16000,1024,('z',1.25)),'ivy-wall':(12000,1024,('z',1.3)),
   'dog':(15000,1024,('x',.34)),'head':(26000,0,('z',1.42)),'shirt':(9000,1024,('z',.80)),'jeans':(8000,1024,('z',1.0)),'rubble':(9000,1024,('x',.9)),'chunk':(3500,512,('x',.34)),'violet':(1500,512,('z',.17))}
def go(name):
    tri,px,(ax,size)=W[name];bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
    f=ROOT/f'.work/things/tripo/{name}.glb';f=f if f.exists() else ROOT/f'.work/things/tripo/{name}.raw.glb'
    bpy.ops.import_scene.gltf(filepath=str(f));ms=[o for o in bpy.data.objects if o.type=='MESH'];bpy.ops.object.select_all(action='DESELECT')
    for o in ms:o.select_set(True)
    bpy.context.view_layer.objects.active=ms[0]
    if len(ms)>1:bpy.ops.object.join()
    hi=bpy.context.view_layer.objects.active;bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM');bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    # to its size, on the ground, its front (it came facing +x) towards the viewer
    v=np.zeros(len(hi.data.vertices)*3);hi.data.vertices.foreach_get('co',v);v=v.reshape(-1,3);lo,up=v.min(0),v.max(0);k=size/(up-lo)['xyz'.index(ax)];c=np.array([(lo[0]+up[0])/2,(lo[1]+up[1])/2,lo[2]]);v=(v-c)*k;v=np.stack([v[:,1],-v[:,0],v[:,2]],1);hi.data.vertices.foreach_set('co',v.ravel());hi.data.update()
    lowp=hi.copy();lowp.data=hi.data.copy();S.collection.objects.link(lowp);o=lowp;big=float((v.max(0)-v.min(0)).max())
    b=bmesh.new();b.from_mesh(o.data);bmesh.ops.remove_doubles(b,verts=b.verts,dist=big*2e-5);b.to_mesh(o.data);b.free()
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    if name=='head':
        # flowing metal has no chips and no cracks: one skin, drawn smooth
        m=o.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=.0075;bpy.ops.object.modifier_apply(modifier='r');m=o.modifiers.new('s','LAPLACIANSMOOTH');m.iterations=14;m.lambda_factor=.9;m.lambda_border=0;bpy.ops.object.modifier_apply(modifier='s')
    n=sum(len(p.vertices)-2 for p in o.data.polygons);d=o.modifiers.new('d','DECIMATE');d.ratio=min(1,tri/n);d.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d')
    try:bpy.ops.mesh.customdata_custom_splitnormals_clear()
    except Exception:pass
    bpy.ops.object.shade_smooth()
    if px:
        src=hi.data.materials[0];nt=src.node_tree;P=next(q for q in nt.nodes if q.type=='BSDF_PRINCIPLED')
        while o.data.uv_layers:o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='UVMap');bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.004,area_weight=.3);bpy.ops.object.mode_set(mode='OBJECT')
        S.render.engine='CYCLES';S.cycles.samples=4;S.cycles.use_denoising=False
        pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type='METAL';pr.get_devices()
        for q in pr.devices:q.use=True
        S.cycles.device='GPU'
        m=bpy.data.materials.new(name);m.use_nodes=True;T=m.node_tree;N=T.nodes;o.data.materials.clear();o.data.materials.append(m);tex={}
        def bake(k,kind,non):
            im=bpy.data.images.new(name+'_'+k,px,px);im.colorspace_settings.name='Non-Color' if non else 'sRGB';nd=N.new('ShaderNodeTexImage');nd.image=im;N.active=nd;tex[k]=nd
            bpy.ops.object.select_all(action='DESELECT');hi.select_set(True);o.select_set(True);bpy.context.view_layer.objects.active=o
            bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=.012*big,max_ray_distance=.03*big,margin=6);return nd
        E=nt.nodes.new('ShaderNodeEmission');out=next(q for q in nt.nodes if q.type=='OUTPUT_MATERIAL');old=out.inputs[0].links[0].from_socket
        def feed(sock):
            for l in list(E.inputs[0].links):nt.links.remove(l)
            if P.inputs[sock].links:nt.links.new(P.inputs[sock].links[0].from_socket,E.inputs[0])
            else:
                q=P.inputs[sock].default_value;E.inputs[0].default_value=(*q[:3],1) if hasattr(q,'__len__') else (q,q,q,1)
            nt.links.new(E.outputs[0],out.inputs[0])
        feed('Base Color');bake('color','EMIT',False);feed('Roughness');bake('rough','EMIT',True);feed('Metallic');bake('metal','EMIT',True);nt.links.new(old,out.inputs[0]);bake('normal','NORMAL',True)
        # roughness and bare metal share a picture, as the format wants it
        r=np.zeros(px*px*4,np.float32);tex['rough'].image.pixels.foreach_get(r);q=np.zeros(px*px*4,np.float32);tex['metal'].image.pixels.foreach_get(q);r=r.reshape(-1,4);q=q.reshape(-1,4);w=np.ones_like(r);w[:,0]=1;w[:,1]=r[:,0];w[:,2]=q[:,0]
        rm=bpy.data.images.new(name+'_rm',px,px);rm.colorspace_settings.name='Non-Color';rm.pixels.foreach_set(w.ravel());print('##',name,'metal',q[:,0].mean().round(3),'rough',r[:,0].mean().round(3))
        for k,im in (('color',tex['color'].image),('rm',rm),('normal',tex['normal'].image)):im.filepath_raw=str(TMP/f'{name}_{k}.png');im.file_format='PNG';im.save()
        B=next(q for q in N if q.type=='BSDF_PRINCIPLED');T.links.new(tex['color'].outputs[0],B.inputs['Base Color']);nr=N.new('ShaderNodeTexImage');nr.image=rm;sp=N.new('ShaderNodeSeparateColor');T.links.new(nr.outputs[0],sp.inputs[0]);T.links.new(sp.outputs[1],B.inputs['Roughness']);T.links.new(sp.outputs[2],B.inputs['Metallic']);nm=N.new('ShaderNodeNormalMap');T.links.new(tex['normal'].outputs[0],nm.inputs[1]);T.links.new(nm.outputs[0],B.inputs['Normal'])
        for k in ('rough','metal'):N.remove(tex[k])
    else:o.data.materials.clear();m=bpy.data.materials.new(name);o.data.materials.append(m)
    bpy.data.objects.remove(hi);o.name=name;o.data.name=name;bpy.ops.object.select_all(action='DESELECT');o.select_set(True)
    if name=='dog':
        bpy.ops.wm.save_as_mainfile(filepath=str(TMP/'dog.blend'));print('## dog waits for its joints');return
    bpy.ops.export_scene.gltf(filepath=str(OUT/f'{name}.glb'),use_selection=True,export_format='GLB',export_yup=True,export_image_format='WEBP',export_image_quality=82,export_draco_mesh_compression_enable=True,export_draco_position_quantization=14)
    v=np.zeros(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',v);v=v.reshape(-1,3);print('##',name,n,'->',len(o.data.polygons),(v.max(0)-v.min(0)).round(3),(OUT/f'{name}.glb').stat().st_size//1024,'KB')
for a in A:go(a)
