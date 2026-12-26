import * as T from 'three'
// Things to furnish a room with. Each stands on y=0 and faces +z; size is how much room it takes: wide, high, deep.
// flat: one walks over it. seat: how high one sits on it. dress=false gives the bare shape, as it is before anybody has painted it
const box=(w,h,d,x=0,y=0,z=0)=>new T.BoxGeometry(w,h,d).translate(x,y,z),tube=(r,h,x=0,y=0,z=0,r2=r)=>new T.CylinderGeometry(r2,r,h,24).translate(x,y,z)
const legs=(w,d,h,t)=>[-1,1].flatMap(a=>[-1,1].map(b=>box(t,h,t,a*(w-t)/2,h/2,b*(d-t)/2)))
export const FURNITURE={
  chair:{name:'木椅',size:[.42,.92,.42],seat:.47,make:put=>{const c=0x7a5636;legs(.42,.42,.45,.036).forEach(g=>put(g,c));put(box(.42,.035,.42,0,.455),c);for(const x of [-.192,.192])put(box(.036,.46,.036,x,.70,-.192),c);for(const y of [.62,.76,.89])put(box(.37,.055,.018,0,y,-.192),c)}},
  table:{name:'矮桌',size:[.95,.44,.62],make:put=>{const c=0x8a6440;put(box(.95,.03,.62,0,.425),c);legs(.89,.56,.41,.05).forEach(g=>put(g,c));put(box(.80,.05,.02,0,.38,.25),c);put(box(.80,.05,.02,0,.38,-.25),c)}},
  shelf:{name:'矮櫃',size:[.80,.72,.32],make:put=>{const c=0x9b8a68;for(const x of [-.39,.39])put(box(.02,.72,.32,x,.36),c);for(const y of [.05,.37,.71])put(box(.78,.02,.31,0,y),c);put(box(.78,.68,.01,0,.38,-.15),0x857657);for(const [x,h,k] of [[-.32,.25,0xa34a3b],[-.28,.22,0x44617a],[-.235,.24,0xc7b27a],[-.19,.20,0x55704f]])put(box(.034,h,.17,x,.06+h/2,-.03),k)}},
  lamp:{name:'檯燈',size:[.24,.46,.24],light:.36,make:put=>{put(tube(.075,.02,0,.01),0x5b4a36);put(tube(.011,.28,0,.16),0xb89a5e,.35,.7);put(new T.CylinderGeometry(.065,.12,.16,28,1,true).translate(0,.37,0),0xe9d9b4,.9,0,.55)}},
  plant:{name:'盆栽',size:[.34,.62,.34],make:put=>{put(tube(.075,.15,0,.075,0,.10),0xa9603d,.9);put(tube(.09,.01,0,.145),0x35291f,1);for(let i=0;i<11;i++){const g=new T.PlaneGeometry(.055,.34,1,6).translate(0,.17,0),p=g.attributes.position;for(let k=0;k<p.count;k++){const y=p.getY(k)/.34;p.setX(k,p.getX(k)*Math.sin(Math.PI*(.12+.85*y))*1.2);p.setZ(k,.32*y*y*(.4+.05*i%.4))}g.rotateY(i*2.4).translate(0,.14,0);g.computeVertexNormals();put(g,i%3?0x4d6b3c:0x5f7f46,.7)}}},
  rug:{name:'地毯',size:[1.5,.012,1.0],flat:true,make:put=>{put(box(1.5,.010,1.0,0,.005),0x8b4a3d,.98);put(box(1.36,.0115,.86,0,.00575),0xc9b48c,.98);put(box(1.24,.012,.74,0,.006),0x7d4237,.98)}},
  radio:{name:'收音機',size:[.32,.20,.12],make:put=>{put(box(.32,.18,.11,0,.09),0x6a4a30,.45);put(box(.17,.13,.004,-.06,.09,.056),0xbfae86,.95);put(tube(.024,.012).rotateX(Math.PI/2).translate(.095,.12,.06),0xd9cfb4);put(tube(.024,.012).rotateX(Math.PI/2).translate(.095,.055,.06),0xd9cfb4)}},
  box:{name:'紙箱',size:[.42,.30,.32],make:put=>{put(box(.42,.30,.32,0,.15),0xa98459,.95);put(box(.424,.004,.05,0,.30),0xc9b48c,.6)}},
  bed:{name:'小床',size:[.86,.62,1.84],make:put=>{const c=0x7a5636;put(box(.86,.62,.04,0,.31,-.90),c);put(box(.86,.42,.04,0,.21,.90),c);put(box(.82,.10,1.76,0,.25),c);put(box(.80,.13,1.74,0,.365),0xe5dfd0,.95);put(box(.82,.05,1.15,0,.44,.29),0x6f8596,.98);put(box(.50,.09,.30,0,.475,-.70),0xefeae0,.95)}},
  duck:{name:'小鴨',size:[.17,.16,.22],make:put=>{const b=new T.SphereGeometry(.10,24,16).scale(.82,.60,1.08).translate(0,.062,-.01),h=new T.SphereGeometry(.052,20,14).translate(0,.135,.055);put(b,0xf2c21c,.45);put(h,0xf2c21c,.45);put(new T.SphereGeometry(.024,14,10).scale(1,.42,1.15).translate(0,.127,.106),0xe2682b,.5);for(const x of [-1,1])put(new T.SphereGeometry(.0065,10,8).translate(x*.026,.150,.098),0x15130f,.3)}}
}
export function piece(kind,{dress=true,color=0xf1f0ec}={}){
  const g=new T.Group(),q=FURNITURE[kind];g.name=kind;g.userData.kind=kind
  q.make((geometry,c,rough=.6,metal=0,glow=0)=>{const o=new T.Mesh(geometry,new T.MeshStandardMaterial(dress?{color:c,roughness:rough,metalness:metal,side:T.DoubleSide,...(glow?{emissive:0xffd9a0,emissiveIntensity:glow}:{})}:{color,roughness:.9,side:T.DoubleSide}));o.castShadow=o.receiveShadow=true;g.add(o)})
  return g
}
// What one is carrying. It stays in one's hands through a door
export const hands={kind:null}
const KEY='dreamRoom'
// How one has furnished one's own room: kind, x, height, z, and how it is turned. In this browser and nowhere else
export const arrangement=()=>{try{const l=JSON.parse(localStorage[KEY]||'[]');return Array.isArray(l)?l.filter(q=>FURNITURE[q?.[0]]&&q.length===5&&q.slice(1).every(Number.isFinite)):[]}catch{return []}}
export const keep=list=>{try{localStorage[KEY]=JSON.stringify(list)}catch{}}
// something held before one's eyes, and small, so that one can see past it
export function carry(o,cam,moving,size){
  const k=Math.min(1,.17/Math.max(...size));o.visible=!moving;o.scale.setScalar(k);o.position.set(.17,-.19-size[1]*k*.4,-.48).applyQuaternion(cam.quaternion).add(cam.position);o.quaternion.copy(cam.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(.25,-.6,0)))
}
