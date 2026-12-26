import * as T from 'three'
import {scan} from './surface.js'
import {parallax,mallPanels} from './mallOptics.js'

// A single rolled, hollow moulding. The tunnel opens gradually: each meridian
// ends at a different arclength. Below the opening it becomes the spillway.
const yaw=-1.237,c=Math.cos(yaw),s=Math.sin(yaw),X=1.187,Z=.169,Y=1.457
const rx=.622,ry=.755,rim=.094,L=1.198
const sat=x=>Math.max(0,Math.min(1,x))
const ease=x=>{x=sat(x);return x*x*(3-2*x)}
const world=(x,y,z)=>[X+c*x+s*z,y,Z-s*x+c*z]
function slideY(z){
  if(z<0)return Y-.395*z+.058*z*z
  const u=z/L
  return Y-.34*u*(1.55-.55*u)
}
export function tubeLaunch(w){
  return [world(w,slideY(-.555)-.41,-.555),[1.12*s,-.4,1.12*c]]
}
function rings(n,lod){
  const sections=[]
  function section(fn){sections.push(Array.from({length:n},(_,i)=>{
    const a=2*Math.PI*i/n,h=Math.sin(a),v=Math.cos(a)
    const len=L*ease((-v-.038)/.962)
    const [z,thickness,inside,outer=0]=fn(len)
    const width=rx+thickness+.148*ease(z/L)
    let x=h*width,y=slideY(z)+v*(ry+thickness)
    if(z<0)y-=(-z)*(.359-.039*z)*ease((v+1)*.98)
    // The exterior flares towards the floor and covers the whole base.
    if(outer>0&&v<0){
      const flare=ease(outer*5.5)
      const flat=1.-Math.pow(-v,14)
      x=x+(Math.sign(h)*(rx+2*rim)*Math.sqrt(flat)-x)*flare
      y=y+(Y-Math.pow(-v,.45)*(Y+.16)-y)*flare
    }
    const tint=inside?ease((z+.145)/.104):1
    return {p:world(x,y,z),across:h,run:z,face:inside?1:0,weld:thickness,tint,light:inside?.025+.975*ease((z+.862)/.907):1}
  }))}
  for(let j=0;j<lod;j++)section(()=>[-1.28+1.26*j/lod,0,true])
  for(let j=0;j<lod;j++)section(len=>[-.02+(.02+len)*j/lod,0,true])
  for(let j=0;j<=lod;j++)section(len=>[len+rim*Math.sin(j*Math.PI/lod),rim*(1-Math.cos(j*Math.PI/lod)),false])
  for(let j=1;j<=lod;j++)section(len=>[len-(len+2.22)*j/lod,2*rim,false,j/lod])
  return sections
}
export function collisionHull(fn){
  const n=28,rows=rings(n,5)
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
    const k=(i+1)%n
    const a=rows[j-1][i],b=rows[j-1][k],c=rows[j][k],d=rows[j][i]
    fn([a.p,b.p,c.p,d.p],a.tint<.5)
  }
}
export function chutePlan(p){
  p.material('slide',0xfbb42c,'paint',.21)
  p.material('throat',0x941d17,'paint',.35)
  collisionHull((quad,inner)=>p.quad(inner?'throat':'slide',quad,{proxy:true,detail:true}))
  // Secondary shell bridges the tube base to the pool floor.
  p.trim('slide',[1.715,.19,-.055],[1.165,.39,1.46],{proxy:true})
  p.obstacles.push([.69,-.48,2.32,1.035],[1.29,-1.26,2.32,-.48],[.42,.43,1.14,1.135])
}
export function chute(scene){
  const n=112,rows=rings(n,27)
  const g=new T.BufferGeometry(),pos=[],colors=[],idx=[],uv=[]
  const golden=new T.Color(0xf8ae1d),red=new T.Color(0xab2119),mix=new T.Color()
  for(let j=0;j<rows.length;j++)for(let i=0;i<n;i++){
    const {p,tint,light,across,run,face,weld}=rows[j][i]
    uv.push(across,run,face,weld)
    pos.push(...p)
    mix.copy(red).lerp(golden,tint).multiplyScalar(light)
    colors.push(mix.r,mix.g,mix.b)
    if(j){
      const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n
      idx.push(a,b,b+n,a,b+n,a+n)
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('castLine',new T.Float32BufferAttribute(uv,4))
  g.setIndex(idx);g.computeVertexNormals()
  const mat=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.236,metalness:0,clearcoat:.31,clearcoatRoughness:.16,envMapIntensity:.78,side:T.DoubleSide})
  mat.onBeforeCompile=sh=>{
    sh.uniforms.uSlide={value:scan('paint')}
    sh.vertexShader='attribute vec4 castLine; varying vec4 forming;\n'+sh.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n forming=castLine;')
    sh.fragmentShader=mallPanels+`
      varying vec4 forming;
      uniform sampler2D uSlide;
      vec3 bumpHDPE(vec3 n,vec3 pos,float h){
        vec3 a=dFdx(pos),b=dFdy(pos),u=cross(b,n),v=cross(n,a);
        float area=dot(a,u);
        return normalize(n-(u*dFdx(h)+v*dFdy(h))*sign(area)/max(1.e-11,abs(area)));
      }
    `+sh.fragmentShader.replace('#include <envmap_physical_pars_fragment>',parallax('.80',.88))
     .replace('#include <normal_fragment_maps>',`
      vec2 roll=vec2(forming.x*.69+.071*dWorld.y,forming.y);
      vec2 uvPE=dWorld.zy+vec2(.33,-.56)*dWorld.x;
      float travel=forming.z*smoothstep(.212,.74,inverseTransformDirection(normal,viewMatrix).y)*(1.-smoothstep(.236,.68,abs(forming.x)));
      vec3 pat=texture2D(uSlide,uvPE*1.534).rgb-.5;
      vec3 abrasion=texture2D(uSlide,roll*vec2(8.24,.682)).rgb-.5;
      vec3 orangePeel=texture2D(uSlide,uvPE*12.87).rgb-.5;
      float aa=max(.00076,fwidth(forming.w));
      float line=(1.-smoothstep(.00036,.00099+aa,abs(forming.w-.102)))*min(1.,.0026/aa);
      float height=.00054*pat.b+.000054*orangePeel.b+.00038*line+.000072*travel*abrasion.r;
      normal=bumpHDPE(normal,-vViewPosition,height);
      roughnessFactor=clamp(roughnessFactor+pat.g*.38+.16*orangePeel.g+.072*line+(.036+.37*abrasion.g)*travel,.133,.5);
      diffuseColor.rgb*=1.+pat.r*.27+orangePeel.r*.11-.091*line;
      diffuseColor.rgb+=vec3(.052,.057,.054)*travel*max(.004,abrasion.g+.045);
    `).replace('#include <clearcoat_normal_fragment_maps>',`
      #include <clearcoat_normal_fragment_maps>
      clearcoatNormal=normalize(mix(clearcoatNormal,normal,.77));
    `).replace('#include <opaque_fragment>',`
      float wine=smoothstep(.020,.205,diffuseColor.g);
      vec3 fill=lightField(dWorld+worldN*.28,worldN)*diffuseColor.rgb;
      vec3 r=reflect(normalize(dWorld-cameraPosition),worldN);
      float glint=lampReflection(dWorld,r,roughnessFactor*.91);
      outgoingLight+=vec3(.55,.485,.431)*glint;
      outgoingLight+=.421*fill+.086*diffuseColor.rgb*lightField(vec3(dWorld.x-1.,1.4,dWorld.z),vec3(0,1,0));
      float foot=smoothstep(.29,.875,dWorld.y);
      float side=1.-smoothstep(.04,.17,2.32-abs(dWorld.x));
      outgoingLight=mix(totalDiffuse+totalSpecular*.11,outgoingLight,wine)*(.66+.34*foot)*(1.-side*.35);
      #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=> 'golden-tunnel'
  const m=new T.Mesh(g,mat)
  m.name='螺旋滑梯 / HDPE';m.castShadow=m.receiveShadow=true
  m.userData.chute=m.userData.barrier=true
  scene.add(m)
  const disk=new T.CircleGeometry(.667,64)
  const cap=new T.Mesh(disk,new T.MeshBasicMaterial({color:0x240307,side:T.DoubleSide}))
  cap.material.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec2 disk;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n disk=uv-.5;')
    sh.fragmentShader='varying vec2 disk;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=.18+.82*smoothstep(-.38,.24,-disk.x-disk.y);
      #include <opaque_fragment>`)
  }
  cap.position.set(...world(0,Y+.085,-.772));cap.rotation.y=yaw
  cap.scale.y=1.192;cap.userData.chute=cap.userData.barrier=true
  scene.add(cap)
}
