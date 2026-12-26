import * as T from 'three'
import {objects,canvasMap} from './objects.js'
import {craft,place,crayon,waxy,decal,CARD} from './craft.js'
import {cap} from './ship.js'
const Q=Math.PI/2
const G=(own,name,pos,rot=[0,0,0])=>{const g=new T.Group();g.name=name;g.position.set(...pos);g.rotation.set(...rot,'YXZ');own.add(g);return g}

// The other wing. Its root is at the origin and it lies flat: x out, z back.
export function wing(own,mats){
  const g=G(own,'Wing',[1.80,.026,-6.28]),c=craft(g,'Wing',mats)
  {const b=.33,x=new T.Vector3(Math.sin(b),Math.cos(b),0),z=new T.Vector3(0,0,1),y=z.clone().cross(x);g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))}
  c.panel([[-.03,.20],[-.03,-.60],[.31,-.70],[.50,-.66],[.44,-.33]],place([0,CARD/2,0],[-Q,0,0]),{tint:0xeedcc0});c.tape([.03,CARD,.05],[.03,CARD,-.10],[0,1,0],.05);c.tape([.02,CARD,.42],[.13,CARD,.44],[0,1,0],.05,'masking');c.finish()
  decal(g,canvasMap(512,512,(g,w,h)=>{crayon(g,Array.from({length:6},(_,k)=>{const a=-Math.PI/2+k*4*Math.PI/5+.2;return [270+120*Math.cos(a),240+120*Math.sin(a)]}),'#2458a6',15,4,4);crayon(g,[[60,420],[470,380]],'#b5281f',20,4,5);waxy(g,w,h,5,1)}),.32,.32,place([.20,CARD+.0008,.40],[-Q,0,0]),'Wing crayon')
  return g
}
// A bicycle helmet with a covering of foil, and a visor cut out of a lemonade bottle
export function helmet(own,mats){
  const g=G(own,'Helmet',[-2.19,.9145,-5.47],[0,-1.34,0]),c=craft(g,'Helmet',mats),b=objects(g,'Helmet fittings')
  const h=new T.SphereGeometry(1,46,26,0,Math.PI*2,0,1.72),p=h.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.020*Math.sin(x*23+z*17)+.017*Math.sin(y*31-x*19)+.012*Math.sin(z*41+y*13);p.setXYZ(i,x*.112*k,.085+y*.112*k,z*.145*k)}h.computeVertexNormals();c.solid('foil',h,place(),0xffffff,3.2)
  // The padded lower edge rests on the cabinet, with the chin strap tucked inside.
  b.solid(new T.TorusGeometry(.099,.010,10,48).rotateX(Q).scale(1,.95,1.30),0x28272b,[0,.0095,0],[0,0,0],'fabric')
  for(const s of [-1,1])b.wire(0x23211f,[[s*.091,.012,0],[s*.104,.043,0],[s*.108,.076,0]],.009,'fabric',12,6)
  // the shell shows where the foil has worn through on top
  for(const s of [-1,0,1]){const v=[];for(let i=0;i<=14;i++){const a=.55+i/14*1.9;v.push([s*.046*Math.sin(a),.085+.1165*Math.sin(a)*Math.cos(s*.42),-.150*Math.cos(a)])}b.wire(0xd23a2a,v,.0085,'polish',26,7)}
  b.wire(0x23211f,[[-.108,.075,.02],[-.085,.012,.01],[0,.006,-.01],[.085,.012,.01],[.108,.075,.02]],.0045,'fabric',30,6);b.box(0x1b1a19,.004,.006,-.01,.030,.010,.016,.002,'vinyl')
  b.cyl(0xc23a2c,.118,.085,.0,.024,.024,.018,'vinyl',[0,0,Q]);b.cyl(0x2f6fae,-.118,.085,.0,.024,.024,.018,'vinyl',[0,0,Q]);c.tape([.085,.150,-.095],[.04,.178,-.095],[.4,.6,-.6],.024,'masking')
  // The visor is riveted to both ears. Give its cut edge a dark rubber trim.
  for(const y of [.017,.099]){
    const edge=Array.from({length:25},(_,i)=>{
      const a=Math.PI-1.05+i*2.1/24
      return [.128*Math.sin(a),y,.128*1.24*Math.cos(a)]
    })
    b.wire(0x272930,edge,.0026,'fabric',36,6)
  }
  for(const side of [-1,1])b.wire(0x252a32,[[side*.111,.099,-.079],[side*.119,.087,-.04],[side*.119,.085,0]],.006,'vinyl',14,6)
  c.finish();b.finish();const v=new T.Mesh(new T.CylinderGeometry(.128,.128,.082,30,1,true,Math.PI-1.05,2.1),new T.MeshPhysicalMaterial({name:'Clear visor',color:0x517487,transparent:true,opacity:.34,roughness:.26,clearcoat:.18,side:T.DoubleSide,depthWrite:false,envMapIntensity:.32}));v.scale.z=1.24;v.position.set(0,.058,0);v.name='Helmet visor';v.renderOrder=2;g.add(v)
  return g
}
// The torch from the kitchen drawer. The lens looks along -z
export function torch(own){
  const g=G(own,'Torch',[-.10,.0225,-5.12],[0,.9,0]),b=objects(g,'Torch');b.at([0,.034,0],0,1,()=>{
    b.cyl(0xc23a2c,0,0,.045,.0205,.0205,.135,'polish',[Q,0,0]);for(let i=0;i<9;i++)b.solid(new T.TorusGeometry(.0208,.0009,5,30),0x9a2a1e,[0,0,.01+.011*i],[0,0,0],'polish');b.cyl(0xc9c4b6,0,0,.118,.0215,.0215,.012,'steel',[Q,0,0]);b.cyl(0x23211f,0,0,-.034,.0215,.033,.030,'vinyl',[Q,0,0]);b.cyl(0x23211f,0,0,-.058,.034,.034,.020,'vinyl',[Q,0,0]);b.box(0xe9e4d6,0,.0215,.02,.009,.007,.022,.002,'vinyl')});b.finish()
  const lens=new T.Mesh(new T.CircleGeometry(.030,34),new T.MeshStandardMaterial({name:'Torch lens',color:0xd8d8cf,roughness:.14,metalness:.55,emissive:new T.Color(1,.80,.50),emissiveIntensity:0}));lens.rotation.y=Math.PI;lens.position.set(0,.034,-.0685);lens.userData.own=true;g.add(lens)
  // a little light in the dust in front of it
  const ray=new T.Mesh(new T.ConeGeometry(.52,2.3,30,1,true).translate(0,-1.15,0),new T.ShaderMaterial({name:'Torch beam',transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{k:{value:0}},vertexShader:'varying vec3 q,n,e,x;void main(){q=position;x=normalMatrix*vec3(0.,1.,0.);vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 q,n,e,x;uniform float k;void main(){float side=1.-smoothstep(.72,.95,abs(dot(normalize(x),normalize(e))));float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(vec3(1.,.80,.52)*k*side*pow(f,2.2)*exp(q.y*2.3)*.17,1.);}'}));ray.rotation.x=Q;ray.position.set(0,.034,-.07);ray.name='Torch beam';ray.visible=false;ray.userData.own=true;g.add(ray)
  g.userData.light=v=>{lens.material.emissiveIntensity=v*5;ray.material.uniforms.k.value=v;ray.visible=v>.004}
  // its head is the fat end: laid down it leans on that and on its tail
  const lean=new T.Matrix4().makeRotationX(.0727).setPosition(0,-.0034,0);for(const c of g.children)c.applyMatrix4(lean)
  return g
}
export function button(own,pos,c,yaw){const g=G(own,'Button',pos,[0,yaw,0]),b=objects(g,'Button');cap(b,[0,0,0],c);b.finish();return g}

// A name on a string: he has drawn both of them
export function badge(bear){
  const g=new T.Group();g.position.set(.012,.150,.150);g.rotation.set(-.42,.05,.12);bear.add(g);const b=objects(g,'Badge');b.box(0xcfae7c,0,0,0,.066,.048,.0032,.002,'fabric')
  b.wire(0xf0ead8,[[-.026,.022,0],[-.060,.060,-.030],[-.078,.092,-.085]],.0011,'fabric',14,5);b.wire(0xf0ead8,[[.026,.022,0],[.054,.060,-.030],[.070,.092,-.085]],.0011,'fabric',14,5);b.finish()
  decal(g,canvasMap(384,288,(g,w,h)=>{g.fillStyle='#f1ead6';g.fillRect(12,12,w-24,h-24);const ring=(x,y,R,c,k=7)=>crayon(g,Array.from({length:18},(_,i)=>[x+R*Math.cos(i/17*6.4),y+R*Math.sin(i/17*6.4)]),c,k,3,x);ring(130,150,62,'#8a5a2c');ring(88,92,20,'#8a5a2c');ring(172,92,20,'#8a5a2c');ring(130,150,88,'#2458a6',9);for(const x of [110,150]){g.fillStyle='#2b2b30';g.beginPath();g.arc(x,140,7,0,6.3);g.fill()}crayon(g,[[112,176],[130,186],[150,176]],'#2b2b30',5,2,3);crayon(g,Array.from({length:6},(_,k)=>{const a=-Math.PI/2+k*4*Math.PI/5;return [300+46*Math.cos(a),96+46*Math.sin(a)]}),'#e0a013',9,4,2);crayon(g,[[262,196],[340,190]],'#b5281f',9,3,4);crayon(g,[[262,226],[330,222]],'#b5281f',9,3,5)}),.060,.045,place([0,0,.0019]),'Badge drawing')
  // an ear that has been sewn on again
  const s=objects(bear,'Mended');for(let i=0;i<5;i++)s.wire(0x2f6fae,[[.098+.010*i,.372+.004*i,.004],[.103+.010*i,.390+.003*i,.0105],[.104+.010*i,.396+.003*i,.002]],.0012,'fabric',6,4);s.finish()
}
