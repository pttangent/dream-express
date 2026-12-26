"""How far is each material of room 06 from the real one?
  python3 tools/trauma-measure.py [folder of an older version: kit, room, tex, traumaRoom.js, room6.json]
Reflectance is what leaves the surface: pigment of the vertices times the mean of the tile, weighted by area.
References: physicallybased.info (CC0) where it lists the material, marked *; the others are the usual
figures for that finish and are only a guide."""
import sys,re,json,importlib.util,numpy as np
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
# name: (what it stands for, reflectance linear or None = free pigment, highest it may be, roughness, metal)
REF={'floor':('polished terrazzo',None,.80,.18,0),'wall':('matt emulsion',None,.87,.55,0),'wood':('lacquered maple',(.62,.45,.30),.80,.33,0),'paint':('powder coat',None,.87,.30,0),
 'metal':('stainless steel, brushed *',(.669,.639,.598),1,.28,1),'alu':('anodised aluminium',(.775,.79,.80),1,.34,1),'chrome':('chromium *',(.654,.685,.701),1,.08,1),'cloth':('cotton',None,.88,.90,0),'plain':('moulded ABS',None,.87,.35,0),'rubber':('rubber *',None,.80,.70,0),
 'paper':('office paper *',(.794,.834,.884),.884,.80,0),'crease':('office paper, crumpled *',(.794,.834,.884),.884,.80,0),'ceramic':('porcelain *',(.745,.745,.723),.77,.05,0),'polish':('glossy plastic',None,.87,.09,0),'satin':('satin ribbon',None,.87,.36,0),
 'bone':('PVC teaching model',None,.80,.45,0),'leaf':('petal, leaf',None,.80,.45,0),'chalk':('chalk',None,.90,.95,0),'ball':('pebbled rubber',None,.80,.58,0)}
def lin(p):return np.where(p<=.04045,p/12.92,((p+.055)/1.055)**2.4)
def load(base,tex,room,js):
    for m in ('trauma_kit','trauma_room'):sys.modules.pop(m,None)
    sys.path.insert(0,str(base));import trauma_kit as K
    src=(base/'trauma_room.py').read_text().replace("ROOT/'.work/room6.json'",repr(str(room)));exec(compile(src,'room','exec'),ns:={'__file__':str(ROOT/'blender/trauma_room.py'),'__name__':'trauma_room'});ns['build']();sys.path.pop(0)
    t=js.read_text();F={}
    for k,v in re.findall(r"(\w+):\[('[^\]]+)\]",t[t.index('const FINISH'):t.index('const PRINT')]):
        v=v.split(',');F[k]=(v[0].strip("'"),float(v[2]),float(v[3]))
    even='const MEAN' in t;M=dict((k,float(v)) for k,v in re.findall(r'(\w+):([\d.]+)',t[t.index('const MEAN'):t.index('const PRINT')])) if even else {}
    out={}
    for (kind,n),b in K.parts.items():
        if n not in F or n=='floor' and False:continue
        P=np.concatenate(b['P']);C=np.concatenate(b['C']);f=np.concatenate(b['F']);a=np.linalg.norm(np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]),axis=1)/2;c=C[f].mean(1);o=out.setdefault(n,[0,0,0]);o[0]+=a.sum();o[1]=o[1]+(c*a[:,None]).sum(0);o[2]=max(o[2],float(np.percentile(c.max(1),99)))
    R={}
    for n,(a,s,top) in out.items():
        tile,ro,me=F[n];i=np.array(Image.open(tex/f'{tile}.jpg').convert('RGB'),float)/255;m=lin(i).reshape(-1,3).mean(0);nr=np.array(Image.open(tex/f'{tile}_nr.jpg').convert('RGB'),float)/255;b=nr[...,2]
        rough=float(np.mean(b*2*(.5 if n=='floor' else ro/(2*M[tile]) if M else ro)));R[n]=(a,s/a*m,top*float(m.max()),rough,me)
    return R
def score(n,v):
    what,col,cap,ro,me=REF[n];a,c,top,r,m=v;d=abs(r-ro)
    e=max(0,top-cap) if col is None else (float(np.abs(np.array(c)-col).mean()) if n in('metal','chrome','alu') else max(0,top-cap))
    return e,d
new=load(ROOT/'blender',ROOT/'public/trauma/tex',ROOT/'.work/room6.json',ROOT/'src/traumaRoom.js');old=None
if len(sys.argv)>1:o=Path(sys.argv[1]);old=load(o,o/'tex',o/'room6.json',o/'traumaRoom.js')
print(f'{"material":9}{"stands for":30}{"m2":>6} | {"reflectance":>20} {"brightest":>9} {"limit":>6} | {"rough":>6} {"real":>5} | before: brightest, rough')
for n in sorted(new,key=lambda n:-new[n][0]):
    a,c,top,r,m=new[n];b=old.get(n) if old else None;e,d=score(n,new[n])
    print(f'{n:9}{REF[n][0]:30}{a:6.1f} | {" ".join(f"{v:.3f}" for v in c):>20} {top:9.2f} {REF[n][2]:6.2f} | {r:6.2f} {REF[n][3]:5.2f} | '+(f'{b[2]:.2f} {b[3]:.2f}' if b else '-')+('   <-- off' if e>.02 or d>.08 else ''))
