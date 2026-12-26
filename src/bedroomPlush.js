import * as T from 'three'
import {objects} from './objects.js'
import {random} from './plan.js'
import {clothUV,textile} from './bedroomTextiles.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// A small, well-loved bear. Joints share fabric at their roots like a sewn
// pattern. The spotted plush surface is brushed in the nap direction.
export function seatedBear(scene,tex,seat,topAt){
  const group=new T.Group()
  group.name='First birthday · threadbare pilot'
  group.position.set(seat.x,seat.y-.001,seat.z);group.rotation.y=.48
  group.updateMatrixWorld(true);scene.add(group)
  const b=objects(group,'Teddy details'),r=random(851),parts=[]
  const surface=tex.fabric.terry,V=new T.Vector3(),at=new T.Vector3()
  const colors={coat:0xbe874e,nose:0x361f1b,cream:0xe6bd80,pad:0xb97446}
  const fibres=[],normals=[],hues=[]
  function soft(c,p,sz,rot,bottom=false,fluff=0){
    const q=new T.Quaternion().setFromEuler(new T.Euler(...rot))
    const g=clothUV(new T.SphereGeometry(1,36,24),surface,sz[0]*6.22,sz[1]*3.14)
    const P=g.attributes.position,color=new T.Color(c),cols=[]
    function sculpt(v){
      const {x,y,z}=v
      const h=.019*Math.sin(x*7+y*3+z*3)+.011*Math.cos(x*11-y*5.6+z*8.25)
      v.multiplyScalar(1+h)
      v.set(v.x*sz[0],v.y*sz[1],v.z*sz[2]).applyQuaternion(q).add(at.set(...p))
      if(bottom&&v.y<.089){
        at.copy(v).applyMatrix4(group.matrixWorld)
        v.y=Math.max(v.y,topAt(at.x,at.z)-group.position.y+.0056)
      }
    }
    for(let k=0;k<P.count;k++){
      V.fromBufferAttribute(P,k)
      const tuft=.89+.16*r()
      cols.push(color.r*tuft,color.g*tuft,color.b*tuft)
      sculpt(V);P.setXYZ(k,V.x,V.y,V.z)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
    g.computeVertexNormals();parts.push(g)
    const tangent=new T.Vector3(),normal=new T.Vector3(),v=new T.Vector3()
    for(let i=0;i<fluff;i++){
      const y=2*r()-1,a=6.2831853*r(),radius=Math.sqrt(1-y*y)
      normal.set(radius*Math.cos(a),y,radius*Math.sin(a))
      v.copy(normal);sculpt(v)
      normal.applyQuaternion(q)
      tangent.set(r()-.5,r()-.5,r()-.5).cross(normal).normalize().multiplyScalar(.00036+.0005*r())
      const f=.71+r()*.56
      for(const c of [-1,1,0]){
        const t=c===0?.002+.0037*r():-.00065
        fibres.push(v.x+t*normal.x+tangent.x*c,v.y+t*(normal.y-.26)+tangent.y*c,v.z+t*normal.z+tangent.z*c)
        normals.push(...normal.toArray());hues.push(color.r*f,color.g*f,color.b*f)
      }
    }
  }
  const {coat,pad,cream}=colors
  soft(coat,[0,.135,-.005],[.126,.149,.104],[-.157,0,0],true,2644)
  soft(cream,[0,.145,.066],[.079,.11,.051],[-.092,0,0])
  for(const s of [-1,1]){
    soft(coat,[s*.109,.076,.095],[.066,.071,.113],[.065,s*.26,0],true,1701)
    soft(coat,[s*.132,.077,.179],[.062,.082,.054],[-.135,s*.217,0],true,914)
    soft(pad,[s*.136,.072,.215],[.043,.055,.019],[-.174,s*.21,0],true)
    soft(coat,[s*.121,.177,.021],[.047,.096,.056],[-.613,s*.163,s*.357],false,1258)
    soft(cream,[s*.142,.111,.084],[.033,.039,.022],[-.51,s*.12,0])
  }
  const centre=[.009,.316,-.027],rot=[.075,.007,-.123]
  const headQ=new T.Quaternion().setFromEuler(new T.Euler(...rot))
  const xyz=(...p)=>new T.Vector3(...p).applyQuaternion(headQ).add(at.set(...centre)).toArray()
  soft(coat,centre,[.128,.113,.102],rot,false,5331)
  soft(cream,xyz(0,-.027,.086),[.071,.053,.052],rot,false,818)
  for(const s of [-1,1]){
    soft(coat,xyz(s*.096,.077,0),[.049,.052,.029],[0,s*.331,s*.35],false,936)
    soft(pad,xyz(s*.094,.078,.018),[.031,.034,.016],[0,s*.331,s*.31])
    b.bulb(0x2e1910,xyz(s*.054,.016,.092),[.011,.012,.009],'polish',rot)
    b.bulb(0xffdfb5,xyz(s*.054-.002,.019,.099),.00189,'polish')
    b.wire(0x4d2b19,[xyz(0,-.018,.139),xyz(0,-.047,.135),xyz(.016*s,-.055,.128),
      xyz(.029*s,-.041,.13)],.00165,'fabric',13)
  }
  b.bulb(colors.nose,xyz(0,-.013,.134),[.021,.014,.01],'polish',rot)
  // A loop of old red grosgrain with a cream woven stripe.
  b.solid(new T.TorusGeometry(.082,.011,8,36),0x982e23,[0,.231,-.016],[Math.PI*.5,0,.19],'fabric')
  for(const s of [-1,1]){
    b.bulb(0xa53928,[s*.031,.226,.091],[.031,.022,.009],'fabric',[0,0,s*.39])
    b.wire(0xe0ab67,[[s*.036,.211,.098],[s*.033,.227,.1],[s*.027,.242,.099]],.0015,'fabric',9)
  }
  b.bulb(0x872319,[0,.226,.099],.016,'fabric');b.finish()
  const fur=textile('Worn mohair · looped cotton backing',surface,0xffffff,null,.997)
  fur.vertexColors=true;fur.side=T.FrontSide;fur.sheen=.85;fur.sheenColor.set(0xf4c180)
  const hide=new T.Mesh(mergeGeometries(parts),fur)
  hide.name='Jointed bear · plush';hide.castShadow=hide.receiveShadow=true;group.add(hide)
  parts.forEach(g=>g.dispose())
  const geo=new T.BufferGeometry()
  for(const [name,field] of [['position',fibres],['normal',normals],['color',hues]])geo.setAttribute(name,new T.Float32BufferAttribute(field,3))
  const hairs=new T.Mesh(geo,new T.MeshStandardMaterial({name:'Short gold guard fibres',vertexColors:true,side:T.DoubleSide,roughness:.93}))
  hairs.name='Bear · nap';hairs.receiveShadow=true;group.add(hairs)
}
