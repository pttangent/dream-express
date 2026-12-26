import * as T from 'three'
import {objects} from './objects.js'
import {piles} from './poolClothes.js'
import {rattan} from './poolRattan.js'
import {HALF,DECK} from './pool.js'

// Soft shapes are cast: a distance field, and a skin of quads drawn over it.
const {hypot,min,max,abs}=Math
const blend=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25}
const egg=(x,y,z,a,b,c)=>{const k=hypot(x/a,y/b,z/c),g=hypot(x/a/a,y/b/b,z/c/c);return g<1e-9?-min(a,b,c):k*(k-1)/g}
export function skin(field,lo,hi,cell){
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/cell)+1),[a,b,c]=n
  const v=new Float32Array(a*b*c),id=(i,j,k)=>i+a*(j+b*k),at=(i,j,k)=>[lo[0]+i*cell,lo[1]+j*cell,lo[2]+k*cell]
  for(let k=0;k<c;k++)for(let j=0;j<b;j++)for(let i=0;i<a;i++)v[id(i,j,k)]=field(...at(i,j,k))
  const vert=new Int32Array(a*b*c).fill(-1),pos=[],idx=[]
  for(let k=0;k<c-1;k++)for(let j=0;j<b-1;j++)for(let i=0;i<a-1;i++){
    let count=0,s=[0,0,0]
    const corner=q=>v[id(i+(q&1),j+(q>>1&1),k+(q>>2&1))]
    for(let q=0;q<8;q++)for(const e of [1,2,4]){
      if(q&e)continue
      const f=corner(q),g=corner(q|e)
      if(f<0===g<0)continue
      const t=f/(f-g);count++
      for(let d=0;d<3;d++)s[d]+=(q>>d&1)+(e===1<<d?t:0)
    }
    if(!count)continue
    vert[id(i,j,k)]=pos.length/3
    pos.push(...at(i+s[0]/count,j+s[1]/count,k+s[2]/count))
  }
  for(let k=1;k<c-1;k++)for(let j=1;j<b-1;j++)for(let i=1;i<a-1;i++){
    const o=v[id(i,j,k)]<0
    const face=(end,p,q,r,s)=>{if(o===v[end]<0)return;o?idx.push(p,q,r,p,r,s):idx.push(p,r,q,p,s,r)}
    face(id(i+1,j,k),vert[id(i,j-1,k-1)],vert[id(i,j,k-1)],vert[id(i,j,k)],vert[id(i,j-1,k)])
    face(id(i,j+1,k),vert[id(i-1,j,k-1)],vert[id(i-1,j,k)],vert[id(i,j,k)],vert[id(i,j,k-1)])
    face(id(i,j,k+1),vert[id(i-1,j-1,k)],vert[id(i,j-1,k)],vert[id(i,j,k)],vert[id(i-1,j,k)])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx)
  const N=[],e=cell*.5
  for(let i=0;i<pos.length;i+=3){
    const [x,y,z]=pos.slice(i,i+3)
    const d=new T.Vector3(field(x+e,y,z)-field(x-e,y,z),field(x,y+e,z)-field(x,y-e,z),field(x,y,z+e)-field(x,y,z-e)).normalize()
    N.push(d.x,d.y,d.z)
  }
  g.setAttribute('normal',new T.Float32BufferAttribute(N,3))
  return g
}
const mesh=(g,m,name)=>{const o=new T.Mesh(g,m);o.name=name;o.castShadow=false;o.receiveShadow=true;return o}
// Rubber that has been left in the sun. The colour goes first where the light falls,
// a line stays where the water stood, the shine wears off. Underneath, where no light
// ever came, it is as yellow as on the first day.
function weather(m,age,bleach){
  m.onBeforeCompile=s=>{
    s.uniforms.uAge=age;s.uniforms.uBleach={value:new T.Color(bleach)}
    s.vertexShader='varying vec3 vToy,vToyN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvToy=position;vToyN=normal;')
    s.fragmentShader=`varying vec3 vToy,vToyN;uniform float uAge;uniform vec3 uBleach;
      float grainAt(vec3 p){vec3 q=fract(p*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.x+q.y)*q.z);}
      float cloudy(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(mix(grainAt(i),grainAt(i+vec3(1,0,0)),f.x),mix(grainAt(i+vec3(0,1,0)),grainAt(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(grainAt(i+vec3(0,0,1)),grainAt(i+vec3(1,0,1)),f.x),mix(grainAt(i+vec3(0,1,1)),grainAt(i+1.),f.x),f.y),f.z);}
      float toyFade;\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 toyN=normalize(vToyN);
        float under=smoothstep(-.45,-.8,toyN.y)*smoothstep(.02,.004,vToy.y);
        float patchy=cloudy(vToy*46.)*.6+cloudy(vToy*130.+7.)*.4;
        float sunny=.42+.4*smoothstep(-.4,.9,toyN.y)+.26*smoothstep(.01,.13,vToy.y);
        toyFade=clamp(uAge*sunny*(.72+.62*patchy),0.,1.)*(1.-under);
        diffuseColor.rgb=mix(diffuseColor.rgb,uBleach,toyFade*.86);
        float stood=exp(-pow2((vToy.y-.0175-.004*(patchy-.5))/.0036));
        diffuseColor.rgb*=1.-uAge*(1.-under)*stood*vec3(.30,.36,.52);
        // the mould left a seam, and years find it
        float seam=1.-smoothstep(.0002,.0011,abs(vToy.x));
        diffuseColor.rgb*=1.-(.05+.24*uAge)*seam;
        float rubbed=smoothstep(.66,.74,cloudy(vToy*vec3(210.,120.,70.)+3.))*smoothstep(.45,.65,cloudy(vToy*21.+11.));
        diffuseColor.rgb*=1.-.085*rubbed*uAge*(1.-under);
        diffuseColor.rgb*=1.-.1*uAge*(cloudy(vToy*620.)-.4)*(1.-under);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.86,smoothstep(0.,.75,toyFade));')
  }
  m.customProgramCacheKey=()=>'old rubber'
  return m
}
// A rubber duck. It is as large as it was to someone small, and by the end of the
// room it is only a duck. It looks along +z.
export const DUCK=[2.75,1.4]
export function duck(age){
  const root=new T.Group();root.name='小鴨'
  const body=skin((x,y,z)=>{
    let d=egg(x,y-.034,z+.004,.063,.046,.083)
    d=blend(d,egg(x,y-.066-.32*max(0,-z-.05),z+.083,.026,.021,.037),.045)
    d=blend(d,hypot(x,y-.118,z-.044)-.0435,.034)
    const s=abs(x)-.052-.10*max(0,.03-z)*.4
    d=blend(d,egg(s,y-.046-.25*max(0,-z),z+.006,.0145,.026,.044),.011)
    return -blend(-d,.0045+y,.012)
  },[-.09,-.014,-.14],[.09,.18,.11],.0032)
  root.add(mesh(body,weather(new T.MeshStandardMaterial({color:0xf8bd0c,roughness:.3}),age,0xe9e0c2),'鴨身'))
  const beak=skin((x,y,z)=>{
    const lift=.35*max(0,z-.1)
    return blend(egg(x,y-.1125-lift,z-.092,.0185,.0062,.0195),egg(x,y-.1045,z-.089,.0155,.005,.0155),.006)
  },[-.026,.092,.06],[.026,.13,.12],.0022)
  root.add(mesh(beak,weather(new T.MeshStandardMaterial({color:0xea6414,roughness:.32}),age,0xdcae90),'鴨嘴'))
  const eye=new T.SphereGeometry(.0056,14,10),black=weather(new T.MeshStandardMaterial({color:0x14110f,roughness:.16}),age,0x6d6659)
  for(const s of [-1,1]){const o=mesh(eye,black,'鴨眼');o.position.set(s*.0245,.127,.0785);o.scale.set(.8,1.05,.62);o.rotation.y=s*.5;root.add(o)}
  root.scale.setScalar(DUCK[0])
  return root
}
export function ring(){
  const root=new T.Group();root.name='泳圈'
  // Clear film: one sees the far side through the near one.
  const g=new T.TorusGeometry(.40,.145,32,96);g.rotateX(Math.PI/2);g.scale(1,.9,1)
  const film=s=>new T.MeshStandardMaterial({color:0xff5a46,roughness:.13,transparent:true,opacity:.62,side:s,depthWrite:s===T.FrontSide})
  const back=mesh(g,film(T.BackSide),'圈內'),front=mesh(g,film(T.FrontSide),'圈外')
  back.renderOrder=910;front.renderOrder=911
  const seam=new T.TorusGeometry(.545,.003,6,120);seam.rotateX(Math.PI/2)
  const b=objects(root,'泳圈')
  b.cyl(0xf3ece4,.30,.128,.16,.0095,.013,.02,'vinyl',[.2,0,-.2],18)
  b.cyl(0xf3ece4,.302,.141,.162,.007,.007,.008,'vinyl',[.2,0,-.2],18)
  b.finish()
  root.add(back,front,mesh(seam,new T.MeshStandardMaterial({color:0xe04432,roughness:.3}),'接縫'))
  return root
}
// An air bed: five long chambers and a pillow.
export function lilo(){
  const g=skin((x,y,z)=>{
    let d=9
    for(let i=-2;i<=2;i++)d=blend(d,hypot(x-i*.132,y,max(0,abs(z+.06)-.72))-.074,.026)
    return blend(d,hypot(max(0,abs(x)-.27),y-.018,z-.82)-.088,.03)
  },[-.40,-.12,-.90],[.40,.15,.96],.019)
  const root=new T.Group();root.name='氣墊'
  root.add(mesh(g,new T.MeshStandardMaterial({color:0x2450cf,roughness:.3}),'氣墊'))
  // Welded flat between the chambers and all round, the welds ribbed by the press; and somewhere to blow it up
  const b=objects(root,'氣墊'),pale=0xdfe8f4
  for(let i=-1.5;i<2;i++)for(const s of [-1,1])b.box(pale,i*.132,s*.0485,-.06,.0095,.0040,1.36,.0018,'vinyl')
  for(const s of [-1,1]){b.wire(0x1d3fae,[[s*.336,.0,-.76],[s*.341,.0,-.3],[s*.341,.0,.3],[s*.336,.0,.66]],.0042,'vinyl',40,6);b.wire(0x1d3fae,[[s*.02,.0,-.859],[s*.13,.0,-.857],[s*.27,.0,-.856]],.0036,'vinyl',20,6)}
  b.wire(0x1d3fae,[[-.352,.018,.836],[-.27,.018,.908],[0,.018,.910],[.27,.018,.908],[.352,.018,.836]],.0040,'vinyl',60,6)
  b.cyl(0xf1efe8,.24,.104,.80,.0125,.0160,.010,'vinyl',[0,0,0],20);b.cyl(0xf1efe8,.24,.114,.80,.0085,.0095,.014,'vinyl',[0,0,0],18);b.wire(0xf1efe8,[[.249,.113,.80],[.262,.114,.806],[.268,.110,.818]],.0022,'vinyl',10,6)
  b.finish()
  return root
}

// Two pairs by the door, left the way each of them would leave them.
function slippers(b){
  function one(x,z,a,size,side,c){
    b.at([x,DECK+.001,z],a,size,()=>{
      const s=new T.Shape();s.moveTo(-.038,-.13);s.bezierCurveTo(-.042,-.155,.036,-.155,.034,-.13)
      s.bezierCurveTo(.028,-.04,.05,.02,.048,.075);s.bezierCurveTo(.046,.15,-.04,.15,-.049,.075);s.bezierCurveTo(-.054,.02,-.034,-.04,-.038,-.13)
      const g=new T.ExtrudeGeometry(s,{depth:.013,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:3,curveSegments:18})
      g.rotateX(-Math.PI/2);g.scale(side,1,-1)
      if(side>0){const n=g,p=n.attributes.position.array;for(let i=0;i<p.length;i+=9)for(let j=0;j<3;j++)[p[i+j],p[i+3+j]]=[p[i+3+j],p[i+j]];n.computeVertexNormals();b.solid(n,c,[0,.004,0],[0,0,0],'vinyl')}
      else{const n=g;n.computeVertexNormals();b.solid(n,c,[0,.004,0],[0,0,0],'vinyl')}
      const arch=new T.CylinderGeometry(.053,.056,.062,22,1,true,-Math.PI/2,Math.PI);arch.rotateX(-Math.PI/2);arch.scale(1,.82,1)
      const inner=arch.clone();inner.scale(.93,.93,1);const a2=inner.index.array;for(let i=0;i<a2.length;i+=3)[a2[i],a2[i+1]]=[a2[i+1],a2[i]];const m=inner.attributes.normal;for(let i=0;i<m.count;i++)m.setXYZ(i,-m.getX(i),-m.getY(i),-m.getZ(i))
      b.solid(arch,c,[0,.013,.052],[0,0,0],'vinyl');b.solid(inner,c,[0,.013,.052],[0,0,0],'vinyl')
    })
  }
  const pale=0xd9dcd2,small=0xe6dfcf
  // side by side, toes to the water; and kicked off, one after the other
  one(-1.72,2.86,Math.PI+.05,1,1,pale);one(-1.585,2.87,Math.PI-.02,1,-1,pale)
  one(-1.33,2.78,Math.PI-.28,.60,1,small);one(-1.17,2.99,Math.PI+.62,.60,-1,small)
}
export function furnish(scene,p,mobile){
  const b=objects(scene,'池邊')
  slippers(b)
  for(const {kind,from,to,y} of p.extras)if(kind==='rail'){
    const x=HALF-.085
    b.wire(0xc7cecd,[[HALF,y,from],[x+.03,y,from-.02],[x,y,from-.09],[x,y,from-1.2],[x,y,(from+to)/2],[x,y,to+1.2],[x,y,to+.09],[x+.03,y,to+.02],[HALF,y,to]],.017,'steel',160,14)
    for(let z=from-1.7;z>to+.6;z-=2.05){b.wire(0xc7cecd,[[HALF,y-.03,z],[x+.02,y-.028,z],[x,y-.012,z]],.008,'steel',10,8);b.cyl(0xc7cecd,HALF-.004,y-.03,z,.024,.024,.008,'steel',[0,0,Math.PI/2])}
    for(const z of [from,to])b.cyl(0xc7cecd,HALF-.004,y,z,.034,.034,.008,'steel',[0,0,Math.PI/2])
  }
  const at=[-2.02,DECK,-25.12],yaw=.26
  const chair=rattan(mobile),{root,perch}=piles(chair.seat)
  for(const o of [chair.mesh,root]){o.position.set(...at);o.rotation.y=yaw;scene.add(o)}
  b.finish()
  const [x,y,z]=perch
  return {perch:[at[0]+x*Math.cos(yaw)+z*Math.sin(yaw),at[1]+y,at[2]-x*Math.sin(yaw)+z*Math.cos(yaw)],yaw}
}
