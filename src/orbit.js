import * as T from 'three'
import {bytes,fitting} from './download.js'
import {STARS} from './starChart.js'
import {earth,GROUND,AURORA} from './earth.js'

// Outside, once there is no more air. The train is where a station would be: the earth stays below
// it, and the sun and every star go round once in each orbit. The stars are the real ones (Hipparcos
// and Tycho, by way of NASA's Deep Star Maps), and so is the ground.
export const R=.665                                  // how much of the sky the earth takes up
const dirOf=(u,v)=>new T.Vector3(Math.sin(v*Math.PI)*Math.cos(u*2*Math.PI),Math.cos(v*Math.PI),Math.sin(v*Math.PI)*Math.sin(u*2*Math.PI))
const place=(lat,lon)=>{const a=lat*Math.PI/180,b=lon*Math.PI/180;return new T.Vector3(Math.cos(a)*Math.cos(b),Math.sin(a),-Math.cos(a)*Math.sin(b))}
const frame=(n,t)=>{const a=n.clone().normalize(),b=t.clone().addScaledVector(a,-t.dot(a)).normalize();return new T.Matrix3().set(a.x,b.x,0,a.y,b.y,0,a.z,b.z,0).multiply(new T.Matrix3()).copy(new T.Matrix3().setFromMatrix4(new T.Matrix4().makeBasis(a,b,a.clone().cross(b))))}
const from=(n0,t0,n1,t1)=>frame(n1,t1).multiply(frame(n0,t0).transpose())      // the turn that brings one pair on to the other

export async function orbit(scene,polar){
  const load=async f=>{const t=new T.Texture(await fitting('bedroom/'+f));t.colorSpace=T.NoColorSpace;t.wrapS=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;t.needsUpdate=true;return t}
  const [world,milky,list]=await Promise.all([earth(),load('milky-way.webp'),bytes('bedroom/stars.bin')])
  const E=polar(.05,.20-R),up=new T.Vector3(0,1,0).addScaledVector(E,-E.y).normalize(),N=E.clone().cross(up).normalize(),tilt=.70
  const axis=N.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(up,Math.sin(tilt)).normalize(),S0=E.clone().multiplyScalar(Math.cos(R)).addScaledVector(up,Math.sin(R)).normalize()
  const turned=(v,a)=>v.clone().applyAxisAngle(axis,a)
  // the ground that is seen from the seat a little before sunrise: the lights of a coast in the west of the Atlantic
  const seen=(d,Rr=R)=>{const D=1/Math.sin(Rr),b=D*d.dot(E),k=b-Math.sqrt(Math.max(0,b*b-D*D+1));return d.clone().multiplyScalar(k).addScaledVector(E,-D).normalize()}
  const t0=-.36,n0=turned(seen(polar(.05,.09)),-t0),n1=turned(seen(polar(.05,.09)),-t0-.05),ground=from(n0,n1.clone().sub(n0),place(35,-88),place(41,-70).sub(place(35,-88)))
  // and the middle of the galaxy stands over the edge of it then
  const g0=turned(polar(-.02,.34),.30),g1=turned(polar(.24,.56),.30),heaven=from(dirOf(.752,.335),dirOf(.80,.27).sub(dirOf(.752,.335)),g0,g1.clone().sub(g0))
  const wheel=new T.Matrix3(),q=new T.Quaternion(),m4=new T.Matrix4()
  const u={earthAt:{value:E.clone()},earthR:{value:R},sol:{value:S0.clone()},groundM:{value:new T.Matrix3()},skyM:{value:new T.Matrix3()},...world.u,milkyTex:{value:milky},dark:{value:1},starK:{value:0},px:{value:1}}
  // eight thousand of them, and seven more
  const d=new DataView(list),n=d.byteLength/9,m=n+STARS.length,pos=new Float32Array(m*3),flux=new Float32Array(m),col=new Float32Array(m*3)
  for(let i=0;i<n;i++){for(let c=0;c<3;c++)pos[3*i+c]=d.getInt16(9*i+2*c,true)/32767;flux[i]=(d.getUint8(9*i+6)/255)**2;const r=d.getUint8(9*i+7)/100,b=d.getUint8(9*i+8)/100,k=Math.max(r,1,b);col.set([r/k,1/k,b/k].map(v=>v**1.25),3*i)}
  const back=heaven.clone().transpose();STARS.forEach(([x,y,k],i)=>{const v=turned(polar(-.105*x+.05,.375+.105*y),.36).applyMatrix3(back);pos.set(v.toArray(),3*(n+i));flux[n+i]=.75*k;col.set([1,.96,.86],3*(n+i))})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('flux',new T.BufferAttribute(flux,1));g.setAttribute('tone',new T.BufferAttribute(col,3))
  const points=new T.Points(g,new T.ShaderMaterial({name:'Stars',transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:u,
    vertexShader:`attribute float flux;attribute vec3 tone;uniform mat3 skyM;uniform vec3 earthAt;uniform float earthR,px,starK,dark;varying vec3 c;varying float w;
      void main(){vec3 d=position*skyM;            // the transpose: from the sky into the room
        float over=acos(clamp(dot(d,earthAt),-1.,1.))-earthR;
        float f=pow(flux,.62);w=1.15+1.9*pow(flux,.45);
        // near the edge of the air they redden and go out
        float air=smoothstep(.002,.028,over);c=tone*mix(vec3(1.,.45,.2),vec3(1.),air)*f*(3.2+9.*flux)*starK*dark*smoothstep(-.001,.006,over);
        gl_PointSize=(w*2.6+1.)*px;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+d*88.,1.);if(over<0.)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader:`varying vec3 c;varying float w;void main(){vec2 q=(gl_PointCoord-.5)*(w*2.6+1.);float r=dot(q,q);gl_FragColor=vec4(c*(exp(-r*1.9)+.05*exp(-r/(w*w*.5))),1.);}`}))
  points.name='Stars outside';points.frustumCulled=false;points.renderOrder=-50;points.visible=false;points.userData.own=true;points.userData.loose=true;scene.add(points)
  const towns=world.lights(u);points.add(towns)          // they come and go with the stars
  function set(phase,height,cam,H=globalThis.innerHeight*Math.min(2,globalThis.devicePixelRatio||1)){
    // height 0: still in the air, the horizon level with the eye; 1: up there
    const r=T.MathUtils.lerp(1.30,R,height),el=T.MathUtils.lerp(.0,.20,height)-r;u.earthR.value=r;u.earthAt.value.copy(polar(.05,el))
    q.setFromAxisAngle(axis,-phase);wheel.setFromMatrix4(m4.makeRotationFromQuaternion(q));u.groundM.value.copy(ground).multiply(wheel);u.skyM.value.copy(heaven).transpose().multiply(wheel);u.sol.value.copy(turned(S0,phase))
    points.visible=u.starK.value*u.dark.value>.003;if(H)u.px.value=Math.max(1,H/1000)
    // how far it has come out from behind
    return Math.acos(T.MathUtils.clamp(u.sol.value.dot(u.earthAt.value),-1,1))-r
  }
  return {u,set,points,dispose(){world.dispose();milky.dispose();towns.material.dispose();g.dispose();points.material.dispose()}}
}
export const HEAD=`uniform vec3 earthAt,sol;uniform float earthR,dark,starK;uniform mat3 groundM,skyM;uniform sampler2D milkyTex;
  ${GROUND}${AURORA}
  // a bell about nought. Not with pow: that knows nothing of what lies below nought, and some machines then draw a black square
  float band(float x,float w){x/=w;return exp(-x*x);}
  vec3 beyond(vec3 dir,float px){
    vec3 i=skyM*dir;vec3 mw=textureLod(milkyTex,vec2(atan(i.z,i.x)/6.2831853,1.-acos(clamp(i.y,-1.,1.))/3.14159265),0.).rgb;mw*=mw;
    vec3 c=vec3(.00016,.00020,.00034)+max(vec3(0.),mix(vec3(dot(mw,vec3(.33))),mw,.45)-.045)*vec3(.030,.036,.052)*starK*dark;
    float c0=dot(dir,earthAt),th=acos(clamp(c0,-1.,1.)),s0=dot(dir,sol),away=acos(clamp(s0,-1.,1.)),D=1./sin(earthR),b=D*c0,disc=b*b-D*D+1.;
    float free=smoothstep(-.0055,.0060,acos(clamp(dot(sol,earthAt),-1.,1.))-earthR),toward=max(0.,s0);
    if(disc>0.&&c0>0.){
      float k=b-sqrt(disc);vec3 n=normalize(dir*k-earthAt*D);float mu=dot(n,sol),face=max(.02,-dot(n,dir));
      vec3 g=ground(n,groundM*n,dir,sol,px*k/sqrt(face),face,mu,max(.35,dark)*(1.-smoothstep(-.16,.0,mu)));
      // the air one looks through, most of it at the edge
      float thick=1.-exp(-.085/(face+.04)),low=smoothstep(-.17,.10,mu),warm=1.-smoothstep(-.02,.24,mu),lit=smoothstep(-.10,.55,mu);
      vec3 air=vec3(.13,.36,.95)*lit*.95+vec3(.95,.47,.24)*low*warm*.08+vec3(.08,.15,.42)*low*warm*.15;
      g=g*mix(vec3(1.),vec3(.80,.62,.40),thick*.85)+air*thick*1.05*low;
      c=mix(c,g,smoothstep(earthR+px,earthR-px,th));
    }
    {
      // the edge: a few dozen kilometres of it, and all there is
      float h=max(0.,th-earthR),scale=earthR/${R.toFixed(3)};vec3 a=normalize(dir-earthAt*c0),n=normalize(a*cos(earthR)-earthAt*sin(earthR));float mu=dot(n,sol),out1=smoothstep(earthR-px*1.5,earthR+px*.5,th);
      float d1=exp(-h/(.0036*scale)),d2=exp(-h/(.0105*scale)),d3=exp(-h/(.024*scale)),lit=smoothstep(-.05,.22,mu),dusk=smoothstep(-.26,-.02,mu)*(1.-smoothstep(.02,.26,mu)),fwd=1.+5.*pow(toward,14.)+16.*pow(toward,120.);
      vec3 rim=vec3(.55,.78,1.15)*d1*lit+vec3(.13,.36,1.12)*d2*lit*.95+vec3(.03,.10,.42)*d3*lit*.35;
      rim+=dusk*fwd*(vec3(1.05,.26,.045)*d1*.62+vec3(.60,.33,.20)*band(h-.0052*scale,.0030*scale)*.34+vec3(.07,.22,.72)*band(h-.0125*scale,.0060*scale)*.36);
      rim+=vec3(.012,.020,.008)*band(h-.0150*scale,.0022*scale)*(1.-lit)*dark;
      // no brighter than the eye would let it be
      rim/=1.+max(rim.r,max(rim.g,rim.b))*.30;c+=rim*out1;
      if(dark>.5&&starK>.0&&th<earthR+.05)c+=aurora(dir,c0,D,disc<=0.,px)*.026*starK*(dark*2.-1.);
    }
    // no sky for it to be scattered in: a hard small disc, and what the glass and the eye make of it
    c+=free*vec3(1.,.96,.90)*(150.*smoothstep(.0068,.0056,away)*smoothstep(earthR-.001,earthR+.002,th)+1.5*exp(-away/.012)+.20*exp(-away/.055)+.018*exp(-away/.24));
    return c;
  }`
