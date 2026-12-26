"""Models that come with five million triangles, made light enough for a web page.

    python tools/slim.py <folder with the originals> name:triangles:pixels[:plain] ...

The way it is done for games: a coarse shape is made from the fine one, spread out flat anew, and then
every texel of it looks straight up and down for the fine surface and takes over what it finds there:
colour, roughness, metal and which way it faces. How open each place lies is added on the way.
plain: of the colour only scratches and dirt are kept, around a mean of a half, so that it can be
painted in any colour and carries no light that was painted on.
Writes public/platform/<name>.glb, or to another folder: TO=public/bloom. Needs numpy scipy pillow xatlas embreex fast-simplification.
"""
import io,json,os,struct,sys,time
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt,gaussian_filter
import xatlas,fast_simplification
from embreex import rtcore_scene as rt
from embreex.mesh_construction import TriangleMesh
Image.MAX_IMAGE_PIXELS=None
unit=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-20)
dot=lambda a,b:np.einsum('ij,ij->i',a,b)

def read(path):
    b=open(path,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);s=28+n
    view=lambda i:(s+j['bufferViews'][i].get('byteOffset',0),j['bufferViews'][i]['byteLength'])
    def acc(i):
        a=j['accessors'][i];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];t={5126:np.float32,5125:np.uint32,5123:np.uint16}[a['componentType']]
        return np.frombuffer(b,t,a['count']*k,view(a['bufferView'])[0]+a.get('byteOffset',0)).reshape(-1,k)
    assert len(j['meshes'])==1 and len(j['meshes'][0]['primitives'])==1,'more than one part'
    p=j['meshes'][0]['primitives'][0];m=j['materials'][p['material']];q=m['pbrMetallicRoughness']
    def pic(t):o,l=view(j['images'][j['textures'][t['index']]['source']]['bufferView']);return np.asarray(Image.open(io.BytesIO(b[o:o+l])).convert('RGB'),np.float32)/255
    a=p['attributes'];return acc(a['POSITION']),acc(a['NORMAL']),acc(a['TEXCOORD_0']),acc(p['indices']).reshape(-1,3).astype(np.int64),pic(q['baseColorTexture']),pic(q['metallicRoughnessTexture']),pic(m['normalTexture'])

def sample(im,uv):
    h,w=im.shape[:2];x=uv[:,0]*w-.5;y=uv[:,1]*h-.5;i=np.floor(x).astype(int);k=np.floor(y).astype(int);f=(x-i)[:,None].astype(np.float32);g=(y-k)[:,None].astype(np.float32)
    at=lambda a,b:im[np.clip(k+b,0,h-1),np.clip(i+a,0,w-1)]
    return (at(0,0)*(1-f)+at(1,0)*f)*(1-g)+(at(0,1)*(1-f)+at(1,1)*f)*g

def raster(uv,F,S):
    """Which triangle covers each texel, and where in it"""
    face=np.full((S,S),-1,np.int32);bary=np.zeros((S,S,2),np.float32);Q=uv[F]*S-.5
    lo=np.maximum(np.ceil(Q.min(1)-.01).astype(int),0);hi=np.minimum(np.floor(Q.max(1)+.01).astype(int),S-1)
    for t in range(len(F)):
        (x0,y0),(x1,y1)=lo[t],hi[t]
        if x1<x0 or y1<y0:continue
        a,b,c=Q[t];d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-12:continue
        X=np.arange(x0,x1+1)-a[0];Y=(np.arange(y0,y1+1)-a[1])[:,None];u=(X*(c[1]-a[1])-Y*(c[0]-a[0]))/d;v=(Y*(b[0]-a[0])-X*(b[1]-a[1]))/d
        m=(u>=-1e-4)&(v>=-1e-4)&(u+v<=1.0001)
        face[y0:y1+1,x0:x1+1][m]=t;bary[y0:y1+1,x0:x1+1][m]=np.stack([u,v],-1)[m]
    return face,bary

def slim(folder,name,tris,px,plain=False):
    t0=time.time();P,N,U,I,colour,orm,bump=read(f'{folder}/{name}.glb')
    # corners that only a seam in the picture had parted are one again
    size=float((P.max(0)-P.min(0)).max());k=np.round(P/size*2**20).astype(np.int64);k-=k.min(0);key=(k[:,0]<<42)|(k[:,1]<<21)|k[:,2]
    _,first,back=np.unique(key,return_index=True,return_inverse=True);W=P[first];G=back.reshape(-1)[I];G=G[(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2])&(G[:,0]!=G[:,2])]
    p,f=fast_simplification.simplify(W.astype(np.float32),G.astype(np.int32),target_count=tris,agg=4);p=p.astype(np.float64);f=f.astype(np.int64)
    cross=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);f=f[np.linalg.norm(cross,axis=1)>1e-12*size*size]
    # slopes, by how wide each corner of a triangle is
    def slopes(p,f):
        n=np.zeros_like(p);fn=unit(np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]))
        for a in range(3):x=unit(p[f[:,(a+1)%3]]-p[f[:,a]]);y=unit(p[f[:,(a+2)%3]]-p[f[:,a]]);np.add.at(n,f[:,a],fn*np.arccos(np.clip(dot(x,y),-1,1))[:,None])
        # a corner between two sides back to back would face nowhere, and black out whatever mirrors it
        n=unit(n);lost=np.linalg.norm(n,axis=1)<.5;one=np.zeros_like(p);one[:]=[0,1,0];one[f.ravel()]=np.repeat(fn,3,0);n[lost]=one[lost];n[np.linalg.norm(n,axis=1)<.5]=[0,1,0]
        return n
    n=slopes(p,f)
    at=xatlas.Atlas();at.add_mesh(p.astype(np.float32),f.astype(np.uint32),n.astype(np.float32));c=xatlas.ChartOptions();c.max_iterations=4;c.normal_deviation_weight=1.2;c.normal_seam_weight=1.;o=xatlas.PackOptions();o.resolution=px;o.padding=max(3,px//340);o.bilinear=True;o.rotate_charts=True
    at.generate(c,o);vm,F,uv=at[0];F=F.astype(np.int64);uv=uv.astype(np.float64);p=p[vm];n=n[vm]
    S=2048 if px<=1024 else px;face,bary=raster(uv,F,S);on=face>=0;ft=face[on];b=bary[on].astype(np.float64);w=np.stack([1-b.sum(1),b[:,0],b[:,1]],1)
    mix=lambda a,F_,w_:np.einsum('ij,ijk->ik',w_,a[F_])
    at_=mix(p,F[ft],w);dn=unit(mix(n,F[ft],w))
    scene=rt.EmbreeScene();TriangleMesh(scene,P[I].astype(np.float32))
    eps=size*2e-4
    def shoot(s):
        r=scene.run((at_-dn*s*eps).astype(np.float32),(dn*s).astype(np.float32),query='INTERSECT',output=1);h=r['primID'].astype(np.int64);d=np.where(h>=0,r['tfar'],1e9);return h,np.where(h>=0,r['u'],0),np.where(h>=0,r['v'],0),np.abs(d-eps)
    A,B=shoot(1.),shoot(-1.)
    # of the two take the nearer one, unless it is the far side of something thin
    faces=lambda h:dot(unit(np.cross(P[I[h,1]]-P[I[h,0]],P[I[h,2]]-P[I[h,0]]).astype(np.float64)),dn)
    ca=A[3]+np.where(faces(np.maximum(A[0],0))>.1,0,size*.2);cb=B[3]+np.where(faces(np.maximum(B[0],0))>.1,0,size*.2);pick=ca<cb
    h=np.where(pick,A[0],B[0]);u=np.where(pick,A[1],B[1]);v=np.where(pick,A[2],B[2]);cost=np.minimum(ca,cb);good=(h>=0)&(cost<size*.04)
    h=np.maximum(h,0);T=I[h];w=np.stack([1-u-v,u,v],1).astype(np.float64)
    muv=mix(U.astype(np.float64),T,w);fn=unit(mix(N.astype(np.float64),T,w))
    # the slope painted on the original, turned into the room
    e1=(P[T[:,1]]-P[T[:,0]]).astype(np.float64);e2=(P[T[:,2]]-P[T[:,0]]).astype(np.float64);d1=(U[T[:,1]]-U[T[:,0]]).astype(np.float64);d2=(U[T[:,2]]-U[T[:,0]]).astype(np.float64)
    s=np.sign(d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1])[:,None];tx=(e1*d2[:,1:]-e2*d1[:,1:])*s;ty=(e2*d1[:,:1]-e1*d2[:,:1])*s
    tx=unit(tx-fn*dot(fn,tx)[:,None]);ty=unit(ty-fn*dot(fn,ty)[:,None]);q=sample(bump,muv)*2-1
    wn=unit(tx*q[:,:1]-ty*q[:,1:2]+fn*np.maximum(q[:,2:],.05))
    # and back again onto the coarse shape, the very way three.js will undo it
    tri=F[ft];e1=p[tri[:,1]]-p[tri[:,0]];e2=p[tri[:,2]]-p[tri[:,0]];d1=uv[tri[:,1]]-uv[tri[:,0]];d2=uv[tri[:,2]]-uv[tri[:,0]];x=np.cross(e2,dn);y=np.cross(dn,e1)
    tx=x*d1[:,:1]+y*d2[:,:1];ty=x*d1[:,1:]+y*d2[:,1:];r=np.sqrt(np.maximum(np.maximum(dot(tx,tx),dot(ty,ty)),1e-30))[:,None];tx/=r;ty/=r
    a,b_,c_=dot(tx,tx),dot(tx,ty),dot(ty,ty);det=np.maximum(a*c_-b_*b_,1e-6);m,l=dot(wn,tx),dot(wn,ty);nt=unit(np.stack([(m*c_-l*b_)/det,-(l*a-m*b_)/det,np.maximum(dot(wn,dn),.08)],1))
    # how much of the sky each place sees
    near=mix(P.astype(np.float64),T,w);k=S//px if px<=1024 else 1;yy,xx=np.nonzero(on);sub=np.nonzero((yy%2==0)&(xx%2==0))[0];rng=np.random.default_rng(3);open_=np.zeros(len(sub));R=48
    n0=wn[sub];z=np.where(np.abs(n0[:,2:])<.9,np.array([[0,0,1.]]),np.array([[1.,0,0]]));x0=unit(np.cross(z,n0));y0=np.cross(n0,x0);start=(near[sub]+fn[sub]*size*.0015).astype(np.float32)
    for i in range(R):
        phi=(i*.618034+rng.random(len(sub)))*2*np.pi;r=np.sqrt((i+rng.random(len(sub)))/R);dd=(x0*(r*np.cos(phi))[:,None]+y0*(r*np.sin(phi))[:,None]+n0*np.sqrt(1-r*r)[:,None]).astype(np.float32)
        far=scene.run(start,dd,query='INTERSECT',output=1);t=np.where(far['primID']>=0,far['tfar'],1e9);open_+=np.clip(t/(size*.45),0,1)
    ao=np.ones((S,S),np.float32);small=np.zeros((S//2,S//2),np.float32);have=np.zeros_like(small,bool);small[yy[sub]//2,xx[sub]//2]=open_/R;have[yy[sub]//2,xx[sub]//2]=True
    ix=distance_transform_edt(~have,return_distances=False,return_indices=True);small=small[tuple(ix)];ao=np.asarray(Image.fromarray(small).resize((S,S),Image.BICUBIC))
    col=np.zeros((S,S,3),np.float32);rm=np.zeros_like(col);nm=np.zeros_like(col);ok=np.zeros((S,S),bool);ok[on]=good
    col[on]=sample(colour,muv);rm[on]=sample(orm,muv);nm[on]=nt;ix=tuple(distance_transform_edt(~ok,return_distances=False,return_indices=True));col,rm,nm=col[ix],rm[ix],nm[ix];rm[...,0]=np.clip(ao,0,1)
    if S!=px:h=lambda a:a.reshape(px,S//px,px,S//px,3).mean((1,3));col=h(col**2.2)**(1/2.2);rm=h(rm);nm=h(nm)
    nm=unit(nm)*.5+.5
    def web(a,q):f_=io.BytesIO();Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f_,'WEBP',quality=q,method=6);return f_.getvalue()
    if plain:
        light=(col**2.2)@[.2126,.7152,.0722];even=gaussian_filter(light,px/40);col=np.repeat(np.clip(.5*light/np.maximum(even,1e-3),0,1)[...,None],3,2)**(1/2.2)
    if px>1024:g=lambda a:a.reshape(px//2,2,px//2,2,3).mean((1,3));rm=g(rm)
    pics=[web(col,80),web(rm,74),web(nm,80)]
    # positions in 16 bits, slopes in 8, places in the picture in 16
    lo,hi=p.min(0),p.max(0);mid=(lo+hi)/2;half=float((hi-lo).max()/2);C=len(p)
    qp=np.zeros((C,4),np.int16);qp[:,:3]=np.round((p-mid)/half*32767);qn=np.zeros((C,4),np.int8);qn[:,:3]=np.round(n*127);qu=np.round(np.clip(uv,0,1)*65535).astype(np.uint16);ix=F.astype(np.uint16 if C<65536 else np.uint32).ravel()
    chunks=[qp.tobytes(),qn.tobytes(),qu.tobytes(),ix.tobytes(),*pics];views=[];o_=0
    for i,c in enumerate(chunks):views.append(dict(buffer=0,byteOffset=o_,byteLength=len(c),**([dict(byteStride=8,target=34962),dict(byteStride=4,target=34962),dict(byteStride=4,target=34962),dict(target=34963)][i] if i<4 else {})));o_+=(len(c)+3)&~3
    j=dict(asset=dict(version='2.0',generator='Tripo, then tools/slim.py'),extensionsUsed=['KHR_mesh_quantization','EXT_texture_webp'],extensionsRequired=['KHR_mesh_quantization','EXT_texture_webp'],scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0,name=name,translation=mid.tolist(),scale=[half]*3)],
        meshes=[dict(primitives=[dict(attributes=dict(POSITION=0,NORMAL=1,TEXCOORD_0=2),indices=3,material=0)])],materials=[dict(name=name,normalTexture=dict(index=2),occlusionTexture=dict(index=1),pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicRoughnessTexture=dict(index=1)))],
        textures=[dict(extensions=dict(EXT_texture_webp=dict(source=i))) for i in range(3)],images=[dict(bufferView=i,mimeType='image/webp') for i in (4,5,6)],
        accessors=[dict(bufferView=0,componentType=5122,normalized=True,count=C,type='VEC3',min=qp[:,:3].min(0).tolist(),max=qp[:,:3].max(0).tolist()),dict(bufferView=1,componentType=5120,normalized=True,count=C,type='VEC3'),dict(bufferView=2,componentType=5123,normalized=True,count=C,type='VEC2'),dict(bufferView=3,componentType=5123 if C<65536 else 5125,count=len(ix),type='SCALAR')],bufferViews=views,buffers=[dict(byteLength=o_)])
    js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);bin_=b''.join(c+b'\0'*(-len(c)%4) for c in chunks)
    out=f"{os.environ.get('TO','public/platform')}/{name}.glb";open(out,'wb').write(b'glTF'+struct.pack('<II',2,28+len(js)+len(bin_))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(bin_))+b'BIN\0'+bin_)
    print(f'{name:8} {len(I)} -> {len(F)} triangles, {C} corners, {on.mean()*100:.0f}% of the picture used, {(~good).mean()*100:.2f}% not found, {os.path.getsize(out)//1024} KB, {time.time()-t0:.0f} s   box',*(f'{v:.3f}' for v in lo),'/',*(f'{v:.3f}' for v in hi),flush=True)

if __name__=='__main__':
    for job in sys.argv[2:]:a,b,c,*d=job.split(':');slim(sys.argv[1],a,int(b),int(c),*(x=='plain' for x in d))
