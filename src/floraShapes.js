import * as T from 'three'

// Every plant is grown from a list of surfaces, each known as a formula, so the same
// plant can be cut fine for someone who bends down to it and coarse for the far end.
export const LAYER=Object.fromEntries(['daisyA','daisyB','cosmosA','cosmosB','poppyA','poppyB','cornflower','buttercup','delphinium','laceFloret','umbellet','umbel',
  'leafDaisy','leafCosmos','leafPoppy','leafButtercup','leafBroad','leafClover','leafLace','grass','grassDry','stem','stemHairy','scales',
  'discDaisy','discCosmos','solid','panicle','leafClimb','hairs','discPoppy','discCorn','rose','leafRose'].map((n,i)=>[n,i]))
export const TAU=Math.PI*2,GOLD=2.399963
const {clamp,lerp}=T.MathUtils
export const step=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export function dice(seed){
  let s=(seed*0x9e3779b1)>>>0
  const r=()=>{s=(s+0x6d2b79f5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
  r.in=(a,b)=>a+(b-a)*r();r.pick=a=>a[Math.floor(r()*a.length)];r.sway=a=>(r()+r()-1)*a
  return r
}
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

// A plant: surfaces kept as formulas, cut at a chosen fineness.
export class Plant{
  constructor(){this.parts=[]}
  // fn(a,b) -> [x,y,z], a across 0..1, b along 0..1. cuts: [[across,along] or null, ...] per level.
  add(layer,cuts,fn,o={}){this.parts.push({layer:LAYER[layer],cuts,fn,...o});return this}
  cut(level){
    const P=[],N=[],U=[],K=[],C=[],I=[]
    for(const q of this.parts){
      const c=q.cuts[level];if(!c)continue
      const [nu,nv]=c,first=P.length/3,{at,rand=0,flutter=0,ao=1,tint=[1,1,1],paint=0,uv=[1,1],map,flip}=q
      const e=.012,p=V(),a=V(),b=V(),n=V()
      const get=(s,t,o)=>{o.set(...q.fn(s,t));return at?o.applyMatrix4(at):o}
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
        const s=q.round&&nu===1?i*.5:i/nu,t=j/nv
        get(s,t,p)
        const s0=Math.max(0,s-e),s1=Math.min(1,s+e),t0=Math.max(0,t-e),t1=Math.min(1,t+e)
        a.copy(get(s1,t,V())).sub(get(s0,t,V()));b.copy(get(s,t1,V())).sub(get(s,t0,V()))
        n.crossVectors(b,a)
        if(n.lengthSq()<1e-16){const tt=clamp(t,.06,.94),ss=clamp(s,.06,.94);a.copy(get(ss+.03,tt,V())).sub(get(ss-.03,tt,V()));b.copy(get(ss,tt+.03,V())).sub(get(ss,tt-.03,V()));n.crossVectors(b,a)}
        n.normalize();if(flip)n.negate()
        P.push(p.x,p.y,p.z);N.push(n.x*127,n.y*127,n.z*127,0);U.push(...(map?map(s,t):[s*uv[0],t*uv[1]]))
        const v=x=>typeof x==='function'?x(s,t):x,k=v(tint)
        K.push(q.layer,255*clamp(v(flutter),0,1),255*rand,255*clamp(v(ao),0,1))
        C.push(...k.map(x=>255*clamp(x*.5,0,1)),255*clamp(v(paint),0,1))
      }
      const w=nu+1
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
        const k=first+j*w+i
        if(flip)I.push(k,k+1,k+w,k+1,k+w+1,k+w);else I.push(k,k+w,k+1,k+1,k+w,k+w+1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(P,3))
    g.setAttribute('normal',new T.BufferAttribute(new Int8Array(N),4,true))
    g.setAttribute('uv',new T.Float32BufferAttribute(U,2))
    g.setAttribute('aPart',new T.BufferAttribute(new Uint8Array(K.map(Math.round)),4,false))
    g.setAttribute('aTint',new T.BufferAttribute(new Uint8Array(C.map(Math.round)),4,true))
    g.setIndex(I)
    return g
  }
}

// ---- organs
export const frame=(pos,dir,turn=0)=>{
  const y=V(...dir).normalize(),x=Math.abs(y.y)<.95?V(0,1,0).cross(y).normalize():V(1,0,0).cross(y).cross(y).negate().normalize(),z=x.clone().cross(y)
  return new T.Matrix4().makeBasis(x,y,z).setPosition(...pos).multiply(new T.Matrix4().makeRotationY(turn))
}
// A curved stalk through points; returns where any height on it is.
export function stalk(plant,points,r0,r1,{layer='stem',cuts=[[7,14],[3,5],[1,2]],tint=[1,1,1],ao=1,repeat=6,hairy=0,flutter=0}={}){
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),false,'centripetal'),N=64
  const pts=[],tan=[];for(let i=0;i<=N;i++){pts.push(curve.getPoint(i/N));tan.push(curve.getTangent(i/N))}
  const X=[],Z=[];let x=Math.abs(tan[0].x)<.9?V(1,0,0):V(0,0,1)
  for(let i=0;i<=N;i++){x=x.clone().addScaledVector(tan[i],-x.dot(tan[i])).normalize();X.push(x);Z.push(tan[i].clone().cross(x))}
  const spot=t=>{const f=clamp(t,0,1)*N,i=Math.min(N-1,Math.floor(f)),k=f-i;return {p:pts[i].clone().lerp(pts[i+1],k),t:tan[i].clone().lerp(tan[i+1],k).normalize(),x:X[i].clone().lerp(X[i+1],k),z:Z[i].clone().lerp(Z[i+1],k)}}
  const wall=(a,b,out=0)=>{const s=spot(b),r=lerp(r0,r1,b)+out,q=a*TAU;return s.p.addScaledVector(s.x,Math.cos(q)*r).addScaledVector(s.z,Math.sin(q)*r).toArray()}
  // far off a stalk is a strip as wide as it was round, folded once
  plant.add(layer,cuts,(a,b)=>wall(a,b),{tint,ao,uv:[1,repeat],flutter,round:1})
  if(hairy)for(let k=0;k<4;k++){
    const q=k/4+.07
    plant.add('hairs',[[1,10],null,null],(a,b)=>{const s=spot(b*.985),r=lerp(r0,r1,b)*.7+a*hairy,g=q*TAU+b*2.1;return s.p.addScaledVector(s.x,Math.cos(g)*r).addScaledVector(s.z,Math.sin(g)*r).toArray()},{map:(a,b)=>[b*repeat*3+k*.37,a],tint,ao})
  }
  return {at:t=>spot(t).p,dir:t=>spot(t).t,length:curve.getLength()}
}
// One petal. It leaves the middle at `lift` (0 flat, PI/2 straight up), bends by `bend`
// on its way out, is hollowed across by `cup`, and never is quite regular.
export function petal(plant,at,layer,o){
  const {L,W,r0=0,lift=0,bend=0,cup=0,twist=0,wave=0,crush=0,seed=1,cuts,turn=0,roll=0,skew=0,late=1.6}=o
  const r=dice(seed*7+3),p1=r()*TAU,p2=r()*TAU,p3=r()*TAU,N=24
  // centre line, integrated once
  const line=[[r0,0]];for(let i=1;i<=N;i++){const t=(i-.5)/N,a=lift-bend*Math.pow(t,late);line.push([line[i-1][0]+Math.cos(a)*L/N,line[i-1][1]+Math.sin(a)*L/N])}
  const c=Math.cos(turn),s=Math.sin(turn)
  const fn=(a,b)=>{
    const u=a*2-1,f=b*N,i=Math.min(N-1,Math.floor(f)),k=f-i,A=line[i],B=line[i+1]
    let x=lerp(A[0],B[0],k),y=lerp(A[1],B[1],k)
    const an=lift-bend*Math.pow(b,late),nx=-Math.sin(an),ny=Math.cos(an)
    let h=cup*u*u*W*(1-.35*b)+wave*W*b*(.6*Math.sin(u*3.1+p1+b*2)+.4*Math.sin(u*5.7+p2-b*3))*(.35+.65*Math.abs(u))
    h+=crush*W*b*(.5*Math.sin(u*8.3+p3+2.5*Math.sin(b*4+p1))+.33*Math.sin(b*9.1+u*4+p2)+.25*Math.sin(u*15.7-b*5+p1))
    const wth=W*.5*(1-Math.min(.35,Math.abs(cup)*.35)),ro=roll+twist*b
    const side=u*wth*Math.cos(ro)+skew*W*b*b,up=h+u*wth*Math.sin(ro)
    x+=nx*up;y+=ny*up
    return [x*c-side*s,y,x*s+side*c]
  }
  plant.add(layer,cuts,fn,{at,rand:r(),flutter:(a,b)=>b*b*(o.flutter??.6),paint:o.paint??0,tint:o.tint||[1,1,1],ao:o.ao||((a,b)=>.52+.48*step(b,0,.45))})
}
// Something round and closed: a disc, a bud, a cup.
export function bulb(plant,at,layer,profile,cuts,o={}){
  plant.add(layer,cuts,(a,b)=>{const [r,y]=profile(b),q=a*TAU;return [Math.cos(q)*r,y,Math.sin(q)*r]},{at,...o})
}
// The top of a flat or domed disc, its pattern seen from above.
export function dome(plant,at,layer,R,H,cuts,o={}){
  plant.parts.push({layer:LAYER[layer],cuts,at,map:(a,b)=>{const q=a*TAU,r=Math.sin(b*Math.PI/2)*.485;return [.5+r*Math.cos(q),.5+r*Math.sin(q)]},fn:(a,b)=>{const q=a*TAU,r=R*Math.sin(b*Math.PI/2);return [Math.cos(q)*r,H*Math.cos(b*Math.PI/2)+(o.y||0),Math.sin(q)*r]},...o})
}
// A leaf that arches out of the stem and hangs.
export function leaf(plant,at,layer,o){petal(plant,at,layer,{cup:.18,wave:.05,flutter:.35,late:1.2,ao:(a,b)=>.6+.4*b,...o})}
