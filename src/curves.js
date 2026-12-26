import {surfaceNormal} from './plan.js'

// Convex strips, wound to face the visible half-space. Both the renderer and
// the offline ray tracer get the exact same facets and window openings.
export function facing(p,mat,points,normal,opt={}){
  const n=surfaceNormal(points)
  if(n[0]*normal[0]+n[1]*normal[1]+n[2]*normal[2]<0)points.reverse()
  p.quad(mat,points,opt)
}
export function ring(p,mat,center,radius,width,depth,arcs=64,from=0,to=Math.PI*2,opt={detail:true}){
  const [x,y,z]=center,point=(a,r,d)=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z+d]
  for(let i=0;i<arcs;i++){
    const a=from+(to-from)*i/arcs,b=from+(to-from)*(i+1)/arcs
    const fn=(r,d)=>point(a,r,d),gn=(r,d)=>point(b,r,d)
    const outside=[Math.cos((a+b)/2),Math.sin((a+b)/2),0]
    facing(p,mat,[fn(radius,depth),gn(radius,depth),gn(radius+width,depth),fn(radius+width,depth)],[0,0,1],opt)
    if(depth>0){
      facing(p,mat,[fn(radius+width,0),gn(radius+width,0),gn(radius+width,depth),fn(radius+width,depth)],outside,opt)
      facing(p,mat,[fn(radius,0),gn(radius,0),gn(radius,depth),fn(radius,depth)],outside.map(a=>-a),opt)
    }
  }
}
export function strip(p,mat,a,b,r,axis=0,opt={}){
  const d=b.map((v,i)=>v-a[i])
  const size=Math.hypot(...d)
  const n=d.map(v=>v/size)
  const u=[0,0,0];u[axis]=1
  const v=[u[1]*n[2]-u[2]*n[1],u[2]*n[0]-u[0]*n[2],u[0]*n[1]-u[1]*n[0]]
  const get=(c,i,j)=>c.map((x,k)=>x+r*(u[k]*i+v[k]*j))
  for(let s of [-1,1]){
    facing(p,mat,[get(a,s,-1),get(a,s,1),get(b,s,1),get(b,s,-1)],u.map(t=>s*t),{detail:true,...opt})
    facing(p,mat,[get(a,-1,s),get(a,1,s),get(b,1,s),get(b,-1,s)],v.map(t=>s*t),{detail:true,...opt})
  }
}
