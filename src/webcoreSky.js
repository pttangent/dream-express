import * as T from 'three'
import {HEIGHT,SKY} from './webcorePlan.js'

// The skylights: four panes in the wind, frame and all. The hole in the roof is square (the light was worked out with it);
// a flat board in the colour of the ceiling closes it up to the frame, and the frame follows the curve on every side.
// The curve is the one on the title bars (tools/webcore/prints.js), drawn here. The sun comes through it too.
const S=1.0,N=20,B=.040,GAP=.026
const W=(u,v)=>[(u-.5)*S+Math.sin(v*3.1416)*S*.030,-((v-.5)*S*.86+Math.sin(u*5.9+.10)*S*.086-(u-.5)*S*.12)]
// round the edge from (a,b) to (c,d), every side with the bend of the whole
const round=(a,b,c,d)=>{const p=[],go=(u0,v0,u1,v1)=>{for(let i=0;i<N;i++)p.push(new T.Vector2(...W(u0+(u1-u0)*i/N,v0+(v1-v0)*i/N)))};go(a,b,c,b);go(c,b,c,d);go(c,d,a,d);go(a,d,a,b);return p}
const OUT=()=>round(-B,-B,1+B,1+B),PANES=()=>[[0,0,.5-GAP,.5-GAP],[.5+GAP,0,1,.5-GAP],[0,.5+GAP,.5-GAP,1],[.5+GAP,.5+GAP,1,1]].map(q=>round(...q))
// where the light of the ceiling at (x,z) is kept
const kept=(p,x,z)=>{for(const f of p.faces){if(!f.chart?.length||Math.abs(f.p[0][1]-HEIGHT)>.004||Math.abs(f.p[2][1]-HEIGHT)>.004)continue;const [a,b,,d]=f.p,U=[b[0]-a[0],b[2]-a[2]],V=[d[0]-a[0],d[2]-a[2]],q=[x-a[0],z-a[2]],D=U[0]*V[1]-U[1]*V[0],u=(q[0]*V[1]-q[1]*V[0])/D,v=(U[0]*q[1]-U[1]*q[0])/D;if(u<-1e-4||v<-1e-4||u>1.0001||v>1.0001)continue;const [cx,cy,cw,ch]=f.chart;return [(cx+u*cw)/p.atlasWidth,(cy+v*ch)/p.atlasHeight,f.mat]}return null}
export function skylights(scene,p){
  const wood=new T.MeshStandardMaterial({color:'#c4cfee',roughness:.38,emissive:'#6f86dc',emissiveIntensity:.22});wood.userData.tinted=true   // the sky is behind it: it does not turn with the rest
  const frame=new T.Shape(OUT());for(const p of PANES())frame.holes.push(new T.Path(p));const g=new T.ExtrudeGeometry(frame,{depth:.14,bevelEnabled:false}).rotateX(Math.PI/2)
  for(const [x0,x1,z0,z1] of SKY){const n=Math.round((z1-z0)/(x1-x0)),l=(z1-z0)/n,cx=(x0+x1)/2,cz=(z0+z1)/2
    for(let k=0;k<n;k++){const m=new T.Mesh(g,wood);m.name='天窗的框';m.position.set(cx,HEIGHT+.085,z0+l*(k+.5));m.castShadow=m.receiveShadow=true;scene.add(m)}
    // above and below each frame a piece of ceiling, cut along its curve and lit like the strip of ceiling next to the hole
    for(let k=0;k<n;k++)for(const side of [-1,1]){const y0=l*(k+.5)-(z1-z0)/2,a=(x1-x0)/2+.004,h=l/2+.004,edge=(n>1?k===0:side<0)?z0-.03:z1+.03,at=kept(p,cx,edge),near=at&&scene.getObjectByName(at[2]);if(!near)continue
      const o=OUT(),L=o.length,first=o.findIndex((q,i)=>q.y*side>0&&o[(i+L-1)%L].y*side<=0),run=[];for(let i=0;i<L;i++){const q=o[(first+i)%L];if(q.y*side<=0)break;run.push(q)}
      const cross=(p,q)=>new T.Vector2(p.x+(q.x-p.x)*p.y/(p.y-q.y),0);run.unshift(cross(o[(first+L-1)%L],run[0]));run.push(cross(o[(first+run.length-1)%L],run.at(-1)));if(run[0].x>run.at(-1).x)run.reverse()
      const f=new T.Shape([new T.Vector2(-a,0),...run,new T.Vector2(a,0),new T.Vector2(a,side*h),new T.Vector2(-a,side*h)]),g2=new T.ShapeGeometry(f).rotateX(Math.PI/2),P=g2.attributes.position,A=[]
      for(let i=0;i<P.count;i++){const w=kept(p,Math.min(x1,Math.max(x0,cx+P.getX(i))),edge)||at;A.push(w[0],w[1])}g2.setAttribute('uv',new T.Float32BufferAttribute(A,2));g2.translate(cx,HEIGHT-.0012,cz+y0)
      const m=new T.Mesh(g2,near.material);m.name='天窗旁的天花板';m.castShadow=m.receiveShadow=true;m.userData.loose=true;scene.add(m)}}
}
