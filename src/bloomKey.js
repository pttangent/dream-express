import * as T from 'three'
import {worn} from './bloomThings.js'
import {TABLE} from './bloomThings.js'
import {keyGeometry,escutcheon,carried,ribbon,lay,against} from './doorkey.js'
// The key to the far door. It lies on her table, under the sheet she wrote on, on a red ribbon as long as an arm
// so that it is not lost in the grass: the ribbon hangs over the edge and stirs a little. Whoever wants to go on
// comes past what she wrote down.
export function doorKey(scene,doors,room,{say=()=>{}}={}){
  const [tx,tz]=TABLE,top=.700,brass=worn('door key',0xa67c36,.30,.92,{pic:'cast',size:.03,tone:.9,gloss:.5}),red=worn('ribbon',0xa2202a,.58,0,{pic:'wood',size:.02,tone:.35,gloss:.3,side:T.DoubleSide})
  const mesh=(g,m,name)=>{const o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;return o}
  const key=new T.Group();key.name='door key';const metal=mesh(keyGeometry(),brass,'key');key.add(metal);key.position.set(tx-.139,top+.0245,tz+.118);key.rotation.set(-Math.PI/2,0,.20,'YXZ');key.rotation.y=.12;scene.add(key)
  // sheet and key do not lie in the same place
  room.note.position.y+=.0052
  const A=[[tx-.143,top+.0262,tz+.121],[tx-.166,top+.0215,tz+.128],[tx-.188,top+.0060,tz+.133],[tx-.215,top+.0014,tz+.137],[tx-.240,top+.0012,tz+.139],[tx-.262,top+.0010,tz+.140],[tx-.2735,top-.008,tz+.1405],[tx-.2760,top-.050,tz+.141],[tx-.2750,top-.150,tz+.143],[tx-.2765,top-.245,tz+.141]].map(q=>new T.Vector3(...q))
  const band=mesh(ribbon(A),red,'ribbon');band.frustumCulled=false;scene.add(band)
  const front=against(doors[1],.052,.93,-18.5)??new T.Vector3(.052,.93,-19.98),E=escutcheon(),plate=mesh(E.plate,brass,'keyhole'),dark=mesh(E.dark,new T.MeshBasicMaterial({color:0x050403}),'keyhole');dark.castShadow=dark.receiveShadow=false
  for(const o of [plate,dark]){o.position.copy(front);doors[1].worldToLocal(o.position);doors[1].add(o)}
  const reach=new T.Mesh(new T.BoxGeometry(.13,.34,.14).translate(tx-.262,top-.13,tz+.141),new T.MeshBasicMaterial()),reach2=new T.Mesh(new T.BoxGeometry(.075,.04,.06).translate(tx-.150,top+.02,tz+.121),reach.material);for(const o of [reach,reach2]){o.visible=false;scene.add(o)}
  const hand=carried(key,front.clone().add(new T.Vector3(0,.0045,.002)),{scene,say:n=>say(n),release(){doors[1].attach(key)}})
  const P=A.map(v=>v.clone()),down=new T.Vector3(),shift={k:0,on:false,x:room.note.position.x,z:room.note.position.z,y:room.note.rotation.y};let t=0,lag=new T.Vector3(),last=null
  return {key,band,hand,front,
    // what can be taken hold of
    hit(ray){if(hand.mode!=='lying')return null;const a=[reach,reach2].map(o=>{o.updateMatrixWorld();return ray.intersectObject(o,false)[0]}).filter(Boolean).sort((a,b)=>a.distance-b.distance)[0];return a&&a.distance<2.9?a:null},
    take(){shift.on=true;hand.take()},read(){shift.on=true},
    skip(){hand.skip();band.visible=false;shift.on=true;shift.k=1},
    tick(dt,cam){
      t+=dt
      // the sheet is moved aside when it is put back
      if(shift.on&&shift.k<1){shift.k=Math.min(1,shift.k+dt/.5);const k=T.MathUtils.smootherstep(shift.k,0,1);room.note.position.x=shift.x+.030*k;room.note.position.z=shift.z-.012*k;room.note.position.y=room.note.position.y;room.note.rotation.y=shift.y-.16*k}
      if(!band.visible||!dt)return
      hand.tick(dt,cam)
      if(hand.mode==='lying'){
        const w=.55+.45*Math.sin(t*.37),far=cam.position.distanceTo(A[5]);if(far>9)return
        for(let i=6;i<A.length;i++){const k=(i-6)/3;P[i].copy(A[i]);P[i].x-=k*k*w*(.010+.012*Math.sin(t*1.7)+.006*Math.sin(t*4.1));P[i].z+=k*k*w*(.016*Math.sin(t*1.25+.6)+.006*Math.sin(t*3.3))}
        lay(band.geometry,P);return
      }
      // afterwards it hangs from the bow, and follows a little late
      key.updateMatrixWorld(true);last??=key.position.clone();lag.addScaledVector(down.subVectors(key.position,last),-.55).multiplyScalar(Math.exp(-5*dt)).clampLength(0,.05);last.copy(key.position)
      const k=hand.mode==='hand'?T.MathUtils.smootherstep(hand.t,0,.7):1
      for(let i=0;i<A.length;i++){const s=i/(A.length-1);down.set(-.0125+.006*Math.sin(s*3.1),0,0).applyQuaternion(key.quaternion).add(key.position);down.y-=s*.155;down.x+=lag.x*s*s+.006*Math.sin(s*5+t*1.6)*s;down.z+=lag.z*s*s+(hand.mode==='hand'?0:.012*s)+.004*Math.sin(s*4.2+t*1.1)*s;P[i].lerpVectors(A[i],down,k)}
      lay(band.geometry,P,.0085,44,.9)
    }}
}
