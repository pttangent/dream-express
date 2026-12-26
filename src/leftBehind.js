import * as T from 'three'
// What was found on the train, and where it belongs: the carriage, and a place in it. x, z, how high to begin looking for
// something to lie on, and how it is turned. What has been brought back is remembered in this browser and nowhere else.
const KEY='dreamReturned'
export const returned=()=>{try{return new Set(JSON.parse(localStorage[KEY]||'[]'))}catch{return new Set()}}
export const bringBack=n=>{const s=returned();s.add(n);try{localStorage[KEY]=JSON.stringify([...s])}catch{}}
const paint=(color,roughness=.6,more={})=>new T.MeshStandardMaterial({color,roughness,...more})
const put=(g,geometry,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geometry,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;g.add(o);return o}
const box=(w,h,d)=>new T.BoxGeometry(w,h,d),flat=(pts,h)=>new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2)
export const THINGS=[
  {room:0,at:[-.80,3.40,.75,.5],make(g){const w=paint(0xe9e2d2,.8);put(g,box(.034,.007,.215),w,0,.004,0);put(g,box(.0345,.0074,.05),paint(0xb4473a,.8),0,.004,.03)}},
  {room:1,at:[1.5,-16.52,.8,.7],make(g){const c=paint(0xb9a27a,.95),mud=paint(0x4a3524,1);put(g,box(.10,.022,.12),c,0,.012,0);put(g,box(.095,.026,.07),paint(0x6f8a5a,.9),0,.014,.095);for(let i=0;i<4;i++)put(g,new T.CapsuleGeometry(.011,.055,4,8),i%2?c:mud,-.036+i*.024,.013,-.09+Math.abs(i-1.5)*.008,Math.PI/2);put(g,new T.CapsuleGeometry(.012,.04,4,8),c,.064,.013,-.01,Math.PI/2,0,-.8);put(g,box(.05,.024,.04),mud,-.01,.013,-.03)}},
  {room:3,at:[-1.88,-25.02,1.4,.4],make(g){const r=paint(0xd98f8a,.45),l=paint(0x9fc4c8,.15,{transparent:true,opacity:.55});for(const s of [-1,1]){put(g,new T.TorusGeometry(.029,.008,8,24),r,s*.036,.034,0);put(g,new T.CylinderGeometry(.027,.027,.004,24),l,s*.036,.034,0,Math.PI/2)}put(g,box(.016,.008,.008),r,0,.036,0);put(g,new T.TorusGeometry(.062,.004,6,28,Math.PI),paint(0xe8dccb,.7),0,.034,.0,Math.PI/2,0,0)}},
  {room:2,at:[.17,-20.74,.4,.8],make(g){const q=new T.PlaneGeometry(.045,.06,6,8).rotateX(-Math.PI/2),p=q.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),k=Math.sqrt(Math.max(0,1-(z/.031)**2));p.setX(i,x*k*(1-.35*(z/.03)));p.setY(i,.003+x*x*3.2)}q.computeVertexNormals();put(g,q,paint(0xb98d86,.85,{side:T.DoubleSide}))}},
  {room:4,ball:true,make(g){put(g,new T.SphereGeometry(.036,32,24),paint(0xc23a30,.38),0,.036,0);const dent=paint(0x6d1c17,.6);for(const s of [-1,1])put(g,box(.009,.0025,.004),dent,s*.0062,.066,.0185,.55,0,0)}},
  {room:5,at:[.98,-7.9,.4,.7],make(g){const c=paint(0xa87f51,.95);put(g,flat([[-.17,-.05],[.13,-.075],[.18,.01],[.05,.055],[-.02,.05],[-.16,.075]],.005),c);put(g,box(.10,.0058,.035),paint(0xb9bcc0,.35,{metalness:.7}),-.08,.003,0,0,.12)}},
  {room:6,at:[.30,.80,1.0,.3],make(g){put(g,flat([[-.045,-.03],[.04,-.034],[.05,.028],[.012,.036],[-.05,.03]],.0008),paint(0xefe9de,.9));const e=paint(0x8f8a8c,1);for(let i=0;i<9;i++)put(g,new T.CapsuleGeometry(.0012,.006,3,5),e,Math.sin(i*2.4)*.03,.002,Math.cos(i*3.7)*.02,Math.PI/2,0,i)}},
  {room:7,at:[2.32,2.5,1.0,.3],make(g){put(g,box(.09,.0034,.094),paint(0xcfc39a,.5),0,.002,0);put(g,box(.05,.0038,.026),paint(0xa7aaad,.3,{metalness:.8}),0,.002,-.033);put(g,box(.07,.0037,.045),paint(0xe9e3d0,.9),0,.002,.021)}},
  {room:9,at:[-2.46,1.75,1.4,0],make(g){put(g,new T.CylinderGeometry(.036,.036,.007,36),paint(0xd7a93c,.35,{metalness:.5}),0,.004,0);put(g,new T.CylinderGeometry(.031,.031,.0076,36),paint(0xdfe7ea,.05,{metalness:1}),0,.004,0)}},
  {room:8,at:[.05,1.42,.9,.35],make(g){const b=paint(0x26262a,.5);put(g,box(.05,.018,.165),b,0,.01,0);for(let i=0;i<12;i++)put(g,box(.009,.004,.007),paint(i?0x8d8d8a:0xa33a30,.6),(i%3-1)*.014,.021,-.06+(i/3|0)*.018);put(g,box(.036,.019,.05),paint(0x0c0c0d,.9),0,.0093,.05)}},
  {room:10,at:[-1.3,-17.6,.5,.5],make(g){const c=paint(0x9a917f,.9),i=paint(0x6b6558,.95);put(g,box(.13,.004,.10),i,0,.002,0);for(const s of [-1,1]){put(g,box(.004,.06,.10),c,s*.063,.03,0);put(g,box(.13,.06,.004),c,0,.03,s*.048)}}}
]
export const model=q=>{const g=new T.Group();g.name='left behind '+q.room;q.make(g);return g}
// In its carriage again, lying on whatever is there
export function belongs(scene,id){
  const q=THINGS.find(q=>q.room===id&&q.at&&(q.at[0]||q.at[1]));if(!q||!returned().has(id))return null
  const [x,z,from,turn]=q.at,g=model(q),ray=new T.Raycaster(new T.Vector3(x,from,z),new T.Vector3(0,-1,0),0,from+2);scene.updateMatrixWorld(true)
  const hit=ray.intersectObject(scene,true).find(h=>h.object.visible&&h.object.isMesh&&!h.object.isInstancedMesh&&h.face&&[h.object.material].flat()[0].visible!==false)
  g.position.set(x,hit?hit.point.y+.002:0,z);g.rotation.y=turn;scene.add(g);return g
}
