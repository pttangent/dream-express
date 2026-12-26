import * as T from 'three'
import {random} from './plan.js'
import {bytes} from './download.js'
// Things with a weight, and then without. A body is a handful of small balls that fill out its shape;
// the room is a field of distances (field.mjs), so a body knows at every ball how far the nearest
// solid thing is and which way is out. When the weight comes back each one is given a clear, level
// place before it falls. What is strapped into the ship only moves a little.
const {clamp,smoothstep}=T.MathUtils,soft=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const CELL=.0125,X0=-2.75,Z0=-15,NX=440,NZ=1544                       // heights, for what lies down
const H=.03,FX=-2.76,FZ=-15.03,GX=185,GY=104,GZ=645,FAR=.12,SKIN=.028  // distances, for what flies
export function weightless(still=false,onImpact){
  const list=[],r=random(2611),V=()=>new T.Vector3(),a=V(),b=V(),c=V(),d=V(),u=V(),n=V(),q=new T.Quaternion(),q2=new T.Quaternion(),Y=new T.Vector3(0,1,0),S=V(),me={at:V(),v:V(),on:false},others=[]
  let floor=null,field=null,last=1,landed=[]
  async function load(){let z=await bytes('bedroom/room.field');if(new Uint8Array(z,0,2)[0]===0x1f){if(typeof DecompressionStream==='undefined')return;z=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}if(z.byteLength===GX*GY*GZ)field=new Uint8Array(z)}
  const ground=(x,z)=>floor?floor[clamp(Math.floor((z-Z0)/CELL),0,NZ-1)*NX+clamp(Math.floor((x-X0)/CELL),0,NX-1)]:.0225
  // metres to the nearest solid thing, up to FAR
  function dist(x,y,z){
    if(!field)return Math.min(FAR,y-.0225,3.05-y,x+2.7,2.6-x,z+14.95,4.2-z)
    const X=(x-FX)/H,Y=y/H,Z=(z-FZ)/H,i=Math.floor(X),j=Math.floor(Y),k=Math.floor(Z);if(i<0||j<0||k<0||i>GX-2||j>GY-2||k>GZ-2)return 0
    const f=X-i,g=Y-j,h=Z-k,o=(k*GY+j)*GX+i,p=o+GX*GY,m=field
    return ((((m[o]*(1-f)+m[o+1]*f)*(1-g)+(m[o+GX]*(1-f)+m[o+GX+1]*f)*g)*(1-h)+((m[p]*(1-f)+m[p+1]*f)*(1-g)+(m[p+GX]*(1-f)+m[p+GX+1]*f)*g)*h))*FAR/255
  }
  const out=(p,o)=>{const e=.02;o.set(dist(p.x+e,p.y,p.z)-dist(p.x-e,p.y,p.z),dist(p.x,p.y+e,p.z)-dist(p.x,p.y-e,p.z),dist(p.x,p.y,p.z+e)-dist(p.x,p.y,p.z-e));const l=o.length();return l>1e-5?o.divideScalar(l):null}

  const part=new T.Matrix4(),inv=new T.Matrix4()
  // the shape, once: its middle, its size, the balls, and how it lies
  function measure(e){
    const o=e.obj;o.updateWorldMatrix(true,true);inv.copy(o.matrixWorld).invert();const k=o.getWorldScale(S).x,P=[];const box=new T.Box3(),tri=[],rnd=random(77)
    o.traverse(m=>{if(!m.isMesh||/beam/.test(m.name)||!m.visible)return;const g=m.geometry,p=g.attributes.position,I=g.index;part.multiplyMatrices(inv,m.matrixWorld);const w=I?I.count:p.count;for(let i=0;i<p.count;i++)box.expandByPoint(a.fromBufferAttribute(p,i).applyMatrix4(part));const jump=Math.max(1,Math.ceil(w/3/4000))*3;for(let i=0;i+2<w;i+=jump){const v=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,I?I.getX(i+j):i+j).applyMatrix4(part)),A=b.subVectors(v[1],v[0]).cross(c.subVectors(v[2],v[0])).length()*jump/3;tri.push([v,A])}})
    if(box.isEmpty()){box.set(a.set(-.02,0,-.02),b.set(.02,.02,.02));tri.push([[V(),V(),V()],1])}
    e.mid=box.getCenter(V());const all=tri.reduce((s,t)=>s+t[1],0)||1;let acc=0,want=0;const N=420
    for(const [v,A] of tri){acc+=A/all*N;while(want<acc){want++;let s=rnd(),t=rnd();if(s+t>1){s=1-s;t=1-t}P.push(v[0].clone().addScaledVector(b.subVectors(v[1],v[0]),s).addScaledVector(c.subVectors(v[2],v[0]),t).sub(e.mid).multiplyScalar(k))}}
    e.mid.multiplyScalar(k);e.half=box.getSize(V()).multiplyScalar(k/2);e.box0=e.half.y/k;const h=e.half,vol=8*h.x*h.y*h.z
    // balls: always the point that is furthest from those there are
    const near=P.map(()=>1e9),balls=[];let i=0,gap=1;const most=e.reachy=Math.max(h.x,h.y,h.z)<.04?6:Math.max(h.x,h.y,h.z)<.12?14:30;while(balls.length<most){const m=P[i];balls.push(m.clone());let far=0,at=0;for(let j=0;j<P.length;j++){near[j]=Math.min(near[j],P[j].distanceTo(m));if(near[j]>far){far=near[j];at=j}}gap=far;if(far<.018)break;i=at}
    e.br=clamp(gap*.55,.006,.022);e.balls=balls;e.bw=balls.map(()=>V())
    e.m=e.mass||clamp(vol*260,.004,2.5);e.r=clamp((h.x+h.y+h.z)/3*.95,.008,.22);e.reach=Math.max(...balls.map(b=>b.length()))+e.br;const I=(x,y)=>Math.max(1e-7,e.m/3*(x*x+y*y)+e.m*4e-5);e.I=new T.Vector3(I(h.y,h.z),I(h.x,h.z),I(h.x,h.y))
    // lying down: the turn it was found in, without the way it faced
    e.flat=e.lie?e.lie.clone():q.setFromAxisAngle(Y,2*Math.atan2(e.turn.y,e.turn.w)).invert().multiply(e.turn).clone();let x=0,z=0,low=9;for(const p of P){a.copy(p).applyQuaternion(e.flat);x=Math.max(x,Math.abs(a.x));z=Math.max(z,Math.abs(a.z));low=Math.min(low,a.y)}
    o.traverse(m=>{if(!m.isMesh||/beam/.test(m.name)||!m.visible)return;const p=m.geometry.attributes.position;part.multiplyMatrices(inv,m.matrixWorld);for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i).applyMatrix4(part).multiplyScalar(k).sub(e.mid).applyQuaternion(e.flat);low=Math.min(low,a.y);x=Math.max(x,Math.abs(a.x));z=Math.max(z,Math.abs(a.z))}})
    e.low=low;e.fx=x;e.fz=z
  }
  function add(obj,o={}){
    const e={obj,rise:o.rise??.5,mass:o.mass,drag:o.drag??.05,kick:o.kick??1,fast:!!o.fast,lie:o.lie,k:0,at:V(),turn:new T.Quaternion(),rest:new T.Matrix4(),p:V(),v:V(),w:V(),rot:new T.Quaternion(),free:V(),awake:false,phase:r()*9,rate:.6+.5*r(),axis:new T.Vector3(r()-.5,(r()-.5)*2,r()-.5).normalize()}
    obj.updateMatrix();settle(e,obj.matrix);list.push(e);obj.userData.drift=e;return e
  }
  // where it belongs, or where it now lies
  function settle(e,m,fast){e.rest.copy(m);m.decompose(e.at,e.turn,S);if(fast!==undefined)e.fast=fast;e.awake=false;e.v.setScalar(0);e.w.setScalar(0);e.fall=null}
  const wake=(e,fresh=1.3)=>{if(!e.mid)measure(e);e.rot.copy(e.obj.quaternion);e.p.copy(e.mid).applyQuaternion(e.rot).add(e.obj.position);e.free.copy(e.p);e.awake=true;e.fresh=fresh;e.fall=null;shape(e)}
  const shape=e=>{for(let i=0;i<e.balls.length;i++)e.bw[i].copy(e.balls[i]).applyQuaternion(e.rot)}
  function loose(e,v){e.fast=false;e.held=false;wake(e,.25);e.v.copy(v);e.w.set(r()-.5,r()-.5,r()-.5).multiplyScalar(1.1)}
  // a blow at a place: J along dir
  // A single object can touch several probes in both substeps. Keep
  // the strongest nearby contact and rate-limit a roomful of landings.
  let strongest=null,contactLevel=0,nextContact=0
  function contact(e,impulse){
    if(!onImpact||!me.on||impulse<.002)return
    const strength=impulse/Math.sqrt(e.m)/(1+.16*e.p.distanceToSquared(me.at))
    if(strength>contactLevel){strongest=e;contactLevel=strength}
  }
  const hit=(e,arm,dir,J)=>{
    contact(e,J)
    e.v.addScaledVector(dir,J/e.m);u.copy(arm).cross(dir).multiplyScalar(J).applyQuaternion(q.copy(e.rot).invert());e.w.x+=u.x/e.I.x;e.w.y+=u.y/e.I.y;e.w.z+=u.z/e.I.z;e.w.clampLength(0,7)}
  const speed=(e,arm,o)=>o.copy(e.w).applyQuaternion(e.rot).cross(arm).add(e.v)
  const stiff=(e,arm,dir)=>{u.copy(arm).cross(dir).applyQuaternion(q.copy(e.rot).invert());return 1/e.m+u.x*u.x/e.I.x+u.y*u.y/e.I.y+u.z*u.z/e.I.z}
  function push(e,dir,k=.8,at){if(!e.awake)wake(e,.2);const J=e.m*k/(1+e.m*1.2);if(at){c.copy(at).sub(e.p).clampLength(0,e.reach);hit(e,c,dir,J)}else e.v.addScaledVector(dir,J/e.m)}
  // heights, seen from above
  function survey(renderer,scene,skip){
    const m=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying float h;void main(){vec4 q=vec4(position,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nq=modelMatrix*q;h=q.y;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:'varying float h;void main(){gl_FragColor=vec4(h,0.,0.,1.);}'})
    const rt=new T.WebGLRenderTarget(NX,NZ,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter}),hid=[],W=NX*CELL,L=NZ*CELL,cam=new T.OrthographicCamera(-W/2,W/2,L/2,-L/2,.001,3)
    scene.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine||o.isSprite)&&o.visible&&([o.material].flat().some(k=>k.transparent&&!/Glazing|bottle/i.test(o.name))||/^(Voile|Cloud|Drifting|Stars|Ceiling|Loose pencil|String|Paper|Helmet brim)|Suspended|biplane/i.test(o.name)||skip(o))){hid.push(o);o.visible=false}})
    for(const e of list)if(e.obj.visible){e.obj.visible=false;hid.push(e.obj)}
    const old=renderer.getRenderTarget(),sh=renderer.shadowMap.enabled,ac=renderer.autoClear,bg=scene.background,col=renderer.getClearColor(new T.Color()),al=renderer.getClearAlpha();renderer.shadowMap.enabled=false;renderer.autoClear=true;scene.overrideMaterial=m;scene.background=null
    cam.position.set(X0+W/2,2.4,Z0+L/2);cam.up.set(0,0,-1);cam.lookAt(X0+W/2,-9,Z0+L/2);cam.updateMatrixWorld();renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,cam);const px=new Float32Array(NX*NZ*4);renderer.readRenderTargetPixels(rt,0,0,NX,NZ,px);floor=new Float32Array(NX*NZ)
    for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=4*((NZ-1-j)*NX+i);floor[j*NX+i]=i<8||i>NX-9||px[k+3]<=0?9:px[k]}
    renderer.setRenderTarget(old);renderer.shadowMap.enabled=sh;renderer.autoClear=ac;scene.overrideMaterial=null;scene.background=bg;renderer.setClearColor(col,al);for(const o of hid)o.visible=true;rt.dispose();m.dispose();return floor
  }
  // A clear and level place for something this big, as near as there is one. Not on top of something
  // else that has lain down, not under a foot, not higher than it is now.
  function level(e,x,z,yaw,top){
    const C=Math.cos(yaw),D=Math.sin(yaw),fx=e.fx+.008,fz=e.fz+.008,nx=Math.max(2,Math.ceil(fx/.0125)),nz=Math.max(2,Math.ceil(fz/.0125));let hi=-9,lo=9;for(let i=-nx;i<=nx;i++)for(let k=-nz;k<=nz;k++){const X=fx*i/nx,Z=fz*k/nz,h=ground(x+X*C+Z*D,z-X*D+Z*C);if(h>hi)hi=h;if(h<lo)lo=h;if(hi>top||hi-lo>.007)return null}return hi
  }
  const reachOf=e=>Math.hypot(e.fx,e.fz),free=(e,x,z)=>{const R=reachOf(e);for(const l of landed)if(l.e!==e&&!l.e.held&&Math.hypot(l.x-x,l.z-z)<R+l.R+.006)return false;return !(me.on&&Math.hypot(me.at.x-x,me.at.z-z)<R+.20)}
  function place(e,x,z,yaw,top=1.05,far=1.6,test){if(!e.mid)measure(e);if(!floor)return {x,y:.0225,z};for(let s=0;s<far;s+=.035){const n=s?Math.ceil(6.3*s/.05):1,o=e.phase;for(let i=0;i<n;i++){const X=x+s*Math.cos(o+i/n*6.283),Z=z+s*Math.sin(o+i/n*6.283);if(Z<-14.75||Z>4.0||!free(e,X,Z))continue;const y=level(e,X,Z,yaw,top);if(y!==null&&(!test||test(X,y,Z)))return {x:X,y,z:Z}}}return null}
  // put down by hand, as near as can be to where one looked: level, at that height, clear of the furniture and of everything lying about
  const c2=new T.Vector3(),q3=new T.Quaternion()
  const lowest=(e,q)=>{let low=9;const o=e.obj;o.updateWorldMatrix(true,true);inv.copy(o.matrixWorld).invert();const k=e.half.y/e.box0;o.traverse(m=>{if(!m.isMesh||/beam/.test(m.name)||!m.visible)return;const p=m.geometry.attributes.position;part.multiplyMatrices(inv,m.matrixWorld);for(let i=0;i<p.count;i++)low=Math.min(low,a.fromBufferAttribute(p,i).applyMatrix4(part).multiplyScalar(k).applyQuaternion(q).y)});return low}
  function lay(e,m,y){
    if(!e.mid)measure(e);m.decompose(c2,q3,S);const x=c2.x,z=c2.z;a.set(0,0,1).applyQuaternion(q3);const yaw=Math.atan2(a.x,a.z);c2.copy(e.mid).applyQuaternion(q3);const ox=c2.x,oz=c2.z,R=reachOf(e),near=[]
    for(const l of list)if(l!==e&&!l.awake&&!l.held&&l.obj.visible){if(!l.mid)measure(l);c2.copy(l.mid).applyQuaternion(l.turn).add(l.at);if(Math.hypot(c2.x-x,c2.z-z)<1.6&&c2.y+l.half.y>y-.05&&c2.y-l.half.y<y+2*e.half.y)near.push([c2.x,c2.z,R+Math.hypot(l.fx,l.fz)+.004])}
    const g=place(e,x+ox,z+oz,yaw,y+.03,2,(X,h,Z)=>Math.abs(h-y)<.035&&near.every(([a,b,r])=>Math.hypot(a-X,b-Z)>r));if(!g)return null
    m.elements[12]=g.x-ox;m.elements[14]=g.z-oz;m.elements[13]=g.y-lowest(e,q3)+.0004;const l=landed.find(l=>l.e===e);if(l){l.x=g.x;l.z=g.z}return m
  }
  // the way down, looked at before it is taken: across first, then straight down
  const along=(e,f,o)=>{const g=e.fall;o.x=g.x0+(g.x-g.x0)*smoothstep(f,0,.62);o.z=g.z0+(g.z-g.z0)*smoothstep(f,0,.62);o.y=g.y0+(g.y-g.y0)*f;return o}
  function plan(e){
    a.set(0,0,1).applyQuaternion(e.rot);const yaw=Math.atan2(a.x,a.z),aim=new T.Quaternion().setFromAxisAngle(Y,yaw).multiply(e.flat),o=V(),t=new T.Quaternion(),w=V()
    const clear=(X,y,Z)=>{e.fall={x0:e.p.x,y0:e.p.y,z0:e.p.z,x:X,y:y-e.low+.0004,z:Z};for(let i=1;i<14;i++){const f=i/14;along(e,f,o);if(o.y-e.fall.y<.05)break;t.copy(e.rot).slerp(aim,smoothstep(f,0,.8));for(const m of e.balls)if(dist((w.copy(m).applyQuaternion(t).add(o)).x,w.y,w.z)<.013)return false}return true}
    const top=Math.min(1.05,e.p.y+e.low+.02),g=place(e,e.p.x,e.p.z,yaw,top,1.7,clear)||place(e,e.p.x,e.p.z,yaw,top,4)
    if(!g){e.fall={x0:e.p.x,y0:e.p.y,z0:e.p.z,x:e.p.x,y:e.p.y,z:e.p.z};}else e.fall={x0:e.p.x,y0:e.p.y,z0:e.p.z,x:g.x,y:g.y-e.low+.0004,z:g.z}
    Object.assign(e.fall,{f:0,s:0,aim,from:e.rot.clone(),yaw});landed.push({e,x:e.fall.x,z:e.fall.z,R:reachOf(e)})
  }
  function down(e,dt,w){
    const g=e.fall,D=Math.max(.02,g.y0-g.y);g.s+=dt*(9.81*w-1.1*g.s*w)*(g.f<1?1:0);g.f+=g.s*dt/D
    if(g.f>=1){g.f=1;if(!g.n){contact(e,e.m*g.s);g.n=1;g.b=Math.min(.018,g.s*.010)/(1+e.m*2);g.t=0}g.t+=dt}
    along(e,Math.min(1,g.f),e.p);if(g.n&&g.b>.001){const k=g.t/.16;e.p.y+=k<1?g.b*4*k*(1-k):0}
    e.rot.copy(g.from).slerp(g.aim,smoothstep(g.f,0,.8));e.w.setScalar(0);e.v.set(0,-g.s,0)
    if(g.f>=1&&g.t>.17&&w>=.999){e.p.set(g.x,g.y,g.z);e.rot.copy(g.aim);write(e);e.obj.updateMatrix();e.rest.copy(e.obj.matrix);e.at.copy(e.obj.position);e.turn.copy(e.rot);e.awake=false;e.fall=null;return}
    write(e)
  }
  const solids=[]   // what is strapped in, and the planets on their threads: they do not give way
  function bodies(dt,w,t){
    const on=list.filter(e=>e.awake&&!e.held&&!e.fast&&!e.fall),pace=Math.hypot(me.v.x,me.v.z)
    solids.length=0;for(const e of list)if(e.fast&&!e.held&&e.obj.visible){if(!e.mid)measure(e);q2.copy(e.obj.quaternion);a.copy(e.mid).applyQuaternion(q2).add(e.obj.position);for(let i=0;i<e.balls.length;i+=1)solids.push({p:c.copy(e.balls[i]).applyQuaternion(q2).add(a).clone(),r:e.br+.006,v:null})}
    for(const f of others)solids.push(...f())
    for(const e of on){
      const {p,v}=e;v.y-=9.81*w*dt;if(e.fresh>0)e.fresh-=dt
      // a little air is still moving, and paper feels it most
      const k=e.drag*.9*dt;v.x+=(.045*Math.sin(p.z*1.1+t*.11+1)-v.x)*k;v.y+=(.022*Math.sin(p.x*1.7+p.z*.8+t*.13)+.03*(1.35-p.y)-v.y)*k;v.z+=(.04*Math.cos(p.x*1.3+t*.09)-v.z)*k
      // whoever walks here
      if(me.on){
        const dx=p.x-me.at.x,dz=p.z-me.at.z,l=Math.hypot(dx,dz)||.001,R1=.28+Math.max(e.r,e.reach*.8)
        if(p.y<me.at.y+.22&&l<.95){
          if(pace>.15){const k=(1-l/.95)*dt*1.5;v.x+=(me.v.x*.35-v.x)*k;v.z+=(me.v.z*.35-v.z)*k}      // the air one takes along
          if(l<R1){
            const s=(me.v.x*dz-me.v.z*dx)>=0?1:-1;n.set(dx/l,0,dz/l);p.x+=(R1-l)*n.x*.35;p.z+=(R1-l)*n.z*.35;b.set(v.x-me.v.x,0,v.z-me.v.z);const h=b.dot(n)
            if(h<0){v.addScaledVector(n,-1.45*h);if(pace>.15){v.x+=me.v.z/pace*s*.32;v.z+=-me.v.x/pace*s*.32}v.y+=(p.y-1.0)*.12+(r()-.45)*.10;v.clampLength(0,2.4);c.set(n.z*(r()+.4),(r()-.5)*1.6,-n.x*(r()+.4)).multiplyScalar(Math.min(4,-h*.16/Math.max(.03,e.reach)));e.w.add(c.applyQuaternion(q.copy(e.rot).invert()));e.w.clampLength(0,6)}
          }
        }
      }
      v.clampLength(0,2.6);p.addScaledVector(v,dt)
      // free turning: a thing that is not round does not keep to one axis
      const I=e.I,W=e.w,x=W.x,y=W.y,z=W.z;W.x+=dt*clamp((I.y-I.z)/I.x,-1,1)*y*z;W.y+=dt*clamp((I.z-I.x)/I.y,-1,1)*z*x;W.z+=dt*clamp((I.x-I.y)/I.z,-1,1)*x*y;W.clampLength(0,6).multiplyScalar(Math.exp(-dt*.05))
      const s=W.length();if(s>1e-4)e.rot.multiply(q.setFromAxisAngle(d.copy(W).divideScalar(s),s*dt)).normalize();shape(e)
      // walls, shelves, the ship, the curtains: every ball asks
      for(let pass=0;pass<2;pass++){
        let deep=0,at=null,open=true,flat=null;for(const m of e.bw){const k=dist(p.x+m.x,p.y+m.y,p.z+m.z);if(k<SKIN){open=false;if(SKIN-k>deep){deep=SKIN-k;at=m}}}
        if(open){e.free.copy(p);if(e.fresh>0)e.fresh=Math.min(e.fresh,.05);break}
        if(e.fresh>0){v.y=Math.max(v.y,.07);break}                                    // still coming off what it lay on
        c.copy(p).add(at);if(!out(c,n)){n.copy(e.free).sub(p);if(n.lengthSq()<1e-8)n.set(0,1,0);n.normalize()}
        p.addScaledVector(n,Math.min(deep,.012));speed(e,at,b);const vn=b.dot(n);if(vn<0)hit(e,at,n,-1.42*vn/stiff(e,at,n))
      }
      if(p.y>3||p.y<.03||Math.abs(p.x)>2.66||p.z<-14.95||p.z>4.2)p.lerp(e.free,.25)
    }
    const touch=(A,ma,ra,B,mb,rb)=>{a.copy(B.p).add(mb).sub(A.p).sub(ma);const l=a.length(),R=ra+rb;if(l>=R||l<1e-6)return;n.copy(a).divideScalar(l);const k=(R-l),M=A.m+B.m;A.p.addScaledVector(n,-k*B.m/M*.6);B.p.addScaledVector(n,k*A.m/M*.6);speed(A,ma,b);speed(B,mb,d);const vn=d.sub(b).dot(n);if(vn<0){const J=-1.5*vn/(stiff(A,ma,n)+stiff(B,mb,n));hit(B,mb,n,J);n.negate();hit(A,ma,n,J)}}
    for(let i=0;i<on.length;i++){const e=on[i];for(let j=i+1;j<on.length;j++){const f=on[j];if(e.p.distanceToSquared(f.p)>(e.reach+f.reach+.01)**2)continue;for(const m of e.bw)for(const k of f.bw)touch(e,m,e.br+.003,f,k,f.br+.003)}
      if(!(e.fresh>0))for(const o of solids){if(Math.abs(o.p.y-e.p.y)>e.reach+o.r||e.p.distanceToSquared(o.p)>(e.reach+o.r)**2)continue;for(const m of e.bw){a.copy(e.p).add(m).sub(o.p);const l=a.length(),R=e.br+o.r;if(l>=R||l<1e-6)continue;n.copy(a).divideScalar(l);e.p.addScaledVector(n,Math.min(R-l,.012));speed(e,m,b);if(o.v)b.sub(o.v);const vn=b.dot(n);if(vn<0){const J=-1.4*vn/stiff(e,m,n);hit(e,m,n,J);o.hit?.(n,J)}}}
      write(e)}
  }
  const write=e=>{e.obj.quaternion.copy(e.rot);e.obj.position.copy(e.p).sub(c.copy(e.mid).applyQuaternion(e.rot))}
  // says whether anything has moved
  function tick(t,dt,weight,shake,cam){
    me.on=!!cam;if(cam){if(dt>0){a.copy(cam.position).sub(me.at).divideScalar(dt);if(a.length()>9)a.setScalar(0);me.v.lerp(a,1-Math.exp(-dt*14))}me.at.copy(cam.position)}
    // the straps
    for(const e of list){e.k=e.fast?soft((1-weight)*1.4):e.awake?1:0;if(e.fast&&!e.held&&(weight<1||last<1)){const s=e.k,n=t*.62+(e.seat??e.phase);e.obj.position.copy(e.at);e.obj.position.y+=e.rise*s*(1+.10*Math.sin(n));e.obj.quaternion.copy(e.turn).premultiply(q.setFromAxisAngle(e.axis,s*Math.min(.05,e.rise*.7)*Math.sin(n*.8)))}}
    // under the engines things tremble where they lie
    const buzz=weight>.9&&!still?clamp((shake-.12)*1.4,0,1):0;if(buzz>0||tick.buzz>0)for(const e of list)if(!e.fast&&!e.held&&!e.awake){const k=buzz*(.35+.65*Math.abs(Math.sin(e.phase*7)))/(1+(e.mass||0)*3);e.obj.position.copy(e.at);e.obj.position.y+=.0055*k*Math.abs(Math.sin(t*(23+e.rate*9)+e.phase));e.obj.quaternion.copy(e.turn).premultiply(q.setFromAxisAngle(Y,.012*k*Math.sin(t*(17+e.rate*8)+e.phase*3)))}
    tick.buzz=buzz
    if(weight<.012&&before>=.012){landed=[];for(const e of list)if(!e.fast&&!e.held&&!e.awake){wake(e);const k=(still?.3:1)*e.kick;e.v.set((r()-.5)*.12,.07+.16*r(),(r()-.5)*.12).multiplyScalar(k);e.v.y=Math.max(.05,e.v.y);e.w.set(r()-.5,r()-.5,r()-.5).multiplyScalar((still?.3:1)*1.3*k)}}
    if(weight>.22&&(before<=.22||list.some(e=>e.awake&&!e.fast&&!e.held&&!e.fall))){if(before<=.22)landed=list.filter(e=>!e.awake&&!e.fast&&!e.held&&e.mid).map(e=>({e,x:e.at.x,z:e.at.z,R:reachOf(e)}));for(const e of list)if(e.awake&&!e.fast&&!e.held&&!e.fall)plan(e)}
    before=weight;last=weight;const any=list.some(e=>e.awake&&!e.held&&!e.fast);if(any&&dt>0){for(const e of list)if(e.fall&&e.awake&&!e.held)down(e,dt,weight);const s=dt>.012?2:1;for(let i=0;i<s;i++)bodies(dt/s,weight,t)}
    if(strongest&&contactLevel>.016&&t>=nextContact){
      onImpact(strongest,Math.min(1,Math.sqrt(contactLevel*2)),cam)
      nextContact=t+.065
    }
    strongest=null;contactLevel=0
    return any||weight<1||buzz>0
  }
  let before=1
  // the thing a finger points at
  function pick(ray,far=2.4){let best=null;for(const e of list){if(!e.awake||e.held||e.fast||!e.obj.visible)continue;const k=a.copy(e.p).sub(ray.origin).dot(ray.direction);if(k<.1||k>far)continue;const off=a.addScaledVector(ray.direction,-k).length();if(off<Math.max(.045,e.r*1.15)&&(!best||k<best.d))best={e,d:k}}return best}
  return {add,settle,loose,push,pick,tick,survey,list,ground,dist,place,lay,load,others,get landed(){return landed}}
}
