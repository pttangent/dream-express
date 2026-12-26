import * as T from 'three'
import {canvasMap} from './objects.js'
import {random} from './plan.js'
// What one sees out of a bicycle helmet covered in foil, with a visor cut from a lemonade bottle: rather less. The edge of
// the foam, black and close to the eye, the foil folded in over it, and the plastic, which bends, has scratches in it, and
// mists over at the bottom when one breathes. It is hung on the eye, and cut to whatever shape the page has.
const {clamp,lerp,smoothstep}=T.MathUtils
export function visor(parent,foil){
  const root=new T.Group();root.name='Inside the helmet';root.visible=false;parent.add(root)
  const N=96,r=random(64),fold=Array.from({length:5},(_,i)=>[3+i*4+Math.floor(r()*3),r()*6.28,(.010+.008*r())/(1+i*.5)])
  const ring=(rows,m,name)=>{const g=new T.BufferGeometry(),I=[];for(let j=0;j<rows-1;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;I.push(a,a+1,b,a+1,b+1,b)}
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(rows*(N+1)*3),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(rows*(N+1)*2),2));g.setAttribute('color',new T.BufferAttribute(new Float32Array(rows*(N+1)*3).fill(1),3));g.setIndex(I)
    const o=new T.Mesh(g,m);o.name=name;o.frustumCulled=false;o.castShadow=o.receiveShadow=false;o.renderOrder=890;o.raycast=()=>{};o.userData.own=o.userData.loose=o.userData.excludeProbe=true;root.add(o);return o}
  const foam=ring(5,new T.MeshStandardMaterial({name:'Helmet foam',color:0x0d0c0c,roughness:.95,side:T.DoubleSide,envMapIntensity:.25}),'Helmet foam')
  const m=foil.clone();m.name='Helmet foil, turned in';m.side=T.DoubleSide;m.color=new T.Color(.40,.41,.43);const lip=ring(4,m,'Helmet lip')
  const smear=canvasMap(512,512,(g,w,h)=>{const q=random(31);g.fillStyle='#000';g.fillRect(0,0,w,h);g.lineCap='round';for(let i=0;i<70;i++){const x=q()*w,y=q()*h,a=q()*6.28,l=14+90*q()*q();g.strokeStyle=`rgba(255,255,255,${.05+.16*q()})`;g.lineWidth=.6+.9*q();g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*.5*Math.cos(a)+6*q(),y+l*.5*Math.sin(a),x+l*Math.cos(a+.2),y+l*Math.sin(a+.2));g.stroke()}for(let i=0;i<9;i++){const x=q()*w,y=h*(.55+.4*q()),R=22+60*q(),k=g.createRadialGradient(x,y,2,x,y,R);k.addColorStop(0,'rgba(255,255,255,.10)');k.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=k;g.fillRect(x-R,y-R,2*R,2*R)}})
  const u={smear:{value:smear},breath:{value:0},lit:{value:1},size:{value:new T.Vector2(1,1)}}
  const pane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({name:'Clear visor, from inside',transparent:true,depthWrite:false,uniforms:u,
    vertexShader:'uniform vec2 size;varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*size,0.,1.);}',
    fragmentShader:`uniform sampler2D smear;uniform float breath,lit;varying vec2 v;float sq(float x){return x*x;}float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){float s=texture2D(smear,v*.5+.5).r,edge=smoothstep(.55,1.05,length(v*vec2(.92,1.)));
        // two long soft lights where the plastic bends, and the mist
        float bend=exp(-sq((v.x+.70-.10*v.y*v.y)/.045))*.55+exp(-sq((v.x-.76+.12*v.y*v.y)/.030))*.35;bend*=smoothstep(-.8,.1,v.y)*smoothstep(.95,.3,v.y);
        float mist=breath*smoothstep(-.15,-.95,v.y+.25*v.x*v.x)*(.55+.45*n(v*vec2(5.,7.)));
        gl_FragColor=vec4(vec3(.62,.68,.70)*lit,.030+.16*s+.10*bend+.42*mist+.10*edge);}`}))
  pane.name='Visor';pane.renderOrder=885;pane.frustumCulled=false;pane.raycast=()=>{};pane.userData.own=pane.userData.loose=pane.userData.excludeProbe=true;root.add(pane)
  // the opening: broad, higher than a letter box, and lower over the brow. k: how far it is down over the eyes
  let shape='',breath=0
  function cut(cam){
    const key=cam.aspect.toFixed(3)+cam.fov.toFixed(1);if(key===shape)return;shape=key
    const D=.17,H=D*Math.tan(cam.fov*Math.PI/360),W=H*cam.aspect,tall=clamp((1-cam.aspect)/.55,0,1),a=W*.90,up=H*lerp(.70,.60,tall),low=H*lerp(.78,.62,tall)
    const at=(t,out,z)=>{const c=Math.cos(t),s=Math.sin(t),p=.62,e=fold.reduce((q,[n,f,k])=>q+k*Math.sin(n*t+f),0);return [Math.sign(c)*Math.pow(Math.abs(c),p)*(a+out*(1+.6*Math.abs(c)))*(1+e*.5),Math.sign(s)*Math.pow(Math.abs(s),p)*((s>0?up:low)+out)*(1+e*.8),z]}
    const fill=(o,rows)=>{const P=o.geometry.attributes.position,U=o.geometry.attributes.uv;rows.forEach(([out,z],j)=>{for(let i=0;i<=N;i++){const q=at(i/N*Math.PI*2,out,z),k=j*(N+1)+i;P.setXYZ(k,...q);U.setXY(k,i/N*5,j*.16)}});P.needsUpdate=U.needsUpdate=true;o.geometry.computeVertexNormals()}
    fill(lip,[[.0005,-D-.004],[-.0010,-D],[.0006,-D+.004],[.0075,-D+.008]]);fill(foam,[[.0062,-D+.0075],[.014,-D+.012],[.040,-D+.040],[.10,-.075],[.30,-.055]])
    pane.position.z=-D-.006;u.size.value.set(W*1.02,H*1.02)
  }
  return {root,
    // down: 0 off, 1 on. light: how light it is in here
    tick(cam,down,dt,light=1){
      root.visible=down>.01;if(!root.visible)return
      cut(cam);breath+=dt;const b=Math.max(0,Math.sin(breath*1.45));u.breath.value=b*b*.75;u.lit.value=.10+.75*light
      cam.updateMatrixWorld();root.position.set(0,.16*(1-down),0).applyMatrix4(cam.matrixWorld);root.quaternion.copy(cam.quaternion);root.scale.setScalar(1);root.updateMatrixWorld(true)
    },
    dispose(){smear.dispose()}}
}
