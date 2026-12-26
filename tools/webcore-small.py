"""python tools/webcore-small.py : the pictures of carriage 07 no larger than they show.
Rewrites public/webcore/y2k/*.glb, soft/*.webp and pages.webp in place; take the originals from git before running it again."""
import io,json,struct,glob,os
from PIL import Image
# colour, bumps, roughness: longest side in pixels. What hangs outside on the line is four metres away
SIZE={'dog':(768,512,384),'ivy-hang':(768,512,256),'ivy-wall':(768,512,256),'jeans':(512,512,256),'shirt':(512,512,256),'phone':(512,512,256),'violet':(384,256,256)}
def small(d,n,q):
    m=Image.open(io.BytesIO(d));m=m.convert('RGBA' if m.mode in('RGBA','LA','P') and 'A' in m.convert('RGBA').getbands() and m.convert('RGBA').getextrema()[3][0]<255 else 'RGB')
    if max(m.size)>n:m=m.resize((n*m.width//max(m.size),n*m.height//max(m.size)),Image.LANCZOS)
    o=io.BytesIO();m.save(o,'WEBP',quality=q,method=6);return min(o.getvalue(),d,key=len)
kind=lambda s:1 if s.endswith('normal') else 2 if s.endswith('rm') else 0
for f in glob.glob('public/webcore/y2k/*.glb'):
    name=os.path.basename(f)[:-4]
    if name not in SIZE:continue
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);bi=b[28+n:];new={}
    for im in J['images']:
        v=J['bufferViews'][im['bufferView']];k=kind(im['name']);new[im['bufferView']]=small(bi[v.get('byteOffset',0):][:v['byteLength']],SIZE[name][k],(76,82,72)[k])
    out=b''
    for i,v in enumerate(J['bufferViews']):
        d=new.get(i) or bi[v.get('byteOffset',0):][:v['byteLength']];out+=b'\0'*(-len(out)%8);v['byteOffset']=len(out);v['byteLength']=len(d);out+=d
    out+=b'\0'*(-len(out)%4);J['buffers'][0]['byteLength']=len(out);h=json.dumps(J,separators=(',',':'),ensure_ascii=False).encode();h+=b' '*(-len(h)%4)
    open(f,'wb').write(b'glTF'+struct.pack('<II',2,28+len(h)+len(out))+struct.pack('<I',len(h))+b'JSON'+h+struct.pack('<I',len(out))+b'BIN\0'+out);print(name,len(b)//1024,'->',(28+len(h)+len(out))//1024,'KB')
for f in glob.glob('public/webcore/soft/*.webp'):
    d=open(f,'rb').read();k=kind(f[:-5]);s=small(d,(1024,768,512)[k],(78,82,72)[k]);open(f,'wb').write(s);print(os.path.basename(f),len(d)//1024,'->',len(s)//1024,'KB')
# the still of the pages: what is printed on boxes, and what hangs there for the first moment
d=open('public/webcore/pages.webp','rb').read();s=small(d,2048,74);open('public/webcore/pages.webp','wb').write(s);print('pages',len(d)//1024,'->',len(s)//1024,'KB')
