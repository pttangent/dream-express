"""Makes what the exhibition sends over the line smaller, without its looking any different.
    python tools/shrink.py                 whatever has been baked, modelled or painted anew since
    python tools/shrink.py carpet gi/5     only what has this in its name
    python tools/shrink.py --again carpet  once more from the original, after the figure below has been changed
    python tools/shrink.py --originals trauma/tex   puts the originals back into public/, for a tool that wants to read them;
                                           the next run without anything takes them away again
Needs Pillow 11.3 or later (AVIF), numpy and scipy. See docs/size.md.

Originals are not kept beside the results: they are in the history, at ORIGINALS. A new original put into public/ under
its old name comes first; it is converted and taken away again. Numbers (.bin, .glb) keep their name, src/download.js
sees by itself whether they have been packed."""
import io,json,struct,subprocess,sys,zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from slimcoding import Slim
Image.MAX_IMAGE_PIXELS=None
ROOT=Path(__file__).resolve().parent.parent;PUBLIC=ROOT/'public';ORIGINALS='616bf95'
THREADS=2;LANES=3     # cores in use: the one times the other

# ---- pictures: original, and how good (100 is all of it). They become .avif, with every channel as fine as the others.
# WHOLE: not a point may change; these become .webp.
# The figure was found by looking at the room, not at the picture: see docs/size.md.
WHOLE=None
PICTURES={      # the least it may be: enough() raises it
    # 05: photographs of wood, wool and paper
    'bedroom/carpet.jpg':72,'bedroom/posters.jpg':78,
    'bedroom/walnut_veneer_diff_2k.jpg':86,'bedroom/walnut_veneer_rough_1k.jpg':74,'bedroom/walnut_veneer_nor_gl_1k.jpg':82,
    **{f'bedroom/weaves/{n}_1k.jpg':q for n,q in dict(brown_leather_nor_gl=68,brown_leather_rough=60,cotton_jersey_nor_gl=66,cotton_jersey_rough=55,
        poly_wool_herringbone_nor_gl=66,poly_wool_herringbone_rough=55,rough_linen_nor_gl=66,rough_linen_rough=55,rough_linen_ao=55,terry_cloth_nor_gl=66,
        terry_cloth_ao=55,white_plaster_02_nor_gl=76,wool_boucle_nor_gl=66,wool_boucle_rough=55,wool_boucle_ao=55).items()},
    **{f'bedroom/planets/{n}.jpg':68 for n in ('earth_clouds','earth_daymap','jupiter','mars','moon','saturn','sun')},
    # 06: only the tiles; prints and charts are named in the model
    **{f'trauma/tex/{n}{k}.jpg':q for n,q in dict(cloth=70,crease=74,floor=72,leather=74,metal=88,paint=86,paper=84,wall=78,wood=76).items() for k in ('','_nr')},
    'trauma/tex/wet.png':WHOLE,                # where the water stands: measured, not photographed, and its rim is thin
    # 01 to 03. What is not in this list was .webp of the right size already, and with its grain kept there was next to
    # nothing to be had: tiles and models of 00 and 01, cardboard and foil, everything of 08, bills of 11, the jigsaw
    'flora/form.webp':68,'flora/skin.webp':70,'stone/parquet.webp':66,'stone/parquet-n.webp':66,
}
# ---- models: floating-point corners to steps of (metres, of a normal, of a uv, of a colour), pictures inside to this quality
MODELS={
    **{f'bedroom/{n}.glb':64 for n in ('hardware','apollo','toys/bus')},
}

def original(name):
    f=PUBLIC/name
    if f.exists():
        b=f.read_bytes()
        if b[:4]!=b'slim':return b,True
    if not AGAIN:return None,False
    r=subprocess.run(['git','-C',str(ROOT),'show',f'{ORIGINALS}:public/{name}'],capture_output=True)
    if r.returncode:raise SystemExit('no original of '+name)
    return r.stdout,False

def avif(i,q,speed=2):
    f=io.BytesIO();i.save(f,'AVIF',quality=q,speed=speed,subsampling='4:4:4',max_threads=THREADS);return f.getvalue()

# A faint grain is the first thing that is smoothed away, and nothing that measures errors complains. So it is asked how
# much of the relief is still there, for detail of one, two, four and eight points across, in every channel that has any
# (more than half a step of 255; the blue of a plain normal map follows from the other two and is not asked);
# and as long as it is too little the figure goes up.
KEEP=[(.5,.75),(1,.90),(2,.93),(4,.95)]
def kept(a,b,plain):
    a,b=(np.asarray(x,np.float32).reshape(x.height,x.width,-1) for x in (a,b));worst=1
    for c in range(2 if plain else a.shape[2]):
        for size,least in KEEP:
            A,B=(gaussian_filter(x[...,c],size)-gaussian_filter(x[...,c],2*size) for x in (a,b));v=(A*A).mean()
            if v>.25:worst=min(worst,(A*B).mean()/v/least)
    return worst
def enough(i,q,plain):
    w,h=(min(768,n) for n in i.size);x,y=(i.width-w)//2,(i.height-h)//2;part=i.crop((x,y,x+w,y+h))
    while q<96 and kept(part,Image.open(io.BytesIO(avif(part,q,6))).convert(i.mode),plain)<1:q+=4
    return min(q,96)

def picture(name,q):
    out=PUBLIC/(name.rsplit('.',1)[0]+('.webp' if q is WHOLE else '.avif'));b,fresh=original(name)
    if b is None:return
    i=Image.open(io.BytesIO(b));alpha='A' in i.getbands();i=i.convert('L' if i.mode=='L' else 'RGBA' if alpha else 'RGB');
    if q is WHOLE:f=io.BytesIO();i.save(f,'WEBP',lossless=True,quality=100,method=6,exact=True);r=f.getvalue()
    else:q=enough(i,q,'_nor_' in name);r=avif(i,q)
    out.write_bytes(r)
    if fresh:(PUBLIC/name).unlink()
    return f'{name}  at {q or "all of it"}',len(b),len(r)

def put(name,b,s):(PUBLIC/name).write_bytes(s);return name,len(b),len(s)

# ---- baked light: two sheets and two volumes, each volume six directions one behind the other
def light(name,plan):
    b,_=original(name)
    if b is None:return
    a=np.frombuffer(b,np.uint8);w,h,x,y,z=plan;s=Slim();o=0
    lamp=name.endswith('-lamp.bin');sheets,volumes=(1,1) if lamp else (2,2)
    if len(a)!=sheets*w*h*3+volumes*x*y*z*18:raise SystemExit(f'{name} does not belong to the plan as it is now')
    for _ in range(sheets):s.grid(a[o:o+w*h*3].reshape(1,h,w,3));o+=w*h*3
    for _ in range(volumes*6):s.grid(a[o:o+x*y*z*3].reshape(z,y,x,3));o+=x*y*z*3
    return put(name,b,s.bytes())
def stone(name):
    b,_=original(name)
    if b is None:return
    a=np.frombuffer(b,np.uint8).reshape(2,-1,3);s=Slim();s.list(a[0]);s.list(a[1]);return put(name,b,s.bytes())
def plans():
    code="import('./src/rooms.js').then(m=>{const o={};for(let i=0;i<13;i++){const p=m.planFor(i);if(p?.atlasWidth)o[i]=[p.atlasWidth,p.atlasHeight,...p.grid]}console.log(JSON.stringify(o));process.exit()})"
    return {int(k):v for k,v in json.loads(subprocess.run(['node','-e',code],cwd=ROOT,capture_output=True,check=True).stdout).items()}

# ---- the clouds. Their fourth channel is a noise that can be worked out there as well as here: only what is left over is sent
def noise():
    n=42;m=0xffffffff
    def h(x,y,z):
        a=(x*1973+y*9277+z*26699+0xf89124aa)&m;a=((a^(a>>16))*0x45d9f3b)&m;a=((a^(a>>16))*0x45d9f3b)&m;return ((a^(a>>16))>>8)/16777216.
    def at(k,per):t=np.arange(k)*per;i=np.floor(t).astype(np.int64);f=t-i;return i,f*f*(3-2*f)
    i,u=at(160,n/160);j,v=at(64,n/64);k,w=at(160,n/160)
    z,y,x=np.ix_(k,j,i);U,V,W=u[None,None],v[None,:,None],w[:,None,None];c=lambda a,b,d:h((x+a)%n,y+b,(z+d)%n).astype(float);mix=lambda a,b,r:a+r*(b-a)
    return np.floor(255*mix(mix(mix(c(0,0,0),c(1,0,0),U),mix(c(0,1,0),c(1,1,0),U),V),mix(mix(c(0,0,1),c(1,0,1),U),mix(c(0,1,1),c(1,1,1),U),V),W)+.5).astype(np.int64)
def weather(name='weather.bin'):
    b,_=original(name)
    if b is None:return
    a=np.frombuffer(b,np.uint8).reshape(160,64,160,4).copy();a[...,3]=(a[...,3].astype(np.int64)-noise())&255
    print('clouds: the noise is off in',int((a[...,3]!=0).sum()),'places');s=Slim();s.grid(a);s.noise(160,64,160,42,3);return put(name,b,s.bytes())

# ---- how much small things on a surface keep the light from it: a sheet for the flat parts, and a figure for every other corner
def contact(name='bedroom/contact.ocd'):
    b,fresh=original(name)
    if b is None:return
    d=zlib.decompress(b);w,h,n=(int(v) for v in np.frombuffer(d[4:16],np.uint32));o=16+4*n
    sheet=np.frombuffer(d[o:o+w*h],np.uint8).reshape(h,w);rest=np.frombuffer(d[o+w*h:],np.uint8)
    s=Slim();s.raw(d[:o]);s.list(np.minimum(255,(rest.astype(int)+1)//3*3).astype(np.uint8));s=s.bytes();r=avif(Image.fromarray(sheet),90)
    (PUBLIC/'bedroom/contact.bin').write_bytes(s);(PUBLIC/'bedroom/contact.avif').write_bytes(r)
    if fresh:(PUBLIC/name).unlink()
    return name,len(b),len(s)+len(r)

# ---- volumes of bytes
def volume(name,shapes):
    b,_=original(name)
    if b is None:return
    a=np.frombuffer(b,np.uint8);s=Slim();o=0
    for q in shapes:n=int(np.prod(q));s.grid(a[o:o+n].reshape(q));o+=n
    assert o==len(a),name;return put(name,b,s.bytes())

# ---- models. What comes out again is an ordinary .glb with the same accessors; only its numbers went over the line shorter
STEP={'POSITION':2e-5,'NORMAL':1/1024,'TANGENT':1/1024,'COLOR_0':1/1023,'TEXCOORD_0':1/16384,'TEXCOORD_1':1/16384}
def model(name,q):
    b,_=original(name)
    if b is None:return
    n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);body=b[28+n:];views=j['bufferViews'];used={}
    for m in j.get('meshes',[]):
        for p in m['primitives']:
            for k,i in p['attributes'].items():used[i]=k
            if 'indices' in p:used[p['indices']]='index'
    SIZE={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};COUNT={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4};inside={}
    for i,a in enumerate(j['accessors']):inside.setdefault(a['bufferView'],[]).append((a.get('byteOffset',0),i))
    pictures={i['bufferView']:i for i in j.get('images',[]) if 'bufferView' in i};out=Slim();blocks=[];at=0
    # pictures first, for they change their length
    data={}
    for k,v in enumerate(views):
        d=body[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
        if k in pictures and q:
            i=Image.open(io.BytesIO(d));i=i.convert('RGBA' if 'A' in i.getbands() else 'RGB');r=avif(i,enough(i,q,False))
            if len(r)<len(d):
                d=r;pictures[k]['mimeType']='image/avif'
        data[k]=d;v['byteOffset']=at;v['byteLength']=len(d);at+=len(d)+(-len(d)%4)
    changed={j['images'].index(i) for i in pictures.values() if i['mimeType']=='image/avif'}
    for t in j.get('textures',[]):
        i=t.get('source',t.get('extensions',{}).get('EXT_texture_webp',{}).get('source'))
        if i in changed:t.pop('source',None);t['extensions']={'EXT_texture_avif':{'source':i}}
    if changed:
        for k in ('extensionsUsed','extensionsRequired'):
            e=[x for x in j.get(k,[]) if x!='EXT_texture_webp' or any('EXT_texture_webp' in t.get('extensions',{}) for t in j['textures'])]
            if k=='extensionsUsed':e.append('EXT_texture_avif')
            j[k]=e
            if not e:del j[k]
    j['buffers'][0]['byteLength']=at;h=json.dumps(j,separators=(',',':')).encode();h+=b' '*(-len(h)%4)
    out.raw(b'glTF'+struct.pack('<II',2,28+len(h)+at)+struct.pack('<I',len(h))+b'JSON'+h+struct.pack('<I',at)+b'BIN\0')
    for k,v in enumerate(views):
        d=data[k];pos=0;stride=v.get('byteStride')
        parts=sorted(inside.get(k,[]))
        tight=all(not stride or stride==SIZE[j['accessors'][i]['componentType']]*COUNT[j['accessors'][i]['type']] for _,i in parts)
        if parts and tight:
            for o,i in parts:
                a=j['accessors'][i];w=COUNT[a['type']];z=SIZE[a['componentType']];out.raw(d[pos:o]);e=d[o:o+a['count']*w*z];pos=o+len(e)
                if a['componentType']==5126 and used.get(i) in STEP:out.fixed(np.frombuffer(e,np.float32).reshape(-1,w),STEP[used[i]])
                else:out.list(np.frombuffer(e,np.uint8).reshape(a['count'],-1))
        elif parts and stride:                        # corners written one behind the other: every byte of a corner is a column
            m=len(d)//stride;out.list(np.frombuffer(d[:m*stride],np.uint8).reshape(m,stride));pos=m*stride
        out.raw(d[pos:]+bytes(-len(d)%4))
    return put(name,b,out.bytes())

def jobs():
    for n,q in PICTURES.items():yield n,lambda n=n,q=q:picture(n,q)
    for n,q in MODELS.items():yield n,lambda n=n,q=q:model(n,q)
    P=plans()
    for f in sorted((PUBLIC/'gi').glob('*.bin')):
        n='gi/'+f.name;i=f.stem.split('-')[0]
        if n.endswith('-stone.bin'):yield n,lambda n=n:stone(n)
        elif i.isdigit():yield n,lambda n=n,i=int(i):light(n,P[i])
    yield 'weather.bin',weather
    yield 'bedroom/contact.ocd',contact
    yield 'last/coat.bin',lambda:volume('last/coat.bin',[(56,245,97,1)])
    yield 'last/head.bin',lambda:volume('last/head.bin',[(36,44,32,1),(64,64,64,4)])

if __name__=='__main__':
    AGAIN='--again' in sys.argv;only=[a for a in sys.argv[1:] if not a.startswith('--')]
    names=[n for n in (*PICTURES,*MODELS,'bedroom/contact.ocd') if not only or any(o in n for o in only)]
    if '--originals' in sys.argv:
        AGAIN=True
        for n in names:(PUBLIC/n).write_bytes(original(n)[0])
        raise SystemExit(f'{len(names)} originals are back')
    todo=[f for n,f in jobs() if not only or any(o in n for o in only)];a=b=0
    with ThreadPoolExecutor(LANES) as e:
        for r in e.map(lambda f:f(),todo):
            if r:print(f'{r[1]/1000:8.0f} K -> {r[2]/1000:7.0f} K  {r[0]}',flush=True);a+=r[1];b+=r[2]
    print(f'{a/1e6:.2f} MB -> {b/1e6:.2f} MB')
