import * as T from 'three'
import {WIDTH,COURT_Z} from './webcorePlan.js'
import {AIR,windowShadow} from './webcoreStacks.js'

const W=.84,H=1.14,D=.006
export async function courtCard(scene,still){
  const loader=new T.TextureLoader()
  const faces=await Promise.all(['queen','king'].map(async name=>{
    const map=await loader.loadAsync(import.meta.env.BASE_URL+'webcore/'+name+'.webp')
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
    return map
  }))
  const mount=new T.Group()
  mount.name='紅心';mount.position.set(-WIDTH/2+AIR,1.68,COURT_Z);mount.rotation.y=Math.PI/2;scene.add(mount)
  const shape=new T.Shape(),x=W/2,y=H/2,r=.044
  shape.moveTo(-x+r,-y)
  for(const [a,b,start] of [[x-r,-y+r,-1],[x-r,y-r,0],[-x+r,y-r,1],[-x+r,-y+r,2]])
    shape.absarc(a,b,r,start*Math.PI/2,(start+1)*Math.PI/2,false)
  shape.closePath()
  const edge=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:D,bevelEnabled:false}),
    new T.MeshStandardMaterial({color:0xe4e4e4,roughness:.92}))
  edge.position.z=-D/2;mount.add(edge)
  const shadow=windowShadow(W,H)
  shadow.position.set(.022,-.030,-.034);mount.add(shadow)

  const front=new T.ShapeGeometry(shape),uv=front.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/W+.5,uv.getY(i)/H+.5)
  const ink=new T.MeshStandardMaterial({map:faces[0],color:0xe4e4e4,roughness:.92}),tear={value:7}
  ink.userData.tinted=true
  ink.addEventListener('dispose',()=>faces[ink.map===faces[0]?1:0].dispose())
  // Offset the original texels only during the change. Keep mipmaps at rest.
  ink.onBeforeCompile=s=>{
    s.uniforms.tear=tear
    s.fragmentShader='uniform float tear;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      if(tear>=7.){
        #include <map_fragment>
      }else{
        vec2 p=vMapUv;
        float row=floor(p.y*32.);
        float n=fract(sin(row*31.7+tear*13.1)*1543.6);
        float dx=(7.-tear)*.005;
        if(n>.65)p.x+=(n-.825)*dx*15.;
        vec2 delta=vec2(dx,0.);
        diffuseColor.rgb*=vec3(texture2D(map,p-delta).r,texture2D(map,p).g,texture2D(map,p+delta).b);
      }`)
  }
  const print=new T.Mesh(front,ink)
  print.receiveShadow=true
  print.position.z=D/2+.0003;mount.add(print)
  let face,changed=-Infinity
  return (blue,time,transit)=>{
    if(face!==blue){
      changed=still||transit||face===undefined?-Infinity:time
      face=blue;ink.map=faces[+blue]
    }
    tear.value=Math.min(7,Math.floor((time-changed)*22))
  }
}
