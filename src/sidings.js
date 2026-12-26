import * as T from 'three'
import {RAIL} from './stationPlan.js'
// Out on another track, across the clouds: cars that have not been fitted out. There is a light in one of them.
export function sidings(scene,late){
  const done=late||(()=>{try{return localStorage.dreamHome==='1'}catch{return false}})(),g=new T.Group();g.name='sidings';g.position.set(-29,RAIL-1.3,-41);g.rotation.y=.20;scene.add(g)
  const m=(color,roughness=.8,metalness=0,more={})=>new T.MeshStandardMaterial({color,roughness,metalness,...more}),steel=m(0x6d6a68,.6,.5),rust=m(0x7c5a48,.9),wood=m(0xa88a62,.9),sheet=m(0xb9bcc0,.95,0,{side:T.DoubleSide}),dark=m(0x3c3c40)
  const add=(w,h,d,x,y,z,k,r=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),k);o.position.set(x,y,z);o.rotation.z=r;g.add(o);return o}
  // what carries them goes down into the clouds, and one does not see where it ends
  const fades=(w,h,d,x,y,z)=>{const b=new T.BoxGeometry(w,h,d,1,8,1),p=b.attributes.position,c=[];for(let i=0;i<p.count;i++)c.push(1,1,1,Math.min(1,Math.max(0,1.12*(p.getY(i)/h+.5)))**1.4);b.setAttribute('color',new T.Float32BufferAttribute(c,4));const o=new T.Mesh(b,m(0x77716e,.95,0,{vertexColors:true,transparent:true}));o.position.set(x,y-h/2,z);g.add(o)}
  add(74,.5,3.4,-4,-.42,0,m(0x77716e,.95));for(let i=0;i<6;i++)fades(2.2,6,3.0,-37+i*13.2,-.66,0);for(const z of [-.55,.55])add(74,.14,.08,-4,-.1,z,rust)
  // three of them: ribs, a floor, and as much of a skin as they have got
  for(const [n,x] of [[0,-31],[1,-10],[2,11]]){
    add(19.5,.22,2.8,x,1.0,0,steel);for(const s of [-7,7])add(2.6,.7,2.0,x+s,.45,0,dark);add(19.3,.06,2.6,x,1.15,0,wood)
    for(let i=0;i<=13;i++){const a=x-9.7+i*19.4/13;for(const z of [-1.38,1.38])add(.09,2.35,.09,a,2.3,z,steel);add(.09,.09,2.8,a,3.5,0,steel)}
    for(const z of [-1.38,1.38])for(const y of [1.9,2.75,3.5])add(19.4,.08,.08,x,y,z,steel)
    if(n<2){add(19.4,.75,.04,x,1.5,1.42,n?wood:rust);add(n?9:19.4,.1,2.9,x-(n?5:0),3.6,0,sheet)}
  }
  {const c=new T.PlaneGeometry(7.5,3,24,8),p=c.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.14*Math.sin(p.getX(i)*2.3)*(.5-p.getY(i)/3));c.computeVertexNormals();const o=new T.Mesh(c,sheet);o.position.set(-34,2.25,1.65);g.add(o)}
  // a scaffold along the last one, and a ladder against it
  for(let i=0;i<4;i++)for(const z of [1.9,2.9])add(.06,4.4,.06,6+i*2.6,2.0,z,steel);for(const y of [1.5,3.2])add(8.2,.07,1.1,9.9,y,2.4,wood)
  const l=new T.Group();l.position.set(17.2,-.1,2.7);l.rotation.x=-.24;g.add(l);for(const x of [-.24,.24]){const o=new T.Mesh(new T.BoxGeometry(.07,4.6,.07),wood);o.position.set(x,2.3,0);l.add(o)}for(let i=0;i<13;i++){const o=new T.Mesh(new T.BoxGeometry(.5,.05,.05),wood);o.position.set(0,.3+i*.33,0);l.add(o)}
  const lamp=new T.Mesh(new T.SphereGeometry(.24,16,12),done?dark:new T.MeshBasicMaterial({color:new T.Color(26,15,6)}));lamp.name='work light';lamp.position.set(9.2,3.05,.4);g.add(lamp)
  if(!done){const q=new T.PointLight(0xffb765,420,15,1.7);q.position.set(9.2,2.8,.4);g.add(q)}
  return g
}
