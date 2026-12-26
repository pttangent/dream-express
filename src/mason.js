// Masonry for the rooms that are carved instead of assembled: columns turned on a lathe,
// mouldings drawn along a line, vaults cut from two curved surfaces meeting. Node and the
// browser call the same code, so the light baked for a point always finds that point again.
// All lengths in metres; uv runs along the stone in metres too, for its grain and joints.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const len=a=>Math.hypot(...a),unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l]}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const steps=(a,b,d)=>{const n=Math.max(1,Math.ceil(Math.abs(b-a)/d-1e-6));return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)}
export const range=n=>Array.from({length:n+1},(_,i)=>i/n)

export class Mason{
  constructor(){this.parts={}}
  part(mat){return this.parts[mat]??={p:[],n:[],uv:[],i:[]}}
  // A curved surface over two lists of parameters. `face` says which side is seen.
  patch(mat,us,vs,f,{face,normal,uv}={}){
    const P=this.part(mat),k0=P.p.length/3,U=us.length,V=vs.length
    const at=us.map(u=>vs.map(v=>f(u,v)))
    const side=(a,b,n)=>face?(dot(cross(a,b),typeof face==='function'?face(n):face)<0?-1:1):1
    // length along the middle lines gives the stone its measure
    const su=[0],sv=[0],mu=V>>1,mv=U>>1
    for(let i=1;i<U;i++)su.push(su[i-1]+len(sub(at[i][mu],at[i-1][mu])))
    for(let j=1;j<V;j++)sv.push(sv[j-1]+len(sub(at[mv][j],at[mv][j-1])))
    const e=1e-3
    for(let i=0;i<U;i++)for(let j=0;j<V;j++){
      const q=at[i][j]
      let n
      if(normal)n=unit(normal(us[i],vs[j],q))
      else{
        const u=us[i],v=vs[j],du=us[U-1]-us[0],dv=vs[V-1]-vs[0]
        const a=sub(f(Math.min(us[U-1],u+e*du),v),f(Math.max(us[0],u-e*du),v)),b=sub(f(u,Math.min(vs[V-1],v+e*dv)),f(u,Math.max(vs[0],v-e*dv)))
        n=cross(a,b)
        if(len(n)<1e-13){const uu=u+(i?-1:1)*.02*du,vv=v+(j?-1:1)*.02*dv;n=cross(sub(f(uu+e*du,vv),f(uu-e*du,vv)),sub(f(uu,vv+e*dv),f(uu,vv-e*dv)))}
        if(len(n)<1e-13)n=face?(typeof face==='function'?face(q):face):[0,1,0]
        n=unit(n);if(face&&dot(n,typeof face==='function'?face(q):face)<0)n=n.map(x=>-x)
      }
      P.p.push(...q);P.n.push(...n);P.uv.push(...(uv?uv(us[i],vs[j],q):[su[i],sv[j]]))
    }
    for(let i=0;i<U-1;i++)for(let j=0;j<V-1;j++){
      const a=k0+i*V+j,b=a+V,c=b+1,d=a+1
      const g=x=>[P.p[3*x],P.p[3*x+1],P.p[3*x+2]],w=x=>[P.n[3*x],P.n[3*x+1],P.n[3*x+2]]
      for(const t of [[a,b,c],[a,c,d]]){
        const n=cross(sub(g(t[1]),g(t[0])),sub(g(t[2]),g(t[0])))
        if(len(n)<1e-10)continue
        const m=add(add(w(t[0]),w(t[1])),w(t[2]))
        P.i.push(...(dot(n,m)<0?[t[0],t[2],t[1]]:t))
      }
    }
  }
  // A flat piece: a corner, two edges, seen from the side of their cross product.
  flat(mat,o,a,b,{step=.2,uv=[0,0]}={}){
    const la=len(a),lb=len(b),n=unit(cross(a,b))
    this.patch(mat,steps(0,1,step/la),steps(0,1,step/lb),(u,v)=>add(add(o,a,u),b,v),{normal:()=>n,uv:(u,v)=>[uv[0]+u*la,uv[1]+v*lb]})
  }
  // Splits a profile where it turns sharply, so an edge stays an edge and a curve a curve.
  runs(profile,limit=.62){
    const d=profile.slice(1).map((q,i)=>Math.atan2(q[1]-profile[i][1],q[0]-profile[i][0]))
    const out=[[0]]
    for(let i=1;i<profile.length;i++){
      out.at(-1).push(i)
      if(i<profile.length-1){let t=Math.abs(d[i]-d[i-1]);if(t>Math.PI)t=2*Math.PI-t;if(t>limit)out.push([i])}
    }
    return out.map(r=>r.map((i,k)=>{
      const a=profile[i],p=profile[r[Math.max(0,k-1)]],q=profile[r[Math.min(r.length-1,k+1)]]
      const t=[q[0]-p[0],q[1]-p[1]],l=Math.hypot(...t)||1
      return {x:a[0],y:a[1],nx:t[1]/l,ny:-t[0]/l}
    }))
  }
  // Turned on a lathe: profile [radius,height] from bottom to top, solid inside.
  turn(mat,profile,[x,y,z],{segs=48,from=0,to=2*Math.PI}={}){
    const mean=profile.reduce((s,q)=>Math.max(s,q[0]),0)
    for(const r of this.runs(profile)){
      let s=0;const along=r.map((q,i)=>i?s+=Math.hypot(q.x-r[i-1].x,q.y-r[i-1].y):0)
      const ks=r.map((_,i)=>i)
      this.patch(mat,range(segs),ks,(u,k)=>{const a=from+(to-from)*u;const i=Math.min(r.length-1,Math.max(0,k)),j=Math.floor(i),t=i-j,q=r[j],w=r[Math.min(r.length-1,j+1)],R=q.x+(w.x-q.x)*t;return [x+R*Math.cos(a),y+q.y+(w.y-q.y)*t,z+R*Math.sin(a)]},
        {normal:(u,k)=>{const a=from+(to-from)*u;return [r[k].nx*Math.cos(a),r[k].ny,r[k].nx*Math.sin(a)]},uv:(u,k)=>[(to-from)*u*mean,y+r[0].y+along[k]]})
    }
  }
  // Drawn along a line: each frame has a place p and the two directions the profile lies in.
  draw(mat,profile,frames,{flip=1}={}){
    let l=0;const at=frames.map((f,i)=>i?l+=len(sub(f.p,frames[i-1].p)):0)
    for(const r of this.runs(profile)){
      let s=0;const along=r.map((q,i)=>i?s+=Math.hypot(q.x-r[i-1].x,q.y-r[i-1].y):0)
      this.patch(mat,frames.map((_,i)=>i),r.map((_,i)=>i),(i,k)=>add(add(frames[i].p,frames[i].a,r[k].x),frames[i].b,r[k].y),
        {normal:(i,k)=>add(frames[i].a.map(v=>v*r[k].nx*flip),frames[i].b,r[k].ny*flip),uv:(i,k)=>[at[i],along[k]]})
    }
  }
  line(mat,profile,p,q,a,b,{step=.25,mitre=[0,0],flip=1}={}){
    // mitre: how far each end leans outward with the profile
    const d=unit(sub(q,p)),L=len(sub(q,p)),n=steps(0,L,step)
    if(!mitre[0]&&!mitre[1])return this.draw(mat,profile,n.map(t=>({p:add(p,d,t),a,b})),{flip})
    this.draw(mat,profile,n.map(t=>({p:add(p,d,t),a:add(a,d,t===0?-mitre[0]:t===n.at(-1)?mitre[1]:0),b})),{flip})
  }
  // A profile carried along a wall, round every corner it has. pts are [x,z] on the plan;
  // the room lies on the side `turn` says (1: left of the way one walks).
  wrap(mat,profile,pts,y=0,{turn=1,step=.22,closed=false}={}){
    const n=pts.length,seg=(closed?n:n-1),nor=i=>{const a=pts[i%n],b=pts[(i+1)%n],d=unit([b[0]-a[0],0,b[1]-a[1]]);return [turn*d[2],0,-turn*d[0]]}
    const lean=i=>{
      const has=closed||(i>0&&i<n-1);if(!has)return nor(i===0?0:n-2)
      const a=nor((i-1+n)%n),b=nor(i%n),k=1+dot(a,b);return [(a[0]+b[0])/k,0,(a[2]+b[2])/k]
    }
    for(let i=0;i<seg;i++){
      const a=pts[i],b=pts[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]),N=nor(i),m0=lean(i),m1=lean((i+1)%n),P=this.part(mat),from=P.n.length,d=unit([b[0]-a[0],0,b[1]-a[1]])
      this.draw(mat,profile,steps(0,1,Math.min(1,step/L)).map(t=>({p:[a[0]+(b[0]-a[0])*t,y,a[1]+(b[1]-a[1])*t],a:[m0[0]+(m1[0]-m0[0])*t,0,m0[2]+(m1[2]-m0[2])*t],b:[0,1,0]})))
      for(let j=from;j<P.n.length;j+=3){
        const q=[P.n[j],P.n[j+1],P.n[j+2]],h=Math.hypot(q[0],q[2]),s=dot(q,N)<0?-1:1,m=unit([N[0]*h*s,q[1],N[2]*h*s]);P.n[j]=m[0];P.n[j+1]=m[1];P.n[j+2]=m[2]
        P.uv[j/3*2]=(P.p[j]-a[0])*d[0]+(P.p[j+2]-a[1])*d[2]+i*3.7
      }
    }
  }
  // A moulding mitred round a rectangle that lies on a wall: o one corner, a and b its sides, n out of the wall.
  frame(mat,profile,o,a,b,n,{step=.25,inward=1}={}){
    const A=unit(a),B=unit(b),la=len(a),lb=len(b),c=[o,add(o,a),add(add(o,a),b),add(o,b)],d=[A,B,A.map(v=>-v),B.map(v=>-v)],inn=[B,A.map(v=>-v),B.map(v=>-v),A]
    for(let i=0;i<4;i++){
      const L=i%2?lb:la,p=c[i],P=this.part(mat),from=P.n.length
      this.draw(mat,profile,steps(0,1,step/L).map(t=>({p:add(p,d[i],L*t),a:n,b:add(inn[i].map(v=>v*inward),d[i],inward*(1-2*t))})))
      for(let j=from;j<P.n.length;j+=3){const q=[P.n[j],P.n[j+1],P.n[j+2]],u=dot(q,n),w=dot(q,inn[i]),m=unit(add(n.map(v=>v*u),inn[i],w));P.n[j]=m[0];P.n[j+1]=m[1];P.n[j+2]=m[2]}
    }
  }
  // A straight bar of a closed section, for glazing: from p to q, `out` across it.
  bar(mat,section,p,q,out,{step=.4}={}){const d=unit(sub(q,p)),b=unit(cross(d,out)),s=section.concat([section[0]]);this.draw(mat,s,steps(0,len(sub(q,p)),step).map(t=>({p:add(p,d,t),a:out,b})))}
  block(mat,[x,y,z],[w,h,d],{step=.5,skip=''}={}){
    const X=[w/2,0,0],Y=[0,h/2,0],Z=[0,0,d/2],k=v=>v.map(q=>2*q),c=[x,y,z],at=(a,b,e)=>add(add(add(c,a),b),e),m=v=>v.map(q=>-q),o={step}
    if(!skip.includes('X'))this.flat(mat,at(X,m(Y),Z),k(m(Z)),k(Y),o);if(!skip.includes('x'))this.flat(mat,at(m(X),m(Y),m(Z)),k(Z),k(Y),o)
    if(!skip.includes('Z'))this.flat(mat,at(m(X),m(Y),Z),k(X),k(Y),o);if(!skip.includes('z'))this.flat(mat,at(X,m(Y),m(Z)),k(m(X)),k(Y),o)
    if(!skip.includes('Y'))this.flat(mat,at(m(X),Y,Z),k(X),k(m(Z)),o);if(!skip.includes('y'))this.flat(mat,at(m(X),m(Y),m(Z)),k(X),k(Z),o)
  }
  // A square block with a moulded edge: profile [outward,height], mitred at its corners.
  square(mat,profile,[x,y,z],h=0,{step=.3}={}){
    const q=profile.map(([a,b])=>[a+h,b]),n=Math.max(1,Math.ceil(2*q[0][0]/step))
    for(const [a,d] of [[[1,0,0],[0,0,1]],[[-1,0,0],[0,0,-1]],[[0,0,1],[-1,0,0]],[[0,0,-1],[1,0,0]]]){
      const from=this.part(mat).n.length
      this.draw(mat,q,range(n).map(t=>({p:[x,y,z],a:add(a,d,2*t-1),b:[0,1,0]})))
      const P=this.part(mat)
      // the lean of a frame is in its place, not in its face
      for(let i=from;i<P.n.length;i+=3){const n=[P.n[i],P.n[i+1],P.n[i+2]],k=dot(n,a),m=unit([a[0]*k,n[1],a[2]*k]);P.n[i]=m[0];P.n[i+1]=m[1];P.n[i+2]=m[2]
        const w=[P.p[i]-x,0,P.p[i+2]-z];P.uv[i/3*2]=dot(w,d)}
    }
  }
  top(mat,[x,y,z],hx,hz,{step=.2,down=false}={}){
    if(down)this.flat(mat,[x-hx,y,z-hz],[2*hx,0,0],[0,0,2*hz],{step});else this.flat(mat,[x-hx,y,z+hz],[2*hx,0,0],[0,0,-2*hz],{step})
  }
  count(){return Object.values(this.parts).reduce((s,q)=>[s[0]+q.p.length/3,s[1]+q.i.length/3],[0,0])}
}
// Mouldings, named as masons name them. Each returns points of a profile [out,up].
export const arcTo=(cx,cy,r,a,b,n=6)=>range(n).map(t=>{const u=(a+(b-a)*t)*Math.PI/180;return [cx+r*Math.cos(u),cy+r*Math.sin(u)]})
// quarter round, hollow, and the double curve between them; from (x0,y0) to (x1,y1)
export const ovolo=([x0,y0],[x1,y1],n=6)=>range(n).map(t=>[x0+(x1-x0)*Math.sin(t*Math.PI/2),y0+(y1-y0)*(1-Math.cos(t*Math.PI/2))])
export const cavetto=([x0,y0],[x1,y1],n=6)=>range(n).map(t=>[x0+(x1-x0)*(1-Math.cos(t*Math.PI/2)),y0+(y1-y0)*Math.sin(t*Math.PI/2)])
export const cyma=([x0,y0],[x1,y1],n=10)=>range(n).map(t=>[x0+(x1-x0)*(t-Math.sin(2*Math.PI*t)*.11),y0+(y1-y0)*(t+Math.sin(2*Math.PI*t)*.11)])
