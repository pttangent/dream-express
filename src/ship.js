import {printed, words as label} from './sceneText.js'
import * as T from 'three'
import {objects} from './objects.js'
import {random} from './plan.js'
import {craft,place,wobbly,crayon,waxy,decal,CARD,V,hullOf} from './craft.js'
import {waxChart} from './starChart.js'
import {checklist,DRAW} from './checklist.js'

// Two cartons, one that a refrigerator came in and one that did not, and nine weeks.
// Built in its own frame: the pilot looks along -z, right is +x.
export const SHIP={at:[-.95,.0225,-9.22],yaw:-1.293,s:.92}
const Q=Math.PI/2,caps=[0xc23a2c,0x2f6fae,0xe9b52a,0x3d8a52,0xf1ede2,0xe2742a,0x6d4a9a]
export const PORT={r:.142,seed:4}   // the crooked window; it is seen again

export function cap(b,pos,c,r=.0155,h=.011,rot=[0,0,0]){
  b.at(pos,rot,1,()=>{
    b.cyl(c,0,h/2,0,r*.94,r,h,'vinyl',undefined,26);b.solid(new T.TorusGeometry(r*.9,.0011,5,26),c,[0,h,0],[Q,0,0],'vinyl')
    for(let i=0;i<22;i++){const a=i*Math.PI/11;b.box(c,r*Math.cos(a),h*.45,r*Math.sin(a),.0016,h*.82,.0016,0,'vinyl',[0,-a,0])}
  })
}
const markings=()=>printed(1024,512,(g,w,h)=>{
  g.fillStyle='#4c3524';g.globalAlpha=.80;g.font='bold 76px Arial, sans-serif';g.fillText(label('此面朝上','THIS SIDE UP','天地無用'),40,96)
  for(const x of [660,790]){g.beginPath();g.moveTo(x,112);g.lineTo(x,56);g.lineTo(x-24,56);g.lineTo(x+16,10);g.lineTo(x+56,56);g.lineTo(x+32,56);g.lineTo(x+32,112);g.fill()}
  g.fillRect(40,122,820,7);g.font='bold 40px Arial, sans-serif';g.fillText(label('冰箱  22 立方英尺','REFRIGERATOR   22 CU FT','冷蔵庫  22立方フィート'),40,184);g.font='28px Arial, sans-serif';g.fillText('HANDLE WITH CARE      USE NO HOOKS      NET 268 LB',40,226)
  g.globalAlpha=1;waxy(g,w,h,31,.7)
})
const hull=cut=>printed(1024,640,(g,w,h)=>{
  const star=(x,y,R,c,s)=>crayon(g,Array.from({length:6},(_,k)=>{const a=-Math.PI/2+k*4*Math.PI/5+.1;return [x+R*Math.cos(a),y+R*Math.sin(a)]}),c,13,4,s)
  star(190,210,120,'#b5281f',2);star(880,120,52,'#2458a6',5);star(800,250,34,'#e0a013',6)
  // his seventh
  crayon(g,[[430,90],[610,84],[520,330]],'#2458a6',26,6,8);crayon(g,[[462,214],[590,204]],'#2458a6',18,4,9)
  for(let i=0;i<5;i++)crayon(g,[[40+i*8,560-i*26],[330,520-i*30],[640,560-i*24],[1000,500-i*30]],['#b5281f','#d4551f','#e0891b','#e9b52a','#efd27a'][i],20,4,i+11)
  waxy(g,w,h,6,1);if(cut){g.globalCompositeOperation='destination-out';g.beginPath();g.arc(512+.09/.62*1024,320-.125/.3875*640,.150/.62*1024,0,6.3);g.fill()}
})
const dials=()=>printed(1024,384,(g,w,h)=>{
  const ring=(x,y,R,c,s)=>crayon(g,Array.from({length:22},(_,i)=>{const a=i/21*6.4;return [x+R*Math.cos(a)*(1+.05*Math.sin(3*a+s)),y+R*Math.sin(a)]}),c,14,5,s)
  for(const [x,y,R,a,c] of [[94,110,58,-2.2,'#2b2b30'],[232,96,44,-.8,'#b5281f'],[102,268,46,-1.6,'#2458a6'],[240,250,60,-2.7,'#2b2b30']]){ring(x,y,R,c,x);for(let i=0;i<8;i++){const t=2.5+i*.62;crayon(g,[[x+R*.78*Math.cos(t),y+R*.78*Math.sin(t)],[x+R*.94*Math.cos(t),y+R*.94*Math.sin(t)]],c,5,2,i)}crayon(g,[[x,y],[x+R*.7*Math.cos(a),y+R*.7*Math.sin(a)]],'#b5281f',7,3,y)}
  crayon(g,[[330,30],[1000,24],[1006,356],[336,362],[330,30]],'#2b2b30',7,3,4)
  g.save();for(const [t,x,y,n,c] of [[label('燃料','FUEL','燃料'),50,190,30,'#2b2b30'],[label('空氣','AIR','空気'),206,166,30,'#b5281f'],[label('月球','MOON','月'),58,346,30,'#2458a6'],[label('家','HOME','家'),204,338,30,'#2b2b30']]){g.font='bold '+n+'px "Comic Sans MS", "Bradley Hand", cursive';g.fillStyle=c;g.globalAlpha=.8;g.fillText(t,x,y)}g.restore()
  waxy(g,w,h,8,.7)
})

const ringed=g=>crayon(g,Array.from({length:30},(_,i)=>{const a=i/29*6.5;return [192+168*Math.cos(a)*(1+.02*Math.sin(4*a)),196+164*Math.sin(a)]}),'#2458a6',11,4,6)
export function buildShip(scene,mats,part){
  const root=new T.Group();root.name='Ship';root.position.set(...SHIP.at);root.rotation.y=SHIP.yaw;root.scale.setScalar(SHIP.s);scene.add(root)
  const c=craft(root,'Ship',mats),b=objects(root,'Ship fittings'),r=random(177)
  const R=(x,y=0,z=0)=>place([x,y,z],[0,Q,0]),L=(x,y=0,z=0)=>place([x,y,z],[0,-Q,0])
  const shift=(p,x,y)=>p.map(([a,b])=>[a+x,b+y])
  // hull. right: x of the sheet runs forward; left: backward
  const port=wobbly(PORT.r,PORT.seed)
  c.panel([[-.72,0],[.80,0],[.805,.985],[.43,.952],[.12,.655],[.012,.632],[-.02,.135],[-.455,.118],[-.478,.70],[-.725,.925]],R(.6),{holes:[shift(port,.42,.545)]})
  c.panel([[-.80,0],[.72,0],[.722,.94],[.40,.69],[-.10,.60],[-.40,.93],[-.803,.972]],L(-.6),{holes:[shift(wobbly(.118,9),-.52,.66)],tint:0xf4ead9})
  const wind=[[-.455,.812],[-.30,.79],[.02,.802],[.31,.786],[.452,.83],[.472,.98],[.44,1.128],[.27,1.152],[-.04,1.139],[-.33,1.158],[-.462,1.10],[-.481,.95]]
  c.panel([[-.6,0],[.6,0],[.603,1.20],[.36,1.262],[-.05,1.248],[-.42,1.272],[-.605,1.225]],place([0,0,-.80],[0,Math.PI,0]),{holes:[wind,shift(wobbly(.044,2,18,.05),.49,.66)],tint:0xfff6e6})
  c.panel([[-.6,0],[.6,0],[.598,.90],[.12,.945],[-.60,.925]],place([0,0,.72]),{holes:[],tint:0xefe2cf})
  c.panel([[-.6,-.72],[.6,-.72],[.6,.80],[-.6,.80]],place([0,.007,0],[-Q,0,0]),{tint:0xd8c5aa})
  // the way in: cut down three sides and let fall
  c.panel([[.02,0],[.452,-.006],[.462,-.40],[.05,-.43]],new T.Matrix4().multiplyMatrices(place([.607,.128,0],[0,0,0]),place([0,0,0],[0,Q,0])).multiply(place([-.475,0,0],[-1.24,0,0])),{tint:0xf3e6d0})
  // nose: a smaller carton, and a rolled card with foil on it
  const nw=.39,nh=.49
  c.panel([[.80,0],[1.225,0],[1.225,nh],[.80,nh+.012]],R(nw),{tint:0xdcc3a0});c.panel([[-1.225,0],[-.80,0],[-.80,nh+.012],[-1.225,nh]],L(-nw),{tint:0xdcc3a0})
  c.panel([[-nw,0],[nw,0],[nw,nh],[-nw,nh]],place([0,0,-1.225],[0,Math.PI,0]),{tint:0xe2caa8})
  c.panel([[-nw-.012,-.012],[nw+.01,-.004],[nw+.012,.437],[-nw-.008,.43]],place([0,nh+.006,-.80],[-Q,0,0]),{tint:0xe6cfae})
  const cone=new T.ConeGeometry(.205,.44,40,14,true),cp=cone.attributes.position;for(let i=0;i<cp.count;i++){const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i),k=1+.05*Math.sin(y*61+x*40)+.035*Math.sin(z*77-y*30);cp.setXYZ(i,x*k,y+.006*Math.sin(x*50),z*k)}cone.computeVertexNormals()
  c.solid('foil',cone,place([.01,.262,-1.44],[-Q-.05,0,.03]),0xffffff,2.4)
  // foil against the heat, smoothed on by hand, short at every corner
  const sheet=(m,w,h,s)=>{const g=new T.PlaneGeometry(w,h,30,22),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),e=Math.min(1,8*Math.min(w/2-Math.abs(x),h/2-Math.abs(y))/Math.min(w,h)+.1);p.setXYZ(i,x+.006*Math.sin(y*40+s),y+.007*Math.sin(x*31+s*2),.004+.0035*(Math.sin(x*53+y*31+s)+Math.sin(y*67-x*22))*e+(1-e)*.003)}g.computeVertexNormals();c.solid('foil',g,m,0xffffff,1.7*Math.max(w,h))}
  sheet(place([0,.115,-1.23],[0,Math.PI,0]),.79,.24,1);sheet(R(nw+.003,.12,-1.01),.42,.245,2);sheet(L(-nw-.003,.12,-1.01),.42,.245,3)
  sheet(R(.604,.10,-.40),.78,.20,4);sheet(L(-.604,.11,-.06),1.40,.21,5)
  // left wing, the bigger one; the other has come off
  c.panel([[-.02,.30],[0,-.62],[-.40,-.76],[-.585,-.70],[-.47,-.30]],place([-.59,.315,0],[-Q,0,-.05]),{tint:0xeedcc0})
  // slot on the right where the other goes
  c.panel([[.02,-.008],[.79,-.007],[.79,.009],[.02,.007]],R(.6045,.312,0),{tint:0x3a2614,depth:.0012})
  c.panel([[-.18,.86],[.30,.87],[.02,1.40],[-.20,1.43],[-.235,1.12]].map(([z,y])=>[z,y]),place([.004,0,.60],[0,-Q,0]),{tint:0xf0ddbf})
  // engines
  for(const [x,y,s] of [[-.21,.24,1],[.205,.235,.96],[0,.55,1.05]]){
    const g=new T.CylinderGeometry(.088*s,.122*s,.215,34,5,true),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+.03*Math.sin(p.getY(i)*70+x*9)+.02*Math.sin(Math.atan2(p.getZ(i),p.getX(i))*7+y*20);p.setXYZ(i,p.getX(i)*k,p.getY(i),p.getZ(i)*k)}g.computeVertexNormals()
    c.solid('foil',g,place([x,y,.825],[-Q,0,0]),0xffffff,2);b.cyl(0x16100c,x,y,.735,.09*s,.09*s,.01,'fabric',[Q,0,0])
    b.solid(new T.TorusGeometry(.122*s,.004,6,40),0xc9a36d,[x,y,.93],[0,0,0],'fabric')
  }
  // console
  const con=place([0,.562,-.415],[-1.314,0,0]);c.panel([[-.585,0],[.585,-.004],[.585,.392],[-.585,.39]],con,{tint:0xf2dfc0})
  c.panel([[-.585,-.30],[-.53,-.30],[-.40,-.13],[.36,-.12],[.53,-.31],[.585,-.31],[.585,0],[-.585,0]],place([0,.56,-.414]),{tint:0xe6cfab})
  // tape: twice over wherever it has let go once
  const T2=(p,q,n,w,k)=>{c.tape(p,q,n,w,k);if(r()>.35)c.tape(p.map((v,i)=>v+(q[i]-v)*.1+(r()-.5)*.012),q.map((v,i)=>v+(p[i]-v)*.22+(r()-.5)*.012),n,w,k,undefined,.0022)}
  for(const s of [-1,1]){
    for(const [y,l] of [[.16,.2],[.46,.17],[.80,.22]]){T2([s*.606,y,-.80+l/2],[s*.606,y+.01,-.797],[s,0,0],.05);T2([s*.606,y+.004,-.806],[s*(.6-l*.45),y,-.806],[0,0,-1],.05)}
    for(const y of [.22,.62]){T2([s*.606,y,.62],[s*.606,y,.724],[s,0,0],.05);T2([s*.605,y,.7265],[s*.51,y+.01,.7265],[0,0,1],.05)}
    T2([s*(nw+.006),.30,-1.10],[s*(nw+.006),.305,-1.226],[s,0,0],.048);T2([s*nw,.30,-1.232],[s*.29,.30,-1.232],[0,0,-1],.048)
    T2([s*.34,nh+.019,-.9],[s*.34,nh+.024,-.803],[0,1,0],.05);T2([s*.34,nh+.02,-.8065],[s*.34,nh+.12,-.8065],[0,0,-1],.05)
  }
  for(const x of [-.40,-.12,.2])T2([x,.565,-.4205],[x+.01,.50,-.4095],[0,0,1],.045,'masking')
  for(const z of [-.12,.18,.45])T2([-.607,.32,z],[-.70,.326,z+.02],[-.35,1,0],.05)
  for(const a of [0,2.1,4.2])T2([.01+.19*Math.cos(a),.262+.19*Math.sin(a),-1.24],[.01+.30*Math.cos(a),.262+.22*Math.sin(a),-1.232],[0,0,-1],.045)
  T2([.012,.94,.40],[.012,.94,.72],[1,.1,0],.05)
  // things that are something else now
  b.cyl(0xe8e2d2,-.40,.105,.20,.0,.0,.001)
  b.box(0xb4483a,-.27,.10,.27,.36,.17,.30,.006,'fabric');b.box(0xe8dcc2,-.27,.195,.27,.33,.02,.285,.004,'fabric')     // a shoe box to sit on
  const cushion=(x,y,z,w,h,d,col,a,seed)=>{const o=new T.Group();o.name='Cushion';o.position.set(x,y-h/2,z);o.rotation.y=a;root.add(o);const q=objects(o,'Cushion'),g=new T.SphereGeometry(1,96,64),p=g.attributes.position,k=random(seed),wr=Array.from({length:22},()=>{const t=Math.floor(k()*4)*Q+Q/2+(k()-.5)*.9;return [t,.012+.02*k(),14+18*k(),k()*6]})
    for(let i=0;i<p.count;i++){const f=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e),X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),x=f(X,.60),z=f(Z,.60),R=Math.max(Math.abs(x),Math.abs(z)),th=Math.atan2(z,x);let y=Math.sign(Y)*Math.pow(Math.max(0,1-R**3.2),.62);
      // pulled in at the middle of each side, wrinkles running in from the corners, and sat upon
      const pull=1-.055*(1-Math.min(1,Math.abs(Math.abs(x)-Math.abs(z))*0+Math.min(Math.abs(x),Math.abs(z))*1.3));let c=0;for(const [t,am,fr,ph] of wr){const da=Math.atan2(Math.sin(th-t),Math.cos(th-t));c+=am*Math.exp(-((da/.30)**2))*Math.sin(fr*da+ph)*Math.min(1,R*1.5)*(1-R**6)}
      y*=1-.34*Math.exp(-((x-.08)**2+(z+.05)**2)*3.4)*(Y>0?1:.15);p.setXYZ(i,x*w/2*pull,h/2+(y+c*(Y>0?2.2:1))*h/2,z*d/2*pull)}
    g.computeVertexNormals();q.solid(g,col,[0,0,0],[0,0,0],'cotton');const e=[];for(let i=0;i<=72;i++){const t=i/72*Math.PI*2,f=v=>Math.sign(v)*Math.pow(Math.abs(v),.44),x=f(Math.cos(t)),z=f(Math.sin(t)),pull=1-.055*(1-Math.min(1,Math.min(Math.abs(x),Math.abs(z))*1.3));e.push([x*w*.497*pull,h/2+.002*Math.sin(t*9+seed),z*d*.497*pull])}q.wire(new T.Color(col).multiplyScalar(.8).getHex(),e,.0042,'cotton',200,7);q.finish();return o}
  const cushions=[cushion(-.27,.246,.27,.36,.095,.31,0x3f5f8e,.06,3),cushion(.27,.083,.28,.47,.135,.44,0xb39b6c,-.05,8)]
  // console things
  b.at([0,.562,-.415],[-1.314,0,0],1,()=>b.at([0,0,.0035],[Q,0,0],1,()=>{
    // here x is right, y out of the console, z towards the pilot
    for(const [x,z,k] of [[.055,-.335,1],[.115,-.341,2],[.175,-.333,3],[.235,-.339,5],[.42,-.335,4],[.475,-.342,6]])cap(b,[x,0,z],caps[k],.0145+.002*(k%2))
    for(const [x,z] of [[.30,-.338],[.36,-.334]]){b.cyl(0x6a4a2c,x,.0005,z,.0165,.0165,.0006,'fabric')}
    // clothes pegs for levers
    for(const x of [-.045,-.008]){b.box(0xd9b27a,x,.022,-.30,.010,.044,.009,.002,'wood',[.28,0,.05]);b.box(0xd9b27a,x+.001,.022,-.289,.010,.044,.009,.002,'wood',[-.05,0,.05])}
  }))
  // hose from two bottles
  const pet=new T.MeshPhysicalMaterial({name:'Clear bottle',color:0xdcefe9,transparent:true,opacity:.24,roughness:.05,clearcoat:.8,clearcoatRoughness:.05,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.8})
  for(const [x,k] of [[-.43,1],[.44,5]]){
    const g=new T.LatheGeometry([[.0,.004],[.030,.0],[.047,.008],[.051,.03],[.051,.10],[.049,.106],[.051,.112],[.051,.19],[.049,.196],[.050,.202],[.044,.235],[.028,.268],[.015,.285],[.0138,.30]].map(p=>new T.Vector2(...p)),40),o=new T.Mesh(g,pet);o.position.set(x,.33,.779);o.name='Ship · bottle';o.renderOrder=2;root.add(o)
    cap(b,[x,.626,.779],caps[k]);for(const y of [.40,.53]){b.solid(new T.TorusGeometry(.0525,.011,4,34),0xe0cf9d,[x,y,.779],[Q,0,0],'fabric');c.tape([x-.052,y,.7275],[x-.13,y+.004,.7275],[0,0,1],.024,'masking');c.tape([x+.052,y,.7275],[x+.13,y-.004,.7275],[0,0,1],.024,'masking')}
    b.wire(0xb9c7b2,[[x,.638,.779],[x*.97,.72,.80],[x*.90,.90,.78],[x*.82,.955,.70],[x*.80,.86,.60],[x*.78,.60,.50]],.0062,'vinyl',40,8)
  }
  // searchlight socket, card ring
  b.solid(new T.TorusGeometry(.046,.004,6,30),0xc9a36d,[-.49,.66,-.806],[0,0,0],'fabric')
  c.finish();b.finish()
  decal(root,markings(),.74,.37,place([.02,.56,.7244],[0,0,Math.PI-.02]),'Ship print')
  decal(root,hull(true),.62,.3875,R(.6044,.42,-.33),'Ship crayon');decal(root,hull(),.60,.375,L(-.6044,.37,.27),'Ship crayon')
  decal(root,hull(),.36,.225,place([0,.36,-1.2292],[0,Math.PI,0]),'Ship crayon nose')
  decal(root,waxChart(),.86,.43,R(-.5958,.34,-.13),'Ship stars')
  decal(root,dials(),.52,.195,new T.Matrix4().multiplyMatrices(con,place([-.30,.235,.0036])),'Ship dials')
  // a paper plate with a hand on a brass pin: how far it is
  const gauge=new T.Group();gauge.name='Ship gauge';const G=new T.Matrix4().multiplyMatrices(con,place([.03,.185,.004]));gauge.applyMatrix4(G);root.add(gauge)
  const gb=objects(gauge,'Ship plate');gb.solid(new T.LatheGeometry([[0,.001],[.052,.001],[.060,.004],[.078,.010],[.080,.010]].reverse().map(p=>new T.Vector2(...p)),44),0xf3ecdb,[0,0,0],[Q,0,0],'fabric');gb.finish()
  decal(gauge,printed(256,256,g=>{for(let i=0;i<9;i++){const a=2.45+i*.56;crayon(g,[[128+92*Math.cos(a),128+92*Math.sin(a)],[128+112*Math.cos(a),128+112*Math.sin(a)]],i>6?'#b5281f':'#2b2b30',7,3,i)}g.fillStyle='#2458a6';g.beginPath();g.arc(198,206,17,0,6.3);g.fill();g.fillStyle='#8a8a8a';g.beginPath();g.arc(60,208,12,0,6.3);g.fill()}),.13,.13,place([0,0,.006]),'Ship plate marks')
  const hand=new T.Group();hand.position.z=.011;gauge.add(hand);const hb=objects(hand,'Ship hand');hb.box(0xb5281f,0,.024,0,.007,.062,.0012,0,'fabric');hb.bulb(0xc69a4c,[0,0,.002],[.006,.006,.003],'steel');hb.finish()
  // the big red one is the lid of a jam jar
  const red=new T.Group();red.name='Ship button';red.applyMatrix4(new T.Matrix4().multiplyMatrices(con,place([.29,.262,.0035],[Q,0,0])));root.add(red)
  const rb=objects(red,'Ship lid');rb.cyl(0xb8b0a0,0,.004,0,.041,.043,.008,'steel');const lid=new T.Group();red.add(lid);const lb=objects(lid,'Ship lid top');cap(lb,[0,.008,0],0xc4281c,.036,.017);lb.cyl(0xd23a2a,0,.0252,0,.027,.030,.002,'vinyl');lb.finish();rb.finish()
  // and this one used to be beside the front door. It is the door of the house he has drawn round it
  decal(root,printed(512,512,(g,w,h)=>{const B='#2458a6',L=(p,c,k,s)=>crayon(g,p,c,k,4,s);for(let i=0;i<13;i++)L([[128+i*21,262-10*(i%2)],[134+i*21,462]],'#f0c03c',21,30+i);for(let i=0;i<9;i++)L([[118+i*34,246-Math.min(i,8-i)*4],[150+i*26,246-Math.min(i,8-i)*32]],'#d2402c',17,50+i);L([[118,250],[118,470],[394,470],[396,246]],B,24,2);L([[84,262],[256,104],[430,258]],'#b5281f',29,3);L([[338,170],[338,96],[378,96],[378,204]],'#b5281f',18,5);L([[362,78],[380,56],[362,38],[386,16]],'#77787c',10,6);
    for(const x of [150,318]){L([[x,304],[x+44,304],[x+44,350],[x,350],[x,304]],B,13,x);L([[x+22,304],[x+22,350]],B,6,x+1);L([[x,327],[x+44,327]],B,6,x+2)}for(let i=0;i<9;i++)L([[30+i*52,486],[40+i*52,466]],'#3d8a52',11,i+9);L([[16,492],[496,490]],'#3d8a52',12,20);waxy(g,w,h,4,.8)}),.200,.200,new T.Matrix4().multiplyMatrices(con,place([.472,.256,.0036])),'Ship crayon house')
  const bell=new T.Group();bell.name='Door bell';bell.applyMatrix4(new T.Matrix4().multiplyMatrices(con,place([.472,.240,.0035])));root.add(bell)
  const be=objects(bell,'Door bell'),plate=new T.Shape(),pw=.0165,ph=.0365,pr=.0165;plate.absarc(0,ph-pr,pr,0,Math.PI);plate.absarc(0,-ph+pr,pr,Math.PI,2*Math.PI);plate.closePath()
  be.solid(new T.ExtrudeGeometry(plate,{depth:.0022,bevelEnabled:true,bevelThickness:.0014,bevelSize:.0014,bevelSegments:4,curveSegments:22}),0xb98f4e,[0,0,.0004],[0,0,0],'brass');be.solid(new T.LatheGeometry([[.0128,0],[.0126,.0016],[.0112,.0032],[.0098,.0036],[.0092,.0030],[.0092,.0008]].map(q=>new T.Vector2(...q)),44),0xc69c58,[0,0,.0034],[Q,0,0],'brass')
  for(const s of [-1,1]){be.cyl(0x8d7040,0,s*.0268,.0044,.0030,.0034,.0016,'brass',[Q,0,0],18);be.box(0x2a2016,0,s*.0268,.0053,.0046,.0006,.0004,0,'fabric',[0,0,s*.6])}
  // two thin wires, twisted, from behind it to the lantern battery
  for(const s of [0,Math.PI]){const v=[];for(let i=0;i<=40;i++){const t=i/40;v.push([.004+.060*t+.0013*Math.cos(t*46+s),-.036-.010*Math.sin(t*3.1)-.040*t,.0030+.0013*Math.sin(t*46+s)])}be.wire(s?0xe8e2d2:0xb5281f,v,.0010,'vinyl',120,5)}
  be.finish()
  const pearl=new T.Group();bell.add(pearl);const glow=new T.Mesh(new T.SphereGeometry(1,30,16,0,Math.PI*2,0,Math.PI/2).rotateX(Q).scale(.0088,.0088,.0036),new T.MeshPhysicalMaterial({name:'Bell button',color:0xf3e3c2,roughness:.32,clearcoat:.5,emissive:new T.Color(1,.56,.20),emissiveIntensity:.5}));glow.position.z=.0044;glow.name='Bell button';glow.userData.own=true;pearl.add(glow)
  const halo=new T.Mesh(new T.PlaneGeometry(.26,.26),new T.MeshBasicMaterial({name:'Bell halo',transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0x000000,map:printed(128,128,(g,w)=>{const k=g.createRadialGradient(64,64,4,64,64,64);k.addColorStop(0,'rgba(255,255,255,1)');k.addColorStop(.25,'rgba(255,255,255,.34)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(0,0,w,w)})}));halo.position.z=.0052;halo.name='Bell halo';halo.userData.own=true;bell.add(halo)
  // what has to be aboard, in the frame he had kept for it
  const list=checklist(root,{matrix:new T.Matrix4().multiplyMatrices(con,place([-.226,.236,.0040],[0,0,.03])),w:.262,h:.146,across:3,rows:['wing','bear','helmet'],tape:[[-.36,.47,.1],[.37,.47,-.12]]})
  // the red one has a light under it too, for when everything on the list is done
  const ready=new T.Mesh(halo.geometry.clone(),halo.material.clone());ready.material.name='Button halo';ready.name='Button halo';ready.userData.own=true;ready.applyMatrix4(new T.Matrix4().multiplyMatrices(con,place([.29,.262,.0060])));ready.scale.multiplyScalar(1.15);root.add(ready)
  // whose seat that is
  decal(root,printed(384,384,(g,w,h)=>{g.save();g.translate(192,196);g.scale(2.5,2.5);DRAW.bear(g);g.restore();ringed(g)}),.25,.25,place([-.27,.60,.7162],[0,Math.PI,0]),'Ship crayon bear')
  if(part){const k=part('Keyboard');k.name='Ship keyboard';k.scale.setScalar(.86);k.applyMatrix4(new T.Matrix4().multiplyMatrices(con,place([.30,.092,.005],[Q,0,-.03])));root.add(k)}
  root.updateMatrixWorld(true)
  hullOf.value.copy(root.matrixWorld).invert()
  const world=(x,y,z)=>root.localToWorld(V(x,y,z))
  for(const o of cushions)scene.attach(o)
  return {root,world,cushions,lid,hand,red,ready,bell,pearl,glow,halo,list,eye:[.27,.955,.24],
    slots:{bear:{at:[-.27,.262,.25],yaw:Math.PI-.18},helmet:{at:[.27,.135,.25],yaw:Math.PI},wing:{at:[.605,.312,-.70],yaw:0},torch:{at:[-.49,.66,-.735],yaw:0},caps:[[.30,-.338],[.36,-.334]]},con}
}
// where one may not walk
export function shipObstacles(){
  const {at,yaw,s}=SHIP,co=Math.cos(yaw),si=Math.sin(yaw),out=[]
  for(let z=-1.62;z<.92;z+=.18){const w=z<-1.22?.2:z<-.8?.42:.62,xs=[],zs=[];for(const x of [-w,w])for(const q of [z,z+.18]){xs.push(at[0]+s*(x*co+q*si));zs.push(at[2]+s*(-x*si+q*co))}out.push([Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)])}
  return out
}
