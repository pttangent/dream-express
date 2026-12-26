import * as T from 'three'
import {objects,canvasMap} from './objects.js'
import {scan} from './surface.js'
import {landing} from './padLayout.js'

// Window and door reveals share extruded aluminium profiles. Keeping each
// rebate a real return means the gasket and glass still line up edge-on.
function contour(w,h,r,n=10){
  const list=[]
  for(let i=0;i<4;i++){
    const x=(i===0||i===3?1:-1)*(w/2-r),y=(i<2?1:-1)*(h/2-r)
    for(let j=0;j<=n;j++){
      const a=(i+j/n)*Math.PI/2
      list.push([x+r*Math.cos(a),y+r*Math.sin(a)])
    }
  }
  return list
}
export function profile(w,h,r,section){
  const vertices=[],index=[]
  const n=44
  for(let k=0;k<section.length;k++){
    const [off,z]=section[k]
    for(const [x,y] of contour(w+2*off,h+2*off,r+off))vertices.push(x,y,z)
    if(!k)continue
    for(let i=0;i<n;i++){
      const a=(k-1)*n+i,b=(k-1)*n+(i+1)%n
      index.push(a,a+n,b,b,a+n,b+n)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function paneShape(w,h,r){
  const shape=new T.Shape(contour(w,h,r).map(([x,y])=>new T.Vector2(x,y)))
  shape.closePath()
  return new T.ShapeGeometry(shape)
}

import {parallax} from './mallOptics.js'
const common=`
uniform sampler2D mill;
float friction(vec2 q){return fract(52.982*fract(dot(q,vec2(.06711,.005837))));}
vec3 textureNormal(vec3 n,vec3 pos,float h){
  vec3 a=dFdx(pos),b=dFdy(pos),u=cross(b,n),v=cross(n,a);
  float area=dot(a,u);
  return normalize(n-(u*dFdx(h)+v*dFdy(h))*sign(area)/max(1.e-10,abs(area)));
}
`
function metalFinish(mesh,kind){
  const m=mesh.material
  const rubber=kind==='rubber',paint=kind==='paint',enamel=kind==='sill'
  m.side=T.DoubleSide
  m.roughness=rubber?.78:paint?.312:enamel?.335:.279
  m.metalness=paint||rubber||enamel?0:.74
  m.envMapIntensity=paint||enamel?.87:rubber?.38:1.45
  m.onBeforeCompile=sh=>{
    sh.uniforms.mill={value:scan(rubber||enamel?'paint':'steel')}
    sh.fragmentShader=common+sh.fragmentShader
     .replace('#include <envmap_physical_pars_fragment>',parallax('.54'))
     .replace('#include <normal_fragment_maps>',`
       vec3 nW=normalize(inverseTransformDirection(normal,viewMatrix));
       vec2 uvMill=abs(nW.x)>.65?dWorld.zy:abs(nW.y)>.65?dWorld.xz:dWorld.xy;
       vec3 milled=texture2D(mill,uvMill*vec2(1.92,5.1)).rgb-.5;
       vec3 speck=texture2D(mill,uvMill*18.2).rgb-.5;
       float wht=clamp((milled.r+.27)*.35,0.,.33);
       normal=textureNormal(normal,-vViewPosition,.00021*milled.b+.000079*speck.b);
       roughnessFactor=clamp(roughnessFactor+.23*milled.g+.14*speck.r,.128,.89);
       diffuseColor.rgb*=1.+.38*milled.r+.11*speck.b;
       diffuseColor.rgb+=.032*wht;
     `)
  }
  m.customProgramCacheKey=()=> 'mill-'+kind
}
function glass(){
  const m=new T.MeshStandardMaterial({color:0x89bdc3,roughness:.087,metalness:.018,
    transparent:true,opacity:.139,depthWrite:false,envMapIntensity:1.44})
  m.onBeforeCompile=sh=>{
    sh.uniforms.mill={value:scan('steel')}
    sh.fragmentShader=common+sh.fragmentShader
     .replace('#include <envmap_physical_pars_fragment>',parallax('.91'))
     .replace('#include <normal_fragment_maps>',`
       vec2 pane=dWorld.zy;
       vec3 bevel=texture2D(mill,pane*vec2(1.38,.34)).rgb-.5;
       vec3 dust=texture2D(mill,pane*3.92).rgb-.5;
       float frameZ=(4.-dWorld.z)*17./19.;
       vec2 edge=vec2(.427-abs(fract(frameZ)-.5)*19./17.,.433-abs(pane.y-1.845));
       float seal=exp(-max(0.,min(edge.x,edge.y))*36.);
       float wiping=texture2D(mill,vec2(pane.x*.414,pane.y*9.3+.44*sin(pane.x*2.7))).g-.5;
       float marks=max(0.,dust.g+.26)*.2+abs(bevel.r)*.3+abs(wiping)*.11;
       roughnessFactor=clamp(.056+marks+.18*seal,.065,.42);
       normal=textureNormal(normal,-vViewPosition,.000162*bevel.b+.000046*dust.r+.00012*wiping);
     `).replace('#include <opaque_fragment>',`
       float facing=abs(dot(normal,normalize(vViewPosition)));
       float fres=.058+.942*pow(1.-facing,5.);
       float coverage=clamp(.109+fres*.73+seal*.23+marks*.38,.116,.87);
       vec3 reflected=totalSpecular*.77+vec3(.021,.074,.096)*(.28+marks*2.);
       vec3 rim=vec3(.026,.026,.02)*seal;
       outgoingLight=reflected/coverage+rim;
       diffuseColor.a=coverage;
       #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=> 'safety-triplex'
  return m
}
function fixings(b,x,y,z){
  b.cyl(0x71604b,x,y,z,.0115,.0115,.0025,'metal',[Math.PI/2,0,0],12)
  b.cyl(0xc3beb0,x,y,z+.002,.009,.0088,.004,'metal',[Math.PI/2,0,0],12)
  for(const l of [-1,1])b.box(0x2d2b29,x,y,z+.0046,.002,.012,.0015,0,'rubber',[0,0,l*.7854])
}
export function mallWindows(scene,p,doors){
  const b=objects(scene,'Kids / window'),A=p.width/2
  const glassMat=glass(),pane=paneShape(.881,.893,.083)
  const mark=typeof document==='undefined'?null:canvasMap(240,128,c=>{
    c.strokeStyle=c.fillStyle='rgba(240,247,235,.72)'
    c.lineWidth=4;c.beginPath();c.arc(32,36,22,0,Math.PI*2);c.stroke()
    c.font='bold 25px Arial';c.fillText('T',24,44)
    c.font='bold 19px Arial';c.fillText('LAMINATED',72,34)
    c.font='16px monospace';c.fillText('SAFETY GLASS',72,53)
    c.fillText('D–04     6.38 mm',14,83)
    c.fillRect(14,96,182,2)
  })
  const markMat=new T.MeshBasicMaterial({map:mark,transparent:true,opacity:.57,depthWrite:false})
  const emblem=new T.PlaneGeometry(.144,.072)
  for(const [s,z,tint] of p.fenestration){
    const y=1.845,rot=-s*Math.PI/2,pos=[s*A,y,z]
    b.at(pos,rot,1,()=>{
      const sweep=(w,h,r,ss,c,mat)=>b.solid(profile(w,h,r,ss),c,[0,0,0],[0,0,0],mat)
      // The soft panel is rectangular. Four gussets close the spaces
      // behind the curved powder-coated frame, even at a grazing angle.
      const corners=new T.Shape(contour(1.121,1.106,.001).map(p=>new T.Vector2(...p)))
      corners.holes.push(new T.Path(contour(.914,.929,.104).reverse().map(p=>new T.Vector2(...p))))
      b.solid(new T.ShapeGeometry(corners),tint,[0,0,-.003],[0,0,0],'paint')
      // Gasket, satin inner rail, return, powder coat, reveal into the wall.
      sweep(.857,.873,.079,[[0,-.05],[0,-.028],[.002,-.02],[.008,-.012],[.013,-.012],[.017,-.017]],0x242b2c,'rubber')
      sweep(.888,.904,.095,[[0,-.04],[0,.004],[.004,.012],[.009,.014],[.023,.014],[.029,.004]],0xbab4a6,'metal')
      sweep(.94,.956,.121,[[0,-.024],[0,.047],[.002,.053],[.008,.056],[.011,.055],[.015,.051],[.021,.047],[.024,.05],[.03,.071],[.038,.079],[.049,.083],[.082,.083],[.092,.077],[.096,.069],[.097,-.023]],0xede0cd,'paint')
      sweep(1.134,1.15,.215,[[0,.026],[.003,.036],[.009,.038],[.013,.031],[.014,-.005]],0x593338,'rubber')
      sweep(.875,.891,.088,[[0,-.048],[.023,-.064],[.035,-.077],[.035,-.24]],0xc7bad4,'paint')
      for(const j of [-1,1]){
        b.box(0xffedda,j*.53,0,.015,.096,.83,.076,.015,'paint')
        b.box(0x935565,j*.487,-.614,.087,.064,.09,.118,.012,'sill')
        for(const k of [-1,1]){
          fixings(b,.524*j,.32*k,.085)
          fixings(b,.285*j,.538*k,.083)
        }
      }
      b.box(0xb34b61,0,-.64,.136,1.164,.13,.264,.039,'sill')
      b.box(0xee9e90,0,-.577,.136,1.163,.026,.26,.012,'sill')
      b.box(0xeba8a4,0,-.655,.268,1.077,.004,.005,.002,'sill')
      // Two real pivots and a short pull on the sliding inner pane.
      for(const k of [-1,1]){
        b.box(0x867866,-.466,.228*k,.033,.045,.103,.039,.006,'metal')
        b.cyl(0xc0b19e,-.45,.228*k,.061,.012,.012,.095,'metal')
        for(const j of [-1,1])b.cyl(0x554334,-.45,.228*k+.045*j,.061,.013,.013,.006,'rubber')
      }
      b.box(0x8a7969,.476,-.09,.069,.054,.173,.023,.012,'metal')
      b.wire(0xe1d8bd,[[.485,-.151,.075],[.469,-.14,.128],[.461,-.11,.14],[.461,-.06,.14],[.469,-.039,.128],[.485,-.025,.075]],.012,'metal',18,10)
    })
    const paneObj=new T.Mesh(pane,glassMat)
    paneObj.name='夾層安全玻璃';paneObj.position.set(s*(A+.033),y,z);paneObj.rotation.y=rot
    paneObj.userData.excludeProbe=true;paneObj.renderOrder=2;scene.add(paneObj)
    if(!mark)continue
    const logo=new T.Mesh(emblem,markMat)
    logo.position.set(s*(A+.031),y-.365,z-s*.33);logo.rotation.y=rot
    logo.renderOrder=3;scene.add(logo)
  }
  const {x0,x1,z0,z1,top}=landing
  const midZ=(z0+z1)*.5
  // Heat-welded hem of the vinyl-covered block beneath the loose mat.
  for(const y of [top-.063,.085]){
    b.wire(0xcc762e,[[x0+.017,y,z0],[x1-.12,y,z0],[x1-.027,y,z0+.002],[x1-.005,y,z0+.011],[x1,y,z0+.046],[x1,y,midZ],[x1,y,z1-.046],[x1-.005,y,z1-.011],[x1-.027,y,z1-.002],[x1-.12,y,z1],[x0+.017,y,z1]],.005,'sill',100,7)
  }
  b.finish()
  for(const obj of scene.children)if(obj.name?.startsWith('Kids / window '))metalFinish(obj,obj.name.split(' ').at(-1))
  // Carriage doors have independent moving hardware.
  for(const s of [-1,1]){
    const group=doors[s===-1?0:1],d=objects(group,'Door fittings')
    const x=s*.366,y=1.66,z=p.front+.076
    d.solid(profile(.345,.465,.04,[[0,-.002],[.003,.003],[.012,.01],[.022,.01],[.024,.004]]),0x233436,[x,y,z],[0,0,0],'rubber')
    d.solid(profile(.39,.51,.064,[[0,0],[.006,.009],[.012,.012],[.025,.012],[.031,.003],[.031,-.064]]),0xb6baa3,[x,y,z],[0,0,0],'metal')
    d.box(0x294648,s*.013,1.272,p.front+.039,.026,2.52,.035,.004,'rubber')
    d.box(0x8a9a91,s*.531,.999,p.front+.049,.072,.38,.016,.007,'metal')
    d.wire(0xc6c0a6,[[s*.53,.871,p.front+.053],[s*.53,.898,p.front+.126],[s*.53,1.09,p.front+.126],[s*.53,1.118,p.front+.053]],.014,'metal',22,10)
    d.box(0x9bb1aa,s*.36,.335,p.front+.026,.681,.376,.014,.006,'metal')
    for(const side of [-1,1])for(const up of [-1,1]){
      fixings(d,s*.36+side*.306,.335+up*.157,p.front+.033)
      fixings(d,s*.531,.999+up*.162,p.front+.057)
    }
    d.finish()
    for(const obj of group.children)if(obj.name?.startsWith('Door fittings'))metalFinish(obj,obj.name.split(' ').at(-1))
  }
}
