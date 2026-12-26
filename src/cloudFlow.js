import * as T from 'three'
import {VS} from './heavens.js'
import {AXIS,BAY,BACK,FRONT,DECK,STEP,TREAD} from './cloud.js'
// Cloud that has come indoors is heavier than the air it lies in, and it behaves like a very
// slow, very thin water: it is pushed in through the arches on the left, parts round every
// column, closes up behind it, runs over the floor and falls off the steps on the right.
// That is worked out here on the plan, sixty times a second. Its height and its speed then
// carry the billows, which are drawn in depth.
export const FIELD={x0:-12,z0:-27,w:24,l:37}
const f=x=>{const s=Number(x).toFixed(4);return s[0]==='-'?'('+s+')':s}
export const groundGLSL=`
const vec2 fMin=vec2(${f(FIELD.x0)},${f(FIELD.z0)}),fSize=vec2(${f(FIELD.w)},${f(FIELD.l)});
float lowest(vec2 p){
  // floor, three steps, and beyond them: level with the bank on the windward side, a drop on the other
  float a=abs(p.x),k=clamp(ceil((a-${f(DECK)})/${f(TREAD)}),0.,3.);
  float y=-k*${f(STEP)},e=${f(DECK+3*TREAD)};
  return p.x<0.?y-.10*smoothstep(e,12.,a):y-4.1*smoothstep(e-.1,11.,a);
}`
export function cloudFlow(draw,mobile,company={her:{value:new T.Vector4(0,99,0,0)},herK:{value:0},spots:{value:Array.from({length:9},()=>new T.Vector4(0,99,1,0))},thick:{value:0}}){
  const w=mobile?120:216,h=mobile?186:332
  const opt={type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,count:2}
  const at=[0,1].map(()=>new T.WebGLRenderTarget(w,h,opt))
  const u={state:{value:null},carry:{value:null},t:{value:0},dt:{value:1/60},eye:{value:new T.Vector4(0,99,0,0)},age:{value:new T.Vector2()},reset:{value:new T.Vector2()},...company}
  const m=new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:u,vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:`precision highp float;
    in vec2 v;layout(location=0) out vec4 S;layout(location=1) out vec4 C;
    uniform sampler2D state,carry;uniform float t,dt;uniform vec4 eye,her,spots[9];uniform float herK,thick;uniform vec2 reset;
    ${groundGLSL}
    float h1(vec2 p){vec3 s=fract(p.xyx*vec3(.1031,.1030,.0973));s+=dot(s,s.yxz+33.33);return fract((s.x+s.y)*s.z);}
    float vn(vec2 p){vec2 i=floor(p),q=p-i;q=q*q*(3.-2.*q);return mix(mix(h1(i),h1(i+vec2(1,0)),q.x),mix(h1(i+vec2(0,1)),h1(i+1.),q.x),q.y);}
    float fb(vec2 p){return .55*vn(p)+.28*vn(p*2.07+3.1)+.17*vn(p*4.3+7.7);}
    // distance to the nearest stone standing in the way
    float stone(vec2 p){
      vec2 q=vec2(abs(p.x)-${f(AXIS)},mod(p.y-${f(BACK)}+${f(BAY/2)},${f(BAY)})-${f(BAY/2)});
      float d=p.y<${f(BACK+.3)}&&p.y>${f(FRONT-.3)}?length(q)-.27:9.;
      vec2 e=vec2(abs(p.x)-3.6,-1.);
      float a=max(e.x,${f(BACK)}-p.y),b=max(e.x,p.y-${f(FRONT)});
      return min(d,min(max(a,p.y-${f(BACK+1.2)}),max(b,${f(FRONT-1.2)}-p.y)));
    }
    void main(){
      vec2 px=1./vec2(textureSize(state,0)),p=fMin+v*fSize,m=px*fSize;
      vec4 c=texture(state,v);
      vec2 q=v-c.xy*dt/fSize;
      vec4 s=texture(state,q);
      // the grain is carried by the wide movement only, or every eddy would comb it into hair
      vec2 far=px*vec2(7.,7.),wide=.25*(texture(state,v+far).xy+texture(state,v-far).xy+texture(state,v+far*vec2(1.,-1.)).xy+texture(state,v-far*vec2(1.,-1.)).xy);
      vec2 q2=v-mix(c.xy,wide,.8)*dt/fSize;vec4 k=texture(carry,q2);
      vec4 L=texture(state,v-vec2(px.x,0.)),R=texture(state,v+vec2(px.x,0.)),D=texture(state,v-vec2(0.,px.y)),U=texture(state,v+vec2(0.,px.y));
      vec2 mx=vec2(m.x,0.),my=vec2(0.,m.y);
      vec2 slope=vec2(lowest(p+mx)+R.z-lowest(p-mx)-L.z,lowest(p+my)+U.z-lowest(p-my)-D.z)/(2.*m);
      float div=(R.x-L.x)/(2.*m.x)+(U.y-D.y)/(2.*m.y),curl=(R.y-L.y)/(2.*m.x)-(U.x-D.x)/(2.*m.y);
      vec2 vel=s.xy-dt*mix(.80,.42,smoothstep(4.6,3.2,abs(p.x)))*clamp(slope,-2.2,2.2);
      // eddies are kept from dying of the coarseness of the grid
      vec2 e=vec2(abs(texture(state,v+vec2(px.x,0.)*2.).y-c.y)-abs(c.y-texture(state,v-vec2(px.x,0.)*2.).y),abs(texture(state,v+vec2(0.,px.y)*2.).x-c.x)-abs(c.x-texture(state,v-vec2(0.,px.y)*2.).x));
      vel+=dt*.55*curl*vec2(e.y,-e.x)/(length(e)+.02);
      float in_=smoothstep(4.6,3.2,abs(p.x));
      vec2 wander=vec2(fb(p*.33+vec2(-t*.11,t*.05)),fb(p*.33+vec2(17.-t*.09,-t*.06)))-.5;
      vec2 wind=vec2(mix(.82,.86,in_),-.10)+wander*vec2(1.2,1.5);
      vel+=(wind-vel)*(1.-exp(-dt*mix(.7,.42,in_)));
      vel=mix(vel,.25*(L.xy+R.xy+D.xy+U.xy),.05);
      float H=s.z*clamp(1.-dt*div,.9,1.1);
      H=mix(H,.25*(L.z+R.z+D.z+U.z),.02);
      float close_=thick*smoothstep(-7.5,-13.5,p.y);
      H-=dt*(H*mix(.02,.075,in_)+.034*in_*smoothstep(.07,.26,H))*(1.-.75*close_);
      // Banks arrive when they arrive: some bays are full while the next one is empty.
      float gust=smoothstep(.48,.62,fb(vec2(p.y*.27+t*.03,t*.11)));
      // But it never stops: between two banks a thin sheet still comes over the sill.
      float bank=.40+.92*gust*(.45+.9*vn(vec2(p.y*.7,t*.21)));
      bank=mix(bank,max(bank,.78),close_);
      float edge=1.-smoothstep(-10.6,-7.6,p.x);
      H=mix(H,bank,edge*(1.-exp(-dt*2.2)));vel=mix(vel,vec2(1.,0.)+wander,edge*(1.-exp(-dt*2.)));
      // whoever walks here parts it, no wider than two ankles, and drags a little along
      for(int i=0;i<2;i++){
        vec4 who=i==0?eye:her;vec2 b=p-who.xy;float near=(i==0?1.:herK)*exp(-dot(b,b)/.045),go=length(who.zw);
        vel+=near*(b/(length(b)+.05)*(.12+.45*go)+who.zw*.5)*dt*4.;H*=1.-near*dt*(.5+.9*go);
      }
      // Here and there it dips, so that one sees the floor. Only what is drawn dips: what flows, flows on
      // underneath, or everything to leeward of a footprint would be bare.
      float dip=0.,torn=.55+.95*fb(p*1.5+vec2(-t*.22,t*.05));for(int i=0;i<9;i++){vec4 o=spots[i];vec2 b=(p-o.xy)/torn;dip=max(dip,min(1.,o.w*.7)*exp(-dot(b,b)/(o.z*o.z)));}
      dip=c.w+(dip-c.w)*(1.-exp(-dt*(dip>c.w?3.:1.1)));
      float wall=stone(p);
      if(wall<.32){
        vec2 n=vec2(stone(p+mx)-stone(p-mx),stone(p+my)-stone(p-my));n/=length(n)+1e-5;
        vel-=n*min(0.,dot(vel,n))*smoothstep(.32,.04,wall);
        if(wall<0.){vel=n*.12;H=max(max(L.z,R.z),max(D.z,U.z))*.985;}
      }
      // It does not stand up by itself: where the floor beside it has been cleared, what leans on a column
      // comes down too, and is not left there like a sheet of paper.
      float low=min(min(L.z,R.z),min(D.z,U.z));if(wall>0.)H=mix(H,min(H,low+1.5*m.x),1.-exp(-dt*9.));
      vel=clamp(vel,-2.4,2.4);
      S=vec4(vel,H>1.?1.+(H-1.)*.9*step(H,1.35)+.31*step(1.35,H):max(0.,H),dip);
      // how far each handful of cloud has come since it was last looked at, twice over
      vec4 d=k+vec4((v-q2)*fSize,(v-q2)*fSize);
      C=vec4(d.xy*(1.-reset.x),d.zw*(1.-reset.y));
    }`})
  let k=0,time=0,last=null,phase=0,prev=[0,99]
  const LIFE=5.5
  const step=(dt,eye)=>{
    time+=dt;const was=phase;phase=(phase+dt/LIFE)%1
    u.reset.value.set(phase<was?1:0,(phase+.5)%1<(was+.5)%1?1:0)
    u.state.value=at[k].textures[0];u.carry.value=at[k].textures[1];u.t.value=time;u.dt.value=dt
    if(eye)u.eye.value.copy(eye)
    k=1-k;draw(m,at[k])
  }
  const zero=new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,depthTest:false,depthWrite:false,fragmentShader:'precision highp float;layout(location=0) out vec4 a;layout(location=1) out vec4 b;void main(){a=vec4(.6,0.,.35,0.);b=vec4(0.);}'})
  for(const r of at)draw(zero,r)
  for(let i=0;i<(mobile?500:900);i++)step(1/30)
  zero.dispose()
  const e=new T.Vector4(0,99,0,0)
  return {uniforms:{uFlow:{value:null},uCarry:{value:null},uPhase:{value:0}},
    tick(t,cam){
      const dt=last===null?1/60:Math.min(.05,Math.max(0,t-last));last=t
      if(dt>0){
        const x=cam.position.x,z=cam.position.z,j=Math.hypot(x-prev[0],z-prev[1])
        const vx=j<1?(x-prev[0])/dt:0,vz=j<1?(z-prev[1])/dt:0;prev=[x,z]
        e.set(x,z,e.z+(vx-e.z)*.2,e.w+(vz-e.w)*.2)
        const n=dt>.026?2:1;for(let i=0;i<n;i++)step(dt/n,e)
      }
      this.uniforms.uFlow.value=at[k].textures[0];this.uniforms.uCarry.value=at[k].textures[1];this.uniforms.uPhase.value=phase
    },
    now:()=>at[k],
    dispose(){at.forEach(r=>r.dispose());m.dispose()}}
}
// The billows themselves, looked through from the eye to the first stone behind them.
export const nearGLSL=mobile=>`
uniform sampler2D uFlow,uCarry;uniform float uPhase,uBounce;
uniform highp sampler2DShadow shadowDepth;uniform mat4 shadowVP;
uniform highp sampler3D uSkyVol,uBounceVol;uniform vec3 uOrigin,uRoom,uGrid;
${groundGLSL}
vec3 unpackL(vec3 e){e*=e;return e*e*4.;}
vec3 probeL(vec3 q,float a){vec3 p=vec3(q.xy,(q.z+a)/6.);return unpackL(texture(uSkyVol,p).rgb)+uBounce*unpackL(texture(uBounceVol,p).rgb);}
vec3 roomLight(vec3 p){vec3 e=.5001/uGrid,q=clamp((p-uOrigin)/uRoom,e,1.-e);return probeL(q,2.)*.55+(probeL(q,0.)+probeL(q,1.))*.17+probeL(q,3.)*.11;}
vec3 sheet(vec2 p){vec2 q=(p-fMin)/fSize;vec4 s=texture(uFlow,q);return vec3(lowest(p),s.z*(1.-smoothstep(.06,.72,s.w)),length(s.xy));}
// two travelling copies of the same noise, each renewed while the other is seen
vec4 billow(vec3 p,vec4 c,float w,float k,vec3 lift){
  vec4 a=texture(uNoise,(p-vec3(c.x,0.,c.y))*k+lift),b=texture(uNoise,(p-vec3(c.z,0.,c.w))*k+lift+vec3(.37,.11,.71));
  return (mix(b,a,w)-.42)/sqrt(w*w+(1.-w)*(1.-w))+.42;
}
float fold;
float body(vec3 p,vec3 g,vec4 c,float w,bool fine){
  float h=g.y;if(h<.012)return -1.;
  float y=p.y-g.x;
  vec4 n=billow(p,c,w,.21,vec3(0.,-uDrift.y*3.4,0.));
  float top=h*(.46+1.75*(n.r-.20))+.34*sqrt(h)*(n.g-.34)+.15*min(1.,h*3.)*(n.b-.38);
  top=min(top,.95+max(0.,top-.95)*.4);
  float f=top-y;fold=smoothstep(.62,.18,n.r*.45+n.g*.55);
  if(fine&&f>-.20&&f<.24){vec4 d=billow(p,c,w,.83,vec3(.2,-uDrift.y*9.,.4));f+=min(1.,h*2.6)*(.125*(d.g-.40)+.06*(d.b-.38));fold=mix(fold,smoothstep(.66,.16,d.g*.6+d.b*.4),.55);}
  return f;
}
vec2 drifting(vec3 p){return texture(uFlow,(p.xz-fMin)/fSize).xy;}
vec4 nearMarch(vec3 eye,vec3 dir,float t1,float jitter,out float far,out float leave){
  far=0.;leave=0.;
  // the slab the sheet lies in
  vec3 lo=vec3(fMin.x,-4.6,fMin.y),hi=vec3(fMin.x+fSize.x,1.95,fMin.y+fSize.y),inv=1./(dir+vec3(1e-6));
  vec3 a=(lo-eye)*inv,b=(hi-eye)*inv,n=min(a,b),x=max(a,b);
  float t0=max(0.,max(n.x,max(n.y,n.z))),end=min(t1,min(x.x,min(x.y,x.z)));
  vec3 side=min(vec3(1e5),x);leave=max(0.,min(side.x,side.z));
  if(t0>=end)return vec4(0.);
  float w=1.-abs(2.*uPhase-1.),c=dot(dir,uSunDir),t=t0+jitter*.05,tr=1.,seen=0.;vec3 sum=vec3(0.),amb=vec3(-1.);
  for(int i=0;i<${mobile?46:76};i++){
    if(t>end||tr<.012)break;
    vec3 p=eye+dir*t;vec3 g=sheet(p.xz);
    float fine=.022+t*.0085,y=p.y-g.x,crest=min(1.75,g.y*1.8+.26*sqrt(g.y)+.05);
    if(y>crest+.05){t+=max(fine,(y-crest)*(dir.y<-.05?min(1.2,.75/-dir.y):.9));continue;}
    vec4 k=texture(uCarry,(p.xz-fMin)/fSize);
    float f=body(p,g,k,w,t<16.);
    if(f<=0.){t+=max(fine,-f*.55);continue;}
    float dark=fold,ds=fine,rho=smoothstep(0.,.10+.08*g.y,f)*(9.+3.*g.y),al=1.-exp(-rho*ds);
    // towards the sun: two real looks at the billows, then the rest of the sheet at once
    float tau=0.;
    vec3 l1=p+uSunDir*.075,l2=p+uSunDir*.24;
    tau+=smoothstep(0.,.2,body(l1,g,k,w,true))*.12*11.;
    tau+=smoothstep(0.,.2,body(l2,sheet(l2.xz),k,w,false))*.22*11.;
    for(int j=0;j<2;j++){vec3 l=p+uSunDir*(j==0?.6:1.35);vec3 q=sheet(l.xz);tau+=smoothstep(-.12,.25,q.y*.82-(l.y-q.x))*(j==0?.42:.8)*4.2;}
    vec2 r=fract(vec2(.7548,.5698)*float(i)+jitter*vec2(1.,1.7))-.5;vec3 sp=(shadowVP*vec4(p+(normalize(cross(uSunDir,vec3(0.,1.,0.)))*r.x+vec3(0.,1.,0.)*r.y)*.085,1.)).xyz;float sunIn=1.;
    if(all(greaterThan(sp,vec3(0.)))&&all(lessThan(sp,vec3(1.))))sunIn=texture(shadowDepth,sp);
    if(amb.x<0.||abs(p.x)<4.){float out_=smoothstep(3.3,5.4,abs(p.x));vec3 o=uSkyUp*.62+uSkySide*.34;amb=${mobile?'amb.x>=0.?amb:':''}mix(roomLight(vec3(clamp(p.x,-2.6,2.6),max(p.y,.6),p.z))*vec3(.84,.97,1.24),o,out_);}
    float deep=clamp(f/(.26+.55*g.y),0.,1.);
    vec3 src=uSunRGB*turned(tau,c)*sunIn*(1.-.5*exp(-f*16.-tau)*(1.-max(0.,c)));
    src+=uSunRGB*(1.-sunIn)*.012;
    src*=1.-.42*dark;src+=amb*mix(.95,.22,deep)*(1.-.5*dark);
    sum+=tr*al*src;far+=tr*al*t;seen+=tr*al;tr*=1.-al;t+=ds;
  }
  far=seen>.002?far/seen:0.;
  return vec4(sum,1.-tr);
}`
