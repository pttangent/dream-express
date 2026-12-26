import {dieCast,detail} from './toys.js'
import * as T from 'three'
import {objects,canvasMap} from './objects.js'
import {random} from './plan.js'
import {craft,place,wobbly,crayon,waxy,decal,CARD} from './craft.js'
import {cap} from './ship.js'
import {chartPage,firstChart,STARS,others} from './starChart.js'
const Q=Math.PI/2,TAU=Math.PI*2
const group=(parent,name,pos,yaw=0,s=1)=>{const g=new T.Group();g.name=name;g.position.set(...pos);g.rotation.y=yaw;g.scale.setScalar(s);parent.add(g);return g}

// ---- small things, each on its own so that it can come away from the floor
export const SMALL={
  pencil(g,c=0xe3a637){const b=objects(g,'Loose pencil');b.cyl(c,0,.0041,0,.0041,.0041,.15,'paint',[0,0,Q],6);b.solid(new T.ConeGeometry(.0041,.014,6),0xdfb896,[-.082,.0041,0],[0,0,Q]);b.solid(new T.ConeGeometry(.0014,.005,6),0x2a2624,[-.0875,.0041,0],[0,0,Q]);b.cyl(0xc7a75e,.079,.0041,0,.0044,.0044,.010,'steel',[0,0,Q],10);b.cyl(0xe68b7f,.088,.0041,0,.0041,.0041,.010,'vinyl',[0,0,Q],10);b.finish()},
  crayon(g,c=0xb5281f){const b=objects(g,'Loose crayon');b.cyl(c,0,.0052,0,.0052,.0052,.066,'vinyl',[0,0,Q],14);b.cyl(c,.0365,.0052,0,.0052,.0030,.007,'vinyl',[0,0,Q],14);b.cyl(new T.Color(c).multiplyScalar(.62).getHex(),-.004,.0052,0,.0054,.0054,.050,'fabric',[0,0,Q],14);b.finish()},
  eraser(g){const b=objects(g,'Loose eraser');b.box(0xe59a95,0,.007,0,.046,.013,.019,.004,'vinyl');b.box(0x2458a6,-.007,.007,0,.026,.0136,.0196,.002,'fabric');b.finish()},
  marble(g,c=0x2f6fae){const b=objects(g,'Loose marble');b.bulb(c,[0,.008,0],.008,'polish');b.bulb(0xf2e6c8,[.0035,.0095,.002],[.0052,.0068,.0052],'polish');b.finish()},
  cap(g,c=0xe9b52a){const b=objects(g,'Loose cap');cap(b,[0,0,0],c);b.finish()},
  disc(g,mats,r=.142,seed=4){const c=craft(g,'Loose disc',mats);c.panel(wobbly(r,seed),place([0,CARD/2+.0006,0],[-Q,0,0]));c.finish()},
  shard(g,mats,k=0){const c=craft(g,'Loose offcut',mats);c.panel([[[0,0],[.16,.012],[.13,.05],[.02,.06]],[[0,0],[.09,-.02],[.11,.07]],[[0,0],[.21,.004],[.205,.03],[.004,.027]]][k%3],place([-.06,CARD/2+.0006,0],[-Q,0,0]));c.finish()},
  roll(g,mats){const c=craft(g,'Loose roll',mats);c.solid('masking',new T.CylinderGeometry(.043,.043,.0235,44,1,true),place([0,.012,0]),0xffffff,4);const ring=new T.RingGeometry(.038,.043,44);c.solid('masking',ring,place([0,.0238,0],[-Q,0,0]));c.finish();const b=objects(g,'Loose core');b.solid(new T.LatheGeometry([[.0345,.0004],[.0385,.0004],[.0385,.0232],[.0345,.0232],[.0345,.0004]].map(p=>new T.Vector2(...p)),40),0xb48a58,[0,0,0],[0,0,0],'fabric');b.finish()},
  dart(g){   // a paper aeroplane, folded eleven times
    const v=[[0,0,-.13],[-.075,.030,.11],[-.012,.030,.11],[0,0,.11],[.012,.030,.11],[.075,.030,.11]].map(p=>new T.Vector3(...p)),t=[[0,1,2],[0,2,3],[0,3,4],[0,4,5]],pos=[],uv=[];for(const f of t)for(const i of f){pos.push(v[i].x,v[i].y+.004,v[i].z);uv.push(v[i].x*6+.5,v[i].z*3.6+.5)}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();const m=new T.Mesh(geo,new T.MeshStandardMaterial({name:'Folded page',map:ruled(),side:T.DoubleSide,roughness:.85}));m.castShadow=m.receiveShadow=true;m.name='Loose dart';g.add(m)},
  car(g,c=0xc23a2c){const b=objects(g,'Loose car');detail(.55,()=>dieCast(b,[0,0,0],c,.47,0,c===0x2f6fae?1:0));b.finish()},
  brick(g,c=0xc4281c){const b=objects(g,'Loose brick');b.box(c,0,.0048,0,.0318,.0096,.0158,.0006,'polish');for(let i=0;i<4;i++)for(const z of [-.004,.004])b.cyl(c,-.012+.008*i,.0105,z,.0024,.0024,.0018,'polish',undefined,14);b.finish()},
  cassette(g){   // two halves with a seam, five screws, the thick end where the tape runs, a window, and two toothed hubs one could turn with a pencil
    const b=objects(g,'Loose cassette'),S=new T.Shape(),W=.0502,D=.0319,r=.0022;S.moveTo(-W+r,-D);S.lineTo(W-r,-D);S.quadraticCurveTo(W,-D,W,-D+r);S.lineTo(W,D-r);S.quadraticCurveTo(W,D,W-r,D);S.lineTo(-W+r,D);S.quadraticCurveTo(-W,D,-W,D-r);S.lineTo(-W,-D+r);S.quadraticCurveTo(-W,-D,-W+r,-D)
    for(const x of [-.0213,.0213]){const h=new T.Path();h.absarc(x,.0045,.0056,0,Math.PI*2);S.holes.push(h)}
    for(const y of [.0002,.0045])b.solid(new T.ExtrudeGeometry(S,{depth:.0036,bevelEnabled:true,bevelThickness:.0003,bevelSize:.0003,bevelOffset:-.0003,bevelSegments:2,curveSegments:24}).rotateX(-Q),0x232326,[0,y,0],[0,0,0],'polish')
    const E=new T.Shape();[[-.0345,.0312],[.0345,.0312],[.0315,.0170],[-.0315,.0170]].forEach(([x,z],i)=>i?E.lineTo(x,-z):E.moveTo(x,-z));for(const y of [.0083,-.0004])b.solid(new T.ExtrudeGeometry(E,{depth:.0009,bevelEnabled:true,bevelThickness:.0002,bevelSize:.0004,bevelOffset:-.0004,bevelSegments:2}).rotateX(-Q),0x2b2b2e,[0,y,0],[0,0,0],'polish')
    // the label: paper, a red stripe, three lines to write on and what he wrote
    const L=new T.Shape();L.moveTo(-.0445,-.0140);L.lineTo(.0445,-.0140);L.lineTo(.0445,.0275);L.lineTo(-.0445,.0275);L.closePath();const o=new T.Path();o.moveTo(-.031,-.0125);o.lineTo(.031,-.0125);o.quadraticCurveTo(.036,-.0045,.031,.0035);o.lineTo(-.031,.0035);o.quadraticCurveTo(-.036,-.0045,-.031,-.0125);L.holes.push(o)
    b.solid(new T.ShapeGeometry(L,8).rotateX(-Q),0xe9dfc6,[0,.00865,0],[0,0,0],'fabric');b.box(0xb5281f,0,.0088,-.0080,.086,.0001,.0042,0,'fabric');for(const z of [-.0145,-.0190,-.0235])b.box(0x8f9aa8,.004,.0088,z,.072,.0001,.0003,0,'fabric')
    for(const [z,n,x0] of [[-.0160,9,-.030],[-.0205,6,-.028]])for(let i=0;i<n;i++)b.box(0x24407a,x0+i*.0062+.0008*Math.sin(i*5),.0089,z+.0007*Math.sin(i*9),.0008+.0030*((i*7%5)/5),.0001,.0010+.0016*((i*3%4)/4),0,'fabric',[0,.5*Math.sin(i*4),0])
    // the window, and behind it the tape: nearly all of it still on one side
    b.box(0x3a2a20,0,.0084,.0045,.0230,.0002,.0088,0,'polish');b.box(0x9aa3a6,0,.00872,.0045,.0240,.0003,.0096,.0001,'polish');for(let i=0;i<6;i++)b.box(0xe8e2d2,-.0085+.0034*i,.00892,.0082,.0003,.00005,.0014,0,'fabric')
    for(const x of [-.0213,.0213]){b.solid(new T.TorusGeometry(.0052,.0007,8,28),0xf1ede2,[x,.0080,.0045],[Q,0,0],'vinyl');for(let i=0;i<6;i++){const a=i*Math.PI/3+x*20;b.box(0xf1ede2,x+.0042*Math.cos(a),.0066,.0045+.0042*Math.sin(a),.0018,.0030,.0009,.0002,'vinyl',[0,-a,0])}b.cyl(0x141416,x,.0010,.0045,.0050,.0050,.0008,'fabric',undefined,18)}
    for(const [x,z] of [[-.0462,-.0282],[.0462,-.0282],[-.0462,.0268],[.0462,.0268],[0,.0242]]){const y=z===.0242?.0096:.0087;b.cyl(0x9b9da0,x,y,z,.0015,.0015,.0005,'steel',undefined,12);for(const a of [.4,1.97])b.box(0x2a2a2c,x,y+.0003,z,.0022,.0001,.0004,0,'fabric',[0,a+x*30,0])}
    b.finish()}
}
let page;const ruled=()=>page??=(()=>{const t=canvasMap(256,256,g=>{g.fillStyle='#efe8d6';g.fillRect(0,0,256,256);g.strokeStyle='#7f9dc077';for(let y=8;y<256;y+=13){g.beginPath();g.moveTo(0,y);g.lineTo(256,y);g.stroke()}});t.userData.permanent=true;return t})()
export function small(parent,drift,mats,list){
  return list.map(([kind,x,y,z,yaw,arg,o])=>{const g=group(parent,'Loose '+kind,[x,y,z],yaw);['disc','shard','roll'].includes(kind)?SMALL[kind](g,mats,...[arg??[]].flat()):SMALL[kind](g,arg);drift.add(g,{drag:{dart:.55,disc:.25,shard:.3}[kind]||.05});return g})
}

// ---- what he left lying about while he was at it
export function workshop(own,mats,drift,p){
  const c=craft(own,'Workshop',mats),b=objects(own,'Workshop fittings'),r=random(52),y0=.0225
  // the refrigerator's carton, or what there is left of it: a window, a wing and a nose are missing
  const sheet=[[-.60,0],[.60,0],[.60,.83],[.22,.835],[.20,.60],[-.12,.585],[-.16,.84],[-.60,.83]]
  c.panel(sheet,new T.Matrix4().multiplyMatrices(place([-1.60,y0,-5.03],[0,Q,0]),place([0,0,0],[-.235,0,.012])),{holes:[wobbly(.142,4).map(([x,y])=>[x-.36,y+.36]),[[.12,.10],[.50,.14],[.46,.44],[.30,.40]]],tint:0xf1e3cb})
  c.panel([[-.42,-.33],[.44,-.30],[.40,.10],[.05,.12],[.02,.33],[-.40,.30]],place([-.98,y0+.004,-6.42],[-Q,0,.5]),{holes:[wobbly(.118,9).map(([x,y])=>[x-.18,y-.02])]})
  c.panel([[-.30,-.05],[.34,-.07],[.36,.05],[-.28,.07]],place([-.42,y0+.0035,-6.72],[-Q,0,-.35]))
  // foil in its box, a length pulled out and torn
  b.at([-.30,y0,-5.98],.62,1,()=>{b.box(0x2458a6,0,.026,0,.315,.052,.055,.002,'fabric');b.box(0xe9dfc6,0,.0525,0,.315,.0008,.030,0,'fabric');b.box(0xc23a2c,0,.026,.0278,.24,.026,.0006,0,'fabric');b.box(0xf1ede2,0,.026,.0283,.20,.012,.0004,0,'fabric')})
  {const g=new T.PlaneGeometry(.30,.42,30,42),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),v=(y+.21)/.42;q.setXYZ(i,x,y+(v>.97?.012*Math.sin(x*90):0),.006+.008*(Math.sin(x*47+y*20)+Math.sin(y*61-x*18)+1.6)*(.25+v)+(v<.1?.03*(1-v*10):0))}g.computeVertexNormals();c.solid('foil',g,new T.Matrix4().multiplyMatrices(place([-.30,y0,-5.98],[0,.62+Math.PI,0]),place([0,0,-.235],[-Q,0,0])),0xffffff,1)}
  // a washing basket; it came back down in the sea, under a bed sheet
  const basket=group(own,'Basket',[1.30,y0,-6.62],-.42);{const b=objects(basket,'Basket')
    const wh=0xe9e3d2,W=.29,D=.205,H=.26,ring=(k,y,rad)=>{const pts=[];for(let i=0;i<=40;i++){const a=i/40*TAU,f=v=>Math.sign(v)*Math.pow(Math.abs(v),.42);pts.push([f(Math.cos(a))*W*k,y,f(Math.sin(a))*D*k])}b.wire(wh,pts,rad,'vinyl',90,6)}
    ring(.84,.008,.008);ring(.88,.075,.0055);ring(.92,.14,.0055);ring(.96,.20,.0055);ring(1,H,.012);for(let i=0;i<40;i++){const a=i/40*TAU,f=v=>Math.sign(v)*Math.pow(Math.abs(v),.42),x=f(Math.cos(a)),z=f(Math.sin(a));b.wire(wh,[[x*W*.84,.008,z*D*.84],[x*W,H,z*D]],.0048,'vinyl',2,5)}b.box(wh,0,.006,0,W*1.62,.006,D*1.62,.003,'vinyl')
    const g=new T.SphereGeometry(1,64,40),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),n=1+.13*Math.sin(x*7+z*5)+.10*Math.sin(z*11-x*4+y*6)+.07*Math.sin(x*17+y*13)+.05*Math.sin(z*23+x*9);q.setXYZ(i,x*.235*n,.13+y*.155*n,z*.160*n)}g.computeVertexNormals();b.solid(g,0xb9c9dc,[0,.02,0],[0,.3,0],'cotton')
    // strings from it to a yoghurt pot
    for(let i=0;i<5;i++)b.wire(0xf0ead8,[[-.16+.08*i,.27,.05-.02*i],[.10+.03*i,.30,.20],[.30,.14,.30+.012*i],[.38,.05,.40]],.0014,'fabric',26,5)
    b.cyl(0xf2ede0,.39,.045,.42,.036,.027,.088,'vinyl');b.cyl(0x2458a6,.39,.050,.42,.0352,.031,.040,'vinyl');b.finish()
  }
  drift.add(basket,{mass:.7,kick:.6});const block=[1.00,-6.90,1.62,-6.32];p.obstacles.push(block)
  // a clear bottle nobody has got round to, glue, and the lid with buttons in it
  const pet=new T.MeshPhysicalMaterial({name:'Clear bottle',color:0xdcefe9,transparent:true,opacity:.24,roughness:.05,clearcoat:.8,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.8}),bottle=new T.Mesh(new T.LatheGeometry([[0,.004],[.03,0],[.047,.008],[.051,.03],[.051,.19],[.049,.196],[.044,.235],[.028,.268],[.015,.285],[.0138,.30]].map(q=>new T.Vector2(...q)),36),pet)
  const bg=group(own,'Loose bottle',[.32,y0+.051,-6.52],1.1);bottle.rotation.z=Q;bg.add(bottle);drift.add(bg,{mass:.05})
  b.at([-1.18,y0,-5.72],.2,1,()=>{b.cyl(0xc9b98f,0,.006,0,.052,.052,.012,'steel');b.cyl(0xe8dcc0,0,.0125,0,.049,.049,.001,'steel')})
  b.at([-.62,y0,-5.55],.4,1,()=>{b.cyl(0xf3efe4,0,.045,0,.021,.021,.088,'vinyl');b.cyl(0xe2742a,0,.102,0,.004,.017,.03,'vinyl');b.cyl(0x2458a6,0,.045,0,.0214,.0214,.045,'fabric')})
  // the book, open where it always falls open
  const book=group(own,'Book',[-.42,y0,-4.92],.34);const bb=objects(book,'Book boards');bb.box(0x7a2a20,0,.006,0,.60,.012,.415,.004,'fabric');for(const s of [-1,1])bb.box(0xe9dfc8,s*.142,.021,0,.276,.020,.385,.003,'fabric');bb.finish()
  {const g=new T.PlaneGeometry(.556,.385,40,2),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i);q.setZ(i,.0325+.010*Math.pow(Math.abs(Math.sin(x*11.3)),.8)-.016*Math.exp(-x*x*2600))}g.computeVertexNormals();const o=new T.Mesh(g,new T.MeshStandardMaterial({name:'Star chart',map:chartPage(),roughness:.7}));o.rotation.x=-Q;o.name='Book page';o.receiveShadow=o.castShadow=true;book.add(o)}
  drift.add(book,{mass:.9,kick:.5});c.finish();b.finish()
  return {book,basket,block}
}

// ---- mission control: his father's old dictating machine, a paper cup, a string
export function control(own){
  const g=group(own,'Mission control',[2.20,.8265,-5.0],-1.86),b=objects(g,'Recorder'),lit=0xd64a2a
  b.box(0x35322f,0,.030,0,.150,.056,.262,.010,'vinyl');b.box(0xb9b3a4,0,.0588,-.058,.136,.003,.132,.003,'steel');b.box(0x14171a,0,.0612,-.058,.108,.003,.078,.004,'polish')
  for(const z of [-.078,-.038]){b.cyl(0xe9e4d6,0,.0632,z,.011,.011,.002,'vinyl',undefined,20)}
  for(let i=0;i<5;i++)b.box(i===0?0xb5281f:0xd9d3c4,-.050+.025*i,.0625,.036,.022,.010,.026,.003,'vinyl')
  for(let i=0;i<9;i++)b.box(0x171514,0,.0592,.066+.0065*i,.110,.002,.0028,0,'fabric')
  b.wire(0xc9c4b6,[[-.07,.045,.128],[-.07,.062,.158],[.07,.062,.158],[.07,.045,.128]],.005,'steel',26,6)
  // the cup it speaks into
  b.at([-.155,0,.02],0,1,()=>{b.solid(new T.LatheGeometry([[.026,0],[.0275,.001],[.036,.088],[.0372,.089],[.0350,.087],[.0255,.003],[0,.003]].map(q=>new T.Vector2(...q)),34),0xf1ebdc,[0,0,0],[0,0,0],'fabric');b.cyl(0xb5281f,0,.045,0,.0322,.0300,.024,'fabric')})
  b.finish()
  const lamp=new T.Mesh(new T.SphereGeometry(.0035,12,8),new T.MeshStandardMaterial({name:'Record light',color:0x5a1510,emissive:0xff3a18,emissiveIntensity:0,roughness:.3}));lamp.position.set(.055,.0615,.036);lamp.userData.own=true;g.add(lamp)
  g.updateMatrixWorld(true);const from=g.localToWorld(new T.Vector3(-.155,.045,.02)).toArray()
  return {root:g,lamp,from}
}
export function string(own,from,to){
  // Pass beside the launch stand before dropping over the cabinet lip.
  const b=objects(own,'String')
  b.wire(0xf0ead8,[from,[2.14,.846,-5.157],[2.048,.829,-5.163],[1.988,.829,-5.173],[1.949,.830,-5.184],[1.928,.795,-5.21],
    [1.90,.42,-5.75],[1.885,.05,-6.1],[1.82,.028,-6.75],[1.62,.027,-7.35],[1.20,.027,-7.95],[.62,.028,-8.35],[.12,.04,-8.42],to],.0014,'fabric',140,5)
  b.finish()
}

// ---- masking tape on the carpet, all the way from the bed: ten, nine, eight
export const TRACK=[[.18,2.55],[.52,1.55],[.56,.45],[.30,-.75],[.02,-1.95],[.06,-3.15],[.34,-4.25],[.42,-5.35],[.16,-6.35],[-.30,-7.25],[-.72,-7.86],[-.98,-8.12]]
export function track(own,mats){
  const c=craft(own,'Track',mats),curve=new T.CatmullRomCurve3(TRACK.map(([x,z])=>new T.Vector3(x,.0236,z))),n=46,r=random(18),marks=[]
  for(let i=0;i<n;i++){const a=curve.getPointAt(i/n),b=curve.getPointAt(Math.min(1,(i+1.06)/n)),j=(r()-.5)*.02;c.tape([a.x+j,a.y,a.z],[b.x-j*.5,b.y,b.z],[0,1,0],.046,'masking',[0xffffff,0xf4ecd8,0xfaf4e6][i%3],.0006+.0005*(i%2))}
  for(let k=0;k<10;k++){const u=(k+.5)/10,a=curve.getPointAt(u),t=curve.getTangentAt(u),s=new T.Vector3(-t.z,0,t.x);c.tape(a.clone().addScaledVector(s,-.10).toArray(),a.clone().addScaledVector(s,.115+.02*r()).toArray(),[0,1,0],.046,'masking',0xffffff,.0018);marks.push([k,a,s,t])}
  c.finish()
  const map=canvasMap(1280,256,(g,w,h)=>{g.textAlign='center';g.textBaseline='middle';for(let k=0;k<10;k++){g.save();g.translate(k*128+64,h/2);g.rotate((r()-.5)*.2);g.fillStyle=['#b5281f','#2458a6','#2b2b30'][k%3];for(let j=0;j<4;j++){g.globalAlpha=.4;g.font='bold '+(118+j*3)+'px "Comic Sans MS","Bradley Hand",cursive';g.fillText(String(10-k),(r()-.5)*7,(r()-.5)*7,112)}g.restore()}waxy(g,w,h,3,.7)})
  for(const [k,a,s,t] of marks){const geo=new T.PlaneGeometry(.13,.26),uv=geo.attributes.uv;for(let i=0;i<4;i++)uv.setX(i,(k+uv.getX(i))/10);const o=new T.Mesh(geo,k?own.userData.marks:own.userData.marks=new T.MeshStandardMaterial({name:'Crayon',map,transparent:true,roughness:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
    // on a square of tape of its own, to be read by whoever is on the way
    const q=a.clone().addScaledVector(s,-.235),b=craft(own,'Track number',mats);b.tape(q.clone().addScaledVector(t,-.088).toArray(),q.clone().addScaledVector(t,.092).toArray(),[0,1,0],.158,'masking',0xfffaf0,.0008);b.finish()
    o.name='Track crayon';o.position.set(q.x,.0262,q.z);o.rotation.set(-Q,0,Math.atan2(-t.x,-t.z));o.scale.set(1.12,.86,1);o.renderOrder=1;o.receiveShadow=true;own.add(o)}
}
