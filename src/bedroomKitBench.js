import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {objects,canvasMap} from './objects.js'
import {rod,axis} from './bedroomMetal.js'
import {random} from './plan.js'

// Scratch-built miniatures. Parts and tooling are specified in millimetres
// at model scale. The batches convert to metres exactly once, before GI.
export const faceZ=[Math.PI/2,0,0],faceX=[0,0,-Math.PI/2]
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export function fastener(b,c,from,to,r=1,key='steel'){
  rod(b,c,from,to,r,key,6)
}
export function bell(b,a,end,wide,narrow,colour,finish='steel'){
  const l=Math.hypot(...a.map((u,i)=>end[i]-u))
  const profile=[[narrow,0],[narrow*1.03,l*.22],[wide*.868,l*.79],[wide,l*.95],[wide,l],[wide*.86,l],[narrow*.71,0]]
  const mid=axis(a,end)
  b.solid(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),16),colour,a,mid,finish)
  rod(b,0x191919,mix(a,end,.54),mix(a,end,.73),wide*.74,'rubber',14)
}
export function badge(b,pts,depth,color,key='paint',chamfer=.34){
  // Closed radiused stamp, on its XY plane.
  const shape=new T.Shape(pts.map(p=>new T.Vector2(...p)))
  const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:chamfer>0,
    bevelThickness:chamfer,bevelSize:chamfer,bevelSegments:2,steps:1})
  b.solid(g,color,[0,0,-depth*.5],undefined,key)
}

// A separate low amplitude relief catches the rim of a wrapped corner,
// even at grazing angles. The microscopic creases come from the shader.
export function blanket(b,center,rot,w,h,col=0xe6a032,seed=1,key='foil',amplitude=1){
  b.at(center,rot,1,()=>{
    const nx=Math.ceil(w/4.75),ny=Math.ceil(h/4.75)
    const a=new T.PlaneGeometry(w,h,nx,ny),p=a.attributes.position,r=random(seed)
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),y=p.getY(j)
      const edge=Math.abs(x)>=w*.5-.01||Math.abs(y)>=h*.5-.01
      const f=.44*Math.sin(.298*x+.238*y+1.71*Math.cos(.15*y))+.3*Math.sin(.37*x-.36*y)
      p.setXYZ(j,x+(edge?0:r()*1.7-.85),y+(edge?0:r()*1.5-.75),edge?0:amplitude*(.53+f+(r()-.5)*1.8))
    }
    a.computeVertexNormals()
    b.solid(a,col,[0,0,0],undefined,key)
  })
}
export function ferrule(b,a,end,r,tint=0xd29a41,k='brass',bands=[.04,.15,.82,.91]){
  for(const t of bands)rod(b,tint,mix(a,end,t),mix(a,end,t+.028),r,k,12)
}
export function dish(b,origin,normal,r,cast=0xe8e3d5,back=0x828078,depth=.32){
  b.at(origin,axis([0,0,0],normal).toArray(),1,()=>{
    const h=r*depth
    const front=[],rear=[]
    for(let i=0;i<=10;i++){
      const x=i/10
      front.push(new T.Vector2(x*r,h*x*x))
      rear.push(new T.Vector2(x*r,h*x*x-r*.044))
    }
    b.solid(new T.LatheGeometry(front.reverse(),44),cast)
    b.solid(new T.LatheGeometry(rear,44),back,undefined,undefined,'aluminium')
    b.solid(new T.TorusGeometry(r,r*.023,6,44),0x9c9481,[0,h,0],[Math.PI/2,0,0],'steel')
    rod(b,0x676760,[0,-r*.27,0],[0,0,0],r*.148,'aluminium',16,r*.24)
    const focus=[0,r*.656,0]
    for(let s=0;s<3;s++){
      const a=2*Math.PI*s/3
      rod(b,0x9b8c70,[r*Math.sin(a),h,r*Math.cos(a)],focus,Math.max(r*.014,.29),'steel',6)
    }
    b.cyl(0x443e32,0,r*.647,0,r*.111,r*.09,r*.22,'ebonite',undefined,14)
    b.cyl(0xdeb465,0,r*.759,0,r*.113,r*.113,r*.045,'brass',undefined,16)
  })
}

function foilShader(m){
  m.name='Pleated aluminised film'
  m.roughness=.331;m.metalness=.861;m.side=T.DoubleSide
  m.envMapIntensity=1.71
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 blanketPoint;\n'+s.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nblanketPoint=position;')
    s.fragmentShader=`
      varying vec3 blanketPoint;
      uniform mat4 modelMatrix;
      vec3 speck(vec3 p){
        p=fract(p*vec3(.1123,.0911,.1037));
        p+=dot(p,p.yzx+38.37);
        return fract((p.xxy+p.yzz)*p.zyx)-.5;
      }
      vec3 wrinkles(vec3 q){
        vec3 i=floor(q),u=smoothstep(vec3(.0),vec3(1.),fract(q));
        return mix(mix(mix(speck(i),speck(i+vec3(1,0,0)),u.x),
          mix(speck(i+vec3(0,1,0)),speck(i+vec3(1,1,0)),u.x),u.y),
          mix(mix(speck(i+vec3(0,0,1)),speck(i+vec3(1,0,1)),u.x),
          mix(speck(i+vec3(0,1,1)),speck(i+vec3(1,1,1)),u.x),u.y),u.z);
      }
    `+s.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 pt=blanketPoint;
      float px=length(fwidth(pt))*1000.;
      vec3 pleats=wrinkles(pt*162.);
      vec3 edge=sin(pleats*16.+pt*76.)*smoothstep(.014,.62,abs(pleats));
      vec3 localN=.24*edge*(1.-smoothstep(1.,5.,px));
      if(px<2.5)localN+=.23*wrinkles(pt*617.)*(1.-smoothstep(.45,2.5,px));
      vec3 press=mat3(viewMatrix)*mat3(modelMatrix)*localN;
      normal=normalize(normal+press-normal*dot(normal,press));
      diffuseColor.rgb*=.941+pleats.x*.204;
      roughnessFactor+=.15*pleats.y;
    `)
  }
  m.customProgramCacheKey=()=>'pressed-film'
}


// Thin water slides are batched per miniature, with clear margins to prevent
// coloured mip edges on panels angled away from the player.
export function bench(title,model){
  const root=new T.Group(),b=objects(root,title)
  root.name=title
  const labels=[],sheets=new Map(),mat=new T.MeshStandardMaterial({
    name:'Water slide · '+title,roughness:.456,side:T.DoubleSide,metalness:.036})
  const original=b.box.bind(b)
  // Corners on small parts are still softened. One ring of support loops
  // is enough at this size when the item has several hundred fittings.
  b.box=(c,x,y,z,w,h,d,r=0,k='paint',rot)=>{
    if(r===0||r>=1.44)return original(c,x,y,z,w,h,d,r,k,rot)
    b.solid(new RoundedBoxGeometry(w,h,d,1,r),c,[x,y,z],rot,k)
  }
  b.label=(center,rot,w,h,key,paint)=>{
    if(!sheets.has(key))sheets.set(key,paint)
    const piece=b.add(new T.PlaneGeometry(w,h),mat)
    piece.geometry.rotateX(rot[0]);piece.geometry.rotateY(rot[1]);piece.geometry.rotateZ(rot[2])
    piece.geometry.translate(...center)
    piece.updateMatrix()
    piece.geometry.applyMatrix4(piece.matrix)
    root.remove(piece)
    labels.push([piece.geometry,Array.from(sheets.keys()).indexOf(key)])
  }
  b.at([0,0,0],0,.001,()=>model(b))
  b.finish()
  if(labels.length){
    const n=Math.ceil(Math.sqrt(sheets.size)),scale=n*256,rows=Math.ceil(sheets.size/n),H=rows*128
    const slide=canvasMap(scale,H,g=>{
      g.fillStyle='#efe6cb';g.fillRect(0,0,scale,H)
      for(const [i,draw] of Array.from(sheets.values()).entries()){
        g.save()
        g.translate(i%n*256+6,Math.floor(i/n)*128+5)
        g.beginPath();g.rect(-6,-5,256,128);g.clip()
        draw(g,244,118)
        g.restore()
      }
    })
    slide.name=title+' · markings'
    slide.anisotropy=8
    mat.map=slide
    for(const [g,i] of labels){
      const uv=g.attributes.uv
      for(let j=0;j<uv.count;j++){
        uv.setXY(j,(7+(i%n)*256+uv.getX(j)*242)/scale,1-(Math.floor(i/n)*128+6+(1-uv.getY(j))*116)/H)
      }
    }
    const mesh=new T.Mesh(mergeGeometries(labels.map(q=>q[0])),mat)
    mesh.name=title+' · decals';mesh.receiveShadow=true
    for(const [g] of labels)g.dispose()
    root.add(mesh)
  }else mat.dispose()
  for(const part of root.children){
    const k=part.name.split(' ').at(-1)
    if(k==='foil')foilShader(part.material)
    if(k==='skin'){
      const m=part.material
      m.name='Aluminium enamel';m.roughness=.394;m.metalness=.581;m.envMapIntensity=1.24
    }
    if(k==='visor'){
      part.material.dispose()
      part.material=new T.MeshPhysicalMaterial({name:'Smoked glazing',vertexColors:true,
        color:0xffffff,roughness:.127,metalness:.412,ior:1.52,clearcoat:.738,clearcoatRoughness:.107,envMapIntensity:1.68})
    }
  }
  return root
}
export function stencil(str,field='#efe8d7',ink='#262824',top=''){
  return (g,w,h)=>{
    g.fillStyle=field;g.fillRect(-8,-8,w+16,h+16)
    g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle'
    if(top){g.font='bold 26px Arial';g.fillText(top,w*.5,22,w*.916)}
    g.font='bold '+(top?68:81)+'px Arial';g.fillText(str,w*.5,top?76:h*.53,w*.931)
  }
}
export function decalFlag(g,w,h){
  g.fillStyle='#eadfd2';g.fillRect(-8,-8,w+16,h+16)
  g.fillStyle='#b33633';for(let i=0;i<13;i+=2)g.fillRect(0,i*h/13,w,h/13)
  g.fillStyle='#213854';g.fillRect(0,0,w*.418,7*h/13)
  g.fillStyle='#fff2d8'
  for(let i=0;i<9;i++)for(let k=0;k<6-i%2;k++)g.fillRect(5.9+17.2*k+8.6*(i%2),3.05+6.9*i,4,3.35)
}

