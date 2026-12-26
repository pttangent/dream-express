import {printed, words as label} from './sceneText.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {raise} from './stone.js'
import {decorate} from './surface.js'

import {piece} from './download.js'
import {HALF,TOP,FRONT,BACK,GRASS,CEIL,EYES,BIG,LIGHTS,lightAt,DOOR,standing,shut,within} from './weird.js'
import {eyeKit} from './weirdEye.js'
import {rules,GAP} from './weirdRules.js'
import {likeness} from './weirdSelf.js'
import {turns} from './turns.js'
import {levers} from './handles.js'

const door=['plaster',.9,.25,.35,[0,0,0,0],.2],tile=['marble',1.8,.6,.55,[.6,.6,.0011,0],.10]
const LOOKS={lime:['render',2.4,.8,.6,[0,0,0,0],.26],cobalt:['render',1.9,1.25,.55,[0,0,0,0],.22],ochre:['plaster',1.1,.5,.7,[0,0,0,0],.4],casing:door,leafL:door,leafR:door,gripL:door,gripR:door,
  white:tile,black:tile,steel:['plaster',.8,.35,.5,[0,0,0,0],.25],soil:['lime',.9,1,1,[0,0,0,0]],outside:['render',2.4,1,.7,[0,0,0,0],.4],stone:['plaster',1,.1,.1,[0,0,0,0]]}
const noise=`
float speck(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 lump(vec2 p,float w){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=speck(i),b=speck(i+vec2(1.,0.)),c=speck(i+vec2(0.,1.)),e=speck(i+1.),k=a-b-c+e;
  return mix(vec3(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y,d*(vec2(b-a,c-a)+k*u.yx)),vec3(.5,0.,0.),smoothstep(.3,.9,w));}`
// What has happened to each surface since it was made
function wear(mirror){
  const polished=black=>({uniforms:mirror,key:'polished'+black,head:'uniform sampler2D uMirror;uniform mat4 uMirrorAt;uniform float uMirrorOn;',
    // the same stone twice: what is a grey vein in the white is a white one in the black
    colour:`float vein_=smoothstep(.04,.50,1.-stoneA.g);${black?'diffuseColor.rgb=diffuse*(.75+.5*stoneB.g)*(1.-.5*seam)+vec3(.66,.64,.60)*vein_*vein_*.85;':'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.97,.985,1.02),vein_);'}`,
    last:`{
      vec3 wn_=inverseTransformDirection(normal,viewMatrix),eye_=normalize(cameraPosition-vAt);
      float c_=clamp(abs(eye_.y),0.,1.),F_=.045+.955*pow(1.-c_,5.),dist_=length(cameraPosition-vAt);
      vec4 q_=uMirrorAt*vec4(vAt,1.);vec2 m_=q_.xy/q_.w+wn_.xz*vec2(.55,.55)/(1.+.25*dist_);
      vec3 seen_=textureLod(uMirror,clamp(m_,vec2(.002),vec2(.998)),clamp((roughnessFactor-.06)*9.+log2(1.+dist_*.08),0.,4.)).rgb;
      outgoingLight-=reflectedLight.indirectSpecular*uMirrorOn;
      outgoingLight+=min(seen_,vec3(9.))*F_*uMirrorOn*(1.-.7*seam);
    }`})
  // the edges of the leaves were shut away when the light was counted
  const leaf={key:'leaf',light:'field=max(field,vec3(.34,.31,.29));'}
  return {
    leafL:leaf,leafR:leaf,white:polished(false),black:polished(true),
    lime:{key:'lime',head:noise,colour:`
      // damp has come up from the earth, green where it stays; rain has run down from the sills
      float wide_=max(fwidth(vRun.x),fwidth(vRun.y)),n1=lump(vRun*1.7,0.).x,n2=lump(vRun*6.1+3.,0.).x,n3=lump(vRun*vec2(31.,3.1),wide_*31.).x;
      float rise=1.-smoothstep(.10,.95+.5*n1,vAt.y+.22*n2);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.60,.50),rise*.8);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.105,.042),smoothstep(.52,.95,rise*(.55+.75*n2))*.62);
      float under=smoothstep(.42,.9,n3*.6+n2*.5)*smoothstep(2.4,.8,vAt.y)*smoothstep(.55,.85,n1);diffuseColor.rgb*=1.-.07*under;`},
    cobalt:{key:'cobalt',head:noise,colour:`
      // pigment laid on by the bucket, never twice the same; where people have leaned and pushed it has gone pale and smooth
      float a1=lump(vRun*1.3+7.,0.).x,a2=lump(vRun*4.7,0.).x,a3=lump(vRun*17.,0.).x;
      diffuseColor.rgb*=mix(vec3(.74,.72,.80),vec3(1.22,1.24,1.14),smoothstep(.15,.85,a1*.5+stoneB.g*.35+a3*.05));
      diffuseColor.rgb+=vec3(.030,.036,.044)*smoothstep(1.03,1.16,stoneB.g);
      float hands=vAt.z>-7.2&&vAt.z<-7.0&&vAt.y<2.3?smoothstep(.62,.10,length((vAt.xy-vec2(1.30,1.16))*vec2(1.25,1.))+.9*(stoneB.g-1.))+smoothstep(.55,.12,length((vAt.xy-vec2(1.86,1.20))*vec2(1.25,1.))+.9*(stoneB.g-1.)):0.;
      hands=min(1.,hands)*clamp(.75+3.*(stoneB.g-1.),.3,1.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.25+vec3(.040,.048,.060),hands*.65);
      float foot_=(1.-smoothstep(.03,.62+.3*a1,vAt.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.060,.058,.050),foot_*.55);`,
      rough:'roughnessFactor=mix(roughnessFactor,.46,hands*.75);nm.rg=mix(nm.rg,vec2(.5),hands*.55);'},
    soil:{key:'soil',head:noise,colour:`
      float w_=max(fwidth(vAt.x),fwidth(vAt.z));vec3 clod=lump(vAt.xz*7.,w_*7.)*.5+lump(vAt.zx*19.+3.1,w_*19.).xzy*.3+lump(vAt.xz*53.+7.7,w_*53.)*.22+lump(vAt.zx*131.,w_*131.).xzy*.14;
      float straw=lump(vec2(vAt.x*3.+vAt.z*41.,vAt.x*37.-vAt.z*5.),w_*41.).x;
      diffuseColor.rgb=mix(vec3(.050,.034,.021),vec3(.255,.182,.112),smoothstep(.30,.95,clod.x))+vec3(.10,.08,.04)*smoothstep(.80,.95,straw)*.6;`,
      rough:'roughnessFactor=1.;nm.rg=clamp(.5-clod.yz*.40,0.,1.);'}
  }
}
// The polished floor shows the room once more. Drawn from the other side of the plane, at half size.
function looking(renderer,scene,mobile){
  const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,samples:0}),cam=new T.PerspectiveCamera(),at=new T.Matrix4()
  const uniforms={uMirror:{value:rt.texture},uMirrorAt:{value:at},uMirrorOn:{value:0}},pos=new T.Vector3(),fwd=new T.Vector3(),up=new T.Vector3(),plane=new T.Plane(),n=new T.Vector3(0,-1,0),clip=new T.Vector4(),q=new T.Vector4(),size=new T.Vector2()
  function draw(eye,above,hide){
    renderer.getDrawingBufferSize(size);const k=mobile?.40:.62,w=Math.ceil(size.x*k),h=Math.ceil(size.y*k);if(rt.width!==w||rt.height!==h)rt.setSize(w,h)
    pos.setFromMatrixPosition(eye.matrixWorld);fwd.set(0,0,-1).transformDirection(eye.matrixWorld);up.set(0,1,0).transformDirection(eye.matrixWorld)
    cam.position.set(pos.x,2*TOP-pos.y,pos.z);fwd.y*=-1;up.y*=-1;cam.up.copy(up);cam.lookAt(fwd.add(cam.position));cam.near=eye.near;cam.far=eye.far;cam.updateMatrixWorld();cam.projectionMatrix.copy(eye.projectionMatrix)
    at.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
    // nothing nearer than the plane itself
    plane.setFromNormalAndCoplanarPoint(n,v0.set(0,TOP-.004,0)).applyMatrix4(cam.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    const e=cam.projectionMatrix.elements;q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(q));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    const old=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate,need=[],d=above?.direct.value;for(const o of hide)if(o.visible){need.push(o);o.visible=false}
    renderer.shadowMap.autoUpdate=false;if(above)above.direct.value=1;uniforms.uMirrorOn.value=0
    renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(old)
    renderer.shadowMap.autoUpdate=auto;if(above)above.direct.value=d;for(const o of need)o.visible=true;uniforms.uMirrorOn.value=1
  }
  const v0=new T.Vector3()
  return {uniforms,draw,dispose:()=>rt.dispose()}
}
// red enamel on sheet iron, held by two screws
const POINTS=[[-.53,.095],[.10,.095],[.10,.262],[.56,0],[.10,-.262],[.10,-.095],[-.53,-.095]]
function arrow(scene,mat,screw,gi,[x,y,z],yaw,roll,k=.78){
  const s=new T.Shape(),r=.012;POINTS.forEach((a,i)=>{const b=POINTS[(i+1)%7],c=POINTS[(i+6)%7],to=(p,q)=>{const l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [p[0]+(q[0]-p[0])*r/l,p[1]+(q[1]-p[1])*r/l]},u=to(a,c),w=to(a,b);i?s.lineTo(...u):s.moveTo(...u);s.quadraticCurveTo(...a,...w)});s.closePath()
  const g=new T.ExtrudeGeometry(s,{depth:.004,bevelEnabled:true,bevelThickness:.005,bevelSize:.006,bevelSegments:3,curveSegments:4});g.translate(0,0,.012)
  const m=new T.Mesh(g,mat);m.position.set(x,y,z);m.rotation.set(0,yaw,roll);m.scale.setScalar(k);m.castShadow=m.receiveShadow=true;m.userData.roll=roll;m.name='arrow'
  for(const a of [-.40,.24]){const c=new T.Mesh(new T.SphereGeometry(.013,14,8,0,6.3,0,1.2).rotateX(Math.PI/2).scale(1,1,.55),screw);c.position.set(a,0,.021);m.add(c)}
  scene.add(m);return m
}
// green leaves that hold the ball from below, as they hold a flower
function calyx(r,much=1){
  const P=[],L=[],I=[],U=11,V=16
  for(let k=0;k<6;k++){
    const a0=k/6*6.2832+.16*Math.sin(k*5.1),long=1.02+.15*Math.sin(k*3.7),base=P.length/3
    for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
      const t=j/V,s=i/U*2-1,b=.05+long*much*t,w=.98*Math.sin(Math.PI*Math.min(1,.16+.84*t)**.80),a=a0+s*Math.min(.62,w/Math.max(.3,Math.sin(b))*.55)
      const curl=.020+(k%2)*.012+.014*(1-s*s)-.010*Math.exp(-s*s*60)+.24*Math.max(0,t-.62)**2+.012*Math.abs(s)*t,R=r*(1+curl)
      P.push(R*Math.sin(b)*Math.cos(a),-R*Math.cos(b),R*Math.sin(b)*Math.sin(a));L.push(s,t)
    }
    for(let j=0;j<V;j++)for(let i=0;i<U;i++){const q=base+j*(U+1)+i;I.push(q,q+1,q+U+2,q,q+U+2,q+U+1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(L,2));g.setIndex(I);g.computeVertexNormals();return g
}
export async function weirdcore(scene,p,gi,doors,renderer,mobile){
  const mirror=renderer?looking(renderer,scene,mobile):{uniforms:{uMirror:{value:null},uMirrorAt:{value:new T.Matrix4()},uMirrorOn:{value:0}},dispose(){}}
  const spot=new T.Vector3();let self=null,hidden=[],eyes=[];if(renderer)self=likeness(renderer,scene,mobile,{hide:shot=>[...hidden,...eyes.slice(0,-1).filter((o,i)=>shot.worldToLocal(o.getWorldPosition(spot)).z>-shot.near-EYES[i][3]*1.1)],mirror:mirror.uniforms,lit:m=>decorate(m,gi)})
  const [{flora,climb}]=await Promise.all([piece(()=>import('./flora.js'))])
  const [made,kit]=await Promise.all([raise(scene,p,gi,LOOKS,{doors,shade:wear(mirror.uniforms)}),eyeKit(scene,p,mobile,self?.uniforms)])
  for(const n of ['leafL','leafR'])made[n].material.side=T.DoubleSide
  levers(doors)
  const turn=turns();for(const [i,e] of [...EYES,BIG].entries()){eyes.push(kit(i,e,made['eye'+i],e===BIG));await turn()}
  const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)},lerp=(a,b,t)=>a+(b-a)*t
  const soft=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b)}
  const field={x0:-HALF+.04,x1:HALF-.04,z0:FRONT+.05,z1:BACK-.05,ground:()=>0,
    keep:(x,z)=>!within(GRASS,x,z,.05)&&hash(x*9.1,z*7.7)<.035+1.1*standing(x,z),
    // flowers only where nobody has been
    flower:(x,z)=>shut(x,z)?hash(x*3.3,z*5.1)<.42:z<GRASS[7][1]&&hash(x*3.3,z*5.1)<.22,
    straw:.42,rank:(x,z)=>1.25+.75*soft(x*.9+4,z*.8),
    tall:(x,z)=>Math.min(1,(.10+.90*standing(x,z))*(.74+.42*soft(x*1.3,z*1.1)))}
  const plants=await flora(scene,{field,mobile,sun:p.sun,seed:29,density:mobile?1:1.9,mix:{daisy:1.6,cornflower:.5,buttercup:.9,lace:.7,cosmos:0,poppy:.45,delphinium:0}})
  plants.stand.whole=true
  // each eye has a stalk of its own
  const stems=await climb(scene,EYES.map(([x,y,z,r],i)=>{const h=y-r*.96,b=[x+.14*Math.sin(i*2.3+1),0,z+.12*Math.cos(i*1.7)];return {points:range(9).map(t=>[lerp(b[0],x,t)+.055*Math.sin(t*4.2+i)*(1-t)*t*4,h*t,lerp(b[2],z,t)+.045*Math.sin(t*3.1+i*2)*(1-t)*t*4]),normal:[0,0,1],density:.24,spread:.05,strands:3,thick:.010+.016*r}}),{mobile,sun:p.sun,seed:8,blossom:0,reach:.008})
  const leaf=new T.MeshStandardMaterial({color:0x4d6b2c,roughness:.52,side:T.DoubleSide})
  // ribs, down, and a red flush where the sun has been at it; light comes through the thin part
  leaf.onBeforeCompile=leaf.userData.look=s=>{s.vertexShader='varying vec2 vLeaf;varying vec3 vOn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLeaf=uv;vOn=position;')
    s.fragmentShader='varying vec2 vLeaf;varying vec3 vOn;'+noise+'\n'+s.fragmentShader.replace('#include <map_fragment>',`
      float side_=abs(vLeaf.x),rib=exp(-side_*side_*260.),vein=.5+.5*sin((vLeaf.y*26.-side_*9.)*2.),n_=lump(vOn.xz*38.+vOn.y*21.,0.).x,m_=lump(vOn.xy*160.,0.).x;
      diffuseColor.rgb*=.72+.34*n_+.20*m_;diffuseColor.rgb*=1.-.18*smoothstep(.75,1.,vein)*(1.-rib);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.36,.14),rib*.55);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.065,.035),smoothstep(.62,1.02,vLeaf.y+.22*(n_-.5))*.75+.35*smoothstep(.86,1.,side_));`)}
  await turn();leaf.customProgramCacheKey=()=>'sepal';decorate(leaf,gi)
  // those that look down over a wall are held lower, or their own leaves would be in their way
  for(const [i,[x,y,z,r]] of EYES.entries()){const o=new T.Mesh(calyx(r,i>5?.55:1),leaf);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;o.name='calyx';scene.add(o)}
  // the stalk itself: ridged, a little hairy, swelling where it takes hold of the ball
  for(const [i,[x,y,z,r]] of EYES.entries()){
    await turn()
    const h=y-r*.985,b=[x+.14*Math.sin(i*2.3+1),0,z+.12*Math.cos(i*1.7)],curve=new T.CatmullRomCurve3(range(9).map(t=>new T.Vector3(lerp(b[0],x,t)+.055*Math.sin(t*4.2+i)*(1-t)*t*4,h*t,lerp(b[2],z,t)+.045*Math.sin(t*3.1+i*2)*(1-t)*t*4)))
    const n=mobile?48:110,k=18,g=new T.TubeGeometry(curve,n,1,k),q=g.attributes.position,c=new T.Vector3(),v=new T.Vector3(),uv=g.attributes.uv,R=.016+.024*r
    for(let j=0;j<=n;j++){curve.getPointAt(j/n,c);const t=j/n,w=R*(1.12-.30*t+1.5*Math.max(0,t-.955)/.045*Math.max(0,t-.955)/.045+.05*Math.sin(t*h*31)+.5*Math.exp(-t*h*14));for(let a=0;a<=k;a++){const o=j*(k+1)+a;v.fromBufferAttribute(q,o).sub(c).multiplyScalar(w*(1+.07*Math.cos(a/k*6.2832*6)));q.setXYZ(o,c.x+v.x,c.y+v.y,c.z+v.z);uv.setXY(o,.5,t*.55)}}
    g.computeVertexNormals();const o=new T.Mesh(g,leaf);o.castShadow=o.receiveShadow=true;o.name='stalk';scene.add(o)
  }
  // the great one grows too, but from the other side: its stalk goes up and up
  const out=leaf.clone();out.onBeforeCompile=s=>{leaf.userData.look(s);s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_maps>','irradiance+=vec3(1.9,2.1,2.4)*(.75+.25*inverseTransformDirection(normal,viewMatrix).y);\n#include <lights_fragment_maps>')};out.customProgramCacheKey=()=>'sepal outside'
  const far=[]
  {const [x,y,z,r]=BIG,o=new T.Mesh(calyx(r),out);o.position.set(x,y,z);o.rotation.x=Math.PI;far.push(o)
    const curve=new T.CatmullRomCurve3(range(8).map(t=>new T.Vector3(x+2.6*Math.sin(t*2.6)*t,y+r*.985+34*t,z-3.2*Math.sin(t*2.1)*t))),g=new T.TubeGeometry(curve,120,.30,20),q=g.attributes.position,uv=g.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setXY(j,.5,uv.getX(j)*.4)
    far.push(new T.Mesh(g,out));for(const m of far){m.userData.excludeProbe=true;m.name='from above';m.userData.home=m.position.clone();scene.add(m)}}
  // --- signs
  const red=new T.MeshStandardMaterial({color:0x8a0c12,roughness:.22}),screw=new T.MeshStandardMaterial({color:0x8d8a82,roughness:.38,metalness:.9});decorate(red,gi);decorate(screw,gi)
  const A=(at,yaw,roll,k)=>arrow(scene,red,screw,gi,at,yaw,roll,k),PI=Math.PI,X=HALF-.001
  const arrows=[A([-.12,1.46,.121],0,0),A([1.62,1.56,-4.199],0,PI),A([-X,1.62,-4.40],PI/2,0,.62),A([-1.62,1.55,-7.099],0,0),A([X,1.60,-6.45],-PI/2,0)]
  // two more, put up by someone who stood on the marble
  A([-.35,TOP-1.55,CEIL[0][3]+.001],0,0);A([-X,TOP-1.55,-11.42],PI/2,-PI/2)
  const words=printed(1536,320,(c,w,h)=>{
    c.fillStyle='#14100f';c.fillRect(0,0,w,h);c.strokeStyle='#e9e1cf';c.lineWidth=7;c.strokeRect(24,24,w-48,h-48)
    c.font='600 158px "Noto Serif TC","Source Han Serif TC","Songti TC","PMingLiU",serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#efe7d5';c.fillText(label('你剛剛出去過了。','You just went out.','さっき出たばかりだよ。'),w/2+18,h/2+6,1450)})
  words.anisotropy=8
  const plate=new T.MeshStandardMaterial({color:0xffffff,map:words,roughness:.26}),edge=new T.MeshStandardMaterial({color:0x100d0c,roughness:.3});decorate(plate,gi);decorate(edge,gi)
  const board=new T.Mesh(new RoundedBoxGeometry(1.36,.29,.012,3,.005),edge),face=new T.Mesh(new T.PlaneGeometry(1.345,.275),plate);face.position.z=.0066;board.add(face);for(const s of [-1,1]){const c=new T.Mesh(new T.SphereGeometry(.009,14,8,0,6.3,0,1.2).rotateX(PI/2).scale(1,1,.55),screw);c.position.set(s*.648,0,.007);board.add(c)}
  board.position.set(0,DOOR.h+.42,BACK-.008);board.rotation.y=PI;board.castShadow=board.receiveShadow=true;board.name='plate';scene.add(board)
  // --- the door one came by is the other one, the right way up
  const back=doors.map(d=>{const c=d.clone(true);return c}),behind=new T.Group();behind.add(...back);behind.rotation.y=PI;behind.position.set(0,0,FRONT+BACK);scene.add(behind);p.gate={x:0,height:DOOR.h,threshold:0}
  // --- glass level with the marble: one can stand on it
  const glass=new T.ShaderMaterial({name:'glass in the floor',transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:mirror.uniforms,vertexShader:'varying vec3 at;void main(){vec4 q=modelMatrix*vec4(position,1.);at=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:`varying vec3 at;uniform sampler2D uMirror;uniform mat4 uMirrorAt;uniform float uMirrorOn;void main(){vec3 e=normalize(cameraPosition-at);float c=abs(e.y),F=min(.92,.016+1.4*pow(1.-c,5.));vec4 q=uMirrorAt*vec4(at,1.);
      vec3 seen=textureLod(uMirror,clamp(q.xy/q.w,vec2(.002),vec2(.998)),.6).rgb;float dust=.003;gl_FragColor=vec4(mix(vec3(.55,.68,.62),seen,F/(F+dust)),(F+dust)*uMirrorOn);}`})
  const panes=LIGHTS.map(l=>{const [x0,x1,z0,z1]=lightAt(l),o=new T.Mesh(new T.PlaneGeometry(x1-x0-.03,z1-z0-.03).rotateX(PI/2),glass);o.position.set((x0+x1)/2,TOP+.014,(z0+z1)/2);o.renderOrder=950;o.name='pane';o.userData.excludeProbe=true;scene.add(o);return o})
  // --- where the last wall stops short, for whoever has been here: three pieces of the same yellow
  const frame=new T.Group(),yellow=new T.MeshStandardMaterial({color:new T.Color(...p.materials.ochre.albedo),roughness:.62});decorate(yellow,gi);frame.visible=false;frame.name='a way through'
  {const w=GRASS[7],Z=(w[1]+w[3])/2,D=w[3]-w[1]+.075,H=2.375;for(const [x0,x1,y0,y1] of [[GAP-.115,GAP,0,H],[HALF-.045,HALF+.01,0,H],[GAP-.02,HALF,-.02,.022]]){const o=new T.Mesh(new RoundedBoxGeometry(x1-x0,y1-y0,D,3,.012),yellow);o.position.set((x0+x1)/2,(y0+y1)/2,Z);o.castShadow=o.receiveShadow=true;o.userData.barrier=true;frame.add(o)}scene.add(frame)}
  const doorway=()=>{const w=GRASS[7],v=new T.Vector3();frame.visible=true
    for(const n of ['cobalt','ochre']){const g=made[n].geometry,q=g.attributes.position,kept=[],id=g.index.array,on=i=>q.getY(i)<2.4&&q.getZ(i)>w[1]-.05&&q.getZ(i)<w[3]+.05
      for(let i=0;i<id.length;i+=3){const a=id[i],b=id[i+1],c=id[i+2];if(on(a)&&on(b)&&on(c)&&(q.getX(a)+q.getX(b)+q.getX(c))/3>GAP-.02)continue;kept.push(a,b,c)}g.setIndex(kept)}}
  const {tick:act,gear,level}=rules(p,{eyes,far,arrows,plants,doorway})
  let eye=null,above=null
  const hide=[...panes,made.white,made.black,eyes.at(-1),...far]
  hidden=[...panes,eyes.at(-1),...far,plants.stand.root,stems.stand.root]
  // is the great one looking in at one, and has one it before one
  let met=false;const to=new T.Vector3(),fwd=new T.Vector3(),big=eyes.at(-1)
  const facing=cam=>{to.copy(big.position).sub(cam.position);const d=to.length();cam.getWorldDirection(fwd);return gear.lookedIn(big.position,cam.position)&&fwd.dot(to)/d>Math.cos(Math.min(1.5,cam.fov*PI/360*Math.max(1,cam.aspect)+.35))}
  const tick=(t,cam,transit)=>{eye=cam;act(t,cam,transit);met=!gear.turning&&!transit&&facing(cam);self?.tick(t,cam,gear.over,cam.rotation.x,cam.rotation.y,met,big);plants(t,cam,transit);stems(t,cam,transit)}
  tick.gear=gear;tick.back=back
  tick.state={eyes,arrows,plants,mirror,panes,self,get met(){return met},get over(){return gear.over}}
  tick.sky=a=>{above=a}
  // the reflection has to be there before the room is drawn
  tick.before=()=>{if(!eye||!renderer)return
    if(met)self.draw(above)
    const y=-eye.matrixWorld.elements[9],lens=Math.atan(Math.tan(eye.fov*PI/360)*Math.hypot(1,eye.aspect))
    // is any of the ceiling in the picture at all?
    if(!gear.over&&!gear.turning&&Math.asin(T.MathUtils.clamp(y,-1,1))+lens<.02)return
    mirror.draw(eye,above,hide)}
  tick.dispose=()=>{plants.dispose?.();stems.dispose?.();mirror.dispose();self?.dispose();for(const o of eyes)o.userData.field.dispose()}
  return tick
}
const range=n=>Array.from({length:n+1},(_,i)=>i/n)
