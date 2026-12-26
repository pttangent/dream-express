import * as T from 'three'
import {bytes,picture} from './download.js'

// The earth from outside. What is fetched is small: where the land is, its colour, how high it is,
// one day's weather, and forty thousand lamps, each by itself. Everything finer than that is made
// here, out of one block of noise, as fine as the screen can show and no finer.
const GRAIN=64
// How the noise is made: random numbers a few steps apart, drawn through smoothly, and again at twice the pace.
// It closes on itself in all three directions, so that it can be laid over the globe without a seam or a pole.
async function grain(){
  let seed=1996;const rnd=()=>{seed=Math.imul(seed^seed>>>15,seed|1);seed^=seed+Math.imul(seed^seed>>>7,seed|61);return((seed^seed>>>14)>>>0)/4294967296}
  const N=GRAIN,out=new Uint8Array(N*N*N*4),sum=new Float32Array(N*N*N)
  const steps=n=>Array.from({length:N},(_,i)=>{const x=(i+.5)/N*n,k=Math.floor(x),f=x-k,g=1-f;return [[(k+n-1)%n,k%n,(k+1)%n,(k+2)%n],[g*g*g/6,(3*f*f*f-6*f*f+4)/6,(3*g*g*g-6*g*g+4)/6,f*f*f/6]]})
  for(let c=0;c<4;c++){
    await new Promise(done=>setTimeout(done));sum.fill(0)          // a slow machine is let breathe in between
    for(const [n,a] of c<3?[[4,.55],[8,.80],[16,.52],[32,.26]]:[[16,.7],[32,1]]){
      let from=new Float32Array(n*n*n);for(let i=0;i<from.length;i++)from[i]=rnd()-.5
      const S=steps(n)
      // along one direction after the other, the shortest first
      const x=new Float32Array(n*n*N);for(let q=0;q<n*n;q++)for(let i=0;i<N;i++){const [k,w]=S[i],o=q*n;x[q*N+i]=from[o+k[0]]*w[0]+from[o+k[1]]*w[1]+from[o+k[2]]*w[2]+from[o+k[3]]*w[3]}
      const y=new Float32Array(n*N*N);for(let z=0;z<n;z++)for(let j=0;j<N;j++){const [k,w]=S[j],o=z*n*N,p=(z*N+j)*N;for(let i=0;i<N;i++)y[p+i]=x[o+k[0]*N+i]*w[0]+x[o+k[1]*N+i]*w[1]+x[o+k[2]*N+i]*w[2]+x[o+k[3]*N+i]*w[3]}
      const M=N*N;for(let z=0;z<N;z++){const [k,w]=S[z],[a0,a1,a2,a3]=k.map(v=>v*M),[w0,w1,w2,w3]=w.map(v=>v*a),p=z*M;for(let i=0;i<M;i++)sum[p+i]+=y[a0+i]*w0+y[a1+i]*w1+y[a2+i]*w2+y[a3+i]*w3}
    }
    let v=0;for(let i=0;i<sum.length;i++)v+=sum[i]*sum[i];const k=255*.17/Math.sqrt(v/sum.length);for(let i=0;i<sum.length;i++)out[4*i+c]=Math.max(0,Math.min(255,127.5+sum[i]*k))
  }
  const t=new T.Data3DTexture(out,N,N,N);t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
}
const GLOW=[360,180]
// The lamps: squares of one degree, and in each so many, by where they stand in it and how bright they are
function lamps(raw){
  const d=new DataView(raw),b=new Uint8Array(raw),n=d.getUint16(0,true),at=2+4*n,m=(raw.byteLength-at)/3,pos=new Float32Array(3*m),lit=new Float32Array(2*m),[W,H]=GLOW,soft=new Float32Array(W*H)
  for(let s=0,i=0;s<n;s++){const key=d.getUint16(2+2*s,true),many=d.getUint16(2+2*n+2*s,true),y=Math.floor(key/360),x=key%360
    for(let j=0;j<many;j++,i++){const lat=90-y-(b[at+i]+.5)/256,lon=x+(b[at+m+i]+.5)/256-180,la=lat*Math.PI/180,lo=lon*Math.PI/180,f=(b[at+2*m+i]/255)**4
      pos[3*i]=Math.cos(la)*Math.cos(lo);pos[3*i+1]=Math.sin(la);pos[3*i+2]=-Math.cos(la)*Math.sin(lo);lit[2*i]=f;lit[2*i+1]=((i*2654435761)>>>0)/4294967296
      soft[Math.min(H-1,Math.floor((90-lat)/180*H))*W+Math.min(W-1,Math.floor((lon+180)/360*W))]+=f}}
  // what of their light the air and the cloud over a town hold on to
  let a=soft;for(const r of [1,1])for(const [step,len] of [[1,W],[W,H]]){const o=new Float32Array(a.length);for(let i=0;i<a.length;i++){let v=0;for(let k=-r;k<=r;k++){const j=i+k*step;v+=a[j]||0}o[i]=v/(2*r+1)}a=o}
  const glow=new Uint8Array(W*H);for(let i=0;i<glow.length;i++)glow[i]=Math.min(255,Math.sqrt(a[i]/12)*255)
  return {pos,lit,glow}
}
export async function earth(){
  const grey=async f=>{const t=new T.Texture(await picture('bedroom/'+f));Object.assign(t,{format:T.RedFormat,colorSpace:T.NoColorSpace,wrapS:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,needsUpdate:true});return t}
  const colour=picture('bedroom/earth-land.webp').then(i=>{const t=new T.Texture(i);Object.assign(t,{colorSpace:T.SRGBColorSpace,wrapS:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,needsUpdate:true});return t})
  const [land,shore,height,cloud,raw,noise]=await Promise.all([colour,grey('earth-shore.webp'),grey('earth-height.webp'),grey('earth-cloud.webp'),bytes('bedroom/earth-lights.bin'),grain()])
  const {pos,lit,glow}=lamps(raw),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('lit',new T.BufferAttribute(lit,2))
  const town=new T.DataTexture(glow,...GLOW,T.RedFormat);Object.assign(town,{flipY:true,wrapS:T.RepeatWrapping,magFilter:T.LinearFilter,minFilter:T.LinearFilter,needsUpdate:true,unpackAlignment:1})
  const u={landTex:{value:land},shoreTex:{value:shore},heightTex:{value:height},cloudTex:{value:cloud},townTex:{value:town},grainTex:{value:noise}}
  // Each lamp is a point of its own, never smaller than the screen can show and never larger than that either
  function lights(uniforms){
    const m=new T.ShaderMaterial({name:'Towns',transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
      vertexShader:`attribute vec2 lit;uniform mat3 groundM;uniform vec3 earthAt,sol;uniform float earthR,px,starK,dark;uniform sampler2D cloudTex;varying vec3 c;varying float w;
        ${GLOBE}
        void main(){vec3 n=position*groundM;float D=1./sin(earthR);vec3 p=earthAt*D+n;float k=length(p);vec3 d=p/k;float up=-dot(n,d),night=1.-smoothstep(-.10,.0,dot(n,sol));
          if(up<.012||night<=0.||starK<=0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;c=vec3(0.);w=1.;return;}
          float veil=textureLod(cloudTex,globe(position),0.).r,f=lit.x;
          // sodium, mostly; some of them white
          vec3 tone=mix(vec3(1.,.40,.085),lit.y>.88?vec3(.80,.90,1.):vec3(1.,.66,.30),smoothstep(.15,1.,f)*.45+.5*step(.72,lit.y));
          float near=clamp(.62/k,.35,1.6);c=tone*(.014+.62*pow(f,.92))*near*pow(up,.40)*1.12*exp(-.17/(up+.05))*night*starK*max(.35,dark)*(1.-.93*smoothstep(.25,.85,veil));
          w=(.80+.70*pow(f,.8))*mix(1.,px,.30);gl_PointSize=2.*w+1.6;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+d*88.,1.);}`,
      fragmentShader:`varying vec3 c;varying float w;void main(){vec2 q=(gl_PointCoord-.5)*(2.*w+1.6);float r=dot(q,q)/(w*w);gl_FragColor=vec4(c*max(0.,exp(-r*2.4)-.03),1.);}`})
    const o=new T.Points(g,m);o.name='Towns';o.frustumCulled=false;o.renderOrder=-50;o.userData.own=true;o.userData.loose=true;return o
  }
  return {u,lights,dispose(){for(const k in u)u[k].value.dispose();g.dispose()}}
}
const GLOBE=`vec2 globe(vec3 n){return vec2(atan(-n.z,n.x)/6.2831853+.5,1.-acos(clamp(n.y,-1.,1.))/3.14159265);}`

// ground(): what one sees of it. n is the place, straight up; e the same place on the globe; dir the way one looks;
// foot how much of the ground one point of the screen covers, in radii; mu how high the sun stands there.
export const AURORA=`
  // Curtains along a ring about the magnetic pole. A line of sight goes from the foot of one to its hem;
  // where between the two it passes through is worked out, not searched for.
  float curtain(float x0,float d,float w,out float h){h=clamp(-x0*d/(d*d+4e-5),0.,1.);float x=x0+d*h;x*=x/(w*w);return (exp(-x)*(1.-h)*(1.-.3*h)+.16*exp(-x*.10))*w/sqrt(w*w+d*d*.32);}
  vec3 aurora(vec3 dir,float c0,float D,bool open,float foot){
    const vec3 POLE=vec3(.0496,.9863,.1573);
    // over the ground the near side of the ring, past the edge the far one
    float b=D*c0,q1=b*b-D*D+1.1130,way=open?1.:-1.;vec3 at=earthAt*D,p=dir*b-at,e0=groundM*(p+dir*(way*sqrt(max(q1-.0793,0.))))/1.0167,e1=groundM*(p+dir*(way*sqrt(max(q1,0.))))/1.0550;
    float m0=acos(clamp(dot(e0,POLE),-1.,1.)),d=acos(clamp(dot(e1,POLE),-1.,1.))-m0,mu=dot(e0,groundM*sol);vec3 c=vec3(0.);
    if(q1>0.&&abs(m0+d*.5-.45)<.15+abs(d)*.5&&mu<-.05){
      vec4 a=textureLod(grainTex,e0*2.1,2.6)-.5,t=textureLod(grainTex,LIE2*e0*9.+a.yzw*.5,1.6)-.5;float h,k,g=curtain(m0-.455-a.x*.21-t.x*.016,d,.0105,h),l=curtain(m0-.478-a.x*.18-a.y*.085-t.y*.022,d,.0170,k)*.42;
      h=(h*g+k*l)/(g+l+1e-5);
      float ray=.62+.75*smoothstep(-.16,.20,textureLod(grainTex,mix(e0,e1,h)*24.+t.xyz*.3,max(0.,log2(1536.*foot)-.5)).y-.5+.6*t.z);
      c=(g+l)*ray*(.06+.94*smoothstep(-.13,.15,a.z+t.w*.45))*smoothstep(-.05,-.20,mu)*mix(vec3(.22,1.,.38),vec3(.28,.09,.25),smoothstep(.10,.95,h))*smoothstep(.0,.05,q1*q1);
    }
    return c;
  }`
export const GROUND=`uniform sampler2D landTex,shoreTex,heightTex,cloudTex,townTex;uniform highp sampler3D grainTex;
  ${GLOBE}
  float fineness(float per,float foot){return max(0.,log2(per*foot));}
  // three ways to lay it, none along another
  const mat3 LIE1=mat3(.36,.48,-.80,-.80,.60,.0,.48,.64,.60),LIE2=mat3(.60,.0,.80,.64,.60,-.48,-.48,.80,.36);
  vec4 grit(vec3 e,float f,float foot){return textureLod(grainTex,e*f,fineness(f*${GRAIN}.,foot))-.5;}
  vec3 ground(vec3 n,vec3 e,vec3 dir,vec3 sol,float foot,float face,float mu,float night){
    vec2 at=globe(e);vec3 side=normalize(sol-n*mu+1e-4),es=groundM*side;
    // coarse, middling, fine: each half as strong as the one before, and the last only for whoever is near
    vec4 a=grit(e,3.7,foot);vec3 eb=LIE1*(e+a.xyz*.030);vec4 b=grit(eb,19.,foot);vec3 ef=LIE2*(e+a.xyz*.013+b.xyz*.0022);vec4 f=grit(ef,97.,foot);
    // the shore: known to a few miles, and frayed below that
    float per=${(2048/6.2831853).toFixed(1)}*foot,far=(textureLod(shoreTex,at,max(0.,log2(per))).r-.5)*14.+(b.x*1.1+f.x*1.3)*.75,land=smoothstep(-.5,.5,far/max(per*1.2,.16));
    vec3 soil=textureLod(landTex,at,max(0.,log2(per))).rgb;float green=smoothstep(.0,.05,soil.g-soil.r),snow=smoothstep(.42,.75,min(soil.r,soil.b));
    soil*=1.+(a.y*.18+b.y*.36+f.y*.50)*mix(.85,.35,snow);soil*=mix(vec3(1.),vec3(1.10,.98,.80),clamp(b.z*.8+a.z*.7,-.6,.6)*(1.-snow));soil=mix(soil,soil*vec3(.92,1.02,.86),green)*1.32;
    // hills: the side towards the sun, and the other
    float hl=max(0.,log2(${(1024/6.2831853).toFixed(1)}*foot)),h0=textureLod(heightTex,at,hl).r,h1=textureLod(heightTex,globe(normalize(e+es*.0065)),hl).r;
    vec4 b1=grit(eb+LIE1*es*.0012,19.,foot);float slope=(h0*h0-h1*h1)*4.6+(b.w-b1.w)*(.06+.9*h0*h0)*.55*smoothstep(.03,.3,h0);
    float steep=clamp(1.+slope/(max(mu,0.)+.22),.25,1.9);
    vec3 sea=vec3(.0055,.0185,.050)*(1.+a.x*.5)+vec3(.0,.030,.034)*exp(min(0.,far)*.9)*smoothstep(-.9,.6,a.y+b.y+.2);
    // cloud: one day of it, carried about a little by the noise so that no two miles are alike
    vec3 wind=(a.xyz*.004+b.xyz*.0040+f.xyz*.0014);vec3 ec=normalize(e+wind);float cl0=max(0.,log2(${(1536/6.2831853).toFixed(1)}*foot));
    float base=textureLod(cloudTex,globe(ec),cl0).r,fray=(b.z*.7+(f.z*.70+f.w*.62)*clamp(.9+3.2*b.y+1.8*a.y,.15,1.9)),cl=base+fray*(.05+1.9*base*(1.-base));
    float c2=textureLod(cloudTex,globe(ec+es*.0052),cl0).r,c3=textureLod(cloudTex,globe(e+es*(.0035+.004*(1.-clamp(mu,0.,1.)))+wind),cl0+.8).r;
    vec4 f1=grit(ef+LIE2*es*.00060,97.,foot);
    float body=smoothstep(.16,.92,cl),thin=smoothstep(.03,.45,cl)*.42,cover=max(body,thin),bulge=clamp(1.+(base-c2)*1.35-.22*smoothstep(.55,1.,cl)*(.5-f.w-b.x)+(b.z-b1.z)*1.5*cover+(f.z-f1.z)*1.2*cover,.30,1.75);
    // the light: white by day, and redder the longer its way through the air
    float day=max(0.,mu),soft=day/sqrt(day+.035),low=smoothstep(-.10,.06,mu),warm=exp(-max(mu,0.)*13.);vec3 sun=mix(vec3(1.06,1.,.93),vec3(1.25,.50,.17),warm)*smoothstep(-.045,.10,mu);
    float shade=1.-.72*smoothstep(.12,.8,c3);
    vec3 sky=vec3(.030,.062,.13)*smoothstep(-.13,.35,mu),g=mix(sea,soil*mix(1.,steep,land),land)*((day*1.35+.16*soft+.01*low)*sun*shade+sky*.55);
    vec3 r=reflect(dir,n+(b.xyz*.05+f.xyz*.05)*.35);float s=max(0.,dot(r,sol)),glint=(.50*pow(s,260.)+.17*pow(s,48.)+.035*pow(s,9.))*max(0.,1.+2.6*b.y+2.*a.z+1.4*f.y);
    g+=(1.-land)*glint*sun*shade*1.35;
    vec3 w=vec3(.95,.96,.98)*((soft*.62+day*.30+.02*low)*bulge*sun+sky*1.1);
    // by night there is still the light of the stars, and what comes up from the towns
    float town=textureLod(townTex,at,0.).r;town*=town;
    vec3 blue=vec3(.0042,.0062,.0112)*night;g+=blue*(land*(.55+1.5*dot(soil,vec3(.34)))+.24)*(1.+.9*b.y);w=w+blue*(1.55+1.1*(bulge-1.));
    vec3 up=vec3(1.,.50,.17)*town*night;g+=up*.008*(.55+land);w+=up*.036;
    return mix(g,w,cover*.97);
  }`
