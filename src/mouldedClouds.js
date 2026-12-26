import * as T from 'three'
import {parallax,mallPanels} from './mallOptics.js'

// Hanging blow-moulded shop fixtures. Each shell is one smooth closed mesh.
// The lower rail, tall off-centre crown and progressively smaller shoulders
// share an implicit surface. There are no intersections or vertical seams.
const fixtures=[
  // x, y, z, scale, pigment, mould, yaw, pitch
  [-1.47,2.59,-.48,1.12,0xff92ba,0,.29,.47],
  [-.64,2.745,-4.12,.96,0x84ddff,1,-.19,.41],
  [ .51,2.702,-5.95,1.035,0xffedd7,2,.12,.445],
  [1.07,2.724,-8.20,.824,0xf998c3,1,-.26,.48],
  [-.19,2.895,-9.75,.788,0x9cdeff,0,.155,.46],
  [ .46,2.779,-11.84,.741,0xffefdc,2,-.02,.42],
  [-1.33,2.83,-13.16,.675,0xc9b6ff,1,.33,.36]
]
// x, y, x/y radius, half depth. The individual lobes have different front
// relief. An oblong lower envelope blends out the internal saddles.
const moulds=[
  [[-.456,-.061,.164,.126],[-.286,.062,.188,.149],[.022,.127,.273,.193],[.312,.029,.176,.149],[.469,-.085,.141,.118]],
  [[-.447,-.079,.146,.126],[-.212,.089,.232,.172],[.088,.148,.262,.198],[.332,.033,.172,.152],[.478,-.078,.139,.108]],
  [[-.485,-.083,.139,.118],[-.309,.034,.157,.143],[-.074,.152,.242,.18],[.201,.083,.201,.163],[.431,-.017,.193,.148]]
]
const blend=(a,b,k)=>{
  const h=Math.max(k-Math.abs(a-b),0)/k
  return Math.min(a,b)-k*h*h*.25
}
function field(lobes,x,y,z){
  const q=Math.max(0,Math.abs(x)-.424)
  const ry=y+.089
  let d=Math.sqrt(q*q+ry*ry+z*z*.855)-.137
  for(const [cx,cy,r,depth] of lobes){
    const a=x-cx,b=y-cy,c=r*z/depth
    const s=Math.sqrt(a*a+b*b+c*c)-r
    d=blend(d,s,.049)
  }
  // Round under the lower edge into a flattened, lightly arched bottom.
  return -blend(-d,.222+y-.009*x*x,.042)
}

const models=[]
function puff(which){
  if(models[which])return models[which].clone()
  const lobes=moulds[which]
  const D=(x,y,z)=>field(lobes,x,y,z)
  // One dual vertex per surface cell. Connect the four cells about each
  // sign-changing edge. Project the vertex back to the continuous shell so
  // specular highlights remain smooth, even at the saddle of two lobes.
  const nx=77,ny=44,nz=28,h=.018,dx=-.684,dy=-.295,dz=-.243
  const strides=[1,nx,nx*ny],cells=nx*ny*nz
  const sdf=new Float32Array(cells),vertices=new Int32Array(cells).fill(-1)
  const p=[],n=[],idx=[],at=(x,y,z)=>x+nx*(y+ny*z)
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)sdf[at(x,y,z)]=D(dx+h*x,dy+h*y,dz+h*z)
  const off=[0,1,nx,1+nx,nx*ny,nx*ny+1,nx*ny+nx,nx*ny+nx+1]
  const grad=new T.Vector3()
  function normal(x,y,z){
    const e=.00042
    return grad.set(D(x+e,y,z)-D(x-e,y,z),D(x,y+e,z)-D(x,y-e,z),D(x,y,z+e)-D(x,y,z-e)).normalize()
  }
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
    const i=at(x,y,z)
    let mask=0
    for(let j=0;j<8;j++)if(sdf[i+off[j]]<0)mask|=1<<j
    if(mask===0||mask===255)continue
    let count=0,u=0,v=0,w=0
    for(let a=0;a<3;a++)for(let j=0;j<8;j++){
      const ax=1<<a
      if(j&ax)continue
      const from=sdf[i+off[j]],to=sdf[i+off[j]+strides[a]]
      if((from<0)===(to<0))continue
      const t=from/(from-to)
      u+=(j&1)+(a===0?t:0)
      v+=((j>>1)&1)+(a===1?t:0)
      w+=((j>>2)&1)+(a===2?t:0)
      count++
    }
    let X=dx+h*(x+u/count),Y=dy+h*(y+v/count),Z=dz+h*(z+w/count)
    normal(X,Y,Z)
    const correction=D(X,Y,Z)
    X-=grad.x*correction;Y-=grad.y*correction;Z-=grad.z*correction
    vertices[i]=p.length/3
    p.push(X,Y,Z)
    normal(X,Y,Z)
    n.push(grad.x,grad.y,grad.z)
    for(let a=0;a<3;a++){
      if((sdf[i]<0)===(sdf[i+strides[a]]<0))continue
      const b=strides[(a+1)%3],c=strides[(a+2)%3]
      const v0=vertices[i],v1=vertices[i-b],v2=vertices[i-b-c],v3=vertices[i-c]
      if(Math.min(v0,v1,v2,v3)<0)throw Error('Open cloud contour')
      if(sdf[i]<0)idx.push(v0,v1,v2,v0,v2,v3)
      else idx.push(v0,v3,v2,v0,v2,v1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setIndex(idx)
  models[which]=g
  return g.clone()
}
export function hangClouds(bodies,hardware){
  for(const [x,y,z,scale,colour,shape,yaw,pitch] of fixtures){
    const rotation=new T.Euler(pitch,yaw,0,'YXZ')
    const g=puff(shape)
    g.applyQuaternion(new T.Quaternion().setFromEuler(rotation))
    bodies.solid(g,colour,[x,y,z],[0,0,0],'cloud',[scale,scale,scale])
    for(const u of [-.223,.217]){
      const xx=x+u*scale*Math.cos(yaw),zz=z-u*scale*Math.sin(yaw)+.047
      const yt=y+scale*.089
      hardware.cyl(0xafa194,xx,(yt+3.337)*.5,zz,.003,.003,3.337-yt,'steel',[0,0,0],7)
      hardware.cyl(0x9b886c,xx,3.308,zz,.019,.021,.028,'polish',[0,0,0],14)
      const zBar=3.99-Math.round((3.99-zz)/.592)*.592
      hardware.box(0xdfc59f,xx,3.33,(zz+zBar)/2,.022,.021,.032+Math.abs(zBar-zz),.003,'steel')
    }
  }
}
export function cloudCoating(){
  const m=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.233,clearcoat:.84,clearcoatRoughness:.135,ior:1.476})
  m.onBeforeCompile=sh=>{
    sh.fragmentShader=mallPanels+sh.fragmentShader.replace('#include <envmap_physical_pars_fragment>',parallax('.61',.91))
      .replace('#include <opaque_fragment>',`
       vec3 r=reflect(normalize(dWorld-cameraPosition),worldN);
       float strip=lampReflection(dWorld,r,.21);
       // Milky pigment diffuses transmitted light across the thin shell.
       vec3 softThrough=lightField(dWorld+vec3(0,.065,0),vec3(0,1,0));
       vec3 fill=.15*sqrt(min(softThrough,vec3(1.3)))*diffuseColor.rgb;
       outgoingLight=totalDiffuse*.76+fill+totalSpecular+vec3(.55,.516,.486)*strip;
       #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=> 'cast-opaline-clouds-v1'
  return m
}
