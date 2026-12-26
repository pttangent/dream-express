import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {random} from './plan.js'
import {STARS,others} from './starChart.js'
import {objects} from './objects.js'

// The kind that came forty to a bag: pale, slightly waxy plastic by day, the green of
// a wristwatch at night. It gives back the light it has had, strongly at first.
const Q=Math.PI/2,TAU=Math.PI*2
const round=(pts,k=.24)=>{const s=new T.Shape(),n=pts.length,mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];for(let i=0;i<n;i++){const a=pts[(i+n-1)%n],b=pts[i],c=pts[(i+1)%n],p=mix(b,a,k),q=mix(b,c,k);i?s.lineTo(...p):s.moveTo(...p);s.quadraticCurveTo(b[0],b[1],q[0],q[1])}s.closePath();return s}
const five=(R,r=.47)=>Array.from({length:10},(_,i)=>{const a=Q+i*Math.PI/5,k=i%2?R*r:R;return [k*Math.cos(a),k*Math.sin(a)]})
const slab=(shape,d,b)=>new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSize:b,bevelOffset:-b,bevelThickness:b,bevelSegments:3,curveSegments:5})
const join=l=>{const out=l.map(g=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal'].includes(k))g.deleteAttribute(k);return g}),g=mergeGeometries(out);l.forEach(q=>q.dispose());return g}
// a star with a ridge to every point, as they came out of the mould: three or four millimetres of it
const D=.150,B=.075
function ridged(){
  const p=five(.74),v=[];for(let i=0;i<10;i++){const a=p[i],b=p[(i+1)%10];v.push(0,0,D+B+.150,a[0],a[1],D+B*.86,b[0],b[1],D+B*.86)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();return join([slab(round(five(1)),D,B).translate(0,0,B),g])
}
function moon(){const p=[];for(let i=0;i<=22;i++){const a=.74+i/22*(TAU-1.48);p.push([Math.cos(a),Math.sin(a)])}for(let i=1;i<16;i++){const a=-1.02-i/16*(TAU-2.04);p.push([.50+.70*Math.cos(a),.70*Math.sin(a)])}return join([slab(round(p,.42),D*.8,B*.8).translate(0,0,B*.8)])}
function planet(){const c=new T.Shape();c.absarc(0,0,.60,0,TAU);const r=new T.Shape();r.absellipse(0,0,1.08,.34,0,TAU);const h=new T.Path();h.absellipse(0,0,.82,.20,0,TAU);r.holes.push(h);return join([slab(c,D*.8,.11).translate(0,0,.11),slab(r,.07,.03).translate(0,0,.17).rotateZ(.35)])}
const dot=()=>{const g=new T.SphereGeometry(1,16,6,0,TAU,0,Q).rotateX(Q).scale(1,1,.45);return join([g])}

export function glowStars(own){
  const r=random(303),light={value:0},time={value:0}
  const plastic=new T.MeshPhysicalMaterial({name:'Glow in the dark',color:0xdde3ae,roughness:.44,clearcoat:.22,clearcoatRoughness:.4,sheen:.3,sheenColor:new T.Color(.75,.9,.5),sheenRoughness:.5,emissive:0xffffff,emissiveIntensity:1,side:T.DoubleSide})
  plastic.onBeforeCompile=s=>{
    s.uniforms.charge=light
    s.vertexShader='attribute float strength;varying float vStrength;varying vec3 vMould;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStrength=strength;vMould=position;')
    s.fragmentShader='uniform float charge;varying float vStrength;varying vec3 vMould;\nfloat grain(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
      // thicker plastic holds more of it, and the pigment never was stirred in quite evenly
      vec2 g=vMould.xy*5.+vStrength*31.;vec2 c=floor(g),f=fract(g);f=f*f*(3.-2.*f);
      float mottle=mix(mix(grain(c),grain(c+vec2(1.,0.)),f.x),mix(grain(c+vec2(0.,1.)),grain(c+1.),f.x),f.y);
      // and seen edge on there is less of it, so that one can tell how thick it is
      vec3 gn=normalize(normal);float face=abs(dot(gn,normalize(vViewPosition))),flat_=abs((vec4(gn,0.)*viewMatrix).y);float body=.62+.75*vMould.z,facing=(.42+.58*smoothstep(.15,.98,flat_))*(.80+.20*face);
      totalEmissiveRadiance=vec3(.085,.52,.150)*charge*vStrength*body*facing*(.84+.32*mottle);`)
  }
  plastic.customProgramCacheKey=()=>'phosphor-plastic'
  // what each of them does to the ceiling round it
  const pool=new T.ShaderMaterial({name:'Glow on plaster',transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{charge:light},
    vertexShader:'attribute float strength;varying float k;varying vec2 q;void main(){q=position.xy*2.;k=strength;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float charge;varying float k;varying vec2 q;void main(){float d=length(q),f=max(0.,1.-d);gl_FragColor=vec4(vec3(.010,.085,.022)*charge*k*(f*f*.55+.75*exp(-d*7.)*f),1.);}'})
  const kinds={ridged:[ridged(),[]],flat:[join([slab(round(five(1,.44)),D,B).translate(0,0,B)]),[]],moon:[moon(),[]],planet:[planet(),[]],dot:[dot(),[]]}
  const lamps=[2.5,.5,-1.5,-3,-5.75,-9.42,-13.15],taken=[]
  const put=(kind,x,z,s,k,turn=r()*TAU)=>{if([-3.98,-7.53,-11.31].some(j=>Math.abs(z-j)<.27+s)||Math.abs(x)<.27+s&&lamps.some(l=>Math.abs(z-l)<.27+s)||taken.some(t=>Math.hypot(t[0]-x,t[1]-z)<(t[2]+s)*1.12))return false;taken.push([x,z,s]);kinds[kind][1].push([x,z,s,k,turn]);return true}
  // his own seven over the ship; then whatever else was in the bag
  STARS.forEach(([x,y,k])=>put('ridged',.62+y*.98,-9.62+x*1.05,.052+.020*k,1.12,Q+(r()-.5)*.5))
  put('moon',-1.05,-8.35,.105,.96,2.2);put('planet',1.72,-10.62,.088,.92,.5);put('planet',-1.55,-5.05,.072,.86,2.6);put('moon',1.30,1.10,.090,.80,.9);put('planet',-1.0,-.55,.070,.76,1.2)
  for(const [a,b,k] of others(96,21,.10)){const s=.013+.026*k*k;put(k<.30?'dot':r()<.55?'flat':'ridged',a*2.32,-9.42+b*1.62,k<.30?.0065+.006*k:s,.72+.42*r())}
  for(let i=0;i<96;i++){const k=r();put(k<.34?'dot':r()<.55?'flat':'ridged',(r()-.5)*4.8,-7.2+r()*10.8,k<.34?.006+.004*r():.013+.022*k*k,.55+.40*r())}
  for(let i=0;i<22;i++){const k=r();put(k<.4?'dot':'flat',(r()-.5)*3.8,-11.7-r()*1.6,k<.4?.0065:.012+.016*k,.6+.35*r())}
  const M=new T.Matrix4(),E=new T.Euler(),q=new T.Quaternion(),at=new T.Vector3(),S=new T.Vector3(),halo=[]
  for(const [name,[g,list]] of Object.entries(kinds)){
    const o=new T.InstancedMesh(g,plastic,list.length),k=new Float32Array(list.length);list.forEach(([x,z,s,v,turn],i)=>{M.compose(at.set(x,3.0797,z),q.setFromEuler(E.set(Q,0,turn)),S.setScalar(s));o.setMatrixAt(i,M);k[i]=v;halo.push([x,z,s,v*(name==='dot'?.7:1)])})
    g.setAttribute('strength',new T.InstancedBufferAttribute(k,1));o.name='Ceiling stars · '+name;o.userData.own=true;o.receiveShadow=true;o.castShadow=true;own.add(o)
  }
  const g=new T.PlaneGeometry(1,1),h=new T.InstancedMesh(g,pool,halo.length),k=new Float32Array(halo.length);halo.forEach(([x,z,s,v],i)=>{M.compose(at.set(x,3.0788,z),q.setFromEuler(E.set(Q,0,0)),S.setScalar(.05+s*8.5));h.setMatrixAt(i,M);k[i]=v});g.setAttribute('strength',new T.InstancedBufferAttribute(k,1));h.name='Ceiling glow';h.userData.own=true;h.userData.excludeProbe=true;h.renderOrder=1;h.visible=false;own.add(h)
  // where there were some: little lumps of blue putty
  const b=objects(own,'Putty');for(let i=0;i<9;i++)b.bulb(0x7fa6c4,[(r()-.5)*3.2,3.0785,-12.4-r()*2.1],[.006,.002,.005],'fabric');b.finish()
  return {material:plastic,light,set glow(v){light.value=v;h.visible=v>.004}}
}
