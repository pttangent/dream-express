import * as T from 'three'
import {objects,canvasMap} from './objects.js'
import {windows} from './bedroomPlan.js'
import {fabricStrip} from './bedroomAir.js'

const brass=0xb3874e,walnut=0x694329
const rodX=2.46
// Outside bead to outside bead. Distances are measured from the inside
// face of the window surround, leaving the adjacent piers completely free.
export function hems(i,s){
  const [a,b,lo,hi]=windows[i]
  const end=s===1?b:a
  const width=(s>0?.683:.631)*[1,s>0?.608:.66,.609,.55,.667][i]
  const foot=[[.285,.735],[1.111,.979],[1.037,1.132],[.901,.921],[1.032,.958]][i][s>0?1:0]
  return {s,i,end,width,foot,head:hi+.068,low:lo,high:hi,folds:i<2?8:6,
    limit:i===0&&s>0?2.356:i===1?2.308:i===2?2.341:2.24}
}

// The geometry used by the clearance check and the renderer is identical.
// For every horizontal row z is monotonic, even under peak wind. Folds
// cannot reverse, turn inside out or slide behind the pole.
export function panelShape({s,i,end,width,foot,head,folds,limit}){
  const nx=folds*16,ny=48,mesh=new T.PlaneGeometry(1,1,nx,ny)
  const P=mesh.attributes.position
  const rest=new Float32Array(P.count*3)
  for(let j=0,k=0;j<=ny;j++){
    const v=j/ny
    const gather=.753+.315*v+.072*Math.sin(v*5.3+i*1.3)
    for(let l=0;l<=nx;l++,k++){
      const u=l/nx
      // Top pin positions remain periodic. Below the pins the pleats relax
      // asymmetrically under gravity, with a second small diagonal crease.
      const phi=Math.PI*2*folds*u+v*(1.44*Math.sin(3.2*u+v*4+i)+1.89*Math.sin(u*8.4+i+s*1.7)
        +1.47*Math.cos(3*v+u*2.8)+.46*Math.sin(15*u-5.4*v+i))
      const fullness=.83+.246*Math.sin(11.3*u+v*5.22+i+s)+.121*Math.cos(16.4*u-1.3*v+i)
      const ruffle=Math.sin(phi)+.113*Math.sin(phi*2.0)
      const arc=.045*Math.sin(3.6*v+i*.7)*v+.021*v*Math.sin(7*u+i*.8)
      const x=rodX+(.039+.005*v)*fullness*ruffle-arc-.041*v*v
           -.044*v*Math.sin(v*3.14)*(1.+Math.sin(6*u+i))*.5-.009*v*Math.sin(8*v+17*u+s)
      const y=head-v*(head-foot)-.008*(1-Math.cos(phi))*(1-v)
           +v*v*(.006*Math.sin(phi+.391)+.019*Math.cos(u*6.2+i*.78)+.019*(u-.44)+.012*Math.sin(14*u+i*3))
      const z=end+s*(.035-width*u*gather-.096*v*v+.075*Math.sin(v*5.25)*(.2+.79*u)-.036*v*Math.sin(3*v+.97*i)+.011*v*Math.cos(9.*u-5.*v))
      rest[k*3]=x;rest[k*3+1]=y;rest[k*3+2]=z
    }
  }
  const strip=fabricStrip(i,s,{h:head-foot,folds})
  strip.bind(rest,nx,ny)
  P.setUsage(T.DynamicDrawUsage)
  // Bilinear displacements preserve the high-frequency weave and pleats.
  // The window jamb, sill and screen casings are unilateral hard stops.
  const near=i===0&&s<0
  let narrow=1
  function squeeze(k){narrow=k;deform()}
  function deform(pressure,slide){
    const {n,m,stride,offset,across,up}=strip
    const lerp=T.MathUtils.lerp
    for(let j=0,k=0;j<=ny;j++){
      const v=j/ny,q=v*n,h=Math.min(n-1,Math.floor(q)),Y=q-h
      for(let l=0;l<=nx;l++,k++){
        const u=l/nx,p=u*m,r=Math.min(m-1,Math.floor(p)),X=p-r
        const a=h*stride+r,b=a+stride
        const interp=field=>lerp(lerp(field[a],field[a+1],X),lerp(field[b],field[b+1],X),Y)
        const dx=pressure===undefined?interp(offset):pressure*v**1.3
        const dz=slide===undefined?interp(across):slide*v**1.3
        const dy=pressure===undefined?interp(up):(dx*dx+dz*dz)*.59
        const panelX=rest[k*3]+dx
        const clearance=panelX-(near?2.081:limit)
        const x=near?2.081:limit
        const inner=x+.5*(clearance+Math.sqrt(clearance*clearance+.000018))
        const gap=2.543-inner
        const resolvedX=2.543-.5*(gap+Math.sqrt(gap*gap+.000034))
        P.setXYZ(k,resolvedX,rest[k*3+1]+dy,end+(rest[k*3+2]-end)*narrow-s*dz)
      }
    }
    P.needsUpdate=true;mesh.computeVertexNormals()
  }
  deform()
  mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.39
  return {mesh,strip,deform,squeeze}
}

function lace(){
  const t=canvasMap(256,256,(g,w,h)=>{
    g.fillStyle='#151515';g.fillRect(0,0,w,h)
    // Dotted-swiss embroidery with a tiny six-leaf rosette.
    g.strokeStyle='#bead9c';g.lineWidth=2.25
    for(const [x,y] of [[128,128],[0,0],[0,256],[256,256],[256,0]]){
      g.save();g.translate(x,y)
      for(let k=0;k<6;k++){
        g.rotate(Math.PI/3)
        g.beginPath();g.ellipse(0,-14,6.4,12,0,0,Math.PI*2);g.stroke()
        g.fillStyle='#ffffff';g.beginPath();g.arc(0,-30,2,0,Math.PI*2);g.fill()
      }
      g.fillStyle='white';g.beginPath();g.arc(0,0,5.5,0,Math.PI*2);g.fill()
      g.restore()
    }
    for(let y=0;y<16;y++)for(let x=0;x<16;x++)if((x+y)%2===0){
      g.fillStyle='#989898';g.beginPath();g.arc(8+x*16,8+y*16,2.5,0,Math.PI*2);g.fill()
    }
  },false)
  t.wrapS=t.wrapT=T.RepeatWrapping
  return t
}

function voile(pattern,spec,linen,sunny){
  const {width,head,foot,low,high}=spec
  const material=new T.MeshStandardMaterial({
    name:'Window · gathered flax voile',color:0xead8b8,side:T.DoubleSide,
    roughness:.89,transparent:true,depthWrite:false,opacity:.5,
    normalMap:linen.n,normalScale:new T.Vector2(.29,.29),
    aoMap:linen.ao,aoMapIntensity:.42,roughnessMap:linen.rough
  })
  // Glass and veil are separate layers. Use ambient radiance from the
  // backside as a transmitted term even on the unlit side of a pleat.
  const dims=new T.Vector4(width*2.46,(head-foot),low,high)
  material.onBeforeCompile=shader=>{
    shader.uniforms.sewing={value:pattern}
    shader.uniforms.voileSize={value:dims};shader.uniforms.sunny=sunny
    shader.vertexShader='varying vec2 warp;uniform vec4 voileSize;\n'+shader.vertexShader
      .replace('#include <uv_vertex>',`#include <uv_vertex>
        warp=uv;
        vNormalMapUv=uv*voileSize.xy/vec2(.271,.2713);
        vAoMapUv=vNormalMapUv;vRoughnessMapUv=vNormalMapUv;`)
    shader.fragmentShader='varying vec2 warp;uniform sampler2D sewing;uniform vec4 voileSize;uniform float sunny;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec2 rim=min(warp,1.-warp)*voileSize.xy;
        vec2 mm=warp*voileSize.xy;
        float cloth=texture2D(sewing,mm/.137).r;
        float doubleHem=1.-smoothstep(.021,.024,rim.x)*smoothstep(.042,.046,rim.y);
        float pintuck=1.-smoothstep(.0002,.0019,min(abs(rim.y-.039),abs(rim.x-.019)));
        float thread=clamp(.07*(texture2D(normalMap,vNormalMapUv).r-.45)*6.,-.1,.15);
        float eyeDot=abs(dot(normalize(vViewPosition),normal));
        float fold=1.-smoothstep(.17,.97,eyeDot);
        float thickness=texture2D(aoMap,vAoMapUv).r;
        float cover=clamp(.334+fold*.234+.67*cloth+thread+.172*doubleHem+.2*pintuck+
          .181*(1.-thickness),.206,.972);
        float transmit=smoothstep(voileSize.z-.11,voileSize.z+.35,dWorld.y);
        float hot=exp(-pow(abs(dWorld.y-voileSize.w+.77)*1.18,2.));
        vec3 backLight=mix(vec3(.155,.084,.048),vec3(.94,.536,.237),transmit);
        vec3 daylight=normalize(uSun);
        float incidence=abs(dot(inverseTransformDirection(normal,viewMatrix),daylight));
        float rimLight=pow(max(0.,dot(normalize(dWorld-cameraPosition),daylight)),8.);
        float castY=dWorld.y+(2.63-dWorld.x)*daylight.y/max(.4,daylight.x);
        float slat=.5+.5*cos((voileSize.w-.064-castY)*120.83);
        float inShade=smoothstep(voileSize.w-.92,voileSize.w-.84,castY)*smoothstep(.42,.96,slat);
        float soft=1.-.192*inShade-.42*smoothstep(voileSize.w-.08,voileSize.w+.14,castY);
        float wave=.5+.5*sin(7.0*warp.y+warp.x*5.7);
        float pore=.63*incidence+.28*wave;
        vec3 silk=backLight*(.164+.684*pore+.256*hot)*soft*mix(.79,1.,thickness);
        silk+=vec3(1.331,.508,.137)*(.12+.67*incidence)*hot*soft*(.149+rimLight);
        // Keep the contrast of the blinds behind the veil soft, including
        // areas where narrow plies are folded back on themselves.
        outgoingLight=outgoingLight*mix(.62,.226,sunny)+sunny*silk*(.769+.8*thread-.2*doubleHem+.461*cloth);
        diffuseColor.a=cover;
        #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>'flax-voile-05'
  return material
}

function pane(scene,win,i,sunny){
  const [a,b,low,high]=win
  const material=new T.MeshPhysicalMaterial({
    name:'Sash · wavering soda lime glass',color:0xf4d8ae,roughness:.11,ior:1.52,metalness:0,
    transparent:true,opacity:.126,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.25
  })
  material.forceSinglePass=true
  material.onBeforeCompile=shader=>{
    shader.uniforms.sunny=sunny
    shader.vertexShader='varying vec2 paneUV;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\npaneUV=uv;')
    shader.fragmentShader='varying vec2 paneUV;uniform float sunny;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 edge=min(paneUV,1.-paneUV);
      float rim=exp(-min(edge.x,edge.y)*47.);
      float specks=fract(sin(dot(floor(paneUV*1370.),vec2(94.237,75.71)))*312.829);
      float haze=pow(max(0.,dot(normalize(dWorld-cameraPosition),normalize(uSun))),35.);
      float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
      vec3 sheen=vec3(1.13,.597,.25)*haze;
      outgoingLight=outgoingLight*(.56+grazing)+(vec3(.35,.26,.144)+sheen*1.31)*sunny;
      diffuseColor.a=.083+.114*rim+.038*haze+.12*grazing+.145*smoothstep(.969,.997,specks);diffuseColor.a*=mix(.22,1.,sunny);
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>'storm-sash'
  const m=new T.Mesh(new T.PlaneGeometry(b-a,high-low),material)
  m.position.set(2.811,(low+high)/2,(a+b)/2);m.rotation.y=-Math.PI/2
  m.name='Glazing '+i;m.renderOrder=1;scene.add(m)
}

export function curtains(scene,air,tex){
  const b=objects(scene,'Venetian blinds · aged rails and carriers')
  const pattern=lace(),all=[]
  windows.forEach((win,i)=>{
    const [a,d,low,top]=win,y=top+.105,z0=a-.063,z1=d+.063
    for(const s of [-1,1]){
      const z=s<0?a+.021:d-.021
      b.box(0xaa8058,2.851,(top+low)/2,z,.157,top-low,.043,.005,'wood')
      b.box(0xeed5a5,2.636,(top+low)/2,z-s*.052,.04,top-low+.029,.021,.005,'wood')
    }
    for(const k of [top-.016,low+.016])b.box(0xb98d63,2.856,k,(a+d)/2,.153,.042,d-a-.08,.004,'wood')
    b.cyl(brass,rodX,y,(z0+z1)*.5,.011,.011,z1-z0,'steel',[Math.PI/2,0,0])
    b.box(walnut,2.618,top-.03,(a+d)/2,.079,.04,d-a-.071,.007,'wood')
    for(const s of [-1,1]){
      const z=s<0?z0:z1
      b.bulb(brass,[rodX,y,z],.022,'steel')
      b.wire(walnut,[[2.726,y-.056,z],[2.602,y-.056,z],[rodX+.029,y-.035,z],[rodX,y,z]],.01,'steel',11)
      b.cyl(brass,2.73,y-.056,z,.029,.029,.019,'steel',[0,0,Math.PI/2])
      const spec=hems(i,s),shape=panelShape(spec)
      const panel=new T.Mesh(shape.mesh,voile(pattern,spec,tex.fabric.lace,air.sunny))
      panel.name='Voile '+i+' '+s
      panel.userData.strip=shape.strip;panel.userData.squeeze=shape.squeeze
      panel.receiveShadow=true;panel.renderOrder=3
      panel.userData.excludeProbe=false
      scene.add(panel)
      const pos=shape.mesh.attributes.position
      for(let k=0;k<=spec.folds;k++){
        const u=16*k
        const z=pos.getZ(u)
        b.solid(new T.TorusGeometry(.023,.003,6,18),brass,[rodX,y,z],[0,0,0],'steel')
        b.box(brass,rodX,y-.031,z,.0065,.02,.009,.001,'steel')
      }
      all.push({...shape,panel,z})
    }
    const h=win[0]<-5?14:i===0?17:13
    const L=h*.052+.033
    for(let j=0;j<3;j++){
      const z=a+(d-a)*(j+.22)/2.44
      for(const x of [2.602,2.659])b.cyl(0xe2c8a5,x,top-L/2,z,.0025,.0025,L,'fabric',undefined,6)
    }
    b.box(0xa7784f,2.63,top-L,(a+d)/2,.046,.019,d-a-.073,.003,'wood')
    const cordZ=d-.091
    for(let j=0;j<2;j++){
      const h=L+.241+.046*j
      b.cyl(0xe4cda5,2.593,top-h/2,cordZ-.013*j,.0017,.0017,h,'fabric',undefined,6)
      b.bulb(0x86592e,[2.593,top-h,cordZ-.013*j],[.008,.017,.008],'wood')
    }
    pane(scene,win,i,air.sunny)
  })
  b.finish()
  let frame=0
  return {
    tick(t,cam){
      frame++
      for(const drape of all){
        drape.strip.tick(t,air)
        if(air.state.step>0&&(!cam||Math.abs(cam.position.z-drape.z)<4||frame%4===0))drape.deform()
      }
    },
    dispose(){pattern.dispose()}
  }
}
