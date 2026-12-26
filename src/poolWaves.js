import * as T from 'three'
import {HALF,REVEAL,ENTRY,EXIT} from './pool.js'

// The surface is two things added together: a slow, wide breathing that is always
// there, written as a handful of sines so that shader and processor agree on it,
// and a field of small waves that only exists because something moved.
const G=9.81
const swell=[]
{
  const lengths=[4.7,3.1,2.05,1.42,1.03,.78,.585,.44,.335,.262]
  const heights=[3.6,2.7,2.15,1.75,1.6,1.5,1.32,1.0,.68,.40]
  lengths.forEach((l,i)=>{
    const a=i*2.39996+.55,k=2*Math.PI/l
    swell.push([Math.cos(a)*k,Math.sin(a)*k,Math.sqrt(G*k*Math.tanh(k*1.18))*.72,heights[i]*.001,i*1.77])
  })
}
const f=n=>n<0?'('+n.toFixed(5)+')':n.toFixed(5)
// Slope of the surface, with waves smaller than the sampled footprint left out.
export const swellGLSL=`
uniform float uClock,uCalm;
vec2 swellSlope(vec2 p,float fw){
  vec2 g=vec2(0.);float q;
  ${swell.map(([x,z,w,a,o])=>`q=${f(Math.hypot(x,z))}*fw;g+=vec2(${f(x)},${f(z)})*(${f(a)}*exp(-.35*q*q)*cos(dot(p,vec2(${f(x)},${f(z)}))-${f(w)}*uClock+${f(o)}));`).join('\n  ')}
  return g*uCalm;
}`
export const calm=t=>.86+.2*Math.sin(t*2*Math.PI/11.5)
export function swellAt(x,z,t){
  let h=0
  for(const [a,b,w,amp,o] of swell)h+=amp*Math.sin(a*x+b*z-w*t+o)
  return h*calm(t)
}
export const FIELD={x0:-HALF-REVEAL,x1:HALF,z0:EXIT,z1:ENTRY}
export function ripples(mobile){
  const nx=mobile?96:152,nz=Math.round(nx*(FIELD.z1-FIELD.z0)/(FIELD.x1-FIELD.x0))
  const dx=(FIELD.x1-FIELD.x0)/nx,dz=(FIELD.z1-FIELD.z0)/nz
  const h=new Float32Array(nx*nz),v=new Float32Array(nx*nz)
  const map=new T.DataTexture(h,nx,nz,T.RedFormat,T.FloatType)
  // Half floats filter everywhere; the driver converts on upload.
  map.internalFormat='R16F'
  map.minFilter=map.magFilter=T.LinearFilter;map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  map.needsUpdate=true
  const speed=1.05,dt=1/60,cx=(speed*dt/dx)**2,cz=(speed*dt/dz)**2
  let energy=0
  function step(){
    if(energy<1e-7&&!step.awake)return
    let e=0
    for(let j=0;j<nz;j++){
      const o=j*nx,up=j?-nx:0,dn=j<nz-1?nx:0
      for(let i=0;i<nx;i++){
        const k=o+i,c=h[k]
        const l=i?h[k-1]:c,r=i<nx-1?h[k+1]:c
        v[k]=(v[k]+cx*(l+r-2*c)+cz*(h[k+up]+h[k+dn]-2*c))*.9945
      }
    }
    for(let k=0;k<h.length;k++){h[k]=(h[k]+v[k])*.9992;e+=v[k]*v[k]}
    energy=e/h.length*1e4;step.awake=false
    map.needsUpdate=true
  }
  // Water made to go somewhere else: what is added in one place is taken in another.
  function add(x,z,r,amount){
    const ci=(x-FIELD.x0)/dx-.5,cj=(z-FIELD.z0)/dz-.5,ri=3*r/dx,rj=3*r/dz
    const i0=Math.max(0,Math.ceil(ci-ri)),i1=Math.min(nx-1,Math.floor(ci+ri))
    const j0=Math.max(0,Math.ceil(cj-rj)),j1=Math.min(nz-1,Math.floor(cj+rj))
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const a=(i-ci)*dx/r,b=(j-cj)*dz/r
      h[j*nx+i]+=amount*Math.exp(-(a*a+b*b))
    }
    step.awake=true
  }
  function at(x,z){
    const a=Math.min(nx-1.001,Math.max(0,(x-FIELD.x0)/dx-.5)),b=Math.min(nz-1.001,Math.max(0,(z-FIELD.z0)/dz-.5))
    const i=a|0,j=b|0,u=a-i,w=b-j,k=j*nx+i
    return (h[k]*(1-u)+h[k+1]*u)*(1-w)+(h[k+nx]*(1-u)+h[k+nx+1]*u)*w
  }
  return {map,step,add,at,cell:new T.Vector2(dx,dz),size:new T.Vector2(nx,nz)}
}
export const rippleGLSL=`
uniform sampler2D uRipple;uniform vec4 uField;uniform vec2 uCell;
float rippleAt(vec2 p){return texture2D(uRipple,(p-uField.xy)/uField.zw).r;}
vec2 rippleSlope(vec2 p){
  // a wide stencil: the grid must never show in the light it throws
  vec2 a=uCell*1.25;
  float px=rippleAt(p+vec2(a.x,0.)),mx=rippleAt(p-vec2(a.x,0.)),pz=rippleAt(p+vec2(0.,a.y)),mz=rippleAt(p-vec2(0.,a.y));
  float d1=rippleAt(p+a),d2=rippleAt(p-a),d3=rippleAt(p+vec2(a.x,-a.y)),d4=rippleAt(p-vec2(a.x,-a.y));
  return vec2((px-mx)*2.+d1-d2+d3-d4,(pz-mz)*2.+d1-d2-d3+d4)/(8.*a);
}`
