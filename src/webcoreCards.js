import * as T from 'three'
import {desk,INSIDE} from './webcorePixel.js'
import {WIDTH} from './webcorePlan.js'
// A patience that has been won ends as it always did: from the kings down, one card after the other leaps off its pile and bounces away.
// Only the frame does not hold them. They are cards from then on: they bounce on the floor of the carriage, topple over, and lie about there
const G=7.6,N=52,HW=WIDTH/2-.12,UP=.64,NEXT=.17,TOPPLE=.42,HOPS=3
export function pack(scene,p,still){
  const g=new T.PlaneGeometry(1,1),face=new Float32Array(N),m=new T.MeshStandardMaterial({roughness:.5,side:T.DoubleSide,alphaTest:.5}),q=[],o=new T.Object3D(),e=new T.Vector3(),turn=new T.Quaternion()
  const map=new T.Texture(desk.deck);Object.assign(map,{colorSpace:T.SRGBColorSpace,anisotropy:8,needsUpdate:true});m.map=map
  g.setAttribute('face',new T.InstancedBufferAttribute(face,1))
  // which card it is; the lookup jumps from card to card, so the size of the texel comes from the card itself
  m.onBeforeCompile=s=>{s.vertexShader='attribute float face;varying float vFace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFace=face;')
    s.fragmentShader='varying float vFace;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*lit7*.62;').replace('#include <map_fragment>',`float lit7=fract(vFace)*2.;float side7=gl_FrontFacing?floor(vFace):52.;vec2 u7=gl_FrontFacing?vMapUv:vec2(1.-vMapUv.x,vMapUv.y),k7=vec2(mod(side7,13.),floor(side7/13.)),d7=vec2(140./${desk.deck.width}.,190./${desk.deck.height}.),w7=vec2(k7.x+.004+u7.x*.992,k7.y+.004+(1.-u7.y)*.992)*d7;
      diffuseColor*=textureGrad(map,vec2(w7.x,1.-w7.y),dFdx(vMapUv)*d7,dFdy(vMapUv)*d7);`)};m.customProgramCacheKey=()=>'webcore pack 4'
  const mesh=new T.InstancedMesh(g,m,N);mesh.name='跳出來的牌';mesh.userData.loose=true;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;mesh.visible=false;scene.add(mesh)
  let game=null,n=0,next=0,then=0,sound=()=>{},busy=false,size=[.1,.15],pile=null,from=new T.Matrix4();const stand=new T.Quaternion(),out=new T.Vector3(),side=new T.Vector3()
  const put=c=>{o.position.copy(c.p);o.quaternion.copy(c.q);o.scale.set(...size,1);o.updateMatrix();mesh.setMatrixAt(c.i,o.matrix)}
  // out of the screen it still shines; by the time it lies there it is paper
  const lit=(c,k)=>{face[c.i]=c.id+.49*k+.002;g.attributes.face.needsUpdate=true}
  const low=c=>{let y=9;for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){e.set(i*size[0]/2,j*size[1]/2,0).applyQuaternion(c.q);y=Math.min(y,e.y)}return y}
  const taken=(x,z)=>Math.abs(x)>HW||p.obstacles.some(([a,b,c,d])=>x>a-.07&&x<c+.07&&z>b-.07&&z<d+.07)
  // a way that touches the floor only where nothing stands
  const way=c=>{const s=c.p.clone();for(let k=0;k<60;k++){c.p.copy(s);const v=(Math.random()<.62?-1:1)*(.12+Math.random()*.62);c.v.copy(side).multiplyScalar(v).addScaledVector(out,.22+Math.random()*.42);c.v.y=.7+Math.random()*1.0
      const f=size[1]/2;let x=s.x,z=s.z,y=s.y,u=c.v.y,hops=0,good=true;for(let t=0;t<6&&good;t+=.02){u-=G*.02;x+=c.v.x*.02;z+=c.v.z*.02;y+=u*.02;if(y<f){y=f;u=Math.abs(u)*UP;if(++hops>HOPS)break}if(y<.62&&taken(x,z))good=false}
      if(good&&!taken(x+c.v.x*.16,z+c.v.z*.16))break}c.p.copy(s)}
  const leap=()=>{const s=n%4,r=12-(n>>2),[ox,oy]=INSIDE['g-cards'],c={i:n,id:s*13+r,p:new T.Vector3((ox+game.slot(s)+14)/game.w-.5,.5-(oy+game.top+19)/game.h,.9).applyMatrix4(from),q:stand.clone(),v:new T.Vector3(),hops:0,fall:-1,rest:false}
    way(c);c.a=c.q.clone();const down=Math.random()<.3?1:-1;c.b=new T.Quaternion().setFromAxisAngle(e.set(0,1,0),(Math.random()-.5)*2.6).multiply(stand).multiply(turn.setFromAxisAngle(e.set(1,0,0),down*Math.PI/2))
    lit(c,1);q.push(c);n++;mesh.count=n;game.left(n);put(c);if(!still)sound('pop')}
  // one short step; what lies later lies higher by the thickness of a card
  const step=(c,dt)=>{const f=.004+c.i*.00035
    if(c.fall<0){c.v.y-=G*dt;c.p.addScaledVector(c.v,dt);if(c.p.y<f+size[1]/2){c.p.y=f+size[1]/2;c.v.y=Math.abs(c.v.y)*UP;if(++c.hops>HOPS){c.fall=0;c.v.y=0}else if(c.hops<3&&!still)sound('key')}return}
    c.fall=Math.min(1,c.fall+dt/TOPPLE);c.v.multiplyScalar(Math.exp(-5*dt));c.p.x+=c.v.x*dt;c.p.z+=c.v.z*dt;c.q.slerpQuaternions(c.a,c.b,c.fall*c.fall);c.p.y=f-low(c);if(c.fall===1){c.rest=true;c.p.y=f}}
  return {mesh,set sound(f){sound=f},get state(){return {busy,gone:n,lying:q.filter(c=>c.rest).length}},cards:q,
    go(panel,which){game=which;panel.updateMatrixWorld();from.copy(panel.matrixWorld);panel.getWorldQuaternion(stand);out.set(0,0,1).applyQuaternion(stand);side.set(1,0,0).applyQuaternion(stand);size=[28/game.w*panel.scale.x,38/game.h*panel.scale.y];n=0;q.length=0;mesh.count=0;mesh.visible=true;busy=true;next=then+.5
      // without motion they lie there already
      if(still){while(n<N)leap();for(const c of q){while(!c.rest)step(c,.02);lit(c,0);put(c)}mesh.instanceMatrix.needsUpdate=true;busy=false}},
    clear(){busy=false;q.length=0;mesh.count=0;mesh.visible=false},
    tick(time){const gone=Math.min(.05,Math.max(0,time-then));then=time;if(!busy)return
      if(n<N&&time>=next){next=time+NEXT;leap()}
      for(const c of q){if(c.rest)continue;for(let t=gone;t>1e-6;t-=.01)if(!c.rest)step(c,Math.min(t,.01));lit(c,c.fall<0?1-.25*c.hops:.25*(1-c.fall));put(c)}
      mesh.instanceMatrix.needsUpdate=true;if(n>=N&&q.every(c=>c.rest))busy=false},
    dispose(){map.dispose()}}
}
