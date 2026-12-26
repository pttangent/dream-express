import * as T from 'three'
import {surfaceNormal} from './plan.js'

// Look up, for every triangle of the real thing, the flat panel that received its light.
// A rounded edge goes with the side it belongs to: open sky on a thin line is a bright line.
export function lit(g,p,group,place){
  g=g.index?g.toNonIndexed():g
  const P=g.attributes.position,N=g.attributes.normal,uv=new Float32Array(P.count*2).fill(-1)
  if(group){
    const v3=q=>new T.Vector3(...q),c=new T.Vector3(),n=new T.Vector3(),q=new T.Vector3()
    const faces=p.lay[group].map(f=>{const a=v3(f.p[0]),u=v3(f.p[1]).sub(a),v=v3(f.p[3]).sub(a);return {a,u,v,n:v3(surfaceNormal(f.p)),uu:u.lengthSq(),vv:v.lengthSq(),chart:f.chart}})
    const at=(f,x)=>{q.copy(x).sub(f.a);return [q.dot(f.u)/f.uu,q.dot(f.v)/f.vv,Math.abs(q.dot(f.n))]},over=s=>Math.max(0,-s,s-1)
    for(let i=0;i<P.count;i+=3){
      c.set(0,0,0);n.set(0,0,0)
      for(let k=0;k<3;k++){c.add(q.fromBufferAttribute(P,i+k));n.add(q.fromBufferAttribute(N,i+k))}
      c.divideScalar(3).applyMatrix4(place);n.transformDirection(place)
      let best,low=1e9
      for(const f of faces){const [s,t,d]=at(f,c),cost=3*(1-n.dot(f.n))+(f.n.y>.9&&n.y<.96?2:0)+d+over(s)*Math.sqrt(f.uu)+over(t)*Math.sqrt(f.vv);if(cost<low){low=cost;best=f}}
      const [x,y,w,h]=best.chart,v=new T.Vector3(),one=T.MathUtils.clamp
      for(let k=0;k<3;k++){const [s,t]=at(best,v.fromBufferAttribute(P,i+k).applyMatrix4(place));uv[2*(i+k)]=(x+one(s,0,1)*w)/p.atlasWidth;uv[2*(i+k)+1]=(y+one(t,0,1)*h)/p.atlasHeight}
    }
  }
  const out=new T.BufferGeometry()
  out.setAttribute('position',P);out.setAttribute('normal',N);out.setAttribute('uv',new T.BufferAttribute(uv,2));if(g.attributes.rub)out.setAttribute('rub',g.attributes.rub)
  return out
}

// The same for something with a picture on it, which keeps its own coordinates in uv1
export function litKeep(g,p,group,place){const own=g.index?g.toNonIndexed():g,out=lit(g,p,group,place);out.setAttribute('uv1',own.attributes.uv1);return out}
