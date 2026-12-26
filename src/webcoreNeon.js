import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {FRONT,WIDTH} from './webcorePlan.js'

// Two signs of bent glass tube. One says it is open, the other where the way out is.
// Strokes on a grid of 1 by 1.4, drawn the way a tube has to run: in one go, with round bends.
const G={O:[[[.5,1.4],[.15,1.3],[0,1],[0,.4],[.15,.1],[.5,0],[.85,.1],[1,.4],[1,1],[.85,1.3],[.5,1.4]]],P:[[[.05,0],[.05,1.4],[.6,1.4],[.92,1.25],[.92,.85],[.6,.7],[.12,.7]]],E:[[[.9,1.4],[.08,1.4],[.05,1.36],[.05,.04],[.08,0],[.9,0]],[[.12,.72],[.72,.72]]],N:[[[.05,0],[.05,1.36],[.09,1.36],[.91,.04],[.95,.04],[.95,1.4]]],X:[[[.03,0],[.97,1.4]],[[.03,1.4],[.44,.79]],[[.56,.61],[.97,0]]],I:[[[.3,0],[.3,1.4]]],T:[[[0,1.4],[1,1.4]],[[.5,1.34],[.5,0]]]},ADV={I:.6}
function word(w,k,r){const out=[],ends=[];let x=0;for(const c of w){for(const s of G[c]){const pts=s.map(([a,b])=>new T.Vector3((x+a)*k,b*k,0)),path=new T.CurvePath();for(let i=1;i<pts.length;i++)path.add(new T.LineCurve3(pts[i-1],pts[i]));
      const smooth=pts.length>2?new T.CatmullRomCurve3(pts.flatMap((p,i)=>i&&i<pts.length-1&&c!=='O'&&c!=='P'?[p.clone().lerp(pts[i-1],Math.min(.4,.08*k/p.distanceTo(pts[i-1]))),p.clone().lerp(pts[i+1],Math.min(.4,.08*k/p.distanceTo(pts[i+1])))]:[p]),false,'centripetal'):new T.LineCurve3(pts[0],pts[1]);out.push(new T.TubeGeometry(smooth,Math.max(4,pts.length*8),r,10));ends.push(pts[0],pts.at(-1))}x+=(ADV[c]??1)+.32}
  const half=(x-.32)*k/2;for(const g of out)g.translate(-half,-.7*k,0);return {g:out,ends:ends.map(e=>e.clone().add(new T.Vector3(-half,-.7*k,0))),w:half*2}}
export function neon(scene,still){
  const signs=[['OPEN',.165,[WIDTH/2-.10,3.30,.62],-Math.PI/2,[1.1,2.1,3.6],1],['EXIT',.150,[0,2.86,FRONT+.13],0,[3.6,.62,.42],2]].map(([w,k,at,yaw,c,seed])=>{
    const {g,ends,w:wide}=word(w,k,.0075),s=new T.Group(),glass=new T.Mesh(mergeGeometries(g.map(q=>q.index?q.toNonIndexed():q)),new T.MeshBasicMaterial({color:new T.Color(...c)}));glass.name='霓虹 '+w
    const grey=[];const board=new T.BoxGeometry(wide+.12,k*1.4+.10,.012).translate(0,0,-.055);for(const e of ends){grey.push(new T.CylinderGeometry(.0085,.0085,.040,10).rotateX(Math.PI/2).translate(e.x,e.y,-.022))}
    const back=new T.Mesh(board,new T.MeshPhysicalMaterial({color:'#0a1030',transparent:true,opacity:.42,roughness:.08})),caps=new T.Mesh(mergeGeometries(grey),new T.MeshStandardMaterial({color:'#15171f',roughness:.5}));back.name=caps.name='霓虹底板';for(const m of [glass,back,caps])m.userData.loose=m===back;s.add(glass,back,caps);s.position.set(...at);s.rotation.y=yaw;scene.add(s);return {m:glass.material,c:new T.Color(...c),seed}})
  let beat=-1;return time=>{if(still)return;const b=Math.floor(time*10);if(b===beat)return;beat=b;for(const s of signs){const h=n=>{const v=Math.sin(n*127.1+s.seed*311.7)*43758.5;return v-Math.floor(v)},slot=Math.floor(time/5);const weak=h(slot)<.35&&(time%5)<.7&&h(b)<.4;s.m.color.copy(s.c).multiplyScalar(weak?.45:1)}} // an old transformer: now and then it dips, never faster than the eye may bear
}
