import * as T from 'three'
import {merged} from './interior.js'
import {rod,rounded} from './railcar.js'
// An old door key, about 74 mm of brass: a bow to hold it by, a collar, the shank, and a bit with two cuts in it.
// It lies along x, the bow at the origin, and the bit points down (-y).
export function keyGeometry(){
  const bow=new T.Shape();bow.absellipse(0,0,.0125,.0150,0,Math.PI*2);const eye=new T.Path();eye.absellipse(0,0,.0076,.0098,0,Math.PI*2);bow.holes.push(eye)
  const flat=(s,d,b=.0006)=>new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:28}).translate(0,0,-d/2+b)
  const bit=new T.Shape();for(const [i,[x,y]] of [[.0490,0],[.0490,-.0128],[.0528,-.0128],[.0528,-.0082],[.0556,-.0082],[.0556,-.0128],[.0598,-.0128],[.0598,-.0096],[.0626,-.0096],[.0626,0]].entries())i?bit.lineTo(x,y):bit.moveTo(x,y);bit.closePath()
  const ring=(x,r,w)=>new T.CylinderGeometry(r,r,w,26).rotateZ(Math.PI/2).translate(x,0,0)
  return merged([flat(bow,.0040,.0011),ring(.0142,.0050,.0030),ring(.0172,.0040,.0022),ring(.0202,.0047,.0020),rod(.0029,[.0115,0,0],[.0655,0,0],20),new T.SphereGeometry(.0029,16,10).translate(.0655,0,0),flat(bit,.0026,.0003)])
}
// The plate on the door with the hole in it, facing +z
export function escutcheon(){
  const s=rounded(0,-.0285,.029,.057,.0135),hole=new T.Path();hole.absarc(0,.0045,.0050,-.95,Math.PI+.95);hole.lineTo(-.0032,-.0130);hole.lineTo(.0032,-.0130);hole.closePath();s.holes.push(hole)
  const plate=new T.ExtrudeGeometry(s,{depth:.0016,bevelEnabled:true,bevelSize:.0009,bevelThickness:.0009,bevelSegments:2,curveSegments:20})
  const screw=y=>new T.SphereGeometry(.0026,14,6,0,Math.PI*2,0,Math.PI/2).scale(1,.5,1).rotateX(Math.PI/2).translate(0,y,.0024)
  return {plate:merged([plate,screw(.0215),screw(-.0215)]),dark:new T.PlaneGeometry(.0125,.0250).translate(0,-.0035,.0003)}
}
// From where it lay into the hand, along with whoever carries it, into the lock, and round.
// key: the object to carry (its bow at the origin, bit towards +x); hole: where the keyhole is, in the world
export function carried(key,hole,{scene,say=()=>{},size=1,long=.0655,release=()=>{}}={}){
  const me={mode:'lying',t:0,open:false},from={p:new T.Vector3(),q:new T.Quaternion(),s:new T.Vector3()},p=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),m=new T.Vector3(),turn=new T.Quaternion()
  const start=()=>{key.updateWorldMatrix(true,false);key.matrixWorld.decompose(from.p,from.q,from.s);if(key.parent!==scene)scene.add(key);key.position.copy(from.p);key.quaternion.copy(from.q);key.scale.copy(from.s);me.t=0}
  // pointing into the door (-z), the bit hanging
  const IN=new T.Quaternion().setFromEuler(new T.Euler(0,Math.PI/2,0)),ease=(a,b,t)=>T.MathUtils.smootherstep(t,a,b)
  return Object.assign(me,{
    take(){if(me.mode!=='lying')return;start();me.mode='hand';say('take')},
    // at the door with it
    use(){if(me.mode!=='hand'||me.t<.35)return false;start();me.mode='lock';say('unlock');return true},
    skip(){me.mode='done';me.open=true;key.visible=false},
    tick(dt,cam){
      if(me.mode==='lying'||me.mode==='done')return
      me.t+=dt
      if(me.mode==='hand'){
        // low on the right, as far to the side as a narrow picture lets it
        const d=.34,wide=Math.tan(cam.fov*Math.PI/360)*cam.aspect*d;p.set(Math.min(.135,wide*.62),-Math.tan(cam.fov*Math.PI/360)*d*.70,-d).applyQuaternion(cam.quaternion).add(cam.position)
        q.setFromEuler(e.set(.25,.62,.55+.05*Math.sin(me.t*1.1))).premultiply(cam.quaternion)
        const k=ease(0,.62,me.t);key.position.lerpVectors(from.p,p,k);key.position.y+=.05*Math.sin(k*Math.PI);key.quaternion.slerpQuaternions(from.q,q,k);key.scale.setScalar(T.MathUtils.lerp(from.s.x,size,k));return
      }
      const go=ease(0,.42,me.t),push=ease(.40,.62,me.t),round=ease(.74,1.02,me.t)
      p.copy(hole).add(m.set(0,0,long+.052-.060*push));key.position.lerpVectors(from.p,p,go);turn.setFromAxisAngle(m.set(1,0,0),-1.57*round);key.quaternion.slerpQuaternions(from.q,IN,go).multiply(turn);key.scale.setScalar(size)
      if(me.t>1.12){me.mode='done';me.open=true;release()}
    }})
}
// Where a line straight ahead meets whatever is there: for putting plates on doors and boards on walls
const RAY=new T.Raycaster()
export function against(what,x,y,z,dir=[0,0,-1],far=3){RAY.set(new T.Vector3(x,y,z),new T.Vector3(...dir));RAY.far=far;for(const o of [what].flat())o.updateMatrixWorld(true);return RAY.intersectObjects([what].flat(),true)[0]?.point??null}
// A narrow ribbon hanging from a over an edge: a strip that bends, and stirs when there is a draught
export function ribbon(points,w=.0085,n=44){const g=new T.PlaneGeometry(1,1,2,n);lay(g,points,w,n);return g}
const at=new T.Vector3(),tan=new T.Vector3(),side=new T.Vector3()
// across: which way its breadth lies, where that is not simply to and fro
export function lay(g,points,w=.0085,n=44,twist=.5,across=null){
  const c=new T.CatmullRomCurve3(points.map(q=>q.isVector3?q:new T.Vector3(...q)),false,'centripetal'),P=g.attributes.position
  for(let i=0;i<=n;i++){const t=i/n;c.getPoint(t,at);c.getTangent(t,tan);(across?side.copy(across).addScaledVector(tan,-tan.dot(across)):side.set(0,0,1).addScaledVector(tan,-tan.z)).normalize().applyAxisAngle(tan,twist*Math.sin(t*5.3)*t)
    for(let j=0;j<3;j++){const k=(j-1)*w/2;P.setXYZ(i*3+j,at.x+side.x*k,at.y+side.y*k,at.z+side.z*k)}}
  P.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox()
}
// A bow tied round the lever of a door (handles.js): two loops, two ends of unlike length, the turns and the knot. x runs
// along the lever, z out of the door.
export function bow(w=.0155){
  const V=(...q)=>new T.Vector3(...q),one=(pts,across,twist=0,width=w,n=40)=>{const g=ribbon(pts,width,n);lay(g,pts,width,n,twist,across);return g},along=V(1,0,0)
  const loop=(s,drop,size)=>one([[0,.001,.015],[s*.020*size,.013,.022],[s*.046*size,.014-drop,.026],[s*.064*size,-.004-drop*1.6,.021],[s*.052*size,-.019-drop*1.5,.014],[s*.024*size,-.012-drop*.6,.012],[0,-.002,.013]],V(-s*.12,.90,.42).normalize())
  const end=(s,long)=>one([[0,-.002,.015],[s*.007,-.018,.020],[s*.014,-.055,.016],[s*.011,-long*.62,.011],[s*.019,-long,.014]],along,s*.8)
  const round=x=>one([[x,.011,0],[x,.007,.010],[x,-.004,.012],[x,-.012,.002],[x,-.007,-.010],[x,.006,-.010],[x,.011,0]],along,0,.012,24)
  return merged([loop(-1,.004,.92),loop(1,.009,1.05),end(-1,.150),end(1,.205),round(.002),round(-.003),one([[.001,.012,.011],[.001,.009,.0225],[0,0,.0255],[-.001,-.009,.0225],[-.001,-.012,.011]],along,0,.0125,16)])
}
