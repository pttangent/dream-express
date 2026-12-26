import * as T from 'three'
import {random} from './plan.js'
// Small things of one's own, made the way they are made: a casting with wheel arches and glass in it,
// a shoe built up on a sole. Everything is drawn over cross-sections, not put together out of blocks.
const Q=Math.PI/2,TAU=Math.PI*2,{clamp,lerp,smoothstep}=T.MathUtils
// how finely it is drawn: what stands on a shelf across the room need not be drawn like what is underfoot
let K=1;export const detail=(k,f)=>{const was=K;K=k;f();K=was}
const chrome=0xc8c9ca,dark=0x17181a
// a curve through [at, value] pairs
export const along=pts=>x=>{let i=0;while(i<pts.length-2&&x>pts[i+1][0])i++;const [a,p]=pts[i],[b,q]=pts[i+1],t=clamp((x-a)/(b-a),0,1),m=j=>{const l=pts[Math.max(0,j-1)],r=pts[Math.min(pts.length-1,j+1)];return (r[1]-l[1])/((r[0]-l[0])||1)},h=b-a,t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*p+(t3-2*t2+t)*h*m(i)+(-2*t3+3*t2)*q+(t3-t2)*h*m(i+1)}
// sections along z: {z, w: half width, y0, y1, e: how square, dx}; bend(p) may move a point
export function loft(b,c,k,S,{n=40,bend,pos=[0,0,0],rot=[0,0,0]}={}){
  n=Math.max(12,Math.round(n*K/2)*2);if(K<.9&&S.length>8){const w=Math.max(6,Math.round(S.length*K)),l=S.length;S=Array.from({length:w},(_,i)=>S[Math.round(i*(l-1)/(w-1))])}
  const P=[],I=[],m=S.length;for(const s of S)for(let j=0;j<n;j++){const a=j/n*TAU,ca=Math.cos(a),sa=Math.sin(a),e=2/(s.e||4),p=[(s.dx||0)+s.w*Math.sign(ca)*Math.abs(ca)**e,(s.y0+s.y1)/2+(s.y1-s.y0)/2*Math.sign(sa)*Math.abs(sa)**e,s.z];bend?.(p,a,s);P.push(...p)}
  for(let i=0;i<m-1;i++)for(let j=0;j<n;j++){const q=(j+1)%n,A=i*n+j,B=i*n+q,C=A+n,D=B+n;I.push(A,B,C,B,D,C)}
  for(const [i,f] of [[0,0],[m-1,1]]){const s=S[i],o=P.length/3;let x=0,y=0;for(let j=0;j<n;j++){x+=P[(i*n+j)*3];y+=P[(i*n+j)*3+1]}P.push(x/n,y/n,s.z);for(let j=0;j<n;j++){const q=(j+1)%n;f?I.push(o,i*n+j,i*n+q):I.push(o,i*n+q,i*n+j)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();b.solid(g,c,pos,rot,k)
}
const lathe=(b,c,p,k,pos=[0,0,0],rot=[0,0,0],n=30)=>b.solid(new T.LatheGeometry(p.map(v=>new T.Vector2(...v)),Math.max(10,Math.round(n*K))),c,pos,rot,k)
const steps=(a,z,n)=>Array.from({length:n+1},(_,i)=>a+(z-a)*i/n)
// a flat band along a curve; up: which way its face looks
export function strap(b,c,k,pts,w,h,up=[0,0,1],seg=40){
  seg=Math.max(5,Math.round(seg*K));const C=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal'),P=[],I=[],t=new T.Vector3(),U=new T.Vector3(...up),s=new T.Vector3(),u=new T.Vector3(),p=new T.Vector3()
  for(let i=0;i<=seg;i++){C.getPointAt(i/seg,p);C.getTangentAt(i/seg,t);s.crossVectors(t,U).normalize();u.crossVectors(s,t).normalize();for(const [a,e] of [[-1,-1],[-.86,-1.12],[.86,-1.12],[1,-1],[1,1],[.86,1.12],[-.86,1.12],[-1,1]])P.push(p.x+s.x*a*w/2+u.x*e*h/2,p.y+s.y*a*w/2+u.y*e*h/2,p.z+s.z*a*w/2+u.z*e*h/2)}
  for(let i=0;i<seg;i++)for(let j=0;j<8;j++){const q=(j+1)%8,A=i*8+j,B=i*8+q;I.push(A,A+8,B,B,A+8,B+8)}for(const i of [0,seg])for(let j=1;j<7;j++)i?I.push(i*8,i*8+j,i*8+j+1):I.push(0,j+1,j)
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();b.solid(g,c,[0,0,0],[0,0,0],k)
}

// A die-cast car, 166 mm at full size; x is forward. Two bodies: a saloon and an estate
export function dieCast(b,pos,col,scale=1,angle=0,kind=0){
  const estate=kind%2===1,cream=0xefe6d2,L=.083,W=.0345,wz=[-.0505,.0525],R=.0205,cy=.0178
  b.at(pos,[0,angle+Q,0],scale,()=>{
    const top=along(estate?[[-L,.040],[-.080,.0485],[-.070,.0525],[0,.0530],[.028,.0520],[.060,.0490],[.078,.0440],[L,.0360]]:[[-L,.036],[-.080,.0455],[-.066,.0505],[-.050,.0522],[0,.0530],[.028,.0520],[.060,.0490],[.078,.0440],[L,.0360]]),low=along([[-L,.0230],[-.074,.0170],[-.06,.0145],[.06,.0145],[.074,.0170],[L,.0230]]),wide=along([[-L,.0290],[-.076,.0328],[-.05,W],[.05,W],[.074,.0322],[L,.0270]])
    const S=steps(-L,L,84).map(z=>({z,w:wide(z),y0:low(z),y1:top(z),e:5}));S.unshift({...S[0],z:-L-.0012,w:S[0].w*.93,y0:S[0].y0+.003,y1:S[0].y1-.003});S.push({...S.at(-1),z:L+.0014,w:S.at(-1).w*.92,y0:S.at(-1).y0+.003,y1:S.at(-1).y1-.003})
    loft(b,col,'polish',S,{n:52,bend(p){const s=Math.sign(p[0]);if(Math.abs(p[0])>.018)for(const z of wz){const d=p[2]-z;if(Math.abs(d)<R){const y=cy+Math.sqrt(R*R-d*d);if(p[1]<y)p[1]=y}else if(Math.abs(d)<R+.0022&&p[1]<cy+R*.75)p[0]+=s*.0007}
      if(p[1]>.0395&&p[1]<.0425)p[0]+=s*.0005}})                                       // a crease pressed along the side
    loft(b,dark,'ebonite',steps(-.076,.076,6).map(z=>({z,w:.0215,y0:.0125,y1:.036,e:8})),{n:20})
    // glass, one moulding; the roof and the posts over it
    const back=estate?-.0755:-.0590,roof=along(estate?[[back,.0510],[back+.0065,.0715],[-.055,.0755],[-.01,.0762],[.008,.0745],[.0215,.0640],[.0350,.0505]]:[[back,.0505],[back+.0130,.0680],[-.036,.0752],[-.012,.0762],[.008,.0745],[.0215,.0640],[.0350,.0505]])
    loft(b,0x101a22,'polish',steps(back,.0350,34).map(z=>({z,w:.0300,y0:.0450,y1:Math.max(.0495,roof(z)),e:5})),{n:44,bend(p){p[0]*=1-.24*smoothstep(p[1],.050,.077)}})
    const r0=estate?back+.0055:back+.0150,r1=.0100;loft(b,col,'polish',steps(r0,r1,16).map(z=>({z,w:.0243*(1-.06*Math.abs((z-(r0+r1)/2)/((r1-r0)/2))**6),y0:roof(z)-.0052,y1:roof(z)+.0010,e:3.4})),{n:32})
    const side=(z,y)=>.0302*(1-.24*smoothstep(y,.050,.077));for(const s of [-1,1]){const post=(l,w)=>strap(b,col,'polish',l.map(([z,y])=>[s*(side(z,y)+.0002),y,z]),w,.0011,[s,.25,0],8)
      post([[.0330,.0515],[.0205,.0640],[.0085,.0732]],.0030);post([[-.0135,.0515],[-.0150,.0640],[-.0160,.0742]],.0036);if(estate){post([[-.0480,.0515],[-.0485,.0640],[-.0490,.0735]],.0034);post([[-.0735,.0515],[-.0715,.0640],[-.0690,.0705]],.0052)}else {post([[-.0545,.0515],[-.0490,.0625],[-.0425,.0712]],.0042);post([[-.0515,.0515],[-.0462,.0625],[-.0400,.0722]],.0042)}
      strap(b,chrome,'chrome',steps(-.074,.030,9).map(z=>[s*(.0304),.0527+.0004,z]).map(p=>[p[0]+s*.0014,p[1],p[2]]),.0009,.0007,[0,1,0],10)
      for(const z of [.0290,-.0145,estate?-.0470:-.0500])b.wire(0x2a2320,[[s*.0303,.0525,z],[s*(W+.0004),.0445,z],[s*(W+.0009),.0410,z],[s*(W+.0002),.0240,z-.0005]],.00028,'ebonite',12,4)
      for(const z of [-.0110,-.0465])b.box(chrome,s*(W+.0010),.0452,z,.0012,.0011,.0052,.0004,'chrome')
      if(estate)b.box(cream,s*(W+.0002),.0315,0,.0012,.0085,.0600,.0005,'polish')
      // lamps at both ends
      b.cyl(chrome,s*.0215,.0375,L+.0004,.0052,.0056,.0030,'chrome',[Q,0,0],24);b.solid(new T.SphereGeometry(.0045,20,10),0xf4f1e6,[s*.0215,.0375,L+.0012],[0,0,0],'polish',[1,1,.55]);b.box(0xa81f18,s*.0225,.0395,-L-.0010,.0085,.0050,.0024,.0010,'polish');b.box(0xe8952a,s*.0235,.0270,L+.0002,.0060,.0022,.0026,.0007,'polish')
      for(const z of wz)b.at([s*.0300,cy,z],[0,0,-s*Q],1,()=>{
        lathe(b,0x151515,[[.0095,-.0050],[.0150,-.0052],[.0172,-.0040],[.0178,-.0020],[.0178,.0022],[.0170,.0042],[.0148,.0052],[.0112,.0050],[.0105,.0040]],'rubber',[0,0,0],[0,0,0],40)
        lathe(b,chrome,[[.0110,.0038],[.0104,.0046],[.0092,.0036],[.0050,.0034],[.0036,.0048],[.0014,.0052],[0,.0052]],'chrome',[0,0,0],[0,0,0],32);for(let i=0;i<5;i++)b.cyl(0x202122,.0070*Math.cos(i*TAU/5),.0036,.0070*Math.sin(i*TAU/5),.0017,.0017,.0006,'ebonite',[0,0,0],12)})
    }
    // bumpers, a grille of bars, plates, wipers, and what is stamped on the base
    for(const [z,k] of [[L+.0030,1],[-L-.0030,-1]]){strap(b,chrome,'chrome',[[-.0335,.0262,z-k*.0085],[-.0285,.0262,z-k*.0012],[0,.0262,z+k*.0006],[.0285,.0262,z-k*.0012],[.0335,.0262,z-k*.0085]],.0052,.0018,[0,0,k],26);b.box(0xe9e2c8,0,.0318,z-k*.0012,.0130,.0055,.0010,.0004,'paint')}
    b.box(dark,0,.0368,L+.0010,.0300,.0085,.0022,.0006,'ebonite');for(let i=0;i<4;i++)b.box(chrome,0,.0340+.0019*i,L+.0024,.0290,.0006,.0010,.0002,'chrome')
    for(const s of [-1,1])b.wire(dark,[[s*.004+.006,.0515,.0350],[s*.004-.004,.0600,.0272]],.0004,'ebonite',5,5);b.wire(0x33291f,[[-.0225,.0508,.036],[0,.0506,.0395],[.0225,.0508,.036]],.00030,'ebonite',14,4)
  })
}

// Rolling stock for a wooden railway: painted beech, turned wheels, brass where it is worn bright.
// z is forward, the axles are at y = .093
const flange=(b,x,z,c)=>{const s=Math.sign(x);b.at([x,.093,z],[0,0,-s*Q],1,()=>{lathe(b,c,[[0,-.0050],[.0060,-.0050],[.0066,-.0020],[.0140,-.0014],[.0146,-.0050],[.0196,-.0052],[.0200,-.0040],[.0184,-.0026],[.0180,.0040],[.0170,.0050],[.0148,.0050],[.0142,.0016],[.0060,.0020],[.0050,.0052],[0,.0056]],'polish',[0,0,0],[0,0,0],36);for(let i=0;i<8;i++)b.box(c,.0102*Math.cos(i*Math.PI/4),.0016,.0102*Math.sin(i*Math.PI/4),.0090,.0034,.0024,.0008,'polish',[0,-i*Math.PI/4,0]);lathe(b,0xc39a52,[[.0044,.0050],[.0044,.0064],[.0030,.0074],[0,.0076]],'brass',[0,0,0],[0,0,0],18)})}
const hook=(b,s)=>{b.cyl(0x8d6b34,0,.1130,s*.0640,.0032,.0032,.0150,'brass',[Q,0,0],14);b.solid(new T.TorusGeometry(.0052,.0014,8,22,s>0?TAU:TAU*.78),0xb08a48,[0,.1130,s*.0755],[s>0?0:Q,Q,0],'brass')}
const vault=(b,c,w,l,y,rise,o=.004)=>{const p=new T.Shape(),n=18;for(let i=0;i<=n;i++){const x=lerp(-w/2,w/2,i/n);i?p.lineTo(x,y+rise*(1-(2*x/w)**2)):p.moveTo(x,y)}for(let i=n;i>=0;i--){const x=lerp(-w/2,w/2,i/n);p.lineTo(x,y-o+rise*(1-(2*x/w)**2))}p.closePath();b.solid(new T.ExtrudeGeometry(p,{depth:l,bevelEnabled:true,bevelThickness:.0008,bevelSize:.0008,bevelSegments:2,curveSegments:18}).translate(0,0,-l/2),c,[0,0,0],[0,0,0],'polish')}
const wall=(b,c,w,h,t,holes,pos,rot)=>{const s=new T.Shape(),r=.003;s.moveTo(-w/2+r,0);s.lineTo(w/2-r,0);s.quadraticCurveTo(w/2,0,w/2,r);s.lineTo(w/2,h);s.lineTo(-w/2,h);s.lineTo(-w/2,r);s.quadraticCurveTo(-w/2,0,-w/2+r,0);for(const [x,y,a,d,q=.0025] of holes){const p=new T.Path();p.moveTo(x-a/2+q,y-d/2);p.lineTo(x+a/2-q,y-d/2);p.quadraticCurveTo(x+a/2,y-d/2,x+a/2,y-d/2+q);p.lineTo(x+a/2,y+d/2-q);p.quadraticCurveTo(x+a/2,y+d/2,x+a/2-q,y+d/2);p.lineTo(x-a/2+q,y+d/2);p.quadraticCurveTo(x-a/2,y+d/2,x-a/2,y+d/2-q);p.lineTo(x-a/2,y-d/2+q);p.quadraticCurveTo(x-a/2,y-d/2,x-a/2+q,y-d/2);s.holes.push(p)}b.solid(new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:true,bevelThickness:.0006,bevelSize:.0006,bevelSegments:2,curveSegments:5}),c,pos,rot,'polish')}
export function rolling(b,kind,gauge){
  const G=gauge/2,black=0x24211f,beech=0xb98a55
  loft(b,black,'polish',steps(-.058,.058,4).map(z=>({z,w:Math.min(.047,G+.010),y0:.1010,y1:.1105,e:8})),{n:24});for(const z of [-.028,.028])b.cyl(0x8b8d8e,0,.093,z,.0026,.0026,G*2,'steel',[0,0,Q],12)
  if(kind==='locomotive'){
    const red=0xb8372a,y=.1385;for(const z of [-.028,.028])for(const s of [-1,1])flange(b,s*G,z,red);hook(b,-1)
    b.at([0,y,0],[Q,0,0],1,()=>{lathe(b,0x2f6a4a,[[0,-.016],[.0262,-.016],[.0266,-.014],[.0266,.036],[0,.036]],'polish',[0,0,0],[0,0,0],44);lathe(b,black,[[.0266,.036],[.0276,.0365],[.0276,.0540],[.0262,.0565],[.0215,.0575],[.0210,.0590],[.0160,.0612],[0,.0620]],'polish',[0,0,0],[0,0,0],44);for(const v of [-.006,.013,.0345])lathe(b,0xc39a52,[[.0266,v],[.0275,v+.0003],[.0275,v+.0023],[.0266,v+.0026]],'brass',[0,0,0],[0,0,0],44);lathe(b,0xc39a52,[[.0042,.0615],[.0042,.0645],[.0025,.0660],[0,.0662]],'brass',[0,0,0],[0,0,0],20)})
    lathe(b,black,[[.0120,0],[.0086,.0030],[.0078,.0070],[.0080,.0230],[.0104,.0330],[.0118,.0350],[.0118,.0382],[.0100,.0386],[.0092,.0340],[.0066,.0240],[0,.0238]],'polish',[0,y+.0225,.0430],[0,0,0],34);lathe(b,0xc39a52,[[.0118,0],[.0094,.0030],[.0090,.0090],[.0084,.0130],[.0056,.0165],[0,.0178]],'brass',[0,y+.0232,.0110],[0,0,0],34)
    b.box(0x2f6a4a,0,.1235,.0180,.0600,.0240,.0640,.0040,'polish');b.box(black,0,.1128,.0020,.0860,.0050,.1140,.0016,'polish')
    // the cab: four walls with openings, a man could look out
    const h=.0560,w=.0700,d=.0360,z0=-.0350,yb=.1150;wall(b,red,w,h,.0036,[[-.0190,.0390,.0170,.0170,.0060],[.0190,.0390,.0170,.0170,.0060]],[0,yb,z0+d/2-.0036],[0,0,0]);wall(b,red,w,h*.52,.0036,[],[0,yb,z0-d/2],[0,0,0]);for(const s of [-1,1])wall(b,red,d,h,.0036,[[.0010,.0370,.0200,.0220,.0040]],[s*(w/2-.0018)-.0018,yb,z0],[0,Q,0]);for(const s of [-1,1])b.box(red,s*(w/2-.0028),yb+h*.75,z0-d/2+.002,.0050,h*.52,.0040,.0008,'polish');vault(b,black,.0820,.0500,yb+h-.001,.0110);b.at([0,0,z0-.002],0,1,()=>{});b.box(0x1b1512,0,yb+.006,z0,w-.008,.008,d-.004,0,'ebonite')
    // cylinders, rods, lamp, and slats to keep cows off
    for(const s of [-1,1]){b.cyl(black,s*(G+.0095),.0985,.0470,.0082,.0082,.0230,'polish',[Q,0,0],24);b.cyl(0xc39a52,s*(G+.0095),.0985,.0592,.0060,.0060,.0016,'brass',[Q,0,0],20);b.box(0xb9babb,s*(G+.0118),.0860,.0020,.0030,.0050,.0640,.0014,'steel');for(const z of [-.028,.028])b.cyl(0xc39a52,s*(G+.0126),.0860,z,.0036,.0036,.0036,'brass',[0,0,Q],14);b.wire(0xc39a52,[[s*.0270,y+.0100,-.0150],[s*.0288,y+.0100,.0100],[s*.0288,y+.0100,.0480]],.0011,'brass',10,6)}
    for(let i=0;i<7;i++){const x=-.0330+.0110*i;b.wire(red,[[x*.96,.1060,.0590],[x*.72,.0880,.0760]],.0020,'polish',4,7)}b.wire(red,[[-.0250,.0868,.0765],[0,.0868,.0800],[.0250,.0868,.0765]],.0024,'polish',14,7);b.box(red,0,.1075,.0590,.0760,.0080,.0050,.0016,'polish')
    lathe(b,0xc39a52,[[0,0],[.0070,0],[.0086,.0030],[.0086,.0090],[.0074,.0094],[.0066,.0070],[0,.0066]],'brass',[0,.1735,.0555],[Q,0,0],26);b.solid(new T.SphereGeometry(.0062,18,10),0xf3e6be,[0,.1735,.0628],[0,0,0],'polish',[1,1,.4]);b.box(0xc39a52,0,.1655,.0560,.0040,.0120,.0040,.0008,'brass')
    return}
  const gold=kind==='carriage-gold',c=gold?0xd99a2b:0xa63d2c;for(const z of [-.030,.030])for(const s of [-1,1])flange(b,s*G,z,gold?0x2f4f7c:black);hook(b,-1);hook(b,1);b.box(beech,0,.1130,0,.0860,.0050,.1160,.0016,'wood')
  if(gold){   // a coach: five windows a side, and somebody has painted a line along it
    const h=.0500,w=.0740,l=.1060,y=.1154;for(const s of [-1,1]){wall(b,c,l,h,.0036,Array.from({length:5},(_,i)=>[-.0400+.0200*i,.0310,.0130,.0170,.0030]),[s*(w/2)-.0018-s*.0018,y,0],[0,Q,0]);b.box(0xf0e2c0,s*(w/2+.0004),y+.0150,0,.0012,.0024,l-.006,.0003,'polish');b.box(0x2f4f7c,s*(w/2+.0002),y+.0050,0,.0012,.0060,l-.004,.0003,'polish')}
    for(const s of [-1,1])wall(b,c,w,h,.0036,[[0,.0230,.0200,.0380,.0040]],[0,y,s*(l/2-.0018)-.0018],[0,0,0]);b.box(0x1a1512,0,y+.003,0,w-.008,.004,l-.008,0,'ebonite');for(let i=0;i<4;i++)b.box(beech,0,y+.0090,-.0330+.0220*i,w-.010,.0110,.0080,.0012,'wood');vault(b,0xe6dcc6,.0860,.1160,y+h-.0005,.0090);for(const z of [-.030,.004,.036])lathe(b,black,[[.0040,0],[.0040,.0036],[.0062,.0042],[.0056,.0062],[0,.0070]],'polish',[0,y+h+.0085,z],[0,0,0],18);return}
  // a goods wagon: planks with gaps, iron at the corners, and a load of two logs and a marble
  const h=.0360,w=.0760,l=.1080,y=.1154;for(let i=0;i<3;i++){for(const s of [-1,1]){b.box(c,s*(w/2-.0020),y+.0056+.0116*i,0,.0040,.0106,l,.0010,'wood');b.box(c,0,y+.0056+.0116*i,s*(l/2-.0020),w-.008,.0106,.0040,.0010,'wood')}}
  for(const s of [-1,1]){for(const z of [-.036,0,.036])b.box(black,s*(w/2+.0008),y+h/2-.0004,z,.0022,h+.0010,.0050,.0006,'steel');for(const t of [-1,1]){b.box(black,s*(w/2-.0004),y+h/2,t*(l/2-.0034),.0040,h+.0014,.0070,.0008,'steel');b.box(black,s*(w/2-.0050),y+h/2,t*(l/2+.0002),.0100,h+.0014,.0022,.0006,'steel')}}
  for(const [x,yy,a] of [[-.0165,.0145,.02],[.0165,.0145,-.03],[.0010,.0400,.05]])b.at([x,y+yy,0],[Q,0,a],1,()=>{lathe(b,0x7d5a38,[[.0148,-.048],[.0156,-.0475],[.0158,.0475],[.0150,.048]],'wood',[0,0,0],[0,0,0],26);for(const s of [-1,1]){b.cyl(0xd9b888,0,s*.0481,0,.0148,.0148,.0008,'wood',[0,0,0],26);for(const r of [.0050,.0095])b.solid(new T.TorusGeometry(r,.0004,4,24),0xa57c4c,[0,s*.0486,0],[Q,0,0],'wood')}})
}

// A low canvas shoe, 217 mm; toe along +z. side: 1 right, -1 left
export function sneaker(b,{side=1,canvas=0xf5f2ea,sole=0xeee9dc,lace=0xffffff,patch=0x2458a6,line=0x2458a6,lining=0xd9cfba,loose=false}={}){
  const Z0=-.108,Z1=.109,half=along([[Z0,.0120],[-.102,.0215],[-.085,.0290],[-.045,.0300],[0,.0320],[.045,.0400],[.070,.0395],[.092,.0300],[.104,.0170],[Z1,.0060]]),mid=along([[Z0,0],[-.05,.0010],[0,.0040],[.05,.0040],[.09,-.0030],[Z1,-.0050]]),lift=along([[Z0,.0030],[-.09,0],[.05,0],[.085,.0030],[Z1,.0100]])
  const top=along([[Z0,.0600],[-.100,.0720],[-.090,.0745],[-.060,.0600],[-.030,.0600],[-.010,.0690],[.010,.0690],[.035,.0580],[.060,.0450],[.085,.0390],[.100,.0340],[Z1,.0260]]),dx=z=>side*-mid(z)
  const S=(n,f)=>steps(Z0,Z1,n).map(z=>({z,dx:dx(z),...f(z)}))
  loft(b,sole,'rubber',S(44,z=>({w:half(z)+.0030,y0:lift(z),y1:lift(z)+.0215,e:6})),{n:44});loft(b,0xb98f5e,'rubber',S(30,z=>({w:half(z)+.0022,y0:lift(z)-.0004,y1:lift(z)+.0045,e:8})),{n:32})
  // a line in the rubber
  for(const s of [-1,1])b.wire(line,steps(Z0+.004,Z1-.006,20).map(z=>[dx(z)+s*(half(z)+.0033),lift(z)+.0135,z]),.0012,'rubber',60,5)
  // upper: the top is let down where the foot goes in
  const open=z=>.0225*Math.sqrt(Math.max(0,1-(((z+.047)/.046)**2)))
  loft(b,canvas,'canvas',S(70,z=>({w:half(z)-.0004,y0:lift(z)+.012,y1:top(z),e:2.7})),{n:96,bend(p,a,s){const x=p[0]-(s.dx||0);if(Math.sin(a)>0){const u=smoothstep(p[1],.020,.075);p[0]-=x*.20*u}const o=open(p[2]);if(Math.sin(a)>.2&&o>0&&Math.abs(p[0]-(s.dx||0))<o)p[1]=Math.min(p[1],lerp(.030,top(p[2])-.002,smoothstep(Math.abs(p[0]-(s.dx||0))/o,.80,1)));p[1]+=.0006*Math.sin(p[2]*210+x*90)*Math.max(0,Math.sin(a))}})
  // the collar, bound; and the sock of it inside
  {const r=[];for(let i=0;i<=40;i++){const a=i/40*TAU,z=-.047+.0465*Math.sin(a),x=.0228*Math.cos(a);r.push([dx(z)+x,top(z)-.0012-.004*Math.abs(Math.cos(a)),z])}b.wire(lining,r,.0030,'canvas',90,8);b.solid(new T.SphereGeometry(1,26,12),lining,[dx(-.047),.0315,-.047],[0,0,0],'fabric',[.0205,.0040,.0425])}
  // toe cap and bumper, heel stay, the badge on the inside
  loft(b,sole,'rubber',steps(.074,Z1+.0012,18).map((z,i)=>{const q=Math.min(z,Z1);return {z,dx:dx(q),w:half(q)+.0012,y0:lift(q)+.012,y1:top(q)+.0016-(i===0?.0014:0),e:2.5}}),{n:52});b.wire(sole,[-1,-.6,-.2,.2,.6,1].map(u=>{const z=.0745-.004*u*u;return [dx(z)+u*(half(z)-.004),lift(z)+.012+(top(z)-lift(z)-.012)*(1-.62*Math.abs(u)**2.6)+.0010,z]}),.0014,'rubber',30,6)
  strap(b,line,'canvas',[[dx(Z0),.0225,Z0-.0008],[dx(Z0),.045,Z0+.0005],[dx(Z0),.0660,-.0995]],.0135,.0018,[0,0,-1],14);b.at([dx(-.104),.0195,Z0-.0032],0,1,()=>{b.box(line,0,0,0,.0190,.0105,.0014,.0006,'rubber')})
  b.at([dx(-.052)-side*.0288,.0480,-.052],[0,-side*Q-side*.04,-side*0],1,()=>{b.cyl(canvas===patch?sole:0xf7f3e8,0,0,0,.0115,.0115,.0012,'rubber',[Q+.28,0,0],30);b.solid(new T.TorusGeometry(.0104,.0007,5,30),patch,[0,.0002,.0009],[.28,0,0],'rubber');const s=new T.Shape();for(let i=0;i<10;i++){const a=-Q+i*Math.PI/5,r=i%2?.0030:.0072;i?s.lineTo(r*Math.cos(a),r*Math.sin(a)):s.moveTo(r*Math.cos(a),r*Math.sin(a))}s.closePath();b.solid(new T.ShapeGeometry(s).rotateZ(Math.PI),patch,[0,.0002,.0010],[.28,0,0],'rubber')})
  // tongue, eyelets, five bars of lace, a bow
  strap(b,canvas,'canvas',[[dx(.036),top(.036)+.0012,.0400],[dx(.012),top(.012)+.0024,.0130],[dx(-.006),.0765,-.0060],[dx(-.012),.0880,-.0125]],.0340,.0026,[0,1,.3],24)
  const bars=steps(-.0040,.0420,4).map(z=>({z,y:top(z)+.0022,w:.0155-.0010*(z>.03?1:0)}));for(const {z,y,w} of bars)for(const s of [-1,1]){b.solid(new T.TorusGeometry(.0026,.0008,6,18),0xb9babc,[dx(z)+s*(w+.0022),y-.0034,z],[Q,s*.42,0],'steel')}
  bars.forEach(({z,y,w},i)=>{const n=bars[i+1];strap(b,lace,'fabric',[[dx(z)-w-.002,y-.0026,z],[dx(z)-w*.5,y+.0008,z],[dx(z)+w*.5,y+.0008,z],[dx(z)+w+.002,y-.0026,z]],.0046,.0012,[0,1,0],14);if(n)for(const s of [-1,1])strap(b,lace,'fabric',[[dx(z)-s*(w+.001),y-.0018,z+.0008],[dx(z),(y+n.y)/2+.0016+(s>0?.0010:0),(z+n.z)/2],[dx(n.z)+s*(n.w+.001),n.y-.0018,n.z-.0008]],.0044,.0011,[0,1,0],14)})
  const kx=dx(-.006),ky=bars[0].y+.0040,kz=-.0060
  if(loose){const f=.0024;strap(b,lace,'fabric',[[kx+.016,ky-.003,kz+.004],[kx+.034,ky-.010,kz+.012],[kx+.049,.026,kz+.028],[kx+.066,f,kz+.040],[kx+.090,f,kz+.030],[kx+.112,f,kz+.052]],.0046,.0011,[0,1,0],50);strap(b,lace,'fabric',[[kx-.016,ky-.003,kz+.004],[kx-.036,ky-.012,kz-.004],[kx-.050,.024,kz-.012],[kx-.068,f,kz-.004],[kx-.088,f,kz-.026]],.0046,.0011,[0,1,0],44)}
  else{b.box(lace,kx,ky,kz,.0072,.0052,.0062,.0022,'fabric');for(const s of [-1,1]){strap(b,lace,'fabric',[[kx,ky,kz],[kx+s*.011,ky+.0050,kz+.0050],[kx+s*.0235,ky+.0010,kz+.0100],[kx+s*.0260,ky-.0040,kz+.0040],[kx+s*.0140,ky-.0005,kz-.0010],[kx,ky-.0004,kz]],.0044,.0011,[0,1,.2],40);strap(b,lace,'fabric',[[kx,ky,kz],[kx+s*.0110,ky-.0010,kz+.0120],[kx+s*.0230,ky-.0150,kz+.0230],[kx+s*.0290,ky-.0290,kz+.0250]],.0044,.0011,[s*.5,1,0],22);b.cyl(0xe9e6dc,kx+s*.0294,ky-.0330,kz+.0252,.0015,.0015,.0080,'vinyl',[0,0,s*.14],10)}}
}

// Paper that has been shut in a fist: creases that run right across, flats between them
export function crumple(b,R,seed,c,pos,rot=[0,0,0],k='fabric'){
  const r=random(seed),D=Array.from({length:34},()=>[new T.Vector3(r()-.5,r()-.5,r()-.5).normalize(),.70+.30*r()]),F=Array.from({length:16},()=>[new T.Vector3(r()-.5,r()-.5,r()-.5).normalize(),(r()-.5)*.9,.05+.13*r()]),g=new T.IcosahedronGeometry(1,14),p=g.attributes.position,v=new T.Vector3()
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);let q=1.12;for(const [d,o] of D){const x=v.dot(d);if(x>.05)q=Math.min(q,o/x)}for(const [d,o,a] of F){const x=Math.abs(v.dot(d)-o);q-=a*Math.max(0,1-x*7)*(.5+.5*Math.sin(v.x*5+v.y*4+o*20))}v.multiplyScalar(R*clamp(q,.45,1.1));p.setXYZ(i,v.x,v.y,v.z)}
  // facets, not a potato: every face has its own light
  g.computeVertexNormals();b.solid(g,c,pos,rot,k)
}

// A school bag as they come out of the shop: stuffed with paper so that it stands
export function schoolBag(b,{main=0xa8322a,trim=0x6f1f1b,web=0x2b2a2c}={}){
  const body=(y,k)=>({w:.158*k,d:.070*k}),A=[Q*-1,0,0]    // loft runs up: z of the loft is height
  const up=(c,k,S,o)=>loft(b,c,k,S,{...o,rot:[-Q,0,0]})
  // the loft's y is then -z of the bag; front of the bag is +z, so y0/y1 are turned round
  const sec=(h,w,back,front,e=3.6)=>({z:h,w,y0:-front,y1:-back,e}),n=30
  up(main,'canvas',steps(0,1,n).map(t=>{const h=.004+.420*t,r=1-Math.pow(Math.max(0,t-.80)/.20,2.4)*.62,f=1-Math.pow(Math.max(0,.10-t)/.10,2)*.10;return sec(h,.158*Math.pow(r,.55)*f,-.066*f,(.066+.010*Math.sin(t*3))*Math.pow(r,.75)*f)}),{n:64,bend(p){p[0]+=.0022*Math.sin(p[2]*46+p[1]*30);p[1]+=.0026*Math.sin(p[2]*38+p[0]*21)}})
  // pocket below, a smaller one above it
  up(0xb23a30,'canvas',steps(0,1,18).map(t=>{const e=Math.sin(Math.PI*clamp(t,.0,1)),q=Math.pow(e,.32);return sec(.030+.185*t,.128*(.90+.10*q),.052,.070+.036*q,4.6)}),{n:56,bend(p){p[1]+=.0020*Math.sin(p[2]*60+p[0]*34)}})
  up(0xb23a30,'canvas',steps(0,1,14).map(t=>{const q=Math.pow(Math.sin(Math.PI*clamp(t,0,1)),.36);return sec(.232+.108*t,.112*(.92+.08*q),.052,.072+.020*q,4.6)}),{n:48,bend(p){p[1]+=.0014*Math.sin(p[2]*70+p[0]*40)}})
  // zips: tape, teeth, a slider with a cord on it
  const zip=(pts,m,cord=.7)=>{strap(b,web,'canvas',pts,.0130,.0016,[0,.25,1],60);const C=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal'),q=new T.Vector3(),t=new T.Vector3();for(let i=0;i<=m;i++){C.getPointAt(i/m,q);C.getTangentAt(i/m,t);b.box(0xb7a06a,q.x,q.y+.0003,q.z+.0013,.0021,.0040,.0012,.0003,'brass',[0,0,Math.atan2(t.y,t.x)])}
    C.getPointAt(cord,q);b.box(0xc3ab70,q.x,q.y,q.z+.0030,.0110,.0076,.0036,.0014,'brass');b.wire(0xc3ab70,[[q.x,q.y-.001,q.z+.005],[q.x+.001,q.y-.008,q.z+.0062],[q.x+.001,q.y-.013,q.z+.0055]],.0011,'brass',8,6);b.wire(web,[[q.x+.001,q.y-.012,q.z+.0058],[q.x+.003,q.y-.026,q.z+.0070],[q.x+.002,q.y-.040,q.z+.0062]],.0019,'fabric',10,7)}
  zip([[-.112,.206,.0835],[-.100,.2115,.0890],[0,.2125,.0905],[.100,.2115,.0890],[.112,.206,.0835]],54,.80);zip([[-.098,.3330,.0800],[-.085,.3385,.0815],[0,.3395,.0825],[.085,.3385,.0815],[.098,.3330,.0800]],46,.22)
  zip([[-.1605,.225,.012],[-.1590,.310,.012],[-.1470,.376,.012],[-.110,.4125,.010],[0,.4265,.008],[.110,.4125,.010],[.1470,.376,.012],[.1590,.310,.012],[.1605,.225,.012]],150,.60)
  for(const [y0,w,z,h] of [[.030,.130,.090,.178]])b.wire(trim,[[-w,y0+h,z-.012],[-w-.001,y0+h*.5,z-.004],[-w+.004,y0+.012,z-.004],[-w+.030,y0-.001,z],[0,y0-.003,z+.004],[w-.030,y0-.001,z],[w-.004,y0+.012,z-.004],[w+.001,y0+h*.5,z-.004],[w,y0+h,z-.012]],.0022,'canvas',70,7)
  // webbing: a loop to carry it by, two padded straps, buckles, the ends hanging
  strap(b,web,'canvas',[[-.040,.4170,-.030],[-.038,.4380,-.032],[-.020,.4560,-.034],[.020,.4560,-.034],[.038,.4380,-.032],[.040,.4170,-.030]],.0220,.0034,[0,0,1],40)
  for(const s of [-1,1]){strap(b,trim,'canvas',[[s*.052,.402,-.060],[s*.066,.392,-.098],[s*.084,.300,-.122],[s*.094,.190,-.112],[s*.098,.120,-.088]],.0560,.0120,[0,0,-1],50);strap(b,web,'canvas',[[s*.098,.128,-.092],[s*.103,.080,-.084],[s*.112,.040,-.066]],.0240,.0024,[0,0,-1],20);b.box(0x1c1c1e,s*.0985,.118,-.0925,.0330,.0220,.0070,.0022,'vinyl',[.18,0,0]);strap(b,web,'canvas',[[s*.099,.112,-.097],[s*.104,.060,-.106],[s*.112,.006,-.104]],.0240,.0020,[0,0,-1],20)
    b.box(0xe9e9e2,s*.098,.118,.1085,.0140,.0860,.0008,.0004,'polish')}
  // still with its ticket
  b.wire(0xf3ecda,[[-.0255,.3310,.0862],[-.0300,.3180,.0930],[-.0330,.3060,.0935]],.0007,'fabric',10,5);b.box(0xf6f0df,-.0350,.2790,.0940,.0330,.0540,.0010,.0005,'fabric',[-.05,0,.07]);b.box(0xb5281f,-.0357,.2690,.0947,.0240,.0090,.0004,0,'fabric',[-.05,0,.07]);b.solid(new T.TorusGeometry(.0024,.0006,5,14),0xb7a06a,[-.0333,.3015,.0948],[0,0,0],'brass')
}

// A robot of printed tin: tabs along its edges, a window in its chest, a key in its back. 0.25 m; feet at y = 0
export function tinRobot(b){
  const blue=0x3f7f92,red=0xb0392c,cream=0xe8dcb8,brass=0xc09a4e,grey=0x9a9d9e,shell=(c,x,y,z,w,h,d,e=9)=>loft(b,c,'polish',steps(-d/2,d/2,10).map((q,i)=>{const k=1-.10*Math.pow(Math.abs(q/(d/2)),8);return {z:z+q,dx:x,w:w/2*k,y0:y-h/2*k,y1:y+h/2*k,e}}),{n:44})
  for(const s of [-1,1]){   // feet that shuffle, legs with a pressed line
    shell(red,s*.0330,.0130,.0080,.0520,.0260,.0860,7);b.box(0x1d1d1e,s*.0330,.0016,.0080,.0460,.0032,.0780,.0010,'rubber');for(let i=0;i<3;i++)b.box(cream,s*.0330,.0235-.0040*i,.0440+.0035*i,.0360,.0010,.0060,.0004,'polish')
    shell(blue,s*.0330,.0480,0,.0380,.0500,.0400,8);for(const y of [.0360,.0600])b.box(brass,s*.0330,y,0,.0392,.0018,.0412,.0006,'brass')
    // arms: a shoulder that turns, a bent tube, a claw
    b.cyl(brass,s*.0665,.1560,0,.0130,.0130,.0080,'brass',[0,0,Q],28);b.cyl(red,s*.0735,.1560,0,.0155,.0140,.0090,'polish',[0,0,s*-Q],28);b.wire(blue,[[s*.0790,.1540,0],[s*.0880,.1360,.0020],[s*.0900,.1130,.0100],[s*.0890,.0960,.0230]],.0082,'polish',26,14);for(let i=0;i<4;i++){const t=.25+.17*i;b.solid(new T.TorusGeometry(.0086,.0011,6,22),brass,[s*(.0800+.0100*Math.sin(t*2.6)),.1540-.0560*t,.0220*t*t],[Q-.35*t,0,0],'brass')}
    b.cyl(grey,s*.0888,.0930,.0260,.0095,.0095,.0100,'steel',[.9,0,0],22);for(const k of [-1,1])b.wire(grey,[[s*.0888+k*.0050,.0890,.0290],[s*.0888+k*.0110,.0800,.0360],[s*.0888+k*.0085,.0720,.0430],[s*.0888+k*.0020,.0690,.0460]],.0026,'steel',14,8)
  }
  shell(blue,0,.1240,0,.1220,.1020,.0800);b.box(0x2c5f70,0,.0745,0,.1100,.0040,.0700,.0012,'polish');b.box(brass,0,.1755,0,.0560,.0060,.0480,.0014,'brass')
  // chest: a window with gears behind it, three lamps, a dial, rivets
  b.box(cream,0,.1360,.0402,.0740,.0480,.0016,.0007,'polish');b.box(0x17191b,-.0130,.1380,.0412,.0380,.0340,.0014,.0006,'ebonite');for(const [x,y,r,c] of [[-.0200,.1420,.0100,brass],[-.0060,.1340,.0082,red]]){b.cyl(c,x,y,.0422,r,r,.0012,'brass',[Q,0,0],26);for(let i=0;i<10;i++)b.box(c,x+(r+.0008)*Math.cos(i*.628),y+(r+.0008)*Math.sin(i*.628),.0422,.0026,.0022,.0012,0,'brass',[0,0,i*.628])}
  for(const [i,c] of [red,0xd9a02c,0x3d8a52].entries()){b.cyl(brass,.0190,.1490-.0120*i,.0412,.0050,.0050,.0020,'brass',[Q,0,0],20);b.solid(new T.SphereGeometry(.0038,16,8),c,[.0190,.1490-.0120*i,.0424],[0,0,0],'polish',[1,1,.6])}for(const x of [-.0330,.0330])for(const y of [.1160,.1560])b.solid(new T.SphereGeometry(.0018,10,6),brass,[x,y,.0412],[0,0,0],'brass')
  for(let i=0;i<7;i++)b.box(0x274f5e,-.0300+.0100*i,.0935,.0398,.0050,.0120,.0016,.0008,'polish')
  // head
  shell(red,0,.2070,0,.0860,.0600,.0660);for(const s of [-1,1]){lathe(b,brass,[[.0125,0],[.0125,.0040],[.0105,.0052],[.0092,.0030]],'brass',[s*.0205,.2130,.0326],[Q,0,0],30);b.solid(new T.SphereGeometry(.0092,22,12),0xf2e2a4,[s*.0205,.2130,.0345],[0,0,0],'polish',[1,1,.45]);b.cyl(0x201c1a,s*.0205,.2130,.0386,.0034,.0034,.0008,'ebonite',[Q,0,0],16);b.cyl(grey,s*.0460,.2080,0,.0098,.0098,.0060,'steel',[0,0,Q],24);b.cyl(brass,s*.0500,.2080,0,.0040,.0040,.0060,'brass',[0,0,Q],16)}
  b.box(0x1c1c1d,0,.1905,.0330,.0400,.0100,.0016,.0006,'ebonite');for(let i=0;i<8;i++)b.box(grey,-.0170+.00486*i,.1905,.0342,.0012,.0092,.0010,.0003,'steel')
  b.wire(brass,[[0,.2365,0],[0,.2480,0],[.0010,.2580,0]],.0014,'brass',8,8);b.solid(new T.SphereGeometry(.0044,16,10),red,[.0010,.2610,0],[0,0,0],'polish');lathe(b,brass,[[.0090,0],[.0070,.0030],[0,.0034]],'brass',[0,.2365,0],[0,0,0],24)
  b.cyl(brass,0,.1240,-.0480,.0036,.0036,.0180,'brass',[Q,0,0],14);for(const s of [-1,1])b.solid(new T.TorusGeometry(.0110,.0024,8,28),brass,[s*.0120,.1240,-.0580],[0,0,0],'brass')
}
