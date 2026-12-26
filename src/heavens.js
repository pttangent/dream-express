import * as T from 'three'
// The sky and the sea of cloud outside carriages 01 and 02. Nothing here is a picture:
// the blue is air scattering sunlight, computed once for the hour of the day; the clouds
// are volumes the light is followed into, near ones finely, far ones coarsely.
const quad=new T.PlaneGeometry(2,2),flatCam=new T.Camera()
export const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
export function stage(renderer){
  const mesh=new T.Mesh(quad),scene=new T.Scene();mesh.frustumCulled=false;scene.add(mesh)
  return (material,target,layer=0)=>{
    const old=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate,xr=renderer.autoClear
    renderer.shadowMap.autoUpdate=false;renderer.autoClear=false
    mesh.material=material;renderer.setRenderTarget(target,layer);renderer.render(scene,flatCam)
    renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=auto;renderer.autoClear=xr
  }
}
export const shader=(uniforms,fragmentShader,extra={})=>new T.ShaderMaterial({uniforms,vertexShader:VS,fragmentShader,depthTest:false,depthWrite:false,...extra})

// ---- air
export const skyMapGLSL=`
uniform sampler2D uAir;uniform vec3 uSunDir;
vec3 airAt(vec3 d){
  float h=clamp(d.y,-1.,1.),e=asin(h)/1.5707963;
  return textureLod(uAir,vec2(atan(d.z,d.x)/6.2831853+.5,.5+.5*sign(e)*sqrt(abs(e))),0.).rgb;
}`
function air(draw,sun,gain){
  const rt=new T.WebGLRenderTarget(384,192,{type:T.HalfFloatType,depthBuffer:false,wrapS:T.RepeatWrapping,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  const m=shader({uSun:{value:sun},uGain:{value:gain}},`
    varying vec2 v;uniform vec3 uSun,uGain;
    const float R=6360e3,A=6440e3;
    const vec3 bR=vec3(5.8e-6,13.6e-6,33.1e-6),bO=vec3(.65e-6,1.88e-6,.085e-6);const float bM=5.2e-6;
    vec2 hit(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,q=b*b-c;return q<0.?vec2(1e9,-1e9):vec2(-b-sqrt(q),-b+sqrt(q));}
    vec3 dens(float h){return vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25000.)/15000.));}
    vec3 ext(vec3 q){return bR*q.x+bM*1.11*q.y+bO*q.z;}
    vec3 toSun(vec3 p){
      if(hit(p,uSun,R).x>0.&&hit(p,uSun,R).x<1e8)return vec3(0.);
      float l=hit(p,uSun,A).y/12.;vec3 s=vec3(0.);
      for(int i=0;i<12;i++)s+=dens(length(p+uSun*l*(float(i)+.5))-R)*l;
      return exp(-ext(s));
    }
    void main(){
      float a=(v.x-.5)*6.2831853,e=v.y*2.-1.;e=sign(e)*e*e*1.5707963;
      vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a)),o=vec3(0.,R+3200.,0.);
      vec2 g=hit(o,d,R+200.);bool ground=g.x>0.&&g.x<1e8;
      float far=ground?g.x:hit(o,d,A).y,c=dot(d,uSun);
      float pR=.0597*(1.+c*c),gM=.78,pM=.1194*(1.-gM*gM)*(1.+c*c)/((2.+gM*gM)*pow(1.+gM*gM-2.*gM*c,1.5));
      vec3 L=vec3(0.),tau=vec3(0.);float t0=0.;
      const int N=48;
      for(int i=0;i<N;i++){
        float t1=far*pow(float(i+1)/float(N),2.),ds=t1-t0;vec3 p=o+d*(t0+t1)*.5;t0=t1;
        float h=max(0.,length(p)-R);vec3 q=dens(h),dt=ext(q)*ds;tau+=dt;
        vec3 T=exp(-tau+dt*.5),S=toSun(p);
        // light that has been scattered before arrives from everywhere
        vec3 again=(bR*q.x+bM*q.y)*(.032+.05*max(0.,uSun.y))*vec3(1.,1.02,1.05);
        L+=T*ds*(S*(bR*q.x*pR+bM*q.y*pM)+again);
      }
      if(ground){vec3 p=o+d*far;L+=exp(-tau)*toSun(p)*max(0.,uSun.y)*.24;}
      gl_FragColor=vec4(L*uGain,1.);
    }`)
  draw(m,rt);m.dispose();return rt
}

// ---- noise that tiles in three directions: billows (r), then cells ever smaller (g,b), wind (a)
const noiseGLSL=`
vec3 h33(vec3 p){uvec3 q=uvec3(ivec3(p))*uvec3(1597334673u,3812015801u,2798796415u);q=(q.x^q.y^q.z)*uvec3(1597334673u,3812015801u,2798796415u);return vec3(q)*(1./4294967295.);}
float cell(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i;float m=9.;
  for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 o=vec3(x,y,z),r=o+h33(mod(i+o,n))-f;m=min(m,dot(r,r));}
  return 1.-min(1.,sqrt(m));}
float grad(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
  #define G(a) dot(h33(mod(i+a,n))*2.-1.,f-a)
  return mix(mix(mix(G(vec3(0,0,0)),G(vec3(1,0,0)),u.x),mix(G(vec3(0,1,0)),G(vec3(1,1,0)),u.x),u.y),mix(mix(G(vec3(0,0,1)),G(vec3(1,0,1)),u.x),mix(G(vec3(0,1,1)),G(vec3(1,1,1)),u.x),u.y),u.z);}
float fbm(vec3 p,float n){float s=0.,a=.5;for(int k=0;k<5;k++){s+=a*grad(p,n);n*=2.;a*=.52;}return s;}
`
function solidTexture(w,h,d,type=T.UnsignedByteType){
  const rt=new T.WebGL3DRenderTarget(w,h,d,{type,format:T.RGBAFormat,depthBuffer:false})
  const t=rt.texture;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapR=T.RepeatWrapping;t.wrapT=T.RepeatWrapping
  return rt
}
let shared
function noise(draw,mobile){
  const n=mobile?96:128,rt=solidTexture(n,n,n),u={uK:{value:0}}
  const m=shader(u,`varying vec2 v;uniform float uK;${noiseGLSL}
    void main(){vec3 p=vec3(v,uK);
      float a=cell(p,4.)*.625+cell(p,8.)*.25+cell(p,16.)*.125,b=cell(p,8.)*.625+cell(p,16.)*.25+cell(p,32.)*.125,c=cell(p,16.)*.6+cell(p,32.)*.4;
      float g=fbm(p,4.)*1.15+.5,pw=clamp((g-(a-1.))/(2.-a)*1.0,0.,1.);
      pw=mix(g,a,.55);
      gl_FragColor=vec4(clamp(pw,0.,1.),b,c,clamp(fbm(p+.31,8.)*1.2+.5,0.,1.));}`)
  for(let k=0;k<n;k++){u.uK.value=(k+.5)/n;draw(m,rt,k)}
  m.dispose();return rt
}

// ---- the sea: distance to its skin in metres (r), how much cloud lies towards the sun (g) and overhead (b)
export const SEA={size:1500,low:-70,tall:170}
function sea(draw,sun,noiseTex,mobile){
  const w=mobile?144:224,h=mobile?40:64
  const form=solidTexture(w,h,w,T.HalfFloatType),out=solidTexture(w,h,w,T.HalfFloatType)
  form.texture.wrapT=out.texture.wrapT=T.ClampToEdgeWrapping
  const u={uK:{value:0},uSun:{value:sun},uForm:{value:form.texture}}
  const a=shader(u,`varying vec2 v;uniform float uK;${noiseGLSL}
    void main(){
      vec3 q=vec3(v.x,uK,0.);vec2 g=vec2(v.x,uK);float y=${SEA.low.toFixed(1)}+v.y*${SEA.tall.toFixed(1)};
      vec3 p=vec3(v.x,y/${SEA.size.toFixed(1)},uK);
      float wide=fbm(vec3(g,.17).xzy,3.);
      // heaps stand in families, with long level stretches between them
      float fam=smoothstep(-.10,.42,wide+.18*grad(vec3(g.x,.5,g.y),7.));
      float heap=cell(vec3(g.x,.31,g.y),9.),knob=cell(vec3(p.x,p.y*1.3+.2,p.z),21.);
      float top=-17.+14.*wide+fam*(78.*pow(heap,1.45)*(.45+.9*fam))+3.*cell(vec3(g.x,.7,g.y),30.);
      float f=y-top;
      f-=(5.+13.*fam)*(knob-.35)+(2.5+7.*fam)*(cell(vec3(p.x,p.y*1.15+.6,p.z),48.)-.4);
      f+=4.*fbm(p+.13,20.);
      gl_FragColor=vec4(f/40.,0.,0.,1.);}`)
  const b=shader(u,`varying vec2 v;uniform float uK;uniform vec3 uSun;uniform highp sampler3D uForm;
    float thick(vec3 p){return smoothstep(1.,-7.,texture(uForm,p).r*40.);}
    void main(){vec3 p=vec3(v,uK),k=1./vec3(${SEA.size.toFixed(1)},${SEA.tall.toFixed(1)},${SEA.size.toFixed(1)});
      float s=0.,t=0.,d=2.5,o=0.;
      for(int i=0;i<22;i++){vec3 q=p+uSun*(t+d*.5)*k;if(q.y<1.)s+=thick(q)*d;t+=d;d*=1.17;}
      t=0.;d=3.;for(int i=0;i<10;i++){vec3 q=p+vec3(0.,1.,0.)*(t+d*.5)*k;if(q.y<1.)o+=thick(q)*d;t+=d;d*=1.3;}
      gl_FragColor=vec4(texture(uForm,p).r,s,o,1.);}`)
  for(const [m,rt] of [[a,form],[b,out]])for(let k=0;k<w;k++){u.uK.value=(k+.5)/w;draw(m,rt,k)}
  a.dispose();b.dispose();form.dispose();return out
}
export const seaGLSL=`
uniform highp sampler3D uNoise,uSea;uniform vec3 uSunRGB,uDrift,uLid,uSkyUp,uSkySide;uniform vec4 uHouse;
float lobe(float c,float g){return (1.-g*g)/pow(max(1e-4,1.+g*g-2.*g*c),1.5);}
// Light that has turned once, twice, many times inside the cloud: each time it goes
// deeper and forgets more of where it came from.
float turned(float tau,float c){
  float a=.55*lobe(c,.72)+.45*lobe(c,-.18),b=.6*lobe(c,.38)+.4*lobe(c,-.1);
  return .105*exp(-tau)*a+.105*exp(-.30*tau)*b+.115*exp(-.085*tau);
}
// (distance to the skin, towards the sun, overhead) of the sea around a house standing in it
vec3 seaAt(vec3 p){
  vec3 q=(p-vec3(uDrift.x,${SEA.low.toFixed(1)},uDrift.z))/vec3(${SEA.size.toFixed(1)},${SEA.tall.toFixed(1)},${SEA.size.toFixed(1)});
  vec3 s=texture(uSea,vec3(q.x,clamp(q.y,.01,.99),q.z)).rgb;s.x=s.x*40.+max(0.,p.y-${(SEA.low+SEA.tall).toFixed(1)});
  vec2 d=max(vec2(0.),abs(p.xz-uHouse.xy)-uHouse.zw);float r=length(d);
  float side=smoothstep(-6.,6.,dot(p.xz-uHouse.xy,vec2(1.,0.)));
  float lid=mix(uLid.x,uLid.y,side)+uLid.z*max(0.,r-6.);
  float cut=p.y-lid;
  s.y=min(s.y,max(0.,-cut)/uSunDir.y);s.z=min(s.z,max(0.,-cut));
  s.x=max(s.x,cut);
  return s;
}
vec4 seaMarch(vec3 eye,vec3 dir,float t0,float t1,float jitter,int N,out float dist){
  vec3 sum=vec3(0.);float tr=1.,t=t0,c=dot(dir,uSunDir);dist=0.;float seen=0.;
  float high=100.;if(dir.y>0.)t1=min(t1,(high-eye.y)/dir.y);else if(eye.y>high)t=max(t,(high-eye.y)/dir.y);
  vec3 up=uSkyUp*.62+uSkySide*.30;
  float step0=.30+t*.012;t+=step0*jitter;
  for(int i=0;i<N;i++){
    if(t>t1||tr<.012)break;
    vec3 p=eye+dir*t;vec3 s=seaAt(p);
    float fine=.30+t*.0125,ds=fine;
    if(s.x>9.){t+=max(fine,(s.x-7.)*.62);continue;}
    vec3 q=p-uDrift;
    vec4 n=texture(uNoise,q/vec3(74.,62.,74.));
    float f=s.x-8.5*(n.r-.42)-3.6*(n.g-.35),fold=smoothstep(.62,.22,n.r*.6+n.g*.4),facing=0.;
    if(t<420.&&f<5.){vec4 m=texture(uNoise,q/15.+vec3(0.,uDrift.y,0.));float k=1.-smoothstep(160.,420.,t);f-=k*(2.0*(m.g-.36)+.9*(m.b-.36));fold=mix(fold,smoothstep(.64,.18,m.r*.5+m.g*.5),.5*k);
      if(t<70.&&f<1.5){vec4 w=texture(uNoise,q/3.4+vec3(.3,uDrift.y*3.,.1));f-=(1.-smoothstep(25.,70.,t))*(.62*(w.g-.36)+.3*(w.b-.36));}}
    if(f>0.){t+=max(fine,f*.55);continue;}
    facing=clamp((texture(uNoise,(q+uSunDir*7.)/vec3(74.,62.,74.)).r-n.r)*14.+.35,0.,3.5);
    float rho=smoothstep(0.,1.3,-f)*.42;
    float od=rho*ds,a=1.-exp(-od);
    // the skin itself: how deep this point is, on top of what the coarse sea says
    float tau=min(s.y,60.)*.17+max(0.,-f)*.13/max(.25,uSunDir.y)+facing*.75;
    vec3 src=uSunRGB*turned(tau,c)*(1.-.55*exp(-2.6*max(0.,-f)-tau*1.2)*(1.-max(0.,c)));
    src+=up*(.34+.66*exp(-.050*min(s.z,60.)))*.92+uSkySide*.10;
    src*=1.-.62*fold;
    // far away the air takes over
    vec3 T=exp(-t*vec3(.00016,.00023,.00036));
    vec3 veil=airAt(normalize(vec3(dir.x,max(.012,abs(dir.y)*.3),dir.z)));
    src=mix(veil,src,T);
    sum+=tr*a*src;dist+=tr*a*t;seen+=tr*a;tr*=1.-a;t+=ds;
  }
  dist=seen>.002?dist/seen:0.;
  if(tr<.02)tr=0.;
  return vec4(sum,1.-tr);
}`
export async function heavens(scene,p,renderer,mobile=false){
  const s=p.heavens,sun=new T.Vector3(...p.sun).normalize(),draw=stage(renderer)
  const sky=air(draw,sun,new T.Vector3(...(s.gain||[14,14,14])))
  if(!shared)shared=noise(draw,mobile)
  const ocean=sea(draw,sun,shared.texture,mobile),time={value:0}
  const u={
    uAir:{value:sky.texture},uSunDir:{value:sun},uNoise:{value:shared.texture},uSea:{value:ocean.texture},
    uSunRGB:{value:new T.Vector3(...(s.sun||p.sunRGB))},uDrift:{value:new T.Vector3()},uLid:{value:new T.Vector3(...s.lid)},uHouse:{value:new T.Vector4(...s.house)},
    uSkyUp:{value:new T.Vector3(...(s.up||p.dome.up))},uSkySide:{value:new T.Vector3(...(s.side||p.dome.side))},uDirect:{value:1},uDisc:{value:s.disc??1}
  }
  const material=new T.ShaderMaterial({name:'Open sky',side:T.BackSide,depthWrite:false,uniforms:u,
    vertexShader:'varying vec3 at;void main(){vec4 q=modelMatrix*vec4(position,1.);at=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:`varying vec3 at;uniform float uDirect,uDisc;${skyMapGLSL}${seaGLSL}
    void main(){
      vec3 d=normalize(at-cameraPosition);float c=dot(d,uSunDir);
      vec3 sky=airAt(d)+uSunRGB*uDisc*(smoothstep(.99990,.99997,c)*14.+.030*pow(max(0.,c),900.)+.0016*pow(max(0.,c),60.));
      if(uDirect>.5){float far;vec4 q=seaMarch(cameraPosition,d,6.,3600.,.5,${mobile?36:64},far);sky=sky*(1.-q.a)+q.rgb;}
      gl_FragColor=vec4(sky,1.);
    }`})
  const dome=new T.Mesh(new T.SphereGeometry(96,48,32),material)
  dome.name='Cloud sea';dome.renderOrder=900;scene.add(dome)
  const wind=s.wind||[1.6,.35]
  const view=cloudPass(renderer,draw,p,u,mobile)
  return {time,volume:null,uniforms:u,draw,view,direct:u.uDirect,
    tick(t){u.uDrift.value.set(((s.from?.[0]||0)+t*wind[0])%SEA.size,(t*.006)%1,((s.from?.[1]||0)+t*wind[1])%SEA.size)},
    dispose(){sky.dispose();ocean.dispose();view.dispose()}}
}
// ---- drawn small, a little differently each time, and gathered over many frames
function cloudPass(renderer,draw,p,sky,mobile){
  const opt={type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter}
  const raw=new T.WebGLRenderTarget(4,4,{...opt,count:2}),kept=[0,1].map(()=>new T.WebGLRenderTarget(4,4,{...opt,count:2}))
  for(const r of [raw,...kept])r.textures[1].minFilter=r.textures[1].magFilter=T.NearestFilter
  const u={...sky,depthTex:{value:null},invProj:{value:new T.Matrix4()},eyeToWorld:{value:new T.Matrix4()},eye:{value:new T.Vector3()},frameNo:{value:0},uWind:{value:new T.Vector2(...(p.heavens.wind||[1.6,.35]))},
    shadowDepth:{value:null},shadowVP:{value:null}}
  const inside=p.flow
  let march=null,k=0,frame=0,first=true
  const before=new T.Matrix4(),now=new T.Matrix4()
  const build=near=>new T.ShaderMaterial({uniforms:Object.assign(u,near?.uniforms),vertexShader:VS,depthTest:false,depthWrite:false,glslVersion:T.GLSL3,
    fragmentShader:`precision highp float;in vec2 v;layout(location=0) out vec4 outColour;layout(location=1) out vec4 outFar;
    uniform highp sampler2D depthTex;uniform mat4 invProj,eyeToWorld;uniform vec3 eye;uniform float frameNo;uniform vec2 uWind;
    #define varying in
    #define texture2D texture
    ${skyMapGLSL}${seaGLSL}
    float ign(vec2 q){return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));}
    ${near?.code||''}
    void main(){
      vec4 q=invProj*vec4(v*2.-1.,texture(depthTex,v).x*2.-1.,1.);vec3 e=q.xyz/q.w;float solid=length(e);
      vec3 dir=mat3(eyeToWorld)*(e/solid);bool open=solid>60.;
      float j=fract(ign(gl_FragCoord.xy)+frameNo*.61803399);
      vec4 c=vec4(0.);float far=0.,leave=0.;
      ${near?'c=nearMarch(eye,dir,open?1e4:solid,j,far,leave);':''}
      if(open&&c.a<.985){float d2;vec4 s=seaMarch(eye,dir,max(leave,${near?'.5':'4.'}),4200.,j,${mobile?44:84},d2);float w=s.a*(1.-c.a);far=(far*c.a+d2*w)/max(1e-4,c.a+w);c.rgb+=s.rgb*(1.-c.a);c.a+=w;}
      outColour=c;
      // which way what is seen here was going, so the frames before can be laid over it
      vec2 go=${near?'c.a>.01&&far<leave?drifting(eye+dir*far):':''}uWind;
      outFar=vec4(c.a>.004?far:min(solid,900.),min(solid,1000.),go);
    }`.replace(/varying vec2 v;/g,'')})
  const settle=new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,depthTest:false,depthWrite:false,
    uniforms:{raw:{value:raw.textures[0]},rawFar:{value:raw.textures[1]},old:{value:null},oldFar:{value:null},invProj:u.invProj,eyeToWorld:u.eyeToWorld,eye:u.eye,was:{value:before},fresh:{value:1},passed:{value:0},texel:{value:new T.Vector2()}},
    fragmentShader:`precision highp float;in vec2 v;layout(location=0) out vec4 a;layout(location=1) out vec4 b;
    uniform sampler2D raw,rawFar,old,oldFar;uniform mat4 invProj,eyeToWorld,was;uniform vec3 eye;uniform float fresh,passed;uniform vec2 texel;
    void main(){
      vec4 c=texture(raw,v),f=texture(rawFar,v),lo=c,hi=c,m=c,m2=c*c;float n=1.;
      for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)if(x!=0||y!=0){vec2 q=v+vec2(x,y)*texel;vec4 g=texture(rawFar,q);if(abs(g.g-f.g)<.06*f.g+.1){vec4 s=texture(raw,q);m+=s;m2+=s*s;n+=1.;}}
      m/=n;vec4 sd=sqrt(max(vec4(0.),m2/n-m*m));
      vec4 e=invProj*vec4(v*2.-1.,1.,1.);vec3 dir=mat3(eyeToWorld)*normalize(e.xyz/e.w);
      vec4 w=was*vec4(eye+dir*f.r-vec3(f.b,0.,f.a)*passed,1.);vec2 p=w.xy/w.w*.5+.5;
      float keep=(w.w<=0.||any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.))))?0.:.93;
      float s0=texture(oldFar,p).g;if(abs(s0-f.g)>.12*f.g+.25)keep=0.;
      vec4 h=clamp(texture(old,p),m-1.35*sd-.002,m+1.35*sd+.002);
      // with nothing to go by, borrow from next door rather than show the dice
      a=mix(keep==0.?mix(c,m,.8):mix(c,m,.25),h,keep*(1.-fresh));b=f;
    }`})
  return {near(x){march?.dispose();march=build(x)},
    render(cam,depth,w,h,sun,dt=0){
      if(!march)march=build(null)
      const g=Math.min(mobile?.42:.5,Math.sqrt((mobile?1.7e5:4.4e5)/(w*h))),W=Math.ceil(w*g),H=Math.ceil(h*g)
      if(raw.width!==W||raw.height!==H){for(const r of [raw,...kept])r.setSize(W,H);first=true}
      u.depthTex.value=depth;u.invProj.value.copy(cam.projectionMatrixInverse);u.eyeToWorld.value.copy(cam.matrixWorld);u.eye.value.setFromMatrixPosition(cam.matrixWorld)
      u.frameNo.value=frame++%64;u.shadowDepth.value=sun.shadow.map?.depthTexture||null;u.shadowVP.value=sun.shadow.matrix
      draw(march,raw)
      now.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);if(first)before.copy(now)
      const q=settle.uniforms;q.old.value=kept[k].textures[0];q.oldFar.value=kept[k].textures[1];q.fresh.value=first?1:0;q.passed.value=dt;q.texel.value.set(1/W,1/H)
      k=1-k;draw(settle,kept[k]);before.copy(now);first=false
      return kept[k].textures
    },
    dispose(){raw.dispose();kept.forEach(r=>r.dispose());march?.dispose();settle.dispose()}}
}
