import * as T from 'three'
import {turns} from './webcoreTurns.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {MIRROR} from './webcorePlan.js'

// Her dressing mirror, standing on the floor on its own two feet. It is an honest mirror,
// except for a few things, and nobody points them out.
export function mirror(scene,{only,never},mobile){
  const {x,z,yaw,w,h,y}=MIRROR,R=.13,E=.045,round=(a,b,r)=>{const s=new T.Shape();s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.absarc(a-r,-b+r,r,-Math.PI/2,0);s.lineTo(a,b-r);s.absarc(a-r,b-r,r,0,Math.PI/2);s.lineTo(-a+r,b);s.absarc(-a+r,b-r,r,Math.PI/2,Math.PI);s.lineTo(-a,-b+r);s.absarc(-a+r,-b+r,r,Math.PI,Math.PI*1.5);return s}
  const m=new Reflector(new T.ShapeGeometry(round(w/2,h/2,R),10),{textureWidth:mobile?480:1120,textureHeight:mobile?720:720,clipBias:.002,multisample:mobile?0:2,shader:{
    uniforms:{tDiffuse:{value:null},color:{value:null},textureMatrix:{value:null}},
    vertexShader:'uniform mat4 textureMatrix;varying vec4 q;varying vec2 u;void main(){q=textureMatrix*vec4(position,1.);u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // old glass: a breath of green, a little darker towards its edge
    fragmentShader:`uniform sampler2D tDiffuse;varying vec4 q;varying vec2 u;void main(){vec2 d=abs(u)-vec2(${(w/2-R).toFixed(3)},${(h/2-R).toFixed(3)});float e=${R.toFixed(3)}-length(max(d,0.))-min(max(d.x,d.y),0.);gl_FragColor=vec4(texture2DProj(tDiffuse,q).rgb*vec3(.92,.96,.94)*mix(.8,1.,smoothstep(0.,.05,e)),1.);}`}})
  m.name='鏡子'
  const look=m.onBeforeRender,box=m.getRenderTarget(),corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>new T.Vector3(a*w/2,b*h/2,0)),v=new T.Vector3();let busy=false,turn=0,far=null,soft
  // the floor shows this mirror too, but with the picture it already has
  const floor=scene.getObjectByName('地面倒影'),shine=floor.onBeforeRender;floor.onBeforeRender=(...a)=>{const was=busy;busy=true;shine.apply(floor,a);busy=was}
  m.onBeforeRender=(r,s,cam)=>{
    if(busy)return
    // the floor is drawn in one frame, this in the next
    if(!turns.odd()&&turn++>2)return
    turns.mirror()
    // grass, ivy and card tricks are twelve metres behind one's back: too small to miss
    far??=scene.children.flatMap(o=>{const l=[];o.traverse(q=>{const n=(q.geometry?.index?.count??q.geometry?.attributes.position?.count??0)/3*(q.isInstancedMesh?q.count:1);if(q.isMesh&&(/^(static[23]|balcony|碎牆|碎頁)/.test(q.name)||n>9000&&/草|藤|葉|鉻|花$|牌/.test(q.name)&&!/她|鏡|地毯/.test(q.name)))l.push(q)});return l})
    busy=true;soft??=(()=>{const l=[];scene.traverse(o=>o.userData.thin&&l.push(o.geometry));return l})();const deep=soft.map(g=>g.instanceCount);soft.forEach(g=>g.instanceCount=Math.min(8,g.instanceCount));const was=far.map(q=>[q,q.visible]);was.forEach(([q])=>q.visible=false)
    const lit=floor.visible;floor.visible=false;for(const o of only)o.visible=true;for(const o of never)o.visible=false
    // only the part of the picture that is mirror
    {let a=1,b=1,c=0,d=0,clear=true;for(const q of corners){v.copy(q).applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse);if(v.z>-.1){clear=false;break}v.applyMatrix4(cam.projectionMatrix);const X=v.x*.5+.5,Y=v.y*.5+.5;a=Math.min(a,X,1-X);c=Math.max(c,X,1-X);b=Math.min(b,Y);d=Math.max(d,Y)}
      box.scissorTest=clear;if(clear){const W=box.width,H=box.height,x0=Math.max(0,Math.floor(a*W)-4),y0=Math.max(0,Math.floor(b*H)-4);box.scissor.set(x0,y0,Math.min(W,Math.ceil(c*W)+4)-x0,Math.min(H,Math.ceil(d*H)+4)-y0)}}
    look.call(m,r,s,cam)
    for(const o of only)o.visible=false;for(const o of never)o.visible=true;floor.visible=lit;was.forEach(([q,v])=>q.visible=v);soft.forEach((g,i)=>g.instanceCount=deep[i]);busy=false
  }
  const g=new T.Group(),leaf=new T.Group();g.name='落地鏡';g.position.set(x,0,z);g.rotation.y=yaw;leaf.position.y=y+E+h/2;leaf.rotation.x=-.045;leaf.add(m);g.add(leaf);scene.add(g);return m
}
