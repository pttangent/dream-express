import * as T from 'three'
import {worn} from './bloomThings.js'
import {TABLE,RIBBON} from './bloomThings.js'
import {keyGeometry,escutcheon,carried,ribbon,lay,against,bow} from './doorkey.js'
// The key to the far door. It lies on her table before that door, on the sheet she wrote on, on a red ribbon as long as
// an arm so that it is not lost in the grass: the ribbon hangs over the edge, on the side one comes from, and stirs a
// little. Whoever wants to go on comes past what she wrote down.
export function doorKey(scene,doors,room,{say=()=>{}}={}){
  const WIDE=.0155,[tx,tz]=TABLE,top=.700,brass=worn('door key',0xa67c36,.30,.92,{pic:'cast',size:.03,tone:.9,gloss:.5}),red=worn('ribbon',0xb0202b,.55,0,{pic:'wood',size:.02,tone:.35,gloss:.3,side:T.DoubleSide})
  const mesh=(g,m,name)=>{const o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;return o}
  const key=new T.Group();key.name='door key';const metal=mesh(keyGeometry(),brass,'key');key.add(metal);key.position.set(tx-.139,top+.0245,tz+.118);key.rotation.set(-Math.PI/2,0,.20,'YXZ');key.rotation.y=.12;scene.add(key)
  // sheet and key do not lie in the same place
  room.note.position.y+=.0052
  // over the edge on the side where one walks by, clear of the chair
  const A=[[tx-.143,top+.0262,tz+.121],[tx-.166,top+.0215,tz+.128],[tx-.188,top+.0060,tz+.128],[tx-.212,top+.0014,tz+.112],[tx-.238,top+.0012,tz+.086],[tx-.266,top+.0010,tz+.060],[tx-.2965,top-.008,tz+.040],[tx-.3040,top-.055,tz+.036],[tx-.3020,top-.170,tz+.038],[tx-.3050,top-.300,tz+.035]].map(q=>new T.Vector3(...q))
  // flat on the table, and where it hangs its breadth is turned to the door and the way there
  const ACROSS=new T.Vector3(.67,0,-.74),band=mesh(ribbon(A,WIDE),red,'ribbon');lay(band.geometry,A,WIDE,44,.35,ACROSS);band.frustumCulled=false;scene.add(band)
  // the same ribbon again, tied to the handle of the door the key is for
  const tied=mesh(bow(),red,'ribbon');tied.position.set(.108,1.0735,-19.990);doors[1].worldToLocal(tied.position);doors[1].add(tied)
  // One of its ends is longer than anyone would need. It comes down to the floor and a little
  // of it lies there, turned towards her table. It has nothing to do with the other one.
  const B=[[.121,1.056,-19.970],[.137,.78,-19.957],[.126,.44,-19.950],[.138,.12,-19.934],...RIBBON].map(q=>new T.Vector3(...q)),TURN=new T.Vector3(1,0,-.45).normalize(),fall=[1,1,.95,.8,.6,.45,.3]
  const tail=mesh(ribbon(B,.0175,150),red,'ribbon');lay(tail.geometry,B,.0175,150,.22,TURN);tail.frustumCulled=false;scene.add(tail)
  const C=B.map(v=>v.clone()),knot=new T.Vector3(),tied0=tied.getWorldPosition(new T.Vector3())
  const front=against(doors[1],.052,.93,-18.5)??new T.Vector3(.052,.93,-19.98),E=escutcheon(),plate=mesh(E.plate,brass,'keyhole'),dark=mesh(E.dark,new T.MeshBasicMaterial({color:0x050403}),'keyhole');dark.castShadow=dark.receiveShadow=false
  for(const o of [plate,dark]){o.position.copy(front);doors[1].worldToLocal(o.position);doors[1].add(o)}
  const reach=new T.Mesh(new T.BoxGeometry(.15,.42,.17).translate(tx-.285,top-.15,tz+.055),new T.MeshBasicMaterial()),reach2=new T.Mesh(new T.BoxGeometry(.12,.05,.10).translate(tx-.155,top+.02,tz+.135),reach.material);for(const o of [reach,reach2]){o.visible=false;scene.add(o)}
  const hand=carried(key,front.clone().add(new T.Vector3(0,.0045,.002)),{scene,say:n=>say(n),release(){doors[1].attach(key)}})
  const P=A.map(v=>v.clone()),place=new T.Vector3(),facing=new T.Quaternion(),big=new T.Vector3(),down=new T.Vector3(),shift={k:0,on:false,x:room.note.position.x,z:room.note.position.z,y:room.note.rotation.y};let t=0,gust=0,lag=new T.Vector3(),last=null
  return {key,band,hand,front,
    // what can be taken hold of
    hit(ray){if(hand.mode!=='lying')return null;const a=[reach,reach2].map(o=>{o.updateMatrixWorld();return ray.intersectObject(o,false)[0]}).filter(Boolean).sort((a,b)=>a.distance-b.distance)[0];return a&&a.distance<2.9?a:null},
    take(){shift.on=true;hand.take()},read(){shift.on=true},
    // a door that is shaken lets a breath of air through, and the table is near
    stir(){gust=1.5},
    skip(){hand.skip();band.visible=false;shift.on=true;shift.k=1},
    tick(dt,cam){
      t+=dt
      // the end that hangs stirs, and goes with the leaf it is tied to; what lies on the floor stays there
      if(dt&&cam.position.distanceTo(B[0])<9){tied.getWorldPosition(knot).sub(tied0);for(let i=0;i<fall.length;i++){const k=i<5?Math.sin(Math.min(1,i/3)*1.57)*(i===4?.3:1):0;C[i].copy(B[i]).addScaledVector(knot,fall[i]);C[i].x+=k*(.007*Math.sin(t*1.1+i*.7)+.006*gust*Math.sin(t*4.3));C[i].z+=k*(.005+.005*Math.sin(t*.9+i))}lay(tail.geometry,C,.0175,150,.22,TURN)}
      // the sheet is moved aside when it is put back
      if(shift.on&&shift.k<1){shift.k=Math.min(1,shift.k+dt/.5);const k=T.MathUtils.smootherstep(shift.k,0,1);room.note.position.x=shift.x+.030*k;room.note.position.z=shift.z-.012*k;room.note.position.y=room.note.position.y;room.note.rotation.y=shift.y-.16*k}
      if(!band.visible||!dt)return
      hand.tick(dt,cam)
      if(hand.mode==='lying'){
        gust*=Math.exp(-dt*.75);const w=.55+.45*Math.sin(t*.37)+gust,far=cam.position.distanceTo(A[5]);if(far>9)return
        for(let i=6;i<A.length;i++){const k=(i-6)/3;P[i].copy(A[i]);P[i].x-=k*k*w*(.014+.016*Math.sin(t*1.7)+.006*Math.sin(t*4.1));P[i].z+=k*k*w*(.022*Math.sin(t*1.25+.6)+.007*Math.sin(t*3.3))}
        lay(band.geometry,P,WIDE,44,.35,ACROSS);return
      }
      // afterwards it hangs from the bow, and follows a little late: in the hand, in the lock, and with the leaf that slides away
      key.updateWorldMatrix(true,false);key.matrixWorld.decompose(place,facing,big);last??=place.clone();lag.addScaledVector(down.subVectors(place,last),-.55).multiplyScalar(Math.exp(-5*dt)).clampLength(0,.05);last.copy(place)
      const k=hand.mode==='hand'?T.MathUtils.smootherstep(hand.t,0,.7):1
      for(let i=0;i<A.length;i++){const s=i/(A.length-1);down.set(-.0125+.006*Math.sin(s*3.1),0,0).applyQuaternion(facing).add(place);down.y-=s*.155;down.x+=lag.x*s*s+.006*Math.sin(s*5+t*1.6)*s;down.z+=lag.z*s*s+(hand.mode==='hand'?0:.012*s)+.004*Math.sin(s*4.2+t*1.1)*s;P[i].lerpVectors(A[i],down,k)}
      lay(band.geometry,P,WIDE,44,.6,ACROSS)
    }}
}
