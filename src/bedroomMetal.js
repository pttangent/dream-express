import * as T from 'three'

// Turned profiles for the shared household hardware. Profile points are
// [radius, height] in metres, from the foot toward the crown.
export function spun(batch,color,pos,profile,key='brass',rot=[0,0,0],n=48,arc=Math.PI*2,start=0){
  const g=new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),n,start,arc)
  batch.solid(g,color,pos,rot,key)
}
export function axis(a,b){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
  return new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v))
}
export function rod(b,c,a,end,r,key='nickel',n=12,tip=r){
  const delta=new T.Vector3(...end).sub(new T.Vector3(...a))
  const mid=delta.clone().multiplyScalar(.5).add(new T.Vector3(...a))
  b.cyl(c,...mid.toArray(),tip,r,delta.length(),key,axis(a,end),n)
}
export function helix(b,c,a,end,r,wire,turns,key='nickel'){
  const d=new T.Vector3(...end).sub(new T.Vector3(...a)),pts=[]
  const t=d.clone().normalize()
  const f=new T.Vector3(0,0,1).cross(t).normalize()
  const g=t.clone().cross(f).normalize()
  for(let j=0;j<=turns*10;j++){
    const u=j/(turns*10),p=Math.PI*2*turns*u
    pts.push(d.clone().multiplyScalar(u).add(new T.Vector3(...a))
      .addScaledVector(f,r*Math.cos(p)).addScaledVector(g,r*Math.sin(p)).toArray())
  }
  b.wire(c,pts,wire,key,turns*10,5)
}
export function milky(batch,pos,profile,tint,glow,name,rot=[0,0,0],arc=Math.PI*2,from=0){
  const g=new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),48,from,arc)
  g.rotateX(rot[0]);g.rotateY(rot[1]);g.rotateZ(rot[2]);g.translate(...pos)
  const mat=new T.MeshPhysicalMaterial({name,color:tint,side:T.DoubleSide,roughness:.214,ior:1.49,
    emissive:new T.Color(...glow),emissiveIntensity:1,clearcoat:.27,clearcoatRoughness:.17})
  const light=batch.add(g,mat)
  light.name=name;light.receiveShadow=true
  return light
}

export function polishedParts(group){
  const metals={nickel:[.136,.967,.23],brass:[.244,.941,.134],steel:[.255,.958,.104],
    enamel:[.212,0,.42],ebonite:[.334,0,.07],rubber:[.681,0,0],chrome:[.118,.985,.053],tin:[.274,.92,.12]}
  group.traverse(o=>{
    if(!o.material||!o.material.vertexColors)return
    const k=o.name.split(' ').at(-1)
    if(k==='lit'){
      o.material.color.setRGB(2.9,2.35,1.57)
      return
    }
    if(!metals[k])return
    const [roughness,metalness,coat]=metals[k]
    o.material.dispose()
    o.material=new T.MeshPhysicalMaterial({
      name:k,vertexColors:true,roughness,metalness,clearcoat:coat,clearcoatRoughness:.174,
      envMapIntensity:k==='nickel'?1.47:1.12,shadowSide:T.DoubleSide
    })
  })
}
