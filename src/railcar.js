import {printed, words as label} from './sceneText.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {TessellateModifier} from 'three/examples/jsm/modifiers/TessellateModifier.js'

import {CAR,DOOR,FLOOR,RAIL} from './stationPlan.js'

// The Japanese 115 series (1963), the orange and green electric train of country lines. There is no
// engine: the driver sits at the front of the first car, behind a flat face with a door in it.
// 19.5 m of body, 2.9 m wide, three double doors to a side. x runs back from the front of the body,
// y up from the rail, z out from the middle of the track, +z towards the platform. What is painted on
// or let into the skin is drawn flat first and then laid onto it.
const PI=Math.PI,V2=q=>new T.Vector2(...q),V=(q,n)=>new T.LatheGeometry(q.map(V2),n)
const outZ=(q,n=36)=>V(q,n).rotateX(PI/2),alongX=(q,n=36)=>V(q,n).rotateZ(-PI/2)
const lerp=T.MathUtils.lerp,clamp=T.MathUtils.clamp,both=f=>{f(1);f(-1)}
export const bare=g=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal','uv','rub'].includes(k))g.deleteAttribute(k);return g}
export const outline=pts=>new T.Shape(pts.map(V2))
const plate=(pts,z,d,bevel=0)=>new T.ExtrudeGeometry(outline(pts),{depth:d,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2}).translate(0,0,z)
const pipe=(pts,r,n=20)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'catmullrom',.3),n,r,8)
export const box=(x0,x1,y0,y1,z0,z1,r=0)=>(r?new RoundedBoxGeometry(x1-x0,y1-y0,z1-z0,3,r):new T.BoxGeometry(x1-x0,y1-y0,z1-z0)).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)
export const rod=(r,a,b,n=10)=>{
  const p=new T.Vector3(...a),d=new T.Vector3(...b).sub(p),l=d.length()
  return new T.CylinderGeometry(r,r,l,n).translate(0,l/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(...a)
}
export function rounded(x,y,w,h,r,Path=T.Shape){
  const s=new Path(),a=x-w/2,b=x+w/2,c=y+h
  s.moveTo(a+r,y);s.lineTo(b-r,y);s.absarc(b-r,y+r,r,-PI/2,0);s.lineTo(b,c-r);s.absarc(b-r,c-r,r,0,PI/2)
  s.lineTo(a+r,c);s.absarc(a+r,c-r,r,PI/2,PI);s.lineTo(a,y+r);s.absarc(a+r,y+r,r,PI,1.5*PI)
  return s
}
const frame=(x,y,w,h,r,n)=>{const s=rounded(x,y,w,h,r);s.holes.push(rounded(x,y+n,w-2*n,h-2*n,Math.max(.012,r-n*.7),T.Path));return s}

// Sizes, from the rail
const W=CAR.wide/2,SOLE=1.06,BELT=1.95,CANT=3.10,CREST=3.655,FACE=.0,MID=CAR.length/2,ROUND=.27
export const DECK=FLOOR-RAIL,SILL=DECK-.12,HEAD=DECK+DOOR.h
export const doorways=[3.35,MID,CAR.length-3.35]
export const WINDOW={y:2.10,h:.80}

// The skin: at every height a plan with a flat front and round corners. Below the belt the sides tuck
// in a little; above the gutter everything closes into the roof.
const at=y=>{
  if(y<=CANT){const k=clamp((1.62-y)/(1.62-SOLE),0,1);return {w:W-.050*k*k,f:FACE,r:ROUND}}
  const h=clamp((y-CANT)/(CREST-CANT),0,1),w=W*Math.pow(1-Math.pow(h,1.9),1/2.3)
  return {w:Math.max(.002,w),f:FACE+.62*(1-Math.sqrt(1-Math.min(.9999,h*h))),r:Math.min(ROUND+.25*h,w*.98)}
}
const FLAT=.42,plan=(y,a)=>{
  const {w,f,r}=at(y),t=a/(PI/2);if(t<FLAT)return [f,(w-r)*t/FLAT]
  const q=(t-FLAT)/(1-FLAT)*PI/2;return [f+r*(1-Math.cos(q)),w-r+r*Math.sin(q)]
}
const rows=new Map(),row=y=>{
  const k=Math.round(y*500);if(rows.has(k))return rows.get(k)
  const N=160,p=[];let l=0;for(let i=0;i<=N;i++){const q=plan(y,i/N*PI/2);if(i)l+=Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]);p.push([...q,l])}
  rows.set(k,p);return p
}
// s metres round from the middle of the front, to either side
const face=(s,y)=>{
  const p=row(y),a=Math.abs(s),g=s<0?-1:1,e=p.at(-1);if(a>=e[2])return new T.Vector3(e[0]+a-e[2],y,g*e[1])
  let i=1;while(i<p.length-1&&p[i][2]<a)i++
  const t=(a-p[i-1][2])/Math.max(1e-6,p[i][2]-p[i-1][2]);return new T.Vector3(lerp(p[i-1][0],p[i][0],t),y,g*lerp(p[i-1][1],p[i][1],t))
}
const corner=y=>row(y).at(-1)[2],flank=k=>(x,y)=>new T.Vector3(x,y,k*at(y).w)
function lay(g,to,flip=1){
  g=bare(g);const P=g.attributes.position,N=g.attributes.normal,e=.004
  for(let i=0;i<P.count;i++){
    const s=P.getX(i),y=P.getY(i),d=P.getZ(i),o=to(s,y),a=to(s+e,y).sub(to(s-e,y)).normalize(),b=to(s,y+e).sub(to(s,y-e)).normalize(),n=a.clone().cross(b).multiplyScalar(flip).normalize()
    const v=a.multiplyScalar(N.getX(i)).addScaledVector(b,N.getY(i)).addScaledVector(n,N.getZ(i)).normalize();o.addScaledVector(n,d)
    P.setXYZ(i,o.x,o.y,o.z);N.setXYZ(i,v.x,v.y,v.z)
  }
  if(flip<0)for(const q of [P,N])for(let i=0;i<q.count;i+=3){const t=[q.getX(i),q.getY(i),q.getZ(i)];q.setXYZ(i,q.getX(i+1),q.getY(i+1),q.getZ(i+1));q.setXYZ(i+1,...t)}
  return g
}
const solid=(s,lift,depth,bevel=0)=>(depth?new T.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:6}):new T.ShapeGeometry(s,8)).translate(0,0,lift)
const fine=(g,l=.07)=>new TessellateModifier(l,20).modify(bare(g))
const on=(s,lift=.004,depth=0,bevel=0)=>lay(fine(solid(s,lift,depth,bevel)),face)
// the lower half of a side is curved, so whatever reaches down there is cut up first
const beside=(k,s,lift=.003,depth=0,bevel=0)=>{const g=solid(s,lift,depth,bevel);g.computeBoundingBox();return lay(g.boundingBox.min.y<1.6?fine(g,.13):g,flank(k),k)}

// Half of the shell, in bands of colour from the bottom up. With a flat end there is no driver.
// cut: the doorway on the platform side that stands open
function shell(out,bands,end,cut){
  const top=[];for(let i=0;i<=22;i++)top.push(CANT+(CREST-CANT)*Math.sin(i/22*PI/2)*(i===22?.9999:1))
  const M=96,half=end?.035:0,ring=y=>{
    const q=[[MID,at(y).w]]
    if(end){const {w}=at(y);for(let i=0;i<=M;i++){const a=PI/2-i/M*PI,c=Math.min(half,w*.9),t=Math.abs(a)/(PI/2),z=t<.8?(w-c)*t/.8:w-c+c*Math.sin((t-.8)/.2*PI/2),x=t<.8?0:c*(1-Math.cos((t-.8)/.2*PI/2));q.push([x,a<0?-z:z])}}
    else for(let i=0;i<=M;i++){const a=PI/2-i/M*PI;q.push(plan(y,Math.abs(a)).map((v,k)=>k&&a<0?-v:v))}
    q.push([MID,-at(y).w]);return q
  }
  bands.forEach(([y0,name],b)=>{
    const y1=bands[b+1]?.[0]??CREST,ys=[y0];for(let y=y0+.05;y<Math.min(y1,CANT)-.03;y+=.05)ys.push(y)
    if(y1>CANT)ys.push(...top.filter(y=>y>y0+.005&&y<y1-.0005))
    if(cut)for(const y of [SILL,HEAD])if(y>y0+.004&&y<y1-.004)ys.push(y)
    ys.push(Math.min(y1,CREST-.0002));ys.sort((a,b)=>a-b)
    const w=M+3,P=[],I=[];ys.forEach(y=>ring(y).forEach(([x,z])=>P.push(x,y,z)))
    for(let j=0;j<ys.length-1;j++)for(let i=0;i<w-1;i++){
      const a=j*w+i,m=(ys[j]+ys[j+1])/2
      if(cut&&i===0&&m>SILL&&m<HEAD){
        // the strip is taken apart round the opening
        const n=P.length/3,[l,r]=[cut-DOOR.w/2,cut+DOOR.w/2];for(const x of [l,r])for(const y of [ys[j],ys[j+1]])P.push(x,y,at(y).w)
        I.push(a,a+w,n+2, n+2,a+w,n+3, n,n+1,a+1, a+1,n+1,a+w+1);continue
      }
      I.push(a,a+w,a+1,a+1,a+w,a+w+1)
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals()
    // no seam where one colour stops and the next begins
    const N=g.attributes.normal,rim=y=>clamp(y,SOLE,CREST-.001)
    for(const j of [0,ys.length-1]){const y=ys[j];if(y>CREST-.01)continue;const hi=ring(rim(y+.012)),lo=ring(rim(y-.012));for(let i=1;i<w-1;i++){const k=j*w+i,v=new T.Vector3(N.getX(k),N.getY(k),N.getZ(k)),d=new T.Vector3(hi[i][0]-lo[i][0],rim(y+.012)-rim(y-.012),hi[i][1]-lo[i][1]).normalize();v.addScaledVector(d,-v.dot(d)).normalize();N.setXYZ(k,v.x,v.y,v.z)}}
    for(let i=0;i<P.length/3;i++)if(Math.abs(P[3*i+2])>.01&&(i%w===0||i>=ys.length*w)){const y=P[3*i+1],s=Math.sign(P[3*i+2]),a=at(rim(y-.01)).w,c=at(rim(y+.01)).w,n=new T.Vector3(0,-(c-a)/.02,1).normalize();if(y<CREST-.02)N.setXYZ(i,0,n.y,s*n.z)}
    g.setAttribute('uv',new T.BufferAttribute(new Float32Array(P.length/3*2),2));out[name].push(g.index?g.toNonIndexed():g)
  })
}

export const disc=r=>({hub:[outZ([[0,.06],[.10,.06],[.12,.03],[r*.70,.006],[r*.78,.040],[r-.06,.040]],40)],rim:[outZ([[r-.062,.039],[r-.060,.046],[r-.010,.046],[r-.008,.039]],48)],tyre:[outZ([[r-.06,.036],[r,.040],[r+.002,-.05],[r+.026,-.062],[r+.026,-.078],[r*.5,-.078]],48)]})
function coil(x,y0,y1,z,R,r,turns){
  const N=turns*10,q=Array.from({length:N+1},(_,i)=>{const t=i/N,a=t*turns*2*PI;return new T.Vector3(x+R*Math.cos(a),y0+(y1-y0)*t,z+R*Math.sin(a))})
  return new T.TubeGeometry(new T.CatmullRomCurve3(q),turns*14,r,6)
}
// DT21: a pressed frame, coil springs on either shoulder of the axle boxes, a bolster on three more
export const AXLES=[2.80-1.05,2.80+1.05],WHEEL=.455
function truck(out,cx){
  const y=WHEEL,Z=.98
  both(s=>{
    const z=s*Z,f=d=>s>0?z+d:z-d,pair=(a,b)=>[Math.min(f(a),f(b)),Math.max(f(a),f(b))]
    out.frame.push(plate([[cx-1.55,y+.26],[cx-1.40,y+.36],[cx-.62,y+.38],[cx-.46,y+.24],[cx+.46,y+.24],[cx+.62,y+.38],[cx+1.40,y+.36],[cx+1.55,y+.26],[cx+1.55,y+.16],[cx+1.36,y+.16],[cx+.72,y+.16],[cx+.52,y-.06],[cx-.52,y-.06],[cx-.72,y+.16],[cx-1.36,y+.16],[cx-1.55,y+.16]],z-.05,.10,.012))
    for(const d of [-1.05,1.05]){
      const x=cx+d;out.frame.push(box(x-.15,x+.15,y-.14,y+.15,...pair(-.05,.11),.03),outZ([[0,.05],[.085,.05],[.112,.03],[.118,0]],26).scale(1,1,s).translate(x,y,f(.11)),box(x-.40,x+.40,y-.16,y-.105,z-.06,z+.06,.015))
      for(let k=0;k<4;k++)out.dull.push(new T.CylinderGeometry(.012,.012,.02,6).rotateX(PI/2).translate(x+.09*Math.cos(k*PI/2+.78),y+.09*Math.sin(k*PI/2+.78),f(.145)))
      for(const k of [-1,1]){out.dull.push(coil(x+k*.285,y-.105,y+.19,z,.080,.0195,4));out.frame.push(new T.CylinderGeometry(.10,.10,.03,18).translate(x+k*.285,y+.195,z))}
      out.dull.push(box(x-WHEEL-.07,x-WHEEL-.015,y-.16,y+.16,s*.72-.05,s*.72+.05,.015),rod(.018,[x-WHEEL-.05,y+.12,s*.72],[x-WHEEL+.04,y+.46,s*.72]))
    }
    for(const k of [-.24,0,.24])out.dull.push(coil(cx+k,y-.03,y+.40,f(.04),.10,.022,5))
    out.frame.push(box(cx-.42,cx+.42,y-.10,y-.03,...pair(-.10,.17),.015),box(cx-.40,cx+.40,y+.40,y+.47,...pair(-.10,.17),.015))
    out.dull.push(alongX([[0,-.16],[.08,-.16],[.09,-.14],[.09,.11],[.05,.12],[.03,.24],[0,.24]],20).translate(cx-.72,y+.47,f(.05)),rod(.028,[cx+.62,y+.02,f(.13)],[cx+.62,y+.52,f(.15)],10),rod(.040,[cx+.62,y+.22,f(.14)],[cx+.62,y+.52,f(.15)],12))
  })
  out.frame.push(box(cx-.22,cx+.22,y+.06,y+.42,-.92,.92,.03));for(const d of [-1.05,1.05])out.dull.push(rod(.08,[cx+d,y,-.7],[cx+d,y,.7],14))
}
function window(out,put,x,y,w,h,r=.06,trim='alu',n=.030){out.glass.push(put(rounded(x,y,w,h,r),.004));out[trim].push(put(frame(x,y,w,h,r,n),.001,.013,.004))}
function rail(out,x,y0,y1,z,r=.014){const s=Math.sign(z);out.alu.push(rod(r,[x,y0,z],[x,y1,z]),rod(r*.9,[x,y0+.04,z],[x,y0+.04,z-s*.07],8),rod(r*.9,[x,y1-.04,z],[x,y1-.04,z-s*.07],8))}
// Pantograph, a diamond, up against the wire
export const WIRE=5.10
function diamond(out,x,y){
  for(const z of [-.55,.55])for(const d of [-.62,.62])out.clay.push(V([[.035,0],[.07,.03],[.045,.06],[.07,.09],[.045,.12],[.07,.15],[.03,.20]],16).translate(x+d,y,z))
  const b=y+.22,t=WIRE-.045,m=(b+t)/2;out.arm.push(box(x-.78,x+.78,b-.03,b+.02,-.58,-.52),box(x-.78,x+.78,b-.03,b+.02,.52,.58),box(x-.66,x-.60,b-.03,b+.02,-.55,.55),box(x+.60,x+.66,b-.03,b+.02,-.55,.55))
  for(const d of [-1,1]){for(const z of [-.48,.48])out.arm.push(rod(.018,[x+d*.16,b,z],[x+d*.92,m,z*.92],8),rod(.014,[x+d*.92,m,z*.92],[x+d*.09,t-.03,z*.84],8));out.arm.push(rod(.016,[x+d*.92,m,-.46],[x+d*.92,m,.46],8),rod(.009,[x+d*.16,b,-.48],[x+d*.92,m,.44],6),rod(.009,[x+d*.16,b,.48],[x+d*.92,m,-.44],6))}
  for(const d of [-.13,.13])out.arm.push(pipe([[x+d,t-.20,-.95],[x+d,t-.04,-.74],[x+d,t,-.5],[x+d,t,.5],[x+d,t-.04,.74],[x+d,t-.20,.95]],.018,34))
}

function half(out,{end=false,cut=null,first=false,motor=false}){
  shell(out,[[SOLE,'green'],[BELT,'orange'],[2.985,'brow'],[CANT+.05,'roof']],end,cut)
  if(end){
    // coupled on: a way through between the cars, folded round with cloth
    for(let i=0;i<4;i++)out.rubber.push(box(-.055-i*.055,-.008-i*.055,1.10,3.16,-.52,.52,.02))
    out.dull.push(box(-.25,.02,1.14,1.20,-.44,.44),box(-.25,.3,.76,1.0,-.12,.12,.03),rod(.024,[.02,.90,.62],[-.25,.86,.56]),rod(.024,[.02,.90,-.62],[-.25,.86,-.56]))
    both(s=>out.alu.push(rod(.012,[-.03,1.3,s*1.18],[-.03,2.0,s*1.18])))
  }else{
    // orange comes down between the lamps to the foot of the door, with a curve on either side
    const arc=[];for(let i=0;i<=8;i++){const a=i/8*PI/2;arc.push([.44+.20*(1-Math.cos(a)),1.75+.20*Math.sin(a)])}
    out.orange.push(on(outline([[-.44,1.12],[.44,1.12],...arc,...arc.map(([x,y])=>[-x,y]).reverse()]),.003))
    // the brow goes a little way back over the roof
    out.brow.push(on(outline([[-1.30,3.14],[1.30,3.14],[1.20,3.50],[-1.20,3.50]]),.004))
    // the door in the middle: raised rim, window, the folded step at its foot
    out.orange.push(on(frame(0,1.10,.86,1.92,.07,.050),0,.045,.010),on(outline([[-.36,1.14],[.36,1.14],[.30,1.44],[-.30,1.44]]),.002,.012,.006));out.seam.push(on(frame(0,1.17,.71,1.78,.05,.010),.006))
    out.screen.push(on(rounded(0,2.30,.62,.62,.08),.007));out.rubber.push(on(frame(0,2.30,.62,.62,.08,.026),.003,.015,.004));out.alu.push(on(frame(0,2.285,.66,.65,.09,.014),.012,.006))
    out.alu.push(rod(.010,[-.05,1.96,-.29],[-.05,2.10,-.29]),rod(.009,[-.045,1.52,-.24],[-.045,1.52,.24]))
    for(const y of [1.24,1.31])out.seam.push(on(ribbon([[-.24,y],[.24,y]],.016),.022))
    both(s=>{
      // one big pane, and a small one that goes round the corner
      const e=corner(2.4);out.rubber.push(on(rounded(s*.945,2.285,.93,.66,.07),.003),on(rounded(s*(e+.075),2.285,.62,.66,.07),.003))
      out.alu.push(on(frame(s*.945,2.285,.93,.66,.07,.014),.004,.008),on(frame(s*(e+.075),2.285,.62,.66,.07,.014),.004,.008))
      out.screen.push(on(rounded(s*.945,2.325,.85,.58,.05),.009),on(rounded(s*(e+.075),2.325,.54,.58,.05),.009))
      const a=face(s*.88,2.28),b=face(s*.72,2.72),o=new T.Vector3(-.036,0,0),up=face(s*.725,2.42),to=face(s*.735,2.86);out.rubber.push(rod(.008,a.add(o).toArray(),b.add(o).toArray(),6),rod(.010,up.add(o).toArray(),to.add(o).toArray(),6),box(-.045,.0,2.24,2.30,s*.88-.03,s*.88+.03,.008))
      // headlight; the horn behind its round lid; tail light
      const H=face(s*.97,2.085),h=face(s*.60,2.085),t=face(s*.97,1.72)
      out.alu.push(alongX([[.088,-.052],[.112,-.050],[.120,-.030],[.120,.03]],36).translate(H.x,H.y,H.z));out.lamp.push(alongX([[0,-.060],[.05,-.056],[.090,-.036]],30).translate(H.x,H.y,H.z))
      out.orange.push(alongX([[0,-.026],[.060,-.026],[.066,-.016],[.080,-.016],[.088,-.030],[.100,-.028],[.106,.02]],30).translate(h.x,h.y,h.z));for(const d of [-.03,0,.03])out.seam.push(box(h.x-.029,h.x-.024,h.y-.04,h.y+.04,h.z+d-.005,h.z+d+.005))
      out.rubber.push(alongX([[.056,-.034],[.082,-.032],[.088,.02]],26).translate(t.x,t.y,t.z));out.red.push(alongX([[0,-.034],[.035,-.032],[.058,-.018]],22).translate(t.x,t.y,t.z))
      out.alu.push(on(ribbon([[s*.62,1.42],[s*1.20,1.42]],.016),.012,.022),on(ribbon([[s*.55,2.235],[s*1.30,2.235]],.016),.010,.020))
      out.dull.push(rod(.009,face(s*.66,3.03).add(new T.Vector3(-.05,0,0)).toArray(),face(s*1.12,3.03).add(new T.Vector3(-.05,0,0)).toArray(),6))
    })
    // where it is going, in a box let into the brow
    out.brow.push(box(-.045,.42,3.045,3.355,-.47,.47,.035));out.alu.push(box(-.052,-.03,3.075,3.095,-.43,.43),box(-.052,-.03,3.305,3.325,-.43,.43),box(-.052,-.03,3.075,3.325,-.43,-.41),box(-.052,-.03,3.075,3.325,.41,.43))
    for(const [z,l] of [[.62,.36],[.74,.28]])out.alu.push(alongX([[.012,l],[.022,l*.5],[.034,.08],[.070,0]],20).translate(.62,3.62,z));out.dull.push(rod(.02,[1.5,3.62,0],[1.5,3.95,0]),box(1.44,1.56,3.94,4.02,-.05,.05,.02))
    // iron apron, coupler, hoses
    out.dull.push(plate([[-1.30,.22],[1.30,.22],[1.36,.40],[1.36,.78],[-1.36,.78],[-1.36,.40]],0,.03,.01).rotateY(-PI/2).rotateZ(-.12).translate(.12,.02,0),box(.02,.9,.76,1.06,-1.30,1.30,.03))
    out.dull.push(box(-.36,.3,.80,.98,-.085,.085,.02),box(-.46,-.28,.74,1.02,-.13,.10,.04),box(-.48,-.34,.75,1.01,.05,.17,.035),box(-.03,.05,.70,1.10,-.30,.30,.03))
    for(const s of [-1,1])for(const d of [0,.13])out.rubber.push(pipe([[.02,.90,s*(.44+d)],[-.12,.86,s*(.45+d)],[-.17,.62,s*(.42+d)],[-.08,.50,s*(.34+d)]],.022,18))
  }

  both(k=>{
    const f=(s,l=.003,d=0,b=0)=>beside(k,s,l,d,b)
    const door=(x,open)=>{
      out.alu.push(f(ribbon([[x-DOOR.w/2-.02,SILL-.012],[x+DOOR.w/2+.02,SILL-.012]],.030),.001,.022,.003))
      out.seam.push(f(frame(x,SILL-.01,DOOR.w+.03,HEAD-SILL+.03,.03,.014),.003))
      if(open)return
      out.seam.push(f(ribbon([[x,SILL],[x,HEAD]],.012),.004))
      for(const d of [-1,1]){window(out,f,x+d*.325,2.16,.40,.80,.09,'rubber',.024);out.alu.push(f(rounded(x+d*.075,1.72,.030,.24,.012),.004,.012,.002))}
    }
    door(3.35,k>0&&cut===3.35);if(first)door(MID)
    // sash windows: a narrow one beside each door and pairs between them
    const sash=(x,w)=>{window(out,f,x,WINDOW.y,w,WINDOW.h,.035);out.alu.push(f(rounded(x,WINDOW.y+WINDOW.h*.46,w-.03,.030,.006),.004,.012,.002))}
    const slim=x=>window(out,f,x,WINDOW.y,.46,WINDOW.h,.09,'rubber',.024)
    slim(4.42);for(const c of [5.68,7.42])for(const d of [-.42,.42])sash(c+d,.76);slim(8.68)
    if(end){for(const d of [-.42,.42])sash(1.32+d,.76)}
    else{
      // the driver's own door and window
      slim(2.33);window(out,f,.93,WINDOW.y+.04,.34,.74,.06,'rubber',.022)
      out.seam.push(f(frame(1.56,1.16,.60,1.86,.04,.013),.003));window(out,f,1.56,2.26,.40,.62,.05,'rubber',.022);rail(out,1.20,1.24,2.16,k*(W+.055));rail(out,1.92,1.24,2.16,k*(W+.055))
      for(const y of [.42,.74])out.dull.push(box(1.32,1.80,y,y+.025,k>0?W-.26:-W-.0,k>0?W:-W+.26));for(const x of [1.32,1.785])out.dull.push(box(x,x+.015,.40,1.06,k>0?W-.05:-W+.0,k>0?W-.0:-W+.05))
    }
    out.gutter.push(box(end?.05:.40,MID,CANT+.010,CANT+.034,k>0?W-.02:-W-.022,k>0?W+.022:-W+.02))
    for(const [a,b,h,d] of [[4.6,5.5,.46,.55],[5.7,6.5,.36,.4],[6.7,8.3,.52,.6],[8.5,9.6,.40,.5]]){out.frame.push(box(a,b,SOLE-h,SOLE-.02,k>0?W-.12-d:-W+.12,k>0?W-.12:-W+.12+d,.03));if(b-a>.85)out.seam.push(...[a+(b-a)/2].map(x=>box(x-.005,x+.005,SOLE-h+.03,SOLE-.05,k>0?W-.121:-W+.117,k>0?W-.117:-W+.121)))}
    out.dull.push(rod(.016,[4.4,.98,k*(W-.10)],[MID,.98,k*(W-.10)],6))
  })
  // on the roof: boxes that breathe, and the cooler in the middle
  for(const x of end?[1.6,3.4,5.2]:[2.6,4.0,5.4]){out.roofgear.push(box(x-.42,x+.42,3.63,3.70,-.36,.36,.02),box(x-.40,x+.40,3.72,3.86,-.34,.34,.05));for(let i=-3;i<=3;i++)out.dull.push(box(x+i*.11-.02,x+i*.11+.02,3.69,3.735,-.345,.345))}
  if(motor)diamond(out,2.6,3.66)
  out.roofgear.push(box(7.6,MID,3.62,3.88,-.98,.98,.08));for(let i=0;i<22;i++)both(k=>out.dull.push(box(7.86+i*.082,7.895+i*.082,3.70,3.82,k>0?.978:-.984,k>0?.984:-.978)))
  for(const x of [6.7])out.roof.push(hoop(x));truck(out,2.80)
  out.dull.push(box(.1,MID,SOLE-.06,SOLE+.01,-W+.08,W-.08))
}
const hoop=(x,r=.010)=>{const q=[];for(let i=0;i<=24;i++){const y=CANT+.03+(CREST-CANT-.03)*Math.sin(i/24*PI/2);q.push([x,y,at(Math.min(y,CREST-.0005)).w])}return pipe([...q,...q.slice(0,-1).reverse().map(([a,b,c])=>[a,b,-c])],r,60)}
function ribbon(pts,w){
  const L=[],R=[],u=d=>{const l=Math.hypot(...d);return [d[0]/l,d[1]/l]}
  pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],A=u(i?[p[0]-a[0],p[1]-a[1]]:[b[0]-p[0],b[1]-p[1]]),B=u(i<pts.length-1?[b[0]-p[0],b[1]-p[1]]:[p[0]-a[0],p[1]-a[1]]),n=u([-(A[1]+B[1]),A[0]+B[0]]),k=w/2/Math.max(.35,n[0]*-A[1]+n[1]*A[0]);L.push([p[0]+n[0]*k,p[1]+n[1]*k]);R.unshift([p[0]-n[0]*k,p[1]-n[1]*k])})
  return outline([...L,...R])
}

// One car. cab: with a driver in front; motor: with a pantograph; its first door may stand open.
export function railcar({cab=false,open=false,motor=false}={}){
  const lists=()=>new Proxy({},{get:(o,k)=>typeof k==='string'?(o[k]??=[]):o[k]}),a=lists(),b=lists(),turn=new T.Matrix4().makeRotationY(PI).setPosition(CAR.length,0,0),parts={}
  half(a,{end:!cab,cut:open?doorways[0]:null,first:true,motor});half(b,{end:true})
  for(const k of new Set([...Object.keys(a),...Object.keys(b)]))parts[k]=mergeGeometries([...a[k].map(bare),...b[k].map(g=>bare(g).applyMatrix4(turn))])
  return parts
}
export const axles=[...AXLES,...AXLES.map(x=>CAR.length-x)]

// A leaf of the open door: x across from its closing edge towards its pocket, z out from its face
export function leaf(){
  const w=DOOR.w/2+.02,hole=()=>rounded(.325,2.16,.40,.80,.09,T.Path),part=(y0,y1,window)=>{const s=outline([[.004,y0],[w,y0],[w,y1],[.004,y1]]);if(window)s.holes.push(hole());return s}
  const panel=new T.ExtrudeGeometry(part(SILL+.006,HEAD+.01,true),{depth:.026,bevelEnabled:false,curveSegments:7}).translate(0,0,-.029)
  const trim=[new T.ExtrudeGeometry(frame(.325,2.14,.44,.84,.11,.026),{depth:.040,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2,curveSegments:7}).translate(0,0,-.035),box(-.010,.006,SILL+.006,HEAD+.01,-.030,0,.004)]
  return {panel,green:new T.ShapeGeometry(part(SILL+.006,BELT)),orange:new T.ShapeGeometry(part(BELT,HEAD+.01,true),8),trim,steel:[box(.055,.085,1.74,1.96,-.040,-.030,.003),box(.055,.085,1.74,1.96,0,.010,.003)],glass:new T.ShapeGeometry(rounded(.325,2.16,.40,.80,.09),8).translate(0,0,-.012)}
}
export const mirrored=g=>{g=bare(g.clone());g.scale(-1,1,1);for(const q of [g.attributes.position,g.attributes.normal])for(let i=0;i<q.count;i+=3){const t=[q.getX(i),q.getY(i),q.getZ(i)];q.setXYZ(i,q.getX(i+1),q.getY(i+1),q.getZ(i+1));q.setXYZ(i+1,...t)}return g}
const sans='"Noto Sans TC","Microsoft JhengHei","PingFang TC","Heiti TC",sans-serif'
export const destination=()=>printed(768,196,(g,w,h)=>{
  g.fillStyle='#ece5cf';g.fillRect(0,0,w,h);g.fillStyle='#15181b';g.textAlign='center';g.textBaseline='middle';g.font='700 140px '+sans;g.fillText(label('夢　醒','Waking up','目覚め'),w/2,h/2+6,690)
  g.fillStyle='rgba(60,50,40,.10)';for(let i=0;i<90;i++)g.fillRect((i*173)%w,(i*67)%h,2+i%5,1+i%3)
})
export const lettering=n=>printed(768,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#e6e1d2';g.textBaseline='middle';g.font='700 84px '+sans;g.fillText(label('夢遊','Dream','夢遊'),10,h/2+4,180);g.font='700 92px "Arial Narrow",Arial,sans-serif';g.fillText('115–'+n,212,h/2+6)})
