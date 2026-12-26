import * as T from 'three'
import {random} from './plan.js'
import {rod} from './bedroomMetal.js'

const smooth=T.MathUtils.smoothstep
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
function grit(mars){
  // Packed, seeded mineral noise: red carries powder height and green
  // controls the reflectance variation. Mipmaps average at a distance.
  const n=256,a=new Uint8Array(n*n*4),r=random(mars?312:17)
  for(let i=0;i<a.length;i+=4){
    const q=r(),v=r()
    a[i]=q*168+v*87
    a[i+1]=Math.min(255,131+q*102+v*32)
    a[i+2]=a[i+3]=255
  }
  const tex=new T.DataTexture(a,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(mars?4.4:7,mars?2.82:3.62)
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.anisotropy=4;tex.needsUpdate=true
  const m=new T.MeshStandardMaterial({name:mars?'Crushed ochre · Mars':'Plaster and pumice · Moon',
    vertexColors:true,roughness:.883,map:tex,bumpMap:tex,bumpScale:.000227})
  m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',
      'diffuseColor.rgb *= .53 + .56*texture2D(map,vMapUv).g;')
  }
  return m
}

export function landscape(b,mars,w,d){
  // All dimensions in metres, measured relative to the rim of the box.
  const rng=random(mars?1507:3219),nx=mars?155:221,nz=111
  const g=new T.PlaneGeometry(w-.024,d-.024,nx,nz).rotateX(-Math.PI/2)
  const a=g.attributes.position,c=new T.Float32BufferAttribute(new Float32Array(a.count*3),3)
  const base=new T.Color(mars?0xab6241:0x99989a)
  const vents=Array.from({length:mars?9:27},()=>[(rng()-.5)*w*.92,(rng()-.5)*d*.94,.011+.044*rng()])
  if(!mars)vents.push([.392,.098,.049],[-.196,-.184,.057],[-.434,.024,.032],[.199,-.133,.041])
  const prints=Array.from({length:20},(_,i)=>[.001+i*.0123,.202-.156*(i/19)**2+.007*(i%2?1:-1)])
  const keep=mars?
    [[-.06,-.177,.024],[-.136,.087,.026],[.13,.019,.024],[.219,.077,.024]]:
    [[-.018,.194,.025],[-.066,-.194,.024],[-.236,.024,.025],[.152,-.024,.025],
    [.285,.023,.009],[.229,.061,.033],[-.211,.151,.032],[.414,-.099,.038],[-.339,-.05,.033],[-.328,.096,.079]]
  // Half-embedded footpads and rake marks made with the tip of a spoon.
  const keepOut=(x,z)=>{
    let h=1.
    for(const [cx,cz,r] of keep)h=Math.min(h,smooth(Math.hypot(x-cx,z-cz),r,r+.033))
    return h
  }
  function height(x,z){
    let y=0,variation=0
    const edge=Math.max(Math.abs(x)/(w/2),Math.abs(z)/(d/2)),slope=(1-smooth(edge,.865,.952))*keepOut(x,z)
    const ridges=.76*Math.cos(49*x+11*z+Math.sin(31*z))+.34*Math.cos(59*z-76*x)+.18*Math.sin(167*x+194*z)
    y+=.0037*ridges+.005*Math.sin(x*27-z*16)
    if(mars)y+=.007*(.72+Math.cos(x*19-z*27+.44*Math.sin(z*32)))+.0011*Math.sin(188*x+91*z+1.4*Math.cos(31*x))
    for(const [cx,cz,r] of vents){
      const dx=x-cx,dz=z-cz,q=dx*dx+dz*dz
      if(q>r*r*2.24)continue
      const t=Math.sqrt(q)/r
      const v=.146*Math.exp(-((t-1)**2)*39)-.242*(1-smooth(t,.062,.95))
      y+=r*v;variation+=v*.868
    }
    if(mars){
      const along=(x-.205)*.856+(z-.069)*.517
      const across=Math.abs((z-.069)*.856-(x-.205)*.517)
      const gate=smooth(along,-.087,-.064)*(1-smooth(along,.004,.026))
      y+=gate*(.006*Math.exp(-((across-.014)**2)*29643)-.013*(1-smooth(across,.008,.014)))
      variation-=gate*(1-smooth(across,.007,.013))*.34
    }else for(const [px,pz] of prints){
      const t=((x-px)/.0071)**2+((z-pz)/.0091)**2
      if(t<1){variation-=.62*(1-t);y-=.00251*(1-t)}
    }
    return [.062+clamp(y*slope,-.012,.027),variation*slope]
  }
  for(let k=0;k<a.count;k++){
    const x=a.getX(k),z=a.getZ(k)
    const [h,v]=height(x,z)
    a.setY(k,h+(.0015*rng()-.00075)*keepOut(x,z))
    const l=.8+v+.235*rng()+.053*Math.sin(x*38+z*22)+(h-.062)*7.4
    c.setXYZ(k,base.r*l,base.g*l,base.b*l)
  }
  g.computeVertexNormals();g.setAttribute('color',c)
  const terrain=b.add(g,grit(mars))
  terrain.name=mars?'Chryse Planitia · iron oxide':'Mare Tranquillitatis · fine dust'
  terrain.castShadow=terrain.receiveShadow=true
  // Varied, partly buried stones with an exclusion zone round instruments.
  const stone=new T.Color(mars?0x825748:0x828083)
  for(let k=0;k<(mars?367:216);k++){
    const x=(rng()-.5)*(w-.047),z=(rng()-.5)*(d-.046)
    const r=.0012+.019*rng()**6
    if(keepOut(x,z)<.59||Math.abs(x)+r>w*.5-.022||Math.abs(z)+r>d*.5-.021)continue
    if((Math.abs(x)<.17&&Math.abs(z)<.12)||(!mars&&z>.03&&x<.26&&x>-.03)||(mars&&x>.04&&x<.25&&z>-.062&&z<.169))continue
    const geo=new T.IcosahedronGeometry(1,r>.012?2:r>.005?1:0),v=geo.attributes.position
    for(let j=0;j<v.count;j++){
      const x=v.getX(j),y=v.getY(j),z=v.getZ(j)
      const q=1+.118*Math.sin(x*4+y*7+z*3+k)+.051*Math.sin(x*15-y*9+z*21+4*k)
      v.setXYZ(j,x*q,y*q,z*q)
    }
    geo.computeVertexNormals()
    const n=geo.attributes.normal
    for(let j=0;j<n.count;j++){
      const a=new T.Vector3().fromBufferAttribute(n,j)
      a.lerp(new T.Vector3().fromBufferAttribute(v,j).normalize(),.62).normalize()
      n.setXYZ(j,a.x,a.y,a.z)
    }
    b.solid(geo,stone.clone().multiplyScalar(.5+rng()*.853),[x,height(x,z)[0]-.14*r,z],
      [rng()*.53,rng()*6.28,rng()*.38],'paper',[r*(1+rng()*.34),r*(.6+.44*rng()),r*.74])
  }
}

// Foldout solar arrays, insulation skirt and sundial on the PSEP model.
export function seismometer(b){
  b.at([-.328,.062,.096],-.186,.001,()=>{
    b.cyl(0xc7bf9d,0,8,0,17,17,15,'skin',undefined,24)
    b.cyl(0xf1ebd8,0,24,0,12,15,23,'polish',undefined,22)
    for(const y of [10,14,33])b.cyl(0xb19154,0,y,0,15,15,2,'brass')
    for(let j=0;j<4;j++){
      b.cyl(0x8c8273,0,37+j*2,0,12.5,12.5,.8,'aluminium')
    }
    rod(b,0xe6ded4,[0,43,0],[0,67,0],.87,'aluminium',8)
    for(const side of [-1,1])b.at([side*43,5,0],[0,0,-.054*side],1,()=>{
      b.box(0xb6aea5,0,0,0,52,3,67,.68,'aluminium')
      for(let r=0;r<8;r++)for(let c=0;c<6;c++){
        b.box((c+r)%3?0x253345:0x324253,(c-2.5)*8,1.85,(r-3.5)*8,7.52,.81,7.51,0,'polish')
      }
      b.box(0x423b34,-side*26,2,0,5,4,62,.53,'steel')
    })
  })
}
