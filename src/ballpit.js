import * as T from 'three'
import {random} from './plan.js'
import {bytes} from './download.js'
import {foam} from './foam.js'
import {STEP,Pit,BALL_COUNT} from './pitPhysics.js'
import {pigments,hues} from './pitFinish.js'
import {tubeLaunch} from './chute.js'
import {scan} from './surface.js'
import {mallPanels,parallax} from './mallOptics.js'

// Each instance is rendered as a true analytic sphere. The tangent quad only
// bounds the rays. The shader intersects those rays, writes the correct depth,
// and supplies the surface normal to Three's standard PBR lighting path.
// This avoids spending millions of vertices on the ball bed (2 tris / ball).
function plastic(neighbours,actor,samples){
  const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.30,metalness:.012,envMapIntensity:.432})
  material.alphaToCoverage=samples>1
  const seq=Array.from({length:neighbours},(_,i)=>i)
  const vary='varying vec4 centerRadius;varying vec3 pigment,axis;\n'+seq.map(i=>'varying vec3 contact'+i+';').join('\n')
  material.onBeforeCompile=sh=>{
    sh.uniforms.uPlastic={value:scan('paint')}
    sh.uniforms.uHip={value:actor.hips}
    sh.uniforms.uKnees={value:[actor.legs[0].knee,actor.legs[1].knee]}
    sh.vertexShader=vary+'\nattribute vec4 orb;attribute vec3 dye,pole;\n'+seq.map(i=>'attribute vec3 near'+i+';').join('\n')+'\n'+sh.vertexShader
     .replace('#include <begin_vertex>',`
        vec3 transformed=orb.xyz;
        // up in the tube the bake has only a solid block: take the light from beside it
        dWorld=orb.xyz+vec3(.80,-.30,0.)*smoothstep(2.12,2.36,orb.y);dAtlas=vec2(-1.);
        pigment=dye;axis=pole;
        ${seq.map(i=>'contact'+i+'=near'+i+';').join('\n')}
     `).replace('#include <project_vertex>',`
        vec4 mvPosition=modelViewMatrix*vec4(orb.xyz,1.);
        vec3 center=mvPosition.xyz;
        centerRadius=vec4(center,orb.w);
        float d2=dot(center,center);
        vec3 towards=normalize(center);
        vec3 a=normalize(cross(towards,abs(towards.y)>.98?vec3(1,0,0):vec3(0,1,0)));
        vec3 b=cross(a,towards);
        float halfSize=orb.w*sqrt(d2/max(.00005,d2-orb.w*orb.w));
        mvPosition.xyz+=halfSize*(position.x*a+position.y*b);
        gl_Position=projectionMatrix*mvPosition;
     `)
    sh.fragmentShader=vary+mallPanels+`
      uniform highp mat4 projectionMatrix;
      uniform vec3 uHip,uKnees[2];
      uniform sampler2D uPlastic;
      // The solid angle of another sphere, projected into this patch's
      // hemisphere. Separations are in units of the neighbouring radius.
      float attenuation(vec3 other,vec3 n){
        vec3 d=other-n;
        float inv=inversesqrt(max(1.,dot(d,d)));
        return max(dot(n,d),0.)*inv*inv*inv;
      }
      `+sh.fragmentShader
      .replace('#include <envmap_physical_pars_fragment>',parallax('.64',.59))
      .replace('#include <clipping_planes_fragment>',`
        vec3 eyeRay=normalize(-vViewPosition);
        vec3 centre=centerRadius.xyz;
        float t=dot(eyeRay,centre);
        vec3 delta=t*eyeRay-centre;
        float disc=centerRadius.w*centerRadius.w-dot(delta,delta);
        // Hardware MSAA covers triangle edges. The true contour is inside
        // this quad, so integrate its signed distance over the pixel too.
        #ifdef ALPHA_TO_COVERAGE
          float span=max(.0000001,length(vec2(dFdx(disc),dFdy(disc))));
          float mask=clamp(.5+disc/span,0.,1.);
          if(mask<=.0||t<=0.)discard;
        #else
          if(disc<0.||t<=0.)discard;
        #endif
        vec3 point=eyeRay*(t-sqrt(max(0.,disc)));
        vec4 clip=projectionMatrix*vec4(point,1.);
        gl_FragDepth=.5*(1.+clip.z/clip.w);
        vec3 sphereN=normalize(point-centre);
      `).replace('#include <normal_fragment_begin>',`
        vec3 normal=sphereN;
        vec3 nonPerturbedNormal=normal;
        vec3 ballN=inverseTransformDirection(normal,viewMatrix);
        float mould=dot(ballN,axis);
        float footprint=max(.002,fwidth(mould));
        float seam=(1.-smoothstep(.0015,.005+footprint,abs(mould)))*min(1.,.013/footprint);
        float ring=length(ballN-axis);
        float gateFade=1.-smoothstep(.015,.092,footprint);
        float sprue=(1.-smoothstep(.014,.029+footprint,ring))*gateFade;
        float annulus=(1.-smoothstep(.001,.006+footprint,abs(ring-.032)))*gateFade;
        vec3 east=normalize(cross(axis,abs(axis.y)>.975?vec3(1,0,0):vec3(0,1,0)));
        vec2 shellUV=vec2(mould,dot(east,ballN))*.24+axis.zy;
        vec3 scuff=texture2D(uPlastic,shellUV).rgb-.5;
        vec3 surface=texture2D(uPlastic,shellUV*3.8).rgb-.5;
        float wear=max(0.,scuff.r-.057)*.171;
        float seamRoll=(mould>0.?1.:-1.)*seam*.069;
        vec3 tang=axis-mould*ballN;
        vec3 slope=tang*seamRoll+(ballN-axis)*(1.18*annulus-2.88*sprue);
        slope+=(east*surface.g+cross(axis,east)*scuff.b)*.032;
        ballN=normalize(ballN+slope);
        normal=normalize(mat3(viewMatrix)*ballN);
        roughnessFactor=clamp(roughnessFactor+.037*axis.x+.133*seam+.1*sprue+scuff.g*.49+surface.g*.255,.18,.71);
        diffuseColor.rgb*=pigment*(1.-.145*seam+scuff.r*.23-.22*sprue+.087*annulus);
        diffuseColor.rgb+=wear+vec3(.013,.008,.009)*(.83+.56*axis.x);
        float shade=${seq.map(i=>'attenuation(contact'+i+',ballN)').join('+')};
      `).replace('#include <opaque_fragment>',`
        vec3 reflected=reflect(inverseTransformDirection(eyeRay,viewMatrix),ballN);
        vec3 pt=dWorld+ballN*centerRadius.w;
        float detail=lampReflection(pt,reflected,roughnessFactor*(1.09+.19*axis.z));
        detail*=clamp(.205-.351*(roughnessFactor-.293)+.045*axis.x,.07,.27);
        float ao=exp(-1.54*shade);
        vec2 hipDelta=pt.xz-uHip.xz;
        vec3 da=pt-uKnees[0],db=pt-uKnees[1];
        float limb=min(dot(da,da),dot(db,db));
        float humanShadow=(1.-.29*exp(-dot(hipDelta,hipDelta)*5.)*(1.-smoothstep(.55,1.15,pt.y)))
                          *(1.-.59*exp(-limb*29.));
        float scattered=.205*(1.-max(0.,ballN.y));
        outgoingLight=((totalDiffuse+scattered*pigment*lightField(dWorld,vec3(0,1,0)))+
          totalSpecular+vec3(1.24,1.163,1.097)*detail+.0063*vec3(1.,.51,.31))*mix(.211,1.,ao)*humanShadow;
        #ifdef ALPHA_TO_COVERAGE
          diffuseColor.a=mask;
        #endif
        #include <opaque_fragment>
      `)
  }
  material.customProgramCacheKey=()=> 'injection-PE-'+neighbours
  return material
}
export async function ballpit(scene,mobile,samples=0){
  const data=new Float32Array(await bytes('gi/balls.bin'))
  if(data.length!==BALL_COUNT*4)throw new Error('球池尺寸不符，請重新烘焙童核')
  const solver=new Pit(data),n=solver.count,rand=random(7071)
  const neighbours=mobile?3:5
  const g=new T.InstancedBufferGeometry()
  const quad=new T.PlaneGeometry(2,2)
  g.setIndex(quad.index)
  for(const [name,attr] of Object.entries(quad.attributes))g.setAttribute(name,attr)
  const dynamic=(name,values,stride)=>{
    const a=new T.InstancedBufferAttribute(values,stride).setUsage(T.DynamicDrawUsage)
    g.setAttribute(name,a);return a
  }
  const sphere=dynamic('orb',data,4)
  const pole=dynamic('pole',new Float32Array(n*3),3)
  const dye=new T.InstancedBufferAttribute(pigments(n),3)
  g.setAttribute('dye',dye)
  const near=Array.from({length:neighbours},(_,i)=>dynamic('near'+i,new Float32Array(n*3),3))
  const closest=new Float32Array(neighbours)
  const ids=new Int32Array(neighbours)
  const {x,y,z,r}=solver
  const updateAO=i=>{
    // Reuse the solver grid. A settled neighbour also needs its contact
    // shading updated when a moving ball departs.
    solver.neighbours(i,ids,closest)
    for(let k=0;k<neighbours;k++){
      const j=ids[k]
      if(j<0)near[k].setXYZ(i,100,100,100)
      else near[k].setXYZ(i,(x[j]-x[i])/r[j],(y[j]-y[i])/r[j],(z[j]-z[i])/r[j])
    }
  }
  for(let i=0;i<n;i++){
    const a=rand()*Math.PI*2,h=rand()*2-1,b=Math.sqrt(1-h*h)
    pole.setXYZ(i,b*Math.cos(a),h,b*Math.sin(a))
    updateAO(i)
  }
  g.instanceCount=n
  const balls=new T.Mesh(g,plastic(neighbours,solver.actor,samples))
  balls.name='8,470 顆空心塑膠球'
  balls.frustumCulled=false;balls.receiveShadow=true
  // Reflections should not see a temporary uninitialised environment.
  scene.add(balls)
  const padShadow=foam(scene,solver,sphere)
  const rotate=new T.Vector3(),q=new T.Vector3()
  const anchor=data.slice()
  const matrixBlocks=new Uint8Array(Math.ceil(n/128)),shadeBlocks=matrixBlocks.slice()
  function send(blocks,attrs){
    for(let i=0;i<blocks.length;i++){
      if(!blocks[i])continue
      const start=i
      while(blocks[i])blocks[i++]=0
      const first=start*128,number=Math.min(i*128,n)-first
      for(const a of attrs){
        a.addUpdateRange(first*a.itemSize,number*a.itemSize)
        a.needsUpdate=true
      }
    }
  }
  const movers=[sphere,pole]
  function upload(){
    if(!solver.changes)return
    for(let k=0;k<solver.changes;k++){
      const i=solver.changed[k]
      const dx=x[i]-data[i*4],dz=z[i]-data[i*4+2]
      sphere.setXYZ(i,x[i],y[i],z[i])
      const d=Math.sqrt(dx*dx+dz*dz)
      if(d>.00003){
        rotate.set(dz/d,0,-dx/d)
        q.fromBufferAttribute(pole,i).applyAxisAngle(rotate,d/r[i])
        pole.setXYZ(i,q.x,q.y,q.z)
      }
      matrixBlocks[i>>7]=1
      const j=i*4
      const delta=(anchor[j]-x[i])**2+(anchor[j+1]-y[i])**2+(anchor[j+2]-z[i])**2
      if(solver.slot[i]<0||delta>.019**2){
        solver.markAdjacent(i)
        anchor[j]=x[i];anchor[j+1]=y[i];anchor[j+2]=z[i]
      }
    }
    for(let k=0;k<solver.affectedCount;k++){
      const i=solver.affected[k]
      updateAO(i);shadeBlocks[i>>7]=1
    }
    send(matrixBlocks,movers);send(shadeBlocks,near)
    solver.clearChanges()
  }
  let last=NaN,remainder=0,prevX,prevZ,index=0
  const hue=hues(n)
  // Recycle a buried sphere from outside the visible patch.
  function fetch(name){
    for(let k=0;k<n;k++){
      const i=index++%n
      if(name&&hue[i]!==name)continue
      if(solver.slot[i]>=0||y[i]>.235||Math.abs(z[i]-solver.actor.z)<6)continue
      return i
    }
    return -1
  }
  const body={x:0,z:0,ux:0,uz:0},guest={x:0,z:0,ux:0,uz:0,fresh:true}
  // Select one nearby collision per short window instead of playing the whole solver.
  let nextSound=0,best=0,bx,by,bz,strength
  solver.contacts=(speed,x,y,z)=>{
    const d2=(x-prevX)**2+(z-prevZ)**2
    const score=speed/(1+.24*d2)
    if(score<=best||d2>49)return
    best=score;bx=x;by=y;bz=z;strength=Math.min(1,.12+.34*speed)
  }
  let gx=NaN,gz=NaN
  // The same rate at 30, 60, or 120 Hz, and no catch-up storm after tab sleep.
  function tick(time,cam,inTransit=false){
    const {x,z}=cam.position,feet=solver.actor
    if(tick.away&&feet.ready){
      // sitting on something: no legs in the bed, and no shadow of them
      for(const l of feet.legs)for(const q of [l.hip,l.knee,l.ankle,l.toe])q.y=-9
      feet.hips.y=-9;feet.ready=feet.moving=false;feet.weight=0
    }
    if(inTransit||!Number.isFinite(last)||time-last>.22||Math.hypot(x-prevX,z-prevZ)>.6){
      last=time;prevX=x;prevZ=z;remainder=0;if(!inTransit)solver.moveBody(x,z,0,0);return
    }
    remainder+=Math.max(0,Math.min(time-last,8*STEP));last=time
    const count=Math.min(8,Math.floor((remainder+1e-9)/STEP))
    if(!count)return
    remainder-=count*STEP
    const dx=x-prevX,dz=z-prevZ
    const walking=!tick.away&&dx*dx+dz*dz>1e-10
    // the other one, if they are down here at all
    const other=tick.guest
    if(!other)gx=NaN
    else if(!(Math.hypot(other.x-gx,other.z-gz)<.6)){gx=other.x;gz=other.z;guest.fresh=true}
    const ox=other?other.x-gx:0,oz=other?other.z-gz:0
    if(!solver.liveCount&&!walking&&!solver.actor.moving&&!solver.changes&&!(other&&(guest.fresh||ox||oz))){solver.tests=solver.pairs=0;prevX=x;prevZ=z;return}
    guest.ux=ox/(STEP*count);guest.uz=oz/(STEP*count)
    body.ux=dx/(STEP*count);body.uz=dz/(STEP*count)
    best=time>=nextSound?0:Infinity
    for(let k=1;k<=count;k++){
      body.x=prevX+dx*k/count;body.z=prevZ+dz*k/count
      if(other){guest.x=gx+ox*k/count;guest.z=gz+oz*k/count}
      solver.substep(tick.away?null:body,other?guest:null)
    }
    if(other){gx=other.x;gz=other.z}
    if(best>0&&best<Infinity){
      tick.scatter?.(strength,bx,by,bz)
      nextSound=time+.062+Math.random()*.036
    }
    prevX=x;prevZ=z;upload()
  }
  tick.solver=solver
  tick.guest=null       // {x,z}: where someone else is standing in the bed
  tick.away=false       // one's own feet are off the floor
  tick.fetch=fetch
  tick.hue=hue
  // Down the slide. The place across the chute varies, so that no two drops are the same.
  tick.send=(name,push=1)=>{
    let i=fetch(name);if(i<0)i=fetch()
    if(i>=0){const [at,v]=tubeLaunch((rand()-.5)*.41);solver.launch(i,at,[v[0]*push,v[1],v[2]*push])}
    return i
  }
  const solids=scene.children.filter(o=>o.userData.barrier)
  tick.hit=caster=>{
    if(!balls.visible)return null
    const {origin,direction}=caster.ray
    const cover=caster.intersectObjects(solids,false)[0]
    const {id,distance}=solver.pick(origin,direction,Math.min(5.5,cover?.distance??Infinity))
    if(id>=0)return {id,distance}
    if(cover?.object.userData.chute&&cover.distance<5.5)return {chute:true,distance:cover.distance}
    return null
  }
  return tick
}
