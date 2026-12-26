import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {pad,landing,tile,dyes} from './padLayout.js'
import {scan} from './surface.js'
import {random} from './plan.js'

// A closed puzzle contour, with a 1.2 mm reveal shared by adjacent pieces.
// Each edge is sampled in canonical room coordinates before winding so a
// tab and the opposing socket use the exact same mould.
function mould(mask){
  const {w,d}=pad,points=[]
  function edge(side,len,reverse){
    const corners=[]
    const point=(x,h)=>{
      const p=side===0?[x,0-h]:side===1?[w+h,x]:side===2?[x,d-h]:[h,x]
      corners.push(new T.Vector2(...p))
    }
    point(0,0)
    if(!(mask&(1<<side))){
      const pitch=len/6
      for(let k=0;k<6;k++){
        // Six squat dovetails, eased at the neck and the outer corners.
        const centre=pitch*(k+.5)
        for(const [u,v] of [[-.246,0],[-.204,.028],[-.19,.069],[-.237,.284],[-.227,.337],[-.196,.352],[.196,.352],[.227,.337],[.237,.284],[.19,.069],[.204,.028],[.246,0]])
          point(centre+u*pitch,v*pitch)
      }
    }
    point(len,0)
    if(reverse)corners.reverse()
    points.push(...corners.slice(0,-1))
  }
  edge(0,w,false);edge(1,d,false);edge(2,w,true);edge(3,d,true)
  const n=points.length
  const positions=[],indices=[],colors=[],normals=[]
  const inset=points.map((b,k)=>{
    const a=points[(k+n-1)%n],c=points[(k+1)%n]
    const u=b.clone().sub(a).normalize(),v=c.clone().sub(b).normalize()
    return new T.Vector2(-u.y-v.y,u.x+v.x).multiplyScalar(1/(1+u.dot(v)))
  })
  // The top edge is rolled down towards a denser, darker closed-cell side.
  for(const [offset,h,ao,t] of [[.00182,0,1,0],[.00062,-.00156,.77,1.21],[.00062,-.022,.36,1.57]]){
    for(let i=0;i<n;i++){
      const dir=inset[i],p=points[i].clone().addScaledVector(dir,offset)
      const angle=Math.sin(t)/dir.length()
      positions.push(p.x,h,p.y)
      colors.push(ao,ao,ao);normals.push(-dir.x*angle,Math.cos(t),-dir.y*angle)
    }
  }
  const top=points.map((v,k)=>v.clone().addScaledVector(inset[k],.00182))
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(top,[]))indices.push(c,b,a)
  for(const offset of [0,n])for(let i=0;i<n;i++){
    const a=i+offset,b=(i+1)%n+offset
    indices.push(a,b,b+n,a,b+n,a+n)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  return g
}

function foamMaterial(solver){
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,envMapIntensity:.42})
  const feet=solver.actor.legs
  material.onBeforeCompile=sh=>{
    sh.uniforms.uFoam={value:scan('lime')}
    sh.uniforms.ankles={value:feet.map(l=>l.ankle)}
    sh.uniforms.toes={value:feet.map(l=>l.toe)}
    sh.uniforms.hips={value:solver.actor.hips}
    sh.fragmentShader=`
    uniform sampler2D uFoam;
    uniform vec3 ankles[2],toes[2],hips;
    float shadowUnderFoot(vec3 p,vec3 a,vec3 b){
      vec3 d=b-a;vec3 off=p-a;float t=clamp(dot(off,d)/max(dot(d,d),.001),0.,1.);
      vec3 gap=off-d*t;return exp(-dot(gap.xz,gap.xz)*160.-24.*max(0.,abs(gap.y)-.075));
    }
    vec3 foamBump(vec3 n,vec3 pos,float h){
      vec3 a=dFdx(pos),b=dFdy(pos),u=cross(b,n),v=cross(n,a);
      float area=dot(a,u);
      return normalize(n-(u*dFdx(h)+v*dFdy(h))*sign(area)/max(1.e-10,abs(area)));
    }
    `+sh.fragmentShader.replace('#include <normal_fragment_maps>',`
      vec2 st=dWorld.xz;
      vec3 patina=texture2D(uFoam,st/.49).rgb-.48;
      vec3 pores=texture2D(uFoam,st/.094).rgb-.51;
      // A staggered orthogonal chevron embossing, band-limited by the
      // projected pixel size so the millimetre ridges fade into the distance.
      vec2 q=mat2(.707107,.707107,-.707107,.707107)*st/.0073;
      vec2 a=fract(q)-.5;
      vec2 s=mod(floor(q),2.);
      vec2 f=abs(s.x-s.y)>.5?a.yx:a.xy;
      float fade=1.-smoothstep(.22,.78,max(length(dFdx(q)),length(dFdy(q))));
      float tooth=1.-smoothstep(.12,.233,length(vec2(f.x,max(0.,abs(f.y)-.197))));
      float h=fade*(.00049*tooth+.00014*pores.b)+.00031*patina.b;
      normal=foamBump(normal,-vViewPosition,h);
      float press=1.-.19*fade*(1.-tooth);
      roughnessFactor=clamp(roughnessFactor+.22*pores.g+.21*patina.g-.078*tooth*fade,.39,.97);
      diffuseColor.rgb*=press*(1.+.24*patina.r+pores.b*.21);
      diffuseColor.rgb+=vec3(.009)*max(0.,patina.g+.26);
    `).replace('#include <opaque_fragment>',`
      vec3 offset=hips-dWorld;
      float human=1.-.23*exp(-3.8*dot(offset.xz,offset.xz));
      for(int i=0;i<2;i++)human*=1.-.78*shadowUnderFoot(dWorld,ankles[i],toes[i]);
      float wallDist=min(2.32-abs(dWorld.x),min(4.-dWorld.z,dWorld.z+15.));
      float edge=1.-.38*exp(-max(wallDist,0.)*15.);
      float stepEdge=length(max(abs(dWorld.xz-vec2(-1.74,-1.640625))-vec2(.58,.890625),vec2(0.)));
      if(dWorld.y<.05)edge*=1.-.53*exp(-stepEdge*14.);
      outgoingLight*=human*edge;
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=> 'eva-micro-tread'
  return material
}
export function foamShell(scene,mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.74})){
  const rand=random(143)
  const {w,d,nx,nz,height}=pad,{x0,x1,z0,z1,top}=landing
  const parts=new Map()
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const raised=i<2&&j>=8&&j<11
    const mask=raised?((i===0?8:2)|(j===8?4:j===10?1:0)):
      ((i===0?8:i===nx-1?2:0)|(j===0?4:j===nz-1?1:0))
    if(!parts.has(mask))parts.set(mask,[])
    parts.get(mask).push([i*w-2.32,raised?top:height,4-(j+1)*d,dyes[tile(i,j)]])
  }
  for(const [mask,list] of parts){
    const g=mould(mask)
    const m=new T.InstancedMesh(g,mat,list.length)
    const matrix=new T.Matrix4(),tint=new T.Color()
    for(let i=0;i<list.length;i++){
      const [x,y,z,c]=list[i]
      m.setMatrixAt(i,matrix.makeTranslation(x,y+rand()*.00037,z))
      m.setColorAt(i,tint.setHex(c).multiplyScalar(.92+rand()*.1))
    }
    m.receiveShadow=true
    m.name='EVA 拼接墊 · 22 mm'
    scene.add(m)
  }
  // Upholstered step under the first window. The same floor material is
  // exposed here even when the rest of the pit is full.
  const g=new RoundedBoxGeometry(x1-x0,top-.022,z1-z0,4,.016)
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0xeea632,roughness:.44,bumpMap:scan('paint'),bumpScale:.0009}))
  m.position.set(.5*(x0+x1),.5*(top-.022),.5*(z0+z1))
  m.name='靠窗軟墊';m.userData.barrier=m.castShadow=m.receiveShadow=true
  scene.add(m)
}

export function foam(scene,solver,orb){
  foamShell(scene,foamMaterial(solver))
  const {height}=pad,{x1,z0,z1,top}=landing
  // Analytic contact penumbra beneath each rolling sphere. Reuse the same
  // uploaded positions, skipping high balls before rasterisation.
  const plane=new T.PlaneGeometry(2,2)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(plane.index);geometry.setAttribute('position',plane.attributes.position)
  geometry.setAttribute('orb',orb);geometry.instanceCount=solver.count
  const shadow=new T.Mesh(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,side:T.BackSide,
    vertexShader:`attribute vec4 orb;varying vec2 uvp;varying float weight;
    void main(){
      float y=orb.x<${x1}&&orb.z>${z0}&&orb.z<${z1}&&orb.y>${top}?${top}:${height};
      float gap=orb.y-orb.w-y;
      weight=exp(-11.*max(0.,gap));
      if(weight<.08){gl_Position=vec4(2.,2.,2.,1.);return;}
      uvp=position.xy;
      vec2 p=orb.xz+uvp*(orb.w*1.54+gap*.31);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,y+.00067,p.y,1.);
    }`,
    fragmentShader:`varying vec2 uvp;varying float weight;
    void main(){float q=dot(uvp,uvp);gl_FragColor=vec4(.004,.001,.002,weight*.78*max(0.,exp(-3.8*q)-.022));}`
  }))
  shadow.name='球池接觸陰影';shadow.frustumCulled=false;shadow.renderOrder=-1
  scene.add(shadow)
  return shadow
}
