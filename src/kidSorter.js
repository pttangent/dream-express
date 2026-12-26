import * as T from 'three'
import {merged} from './interior.js'
import {rounded} from './railcar.js'
import {against} from './doorkey.js'
// On the wall by the way out: a padded board with three holes in it, a red, a yellow and a blue one. Before one goes
// home the balls are put away. A ball of a colour that is still wanted finds its own way when it is touched near by;
// and if somebody else is about, they put one in as well.
export const WANTS=['red','yellow','blue']
const TONE={red:0xc4202b,yellow:0xe8a021,blue:0x2450a6}
export function sorter(scene,p,pit,{say=()=>{},after,busy=()=>false}={}){
  const solver=pit.solver,X=-1.205,Y=.985,W=.40,H=.80,R=.098,walls=scene.children.filter(o=>o.userData.barrier)
  // the wall is quilted: the board stands on its highest places
  const back=Math.max(...[[0,0],[-.17,.3],[.17,.3],[-.17,-.3],[.17,-.3],[0,.36],[0,-.36]].map(([x,y])=>against(walls,X+x,Y+y,p.front+1)?.z??p.front))+.002
  const at=[[-.055,.245],[.055,0],[-.055,-.245]].map(([x,y])=>new T.Vector3(X+x,Y+y,back+.030)),root=new T.Group();root.name='sorter';scene.add(root)
  const s=rounded(0,-H/2,W,H,.11);for(const q of at){const h=new T.Path();h.absarc(q.x-X,q.y-Y,R,0,Math.PI*2,true);s.holes.push(h)}
  const body=new T.ExtrudeGeometry(s,{depth:.030,bevelEnabled:true,bevelSize:.014,bevelThickness:.014,bevelSegments:5,curveSegments:40}).translate(X,Y,back+.012)
  const add=(g,color,rough,name)=>{const o=new T.Mesh(g,new T.MeshStandardMaterial({name,color,roughness:rough}));o.name=name;o.castShadow=o.receiveShadow=true;root.add(o);return o}
  add(body,0xe9a24a,.42,'sorter board')
  // welting round the edge, and screws under caps
  {const pts=rounded(0,-H/2,W,H,.11).getPoints(20).map(q=>new T.Vector3(q.x*1.075,q.y*1.036,0));pts.pop();add(new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),140,.0052,8,true).translate(X,Y,back+.026),0xf3d9b2,.5,'sorter welt')}
  add(merged([[-1,1],[1,1],[-1,-1],[1,-1]].map(([a,b])=>new T.SphereGeometry(.011,18,8,0,Math.PI*2,0,Math.PI/2).scale(1,.45,1).rotateX(Math.PI/2).translate(X+a*.150,Y+b*.352,back+.056))),0xd8ded8,.35,'sorter caps')
  const cups=at.map((q,i)=>{const c=TONE[WANTS[i]]
    // a dish behind the hole, and a soft lip of the colour that belongs in it
    const dish=new T.LatheGeometry([[0,-.024],[.050,-.022],[.082,-.010],[.0985,.018]].map(v=>new T.Vector2(...v)),44).rotateX(Math.PI/2).translate(q.x,q.y,q.z)
    const o=add(dish,new T.Color(c).multiplyScalar(.55),.55,'sorter dish '+WANTS[i]);o.material.side=T.DoubleSide
    return add(new T.TorusGeometry(R+.002,.0125,16,64).translate(q.x,q.y,back+.054),c,.34,'sorter lip '+WANTS[i])})
  const me={in:[-1,-1,-1],coming:[0,0,0],open:false,helped:false,mine:0},flying=[]
  const wants=i=>WANTS.findIndex((c,k)=>c===pit.hue[i]&&me.in[k]<0&&!me.coming[k]),count=()=>me.in.filter(i=>i>=0).length
  const depth=i=>back+.046
  function send(i,k,from){me.coming[k]=1;flying.push({i,k,t:0,a:from||[solver.x[i],solver.y[i],solver.z[i]]})}
  // somebody else has one too
  function help(){
    if(me.helped||me.open||busy())return
    const k=me.in.findIndex((v,j)=>v<0&&!me.coming[j]);if(k<0)return
    const i=pit.fetch(WANTS[k]);if(i<0)return
    me.helped=true;const [x,z]=[.62,-12.35];say('peek',1,x,.9,z);solver.burst(x,z,.3,1.6);send(i,k,[x,.62,z])
  }
  return Object.assign(me,{root,cups,at,wants,count,
    holds:i=>me.in.includes(i)||flying.some(f=>f.i===i),
    near:cam=>Math.hypot(cam.x-X,cam.z-back)<4.3,
    put(i){const k=wants(i);if(k<0)return false;me.mine++;send(i,k);say('ball',.7);if(me.mine===1)after(2.6,help);return true},
    skip(){WANTS.forEach((c,k)=>{let i=pit.fetch(c);if(i<0)i=pit.fetch();if(i>=0){me.in[k]=i;solver.carry(i,at[k].x,at[k].y,depth(i))}});me.open=true},
    // one of those that are wanted, lying about in front of it, gives a little jump
    hint(cam){let best=-1,d=9;for(let i=0;i<solver.count;i++){if(solver.y[i]<.30||wants(i)<0)continue;const l=Math.hypot(solver.x[i]-(X+cam.x)/2,solver.z[i]-(back+cam.z)/2);if(l<d){d=l;best=i}}if(best>=0)solver.launch(best,[solver.x[best],solver.y[best]+.02,solver.z[best]],[0,1.9,0])},
    tick(dt){
      for(let n=flying.length;n--;){
        const f=flying[n];f.t+=dt/.72;const u=Math.min(1,f.t),e=u*u*(3-2*u),q=at[f.k],z=depth(f.i)
        // up and over, and in from the front
        const x=T.MathUtils.lerp(f.a[0],q.x,e),y=T.MathUtils.lerp(f.a[1],q.y,e)+.36*Math.sin(u*Math.PI)*(1-.5*u),w=T.MathUtils.lerp(f.a[2],z,e)+.16*Math.sin(u*Math.PI)
        solver.carry(f.i,x,y,w);if(u<1)continue
        flying.splice(n,1);me.in[f.k]=f.i;me.coming[f.k]=0;me.sound?.('fit');if(count()===3)after(.35,()=>me.open=true)
      }
    }})
}
