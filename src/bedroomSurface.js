import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {canvasMap} from './objects.js'
import {random} from './plan.js'
import {picture} from './download.js'

export async function resources(){
  const load=async(file,color=true,repeat=T.RepeatWrapping)=>{
    const t=new T.Texture(await picture('bedroom/'+file));t.needsUpdate=true
    t.wrapS=t.wrapT=repeat;t.anisotropy=8
    if(color)t.colorSpace=T.SRGBColorSpace
    return t
  }
  const [carpet,wood,rough,normal,art,flax]=await Promise.all([
    load('carpet.avif',true,T.MirroredRepeatWrapping),load('walnut_veneer_diff_2k.avif'),
    load('walnut_veneer_rough_1k.avif',false),load('walnut_veneer_nor_gl_1k.avif',false),load('posters.avif'),
    load('weaves/rough_linen_nor_gl_1k.avif',false)
  ])
  const fabric={}
  const patterns=[
    ['cotton','cotton_jersey','rough',.264,.264],
    ['pile','wool_boucle','rough',.315,.39],
    ['tweed','poly_wool_herringbone','rough',.27,.275],
    ['terry','terry_cloth','ao',.367,.363],
    ['leather','brown_leather','rough',.52,.52]
  ]
  await Promise.all(patterns.map(async([key,base,suffix,w,h])=>{
    const [n,m]=await Promise.all(['nor_gl',suffix].map(k=>load('weaves/'+base+'_'+k+'_1k.avif',false)))
    n.channel=m.channel=1
    fabric[key]={n,w,h,[suffix]:m}
  }))
  const [plaster,pileAO,laceR,laceAO]=await Promise.all([
    'white_plaster_02_nor_gl','wool_boucle_ao','rough_linen_rough','rough_linen_ao'
  ].map(stem=>load('weaves/'+stem+'_1k.avif',false)))
  pileAO.channel=1;plaster.channel=2
  fabric.pile.ao=pileAO
  fabric.lace={n:flax,rough:laceR,ao:laceAO,w:.271,h:.2713}
  return {carpet,wood,rough,normal,art,flax,fabric,plaster}
}

// Late-80s paper stock. Printed flecks, faded ink, small cloud clusters with
// a pale blue underprint and misregistered highlights on an irregular repeat.
function wallpaper(){
  const r=random(721)
  const t=canvasMap(1024,1024,(g,w,h)=>{
    g.fillStyle='#89a4ba';g.fillRect(0,0,w,h)
    for(let j=0;j<=5;j++)for(let k=-1;k<=4;k++){
      const x=(k+.5*(j%2)+.23)*256,y=(j+.49)*204.8
      const flip=k%2?1:-1
      g.save();g.translate(x,y);g.scale(flip*.81,.82)
      const layer=[[-43,1,26],[1,-18,38],[42,-8,27],[63,4,16],[-68,5,13],[21,0,31],[-18,1,26]]
      for(const [color,d] of [['#8497ac',5],['#f3e9d6',0],['#d6d2c8',6]]){
        g.fillStyle=color
        for(const [u,v,s] of layer){
          g.beginPath();g.ellipse(u,v+d,s*1.13,s*.811,0,0,2*Math.PI);g.fill()
        }
      }
      g.fillStyle='#ebdfca'
      for(const [u,v,s] of layer){
        g.beginPath();g.ellipse(u-3,v-2,s*.976,s*.67,0,0,2*Math.PI);g.fill()
      }
      g.restore()
    }
    const pix=g.getImageData(0,0,w,h)
    for(let i=0;i<pix.data.length;i+=4){
      const n=(r()-.5)*23+Math.cos((i>>2)%w*1.57)*2
      for(let j=0;j<3;j++)pix.data[i+j]+=n
    }
    g.putImageData(pix,0,0)
  })
  t.wrapS=t.wrapT=T.RepeatWrapping
  return t
}
function surfaceUV(mesh,texture,scales){
  const g=mesh.geometry,pos=g.attributes.position,n=g.attributes.normal
  const uv=new Float32Array(pos.count*2)
  // Preserve uv0 for irradiance. Wall drawings use coordinates in metres so
  // the paper continues over several separately baked coplanar wall pieces.
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    uv[2*i]=(Math.abs(n.getX(i))>.7?z:x)/scales[0]+.096
    uv[2*i+1]=(Math.abs(n.getY(i))>.7?z:y)/scales[1]+.193
  }
  g.setAttribute('uv1',new T.BufferAttribute(uv,2))
  texture.channel=1
  const m=mesh.material;m.map=texture;m.color.setScalar(1);m.needsUpdate=true
}
export function finishes(scene,p,tex){
  const wall=scene.getObjectByName('skyPaper')
  surfaceUV(wall,wallpaper(),[1.71,1.74])
  for(const [obj,width,scale] of [[wall,.72,.139],[scene.getObjectByName('plaster'),1.848,.612]]){
    const {position:a,normal:n}=obj.geometry.attributes
    const uv=new T.BufferAttribute(new Float32Array(a.count*2),2)
    for(let j=0;j<a.count;j++)uv.setXY(j,
      (Math.abs(n.getX(j))>.7?a.getZ(j):a.getX(j))/width,
      (Math.abs(n.getY(j))>.7?a.getZ(j):a.getY(j))/width)
    obj.geometry.setAttribute('uv2',uv)
    obj.material.normalMap=tex.plaster;obj.material.normalScale.setScalar(scale)
    obj.material.name=obj===wall?'Cloud print · embossed paper':'Painted lime plaster'
  }
  const floor=scene.getObjectByName('carpet')
  surfaceUV(floor,tex.carpet,[2.769,2.807])
  // Faded pile catches light at grazing angles. Band-limit the 2 mm yarn to
  // avoid a moire grid when seen across the long axis of the carriage.
  const cm=floor.material,prior=cm.onBeforeCompile,cache=cm.customProgramCacheKey()
  cm.name='Woven floral carpet · wool pile'
  // UV0: static irradiance. UV1: carpet fibre. UV2: printed design.
  const pile=tex.fabric.pile,fg=floor.geometry,print=fg.attributes.uv1
  fg.setAttribute('uv2',print)
  tex.carpet.channel=2
  const weave=print.clone(),a=fg.attributes.position
  for(let j=0;j<a.count;j++)weave.setXY(j,a.getX(j)/pile.w,a.getZ(j)/pile.h)
  fg.setAttribute('uv1',weave)
  cm.color.setRGB(1.26,1.21,1.145)
  cm.normalMap=pile.n;cm.normalScale.setScalar(.734)
  cm.roughnessMap=pile.rough;cm.roughness=1.225
  cm.aoMap=pile.ao;cm.aoMapIntensity=.644
  cm.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 fibre=dWorld.xz*vec2(414.,528.);
      float aa=1.-smoothstep(.28,.78,max(fwidth(fibre).x,fwidth(fibre).y));
      float loop=cos(fibre.x*6.283)*cos(fibre.y*6.283);
      float nap=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
      outgoingLight*=1.+.55*nap+aa*loop*.12;
      #include <opaque_fragment>
    `)
  }
  cm.customProgramCacheKey=()=>cache+'-wool'
  const r=random(2194),boards=[]
  const stain=[[.995,.784,.578],[1.303,1.025,.72],[.766,.565,.391],[1.226,1.01,.792]]
  for(const {pos,a,size,shade,r:radius,vertical,charts} of p.boards){
    const g=new RoundedBoxGeometry(...size,2,radius)
    const attr=g.attributes.position,uv=g.attributes.uv,n=attr.count
    const cols=new Float32Array(n*3),veneer=new Float32Array(n*2)
    const profile=new T.BufferAttribute(new Float32Array(n*4),4)
    const off=r(),off2=r(),k=.83+r()*.32
    // Separate flitches of the same tree. Keep the cut consistent across
    // a face and never paint the long grain across a short end.
    const uRate=.47+r()*.37,vRate=.396+r()*.245
    for(let i=0;i<n;i++){
      // RoundedBoxGeometry keeps the original, duplicate face rims.
      const face=Math.floor(i*6/n),axis=face>>1,s=face%2===0?1:-1
      const xyz=[attr.getX(i),attr.getY(i),attr.getZ(i)]
      const u=(axis+1)%3,v=(axis+2)%3,chart=charts[face]
      if(chart){
        const [x,y,w,h]=chart
        uv.setXY(i,(x+w*(.5+s*xyz[u]/size[u]))/p.atlasWidth,(y+h*(.5+xyz[v]/size[v]))/p.atlasHeight)
      }else uv.setXY(i,-1,-1)
      const long=vertical?(axis===1?0:1):(axis===0?2:0)
      const short=3-axis-long
      veneer[2*i]=xyz[short]*uRate+off;veneer[2*i+1]=xyz[long]*vRate+off2
      profile.setXYZW(i,xyz[short],xyz[long],size[short]*.5,size[long]*.5)
      for(let c=0;c<3;c++)cols[3*i+c]=stain[shade][c]*k
    }
    g.setAttribute('uv1',new T.BufferAttribute(veneer,2))
    g.setAttribute('stockDims',profile)
    g.setAttribute('color',new T.BufferAttribute(cols,3))
    g.rotateY(a);g.translate(...pos);boards.push(g)
  }
  for(const t of [tex.wood,tex.rough,tex.normal])t.channel=1
  const m=new T.MeshPhysicalMaterial({
    vertexColors:true,map:tex.wood,normalMap:tex.normal,normalScale:new T.Vector2(.79,.633),
    roughnessMap:tex.rough,roughness:.683,clearcoat:.316,clearcoatRoughness:.275,shadowSide:T.DoubleSide
  })
  m.onBeforeCompile=program=>{
    program.vertexShader='attribute vec4 stockDims; varying vec4 veneerProfile;\n'+program.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nveneerProfile=stockDims;')
    program.fragmentShader=`
      varying vec4 veneerProfile;
      float fleckAt(vec2 p){
        vec3 a=fract(p.xyx*vec3(.118,.139,.117));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float chip(vec2 p){
        vec2 f=smoothstep(vec2(0.),vec2(1.),fract(p));
        vec2 c=floor(p);
        return mix(mix(fleckAt(c),fleckAt(c+vec2(1,0)),f.x),mix(fleckAt(c+vec2(0,1)),fleckAt(c+vec2(1)),f.x),f.y);
      }
    `+program.fragmentShader
      .replace('#include <map_fragment>',`
        // Quartersawn lines meet oxidised lacquer. The worn patch follows
        // the milled edge, never the viewer or the lightmap's atlas.
        vec2 cut=veneerProfile.xy,edges=veneerProfile.zw-abs(cut);
        float edge=min(edges.x,edges.y);
        float mm=max(fwidth(edge),.0001);
        vec2 sheet=vMapUv;
        vec2 bend=sheet+vec2(.002*chip(sheet*vec2(8.,13.)),0.);
        vec3 natural=texture2D(map,bend).rgb;
        vec3 mean=vec3(.268,.157,.097);
        vec3 raw=natural/mean;
        float med=chip(sheet*vec2(11.,5.));
        float stain=chip(sheet*vec2(43.,21.)+med);
        float nicks=chip(sheet*vec2(188.,143.));
        float flake=chip(sheet*vec2(420.,296.));
        float scale=1.-smoothstep(.35,.85,max(fwidth(sheet.x),fwidth(sheet.y))*210.);
        float age=.57*med+.3*stain+.13*nicks;
        float varnish=mix(.48,nicks*.52+flake*.48,scale);
        float fine=1.-smoothstep(.00055,.005+mm,edge);
        float rim=1.-smoothstep(.004,.019+mm,edge);
        float worn=fine*smoothstep(.259,.851,age*.27+varnish*.73)*.92;
        worn+=rim*rim*(.07+.5*smoothstep(.671,.823,nicks))*(.65+.35*scale);
        vec3 grain=mean*pow(max(raw,vec3(.06)),vec3(1.72,1.63,1.58));
        grain*=.742+.47*age+.18*(varnish-.5);
        grain*=1.-rim*.149;
        grain=mix(grain,vec3(.476,.29,.146),clamp(worn*.75,0.,.88));
        diffuseColor.rgb*=grain;
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.148*(age-.432)+worn*.135+.075*(varnish-.5),.21,.65);
      `)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        material.clearcoat*=clamp(1.03-worn*.76+(.58-age)*.4,.09,1.23);
        material.clearcoatRoughness=clamp(.278+.24*(age-.5)+worn*.22,.18,.65);
      `)
  }
  m.customProgramCacheKey=()=>'sawn-walnut'
  m.userData.useAtlas=true;m.name='Bookmatched veneer · lacquer over walnut'
  const mesh=new T.Mesh(mergeGeometries(boards),m)
  mesh.name='Cabinetry · bookmatched walnut · 1996'
  mesh.castShadow=mesh.receiveShadow=mesh.userData.barrier=true
  scene.add(mesh);boards.forEach(g=>g.dispose())
}
