import * as T from 'three'
import {random} from './plan.js'

// Fire, smoke and steam. None of it is filmed and none of it is a loop: the fire is a small volume
// that the eye's own ray walks through, smoke and steam are puffs that rise, spread and thin out the
// way warm air does, and light falls on them from where the light is.

// Noise that a shader can read as if it had depth: green is red, moved by one slice
let grainy,cloudy
export function slices(){
  if(grainy)return grainy
  const N=256,rnd=random(77),r=Float32Array.from({length:N*N},rnd),d=new Uint8Array(N*N*4)
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4;d[i]=255*r[y*N+x];d[i+1]=255*r[((y+17)%N)*N+(x+37)%N];d[i+3]=255}
  grainy=new T.DataTexture(d,N,N);grainy.wrapS=grainy.wrapT=T.RepeatWrapping;grainy.minFilter=grainy.magFilter=T.LinearFilter;grainy.needsUpdate=true;grainy.userData.permanent=true
  return grainy
}
// A tile of billows, with the slope of them beside it
export function billows(){
  if(cloudy)return cloudy
  const N=256,h=new Float32Array(N*N),rnd=random(31)
  for(const [n,a] of [[4,.50],[8,.27],[16,.14],[32,.07],[64,.035]]){
    const g=Float32Array.from({length:n*n},rnd),s=v=>v*v*v*(v*(v*6-15)+10)
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const u=x/N*n,v=y/N*n,i=Math.floor(u),j=Math.floor(v),f=s(u-i),k=s(v-j),q=(a,b)=>g[((j+b)%n)*n+(i+a)%n],e=(q(0,0)*(1-f)+q(1,0)*f)*(1-k)+(q(0,1)*(1-f)+q(1,1)*f)*k
      // folded, so that it has the round tops and sharp valleys of smoke
      h[y*N+x]+=a*(1-Math.abs(2*e-1))
    }
  }
  let lo=9,hi=-9;for(const v of h){lo=Math.min(lo,v);hi=Math.max(hi,v)}
  const d=new Uint8Array(N*N*4),at=(x,y)=>(h[((y+N)%N)*N+(x+N)%N]-lo)/(hi-lo)
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4;d[i]=255*at(x,y);d[i+1]=T.MathUtils.clamp(128+127*6*(at(x+2,y)-at(x-2,y)),0,255);d[i+2]=T.MathUtils.clamp(128+127*6*(at(x,y+2)-at(x,y-2)),0,255);d[i+3]=255}
  cloudy=new T.DataTexture(d,N,N);cloudy.wrapS=cloudy.wrapT=T.RepeatWrapping;cloudy.minFilter=T.LinearMipmapLinearFilter;cloudy.magFilter=T.LinearFilter;cloudy.generateMipmaps=true;cloudy.needsUpdate=true;cloudy.userData.permanent=true
  return cloudy
}

// How strongly it burns at this moment: slow breaths, and quick licks on top of them
export const pulse=t=>.86+.11*Math.sin(t*1.7+1.3*Math.sin(t*.61))+.08*Math.sin(t*5.3+2*Math.sin(t*1.9))+.05*Math.sin(t*12.7+Math.sin(t*4.1)*2.4)+.03*Math.sin(t*23.1)

// The fire box behind an opening w by h. The mesh is only the opening; what is in there, bricks, coal
// and flames, is worked out along the ray. Local +z looks out of the stove.
export function hearth({w,h,deep=.24,time,steps=30}){
  const m=new T.ShaderMaterial({name:'Hearth',uniforms:{time,power:{value:1},noise:{value:slices()}},
    vertexShader:'varying vec3 p,eye;void main(){p=position;eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p,eye;uniform float time,power;uniform sampler2D noise;
    const vec2 HALF=vec2(${(w/2+.030).toFixed(4)},${(h/2).toFixed(4)});const float DEEP=${deep.toFixed(4)},BED=${(-h/2+.004).toFixed(4)},TOP=${(h/2+.10).toFixed(4)};
    float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 uv=(i.xy+vec2(37.,17.)*i.z)+f.xy,q=textureLod(noise,(uv+.5)/256.,0.).rg;return mix(q.x,q.y,f.z);}
    float h1(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*43758.5453);}
    // what something glows like at k thousand kelvin, more or less
    vec3 glow(float k){return vec3(1.,.27,.030)*pow(max(k-.60,0.),2.)*2.2+vec3(1.,.50,.10)*pow(max(k-1.02,0.),2.)*6.+vec3(.9,.80,.55)*pow(max(k-1.42,0.),2.)*9.;}
    // broken coal: the nearest lump, how far to its edge, which it is, and how its top is tilted
    vec4 lumps(vec2 q){vec2 c=floor(q),f=fract(q);float a=9.,b=9.;vec2 who=c,to=vec2(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 g=vec2(i,j),r=g+vec2(h1(c+g),h1(c+g+7.3))*.80-f;float d=max(abs(r.x*.92+r.y*.38),abs(r.y*.92-r.x*.38))*.55+length(r)*.45;if(d<a){b=a;a=d;who=c+g;to=r;}else if(d<b)b=d;}
      vec2 k=vec2(h1(who+1.7),h1(who+4.1))-.5;return vec4(b-a,h1(who+3.),dot(to,k),dot(to,k.yx*vec2(1.,-1.)));}
    // a heap: it falls away towards the opening and to the sides
    float bed(vec2 q,out vec4 l){l=lumps(q*21.);float top=l.y*.016+min(.017,l.z*.034+.010)+min(0.,l.w*.03);return BED+(.012+smoothstep(-.002,-.10,q.y)*.034*(1.-.5*abs(q.x)/HALF.x)+top*smoothstep(.0,.16,l.x))*smoothstep(.004,-.020,q.y)-.006;}
    void main(){
      vec3 d=normalize(p-eye),o=p;
      // where the ray meets the walls
      vec3 lo=vec3(-HALF.x,BED,-DEEP),hi=vec3(HALF.x,TOP,.001),ta=(lo-o)/d,tb=(hi-o)/d,tm=max(ta,tb);float far=min(tm.x,min(tm.y,tm.z));
      vec3 at=o+d*far;vec3 col;
      {
        // fire brick, black with soot high up, lit from below
        vec2 b=abs(at.z+DEEP)<.002?at.xy:abs(at.y-TOP)<.002?at.xz:at.zy;b/=vec2(.075,.034);b.x+=.5*mod(floor(b.y),2.);
        vec2 e=abs(fract(b)-.5);float joint=smoothstep(.44,.49,max(e.x*.98,e.y)),k=n3(vec3(b*3.,2.));
        vec3 brick=mix(vec3(.23,.15,.105)*(.5+.8*k),vec3(.05),joint*.8)*mix(1.,.25,smoothstep(-.02,.09,at.y));
        float lick=.7+.5*n3(vec3(at.x*16.,at.y*12.-time*2.2,time*.7));
        col=brick*vec3(3.0,.90,.20)*exp(-max(0.,at.y-BED)*11.)*lick*power;
      }
      // coal
      float t=0.,hit=-1.;vec4 l=vec4(0.),ll;
      for(int i=0;i<34;i++){vec3 q=o+d*t;float y=bed(q.xz,ll);if(q.y<y){hit=t;l=ll;break;}t+=max(.0022,(q.y-y)*.42);if(t>far)break;}
      if(hit>=0.){
        far=hit;vec3 q=o+d*hit;float crust=n3(vec3(q.xz*170.,l.y*9.+q.y*150.)),breath=n3(vec3(q.xz*19.+l.y*5.,time*.35)),fierce=.55+.45*n3(vec3(q.x*9.,q.z*9.,time*.22));
        float edge=1.-smoothstep(.03,.26,l.x),heat=.58+.66*edge*fierce+.36*breath*fierce*l.y-.30*smoothstep(.30,.72,crust)*(1.-edge)+.10*(power-.9);
        heat-=.22*smoothstep(.034,.066,q.y-BED);
        vec3 ash=mix(vec3(.020,.018,.017),vec3(.24,.21,.19),smoothstep(.45,.8,crust)*(.15+.85*l.y*l.y));
        col=ash*vec3(1.7,.60,.18)*(.25+.75*smoothstep(0.,.3,l.x))*power+glow(heat)*(.9+.3*breath);
      }
      // flames, front to back
      vec3 sum=vec3(0.);float through=1.,dt=far/float(${steps});float j=h1(gl_FragCoord.xy+fract(time)*61.);
      for(int i=0;i<${steps};i++){
        vec3 q=o+d*dt*(float(i)+j);float y=(q.y-BED)/.17;if(y>1.35)continue;
        // rising, faster the higher, and pulled to and fro by its own draught
        float s=time;vec2 way=(vec2(n3(vec3(q.y*11.-s*2.3,q.x*7.,s*.37)),n3(vec3(q.y*11.-s*2.0+9.,q.z*7.,s*.31)))-.5)*(.010+.040*y);vec2 g=q.xz+way;
        float tongue=n3(vec3(g*30.,s*.55+q.y*2.)),slow=n3(vec3(g*9.+3.,s*.23)),a=n3(vec3(g*46.,q.y*17.-s*3.6))*.6+n3(vec3(g*95.,q.y*36.-s*6.1))*.4;
        float tall=(.20+1.55*slow*slow)*(.35+.95*tongue),body=1.-y/max(.06,tall)-.55*(a-.35)*(.4+1.3*y)-.5*smoothstep(.55,1.,abs(q.x)/HALF.x)-.4*smoothstep(-.012,.0,q.z);
        float den=smoothstep(.0,.30,body)*smoothstep(.48,.66,tongue+.16*slow);if(den<=0.)continue;
        // clear and blue at the root, brightest a third of the way up, red where it ends
        float k=.98+.44*smoothstep(.05,.6,body)*(1.-.45*smoothstep(.75,1.,body))-.12*y;
        vec3 e=glow(k)*1.05+vec3(.03,.11,.62)*smoothstep(.80,1.,body)*.8;
        float al=1.-exp(-den*dt*55.);sum+=through*e*al*power;through*=1.-al*.45;
      }
      col=col*through+sum;
      // a few sparks go up
      for(int i=0;i<5;i++){float f=float(i),c=time*(.42+.13*f)+f*.37,g=fract(c),u=h1(vec2(floor(c),f)),v=h1(vec2(f,floor(c)+5.));if(u<.45)continue;
        vec3 s=vec3((v-.5)*HALF.x*1.3+.02*sin(g*9.+f*4.),BED+.03+g*.24,-DEEP*(.25+.5*u));vec3 w_=s-o;float tt=dot(w_,d);float r=length(w_-d*tt);if(tt<far)col+=vec3(9.,3.6,.8)*exp(-r*r/3.2e-6)*(1.-g);}
      gl_FragColor=vec4(col*1.9,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`})
  const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.name='hearth';return o
}

// Puffs. path is GLSL that says where one is (o) and how large (r) at age s seconds with its seed;
// tone says what light it gets and how thick it still is.
export function plume({n,life,path,tone,time,uniforms={},name}){
  const g=new T.InstancedBufferGeometry(),rnd=random(n*7+3);g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=n
  g.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:n*4},(_,i)=>i%4===3?Math.floor(i/4)/n:rnd()),4))
  const m=new T.ShaderMaterial({name,transparent:true,depthWrite:false,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:{time,puffs:{value:billows()},...uniforms},
    vertexShader:`attribute vec4 seed;uniform float time;varying vec2 v,q;varying float age,live;varying vec3 w;varying vec4 sd;
    vec3 stray(vec3 p,float t){return vec3(sin(p.y*1.7+t*.9+p.z)+.5*sin(p.y*3.9-t*1.3),sin(p.x*2.1+t*.6)*.5,cos(p.y*1.9-t*.8+p.x)+.5*sin(p.y*4.3+t*1.1));}
    void main(){
      float c=time/${life.toFixed(2)}+seed.w,round_=floor(c);age=fract(c);live=age*${life.toFixed(2)};
      vec4 sd0=fract(seed+vec4(.618,.381,.754,0.)*round_);sd=sd0;float s=live;vec3 o=vec3(0.);float r=.1;
      ${path}
      // carried by the group it is in, and always face on
      w=(modelMatrix*vec4(o,1.)).xyz;vec3 f=normalize(cameraPosition-w),x=normalize(cross(vec3(0.,1.,0.),f)),y=cross(f,x);
      float a=(sd.x-.5)*6.3+(sd.y-.5)*1.1*s/${life.toFixed(2)};v=position.xy;q=mat2(cos(a),-sin(a),sin(a),cos(a))*v;
      gl_Position=projectionMatrix*viewMatrix*vec4(w+(x*v.x+y*v.y)*r,1.);w+=(x*v.x+y*v.y)*r;
    }`,
    fragmentShader:`uniform sampler2D puffs;uniform float time;varying vec2 v,q;varying float age,live;varying vec3 w;varying vec4 sd;${Object.keys(uniforms).map(k=>'uniform '+(uniforms[k].value?.isVector3||uniforms[k].value?.isColor?'vec3':'float')+' '+k+';').join('')}
    void main(){
      float r2=dot(v,v);if(r2>1.)discard;
      vec2 uv=q*.21+sd.xy*7.+vec2(0.,live*.012);vec3 a=texture2D(puffs,uv).rgb,b=texture2D(puffs,uv*2.7+sd.zx*3.-vec2(0.,live*.03)).rgb;
      float lump=a.r*.68+b.r*.32,round_=1.-r2,thick;vec3 light;
      // the ball it would be, roughened by the billows
      vec2 lean=v+((a.gb-.5)*1.5+(b.gb-.5)*.7)*-.55;vec3 f=normalize(cameraPosition-w),x=normalize(cross(vec3(0.,1.,0.),f)),y=cross(f,x),n=normalize(x*lean.x+y*lean.y+f*sqrt(max(.06,round_)));
      ${tone}
      float alpha=clamp(thick*smoothstep(0.,1.,round_*1.25)*smoothstep(.0,.62,lump*1.15+round_*.55-.42-age*.38),0.,1.);
      gl_FragColor=vec4(light*alpha,alpha);
    }`})
  const o=new T.Mesh(g,m);o.name=name;o.frustumCulled=false;o.renderOrder=950;o.userData.excludeProbe=true;return o
}

// From the stack: coal smoke, brown where it is thick, taken along by the wind and lit through by the low sun
export const chimneySmoke=(time,sun,mobile)=>plume({name:'smoke',time,n:mobile?46:72,life:15,uniforms:{sun:{value:new T.Vector3(...sun).normalize()}},
  path:`float k=1.-exp(-s*.62),gust=1.+.35*sin(time*.23)+.18*sin(time*.61+1.);
    o=vec3(.11*(s-k/.62),1.15*k+.105*s,.43*(s-k/.62)*gust);o+=stray(vec3(o.x*.8,o.y*1.2,sd.z*2.),time*.5)*(.012+.050*s*.55);r=.070+.105*pow(s,.84)+.012*sd.y*s;`,
  tone:`float d=max(0.,dot(n,sun))*.75+.25,along=pow(max(0.,dot(-f,sun)),5.);
    vec3 soot=mix(vec3(.30,.27,.26),vec3(.60,.57,.57),smoothstep(0.,.45,age));
    light=soot*(vec3(.66,.60,.76)*(.62+.38*n.y)+vec3(1.15,.86,.70)*d*(.35+.65*lump))+vec3(1.25,.86,.62)*along*(.30+.70*(1.-round_))*.42;
    thick=.80*smoothstep(0.,.02,age)*pow(1.-age,1.25)/(1.+2.4*age);`})

// From the spout: nothing at all for the first centimetre or two, where it is still gas, then white, then gone.
// Not puffs but one stream that the eye's ray walks through. What there is at some height left the spout a
// while ago, and everything about it, how much there was, which way it leaned, how it curled, goes up
// with it from then on. So a bend climbs, and the stream as a whole never wags.
export function spoutSteam(time,lamp,at,mobile){
  const m=new T.ShaderMaterial({name:'steam',transparent:true,depthWrite:false,side:T.DoubleSide,premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:{time,on:lamp,bulb:{value:new T.Vector3(...at)},noise:{value:slices()}},
    // one sheet, upright in the middle of the stream and turned to whoever looks, only to say where on screen it is and what stands before it
    vertexShader:`uniform vec3 bulb;varying vec3 p,eye,lit;
    void main(){mat4 back=inverse(modelMatrix);eye=(back*vec4(cameraPosition,1.)).xyz;lit=(back*vec4(bulb,1.)).xyz;
      vec2 f=normalize(eye.xz-vec2(.13,0.));p=vec3(.13+f.y*position.x,position.y,-f.x*position.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p,eye,lit;uniform float time,on;uniform sampler2D noise;
    float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 uv=(i.xy+vec2(37.,17.)*i.z)+f.xy,q=textureLod(noise,(uv+.5)/256.,0.).rg;return mix(q.x,q.y,f.z);}
    // thrown out at nearly a metre a second, slowed by the air to a third of that: how long ago what is at height h came out
    float since(float h){return (log((.34*exp(6.*h)+.56)/.90))/(.34*6.);}
    float steam(vec3 q){
      float h=q.y;if(h<.004||h>.92)return 0.;
      float s=since(h),born=time-s,calm=smoothstep(.03,.30,h);
      // out along the spout, then up; the bends it left with, and the air of the room, which is slow
      vec2 mid=vec2(.175*(1.-exp(-h*5.2)),0.);
      mid+=(vec2(n3(vec3(born*1.15,3.5,.5)),n3(vec3(born*.95,8.5,4.5)))-.5)*.34*pow(h,1.25);
      mid+=(vec2(n3(vec3(born*3.1,13.5,h*3.)),n3(vec3(born*2.7,21.5,h*3.)))-.5)*.10*h;
      mid+=(vec2(n3(vec3(time*.17,31.5,2.5)),n3(vec3(time*.13,41.5,6.5)))-.5)*.22*h*h;
      float wide=.0065+.115*pow(h,.86)*(.72+.56*n3(vec3(born*1.6,51.5,9.5)));
      vec2 u=(q.xz-mid)/wide;float r=length(u);if(r>1.7)return 0.;
      // it curls more the further it has come
      vec3 c=vec3(u*1.15,born*3.4);
      u+=(vec2(n3(c+vec3(7.,2.,s*.6)),n3(c+vec3(1.,9.,s*.6+5.)))-.5)*(.25+1.7*calm);
      float a=n3(vec3(u*1.9+3.,born*6.2+s*.5)),b=n3(vec3(u*3.7+11.,born*9.-s*.9)),grain=a*.64+b*.36;
      // the water does not boil evenly: it comes in breaths, some of them hardly there
      float much=.10+1.20*smoothstep(.30,.72,n3(vec3(born*.83,61.5,1.5))*.6+n3(vec3(born*2.3,71.5,3.5))*.4);
      float body=1.-dot(u,u)*.62,thin=mix(.10,.66,smoothstep(.0,.50,h));
      float d=smoothstep(thin-.10,thin+.42,body*.62+(grain-.5)*(.55+1.35*calm)+.12*much);
      // white only where it has cooled, and dry air takes it back, sooner when there was little
      float seen=smoothstep(.006,.055,h)*(1.-smoothstep(.24+.20*much,.52+.30*much,h+.16*(a-.5)));
      return d*seen*much*.030/(wide+.012);
    }
    void main(){
      vec3 d=normalize(p-eye),lo=vec3(-.10,0.,-.24),hi=vec3(.42,.92,.24),ta=(lo-eye)/d,tb=(hi-eye)/d,n=min(ta,tb),f=max(ta,tb);
      float t0=max(0.,max(n.x,max(n.y,n.z))),t1=min(f.x,min(f.y,f.z));if(t1<=t0)discard;
      const int STEPS=${mobile?18:40};float dt=(t1-t0)/float(STEPS),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),through=1.;vec3 sum=vec3(0.);
      for(int i=0;i<STEPS;i++){
        float t=t0+(float(i)+j)*dt;vec3 q=eye+d*t;float den=steam(q);if(den<=.001)continue;
        vec3 L=lit-q;float d2=dot(L,L)+.02;L/=sqrt(d2);
        // the side away from the lamp gets what the near side has left over
        float shade=${mobile?'.75':'.25+.75*exp(-steam(q+L*.018)*.9-steam(q+L*.045)*.7)'},ahead=pow(max(0.,dot(d,L)),3.);
        vec3 e=vec3(.115,.125,.165)+on*vec3(1.,.77,.50)*(.62*shade+.8*ahead)*min(1.7,.34/d2);
        float al=(1.-exp(-den*dt*15.))*smoothstep(.10,.35,t);sum+=through*al*e;through*=1.-al;if(through<.03)break;
      }
      gl_FragColor=vec4(sum,1.-through);
    }`})
  const o=new T.Mesh(new T.PlaneGeometry(.72,.92).translate(0,.46,0),m);o.name='steam';o.frustumCulled=false;o.renderOrder=950;o.userData.excludeProbe=true;return o
}

// Dust. One only sees it where the lamp shines on it.
export function motes(time,lamp,at,n){
  const g=new T.InstancedBufferGeometry(),rnd=random(909);g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=n
  g.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:n*4},rnd),4))
  const m=new T.ShaderMaterial({name:'Dust',transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time,on:lamp,bulb:{value:new T.Vector3(...at)}},
    vertexShader:`attribute vec4 seed;uniform float time;uniform vec3 bulb;varying vec2 v;varying float day;
    void main(){
      vec3 q=seed.xyz,w=vec3(bulb.x-1.1+2.2*q.x,mod(q.y*1.9-time*(.004+.010*seed.w),1.9)+.04,bulb.z-1.0+2.1*q.z);
      w+=vec3(sin(time*.21+q.z*40.+w.y*2.),.35*sin(time*.17+q.x*50.),cos(time*.19+q.y*40.+w.y*1.7))*.07;
      vec3 d=w-bulb;float down=max(.01,-d.y),r=max(abs(d.x),abs(d.z))/down;
      vec3 e=normalize(cameraPosition-w);day=smoothstep(.86,.62,r)*min(1.6,.5/dot(d,d))*(.35+1.5*pow(max(0.,dot(-e,normalize(d))),4.))*smoothstep(0.,.1,w.y)*(.6+.4*sin(time*(.7+seed.w)+q.x*30.))*smoothstep(.35,1.,distance(cameraPosition,w));
      vec3 x=normalize(cross(vec3(0.,1.,0.),e)),y=cross(e,x);v=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(w+(x*v.x+y*v.y)*(.0010+.0014*seed.w*seed.w),1.);
    }`,
    fragmentShader:'uniform float on;varying vec2 v;varying float day;void main(){float a=max(0.,1.-dot(v,v));gl_FragColor=vec4(vec3(1.,.80,.52)*a*day*on*.75,1.);}'})
  const o=new T.Mesh(g,m);o.name='dust';o.frustumCulled=false;o.renderOrder=940;o.userData.excludeProbe=true;return o
}
