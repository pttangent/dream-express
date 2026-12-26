import {HOUR} from './src/surface.js'
import {HEAD} from './src/orbit.js'
import * as T from 'three'
import {bytes,kept} from './src/download.js'

// The four channels are density, directional transmittance, vertical
// transmittance and small-scale flow noise. See tools/weather.cpp.
const weather=kept(async()=>{
  const raw=new Uint8Array(await bytes('weather.bin'))
  if(raw.length!==160*64*160*4)throw new Error('雲層資料不完整')
  const map=new T.Data3DTexture(raw,160,64,160)
  map.wrapS=map.wrapR=map.wrapT=T.RepeatWrapping
  map.magFilter=map.minFilter=T.LinearFilter
  map.userData.permanent=true;map.needsUpdate=true
  return map
})
export async function sky(scene,p,mobile=false){
  const volume=await weather()
  const time={value:0},evening=p.id===2||p.id===5
  const dark=p.id===8
  const cold=p.id===10
  // open air: 00 stands on a platform, 03 on a balcony, and both look down on the tops
  const open=p.id===3||p.id===0||p.id===11
  // 11 is a train on its way above the same clouds as 00, later in the morning
  const high=p.id===0||p.id===11,late=p.id===11
  const uniforms={time,volume:{value:volume},sun:p.flight?.sun||{value:new T.Vector3(...p.sun).normalize()},...(p.flight||{}),
    high:{value:new T.Vector3(...(p.id===5?[.19,.395,.731]:evening?[.17,.39,.68]:cold?[.15,.37,.68]:[.046,.25,.64]))},
    glow:{value:new T.Vector3(...(p.id===5?[1.287,.88,.616]:evening?[1.85,.87,.46]:[.75,1.01,1.25]))},
    top:{value:new T.Vector3(...(p.cloudColor||(p.id===5?[1.351,1.156,1.026]:[1.98,1.81,1.73])))},
    rate:{value:dark?.014:p.id===0?.033:late?-.30:p.id===5?.225:p.id===7?.2:.141},sunlight:{value:dark?.073:cold?.66:p.id===7?.74:open?.95:.82}}
  const material=new T.ShaderMaterial({name:'Cumulus outside',side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`varying vec3 skyPos;
    void main(){vec4 pos=modelMatrix*vec4(position,1.);skyPos=pos.xyz;gl_Position=projectionMatrix*viewMatrix*pos;}`,
    fragmentShader:`
    varying vec3 skyPos;
    uniform highp sampler3D volume;
    uniform float time,rate,sunlight;
    uniform vec3 sun,high,glow,top;
    ${p.flight?`uniform float lift,scroll,veil,space,dusk,moonK,wisp,uHour;uniform sampler2D moonTex;uniform vec3 moonAt;
    ${HOUR}
    ${HEAD}
`:''}
    float seed(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
    void main(){
      vec3 dir=normalize(skyPos-cameraPosition);${p.flight?'float px=length(fwidth(dir))*.75;':''}
      float alignment=dot(dir,sun);
      float corona=pow(max(0.,alignment),18.);
      vec3 sky=mix(glow,high,smoothstep(-.12,.50,dir.y))+
        top*(.61*corona+pow(max(0.,alignment),120.)*2.8+smoothstep(.99965,.99996,alignment)*9.);
      vec3 origin=vec3(cameraPosition.x*.041,${p.id===4?.45:p.id===5?.828:p.id===7||open?1.46:1.024}+cameraPosition.y*.026,cameraPosition.z*.041-time*rate);
      vec3 ray=vec3(dir.x*sign(-sun.x),dir.y,dir.z);
      ${p.id===5?`
        // The train runs just above the sunlit cloud tops. The cloud
        // bank rises behind the sill. The exposed sky stays blue at its rim.
        ray.y=dir.y*.777-.132;
        origin.x+=7.314;
        origin.z+=8.754;
        ${p.flight?'origin.y+=lift;':''}
      `:high?`
        // High above all of it. There is nothing to cross until the eye comes down to the tops.
        // Half of the rays never do, which leaves a phone room for more samples on the others.
        ray.y=dir.y*.86-.006;
        origin.x+=5.2;origin.y+=${late?1.55:2.7};
        float enter=ray.y<-.0004?max(0.,(origin.y-1.62)/-ray.y):999.;
        float far=1.-exp(-enter*.021),toward=.5+.5*dot(normalize(dir.xz),normalize(sun.xz));toward*=toward;
        vec3 rim=${late?'mix(vec3(1.30,1.38,1.46),vec3(1.72,1.62,1.42),toward)':'mix(vec3(.78,.52,.68),vec3(1.50,.68,.27),toward)'};
      `:p.id===7||p.id===3?`
        // From an open balcony one looks down on the tops, and out over them.
        ray.y=dir.y*.74-.085;
        origin.x+=5.2;
      `:''}
      float off=seed(gl_FragCoord.xy),trans=1.;vec3 radiance=vec3(0.);
      const int N=${open?(mobile?high?60:30:72):mobile?18:32};
      for(int j=0;j<N;j++){${p.flight?'if(space>=1.)break;':''}
        float a=(float(j)+off)/float(N);
        float d=${high?'enter+a*(2.2+10.*a)':'1.24+a*(3.4+8.8*a)'};
        vec3 point=origin+ray*d;
        if(${high?'enter>190.':'point.y>1.68'}||point.y< -1.77)break;
        vec3 coords=point/vec3(12.,4.,12.)+vec3(0.,.5,0.);
        vec4 sampleV=texture(volume,coords);
        float extinction=sampleV.r;
        if(extinction>.018){
          float grit=texture(volume,coords*3.34+vec3(0.,0.,time*.0012)).a;
          extinction=clamp(extinction+.33*(grit-.52),0.,1.);
          float opacity=1.-exp(-extinction*(3.4+17.6*a)*5./float(N));
          vec3 base=mix(vec3(.15,.205,.341),glow*.59,sampleV.b);
          vec3 source=base+top*(.95+corona*.85)*sampleV.g;
          source=mix(source,glow,min(.68,d*.044));
          ${p.id===7||p.id===3?`// open air: tops in full light, blue in the folds, distance keeps its colour
          float lit=smoothstep(.05,.85,sampleV.g);
          source=mix(vec3(.13,.24,.56),vec3(.40,.54,.88),sampleV.b)+vec3(1.12,.93,.74)*lit*(.9+1.3*corona);
          source=mix(source,vec3(.60,.76,1.08),min(.6,max(0.,d-3.5)*.055));`:late?`// morning: white, with a little blue where it folds
          float lit=smoothstep(.10,.80,sampleV.g);
          source=mix(vec3(.42,.60,.92),vec3(.86,1.02,1.26),sampleV.b)+vec3(1.02,.90,.70)*lit*(.8+.8*corona);
          source=mix(source,rim,far);`:p.id===0?`// first light: gold on the near side of every top, blue in the folds
          float lit=smoothstep(.22,.96,sampleV.g);
          source=mix(vec3(.055,.115,.33),vec3(.20,.31,.60),sampleV.b)+vec3(1.22,.66,.40)*lit*(.42+1.3*corona);
          source=mix(source,rim,far);`:''}
          radiance+=trans*opacity*source;trans*=1.-opacity;
          if(trans<.013)break;
        }
      }
      ${p.id===7?`sky=mix(vec3(1.05,1.02,1.08),mix(vec3(.34,.62,1.22),vec3(.07,.23,.74),smoothstep(.1,.75,dir.y)),smoothstep(-.06,.16,dir.y))+vec3(1.5,1.2,.9)*(.42*corona+pow(max(0.,alignment),120.)*2.2+smoothstep(.9993,.9997,alignment)*9.);`:''}
      ${p.id===3?`sky=mix(vec3(1.12,1.10,1.07),mix(vec3(.66,.86,1.12),vec3(.27,.50,.86),smoothstep(.12,.8,dir.y)),smoothstep(-.05,.2,dir.y))+vec3(1.5,1.3,1.05)*(.34*corona+pow(max(0.,alignment),120.)*2.+smoothstep(.9993,.9997,alignment)*9.);`:late?`
        sky=mix(rim,mix(vec3(.56,.86,1.14),vec3(.80,1.0,1.18),toward),smoothstep(-.005,.055,dir.y));
        sky=mix(sky,vec3(.16,.42,.86),smoothstep(.05,.62,dir.y));
        if(ray.y<0.)sky=mix(vec3(.50,.66,.94),rim,far);
        sky+=vec3(1.6,1.3,.9)*(.16*pow(max(0.,alignment),12.)+.9*pow(max(0.,alignment),150.))+vec3(15.,13.,10.)*smoothstep(.99982,.99991,alignment);`:p.id===0?`
        sky=mix(rim,mix(vec3(.27,.50,.92),vec3(.42,.60,.95),toward),smoothstep(.0,.21,dir.y));
        sky=mix(sky,vec3(.040,.175,.60),smoothstep(.07,.60,dir.y));
        // High up, ice drawn out by the wind: rose where the sun is far off, gold where it is near
        if(dir.y>.01){
          vec2 c=dir.xz/(dir.y+.16),drift=vec2(time*.0006,0.);c=mat2(.34,.94,-.94,.34)*c;
          float field=texture(volume,vec3(c.x*.017+.6+drift.x,.60,c.y*.030+.4)).r,wisps=field*.70+texture(volume,vec3(c.x*.060+drift.x,.53,c.y*.19+.2)).r*.42+(texture(volume,vec3(c.x*.19-.31,.47,c.y*.62+drift.x)).a-.5)*.50;
          float ice=smoothstep(.52,1.16,wisps)*smoothstep(.015,.12,dir.y)*(1.-.75*smoothstep(.30,.80,dir.y))*(1.-.62*smoothstep(.25,.95,toward));
          sky=mix(sky,mix(vec3(.92,.66,.86),vec3(1.42,.86,.60),toward)*(.86+.5*corona),ice*.74);
        }
        if(ray.y<0.)sky=mix(vec3(.16,.24,.46),rim,far);
        sky+=vec3(1.9,.92,.36)*(.13*pow(max(0.,alignment),14.)+.75*pow(max(0.,alignment),150.))+vec3(15.,10.,5.6)*smoothstep(.99982,.99991,alignment);`:''}
      vec3 outdoor=(radiance+sky*trans)*sunlight;
      ${p.id===5?`
        float cloudWarm=pow(max(alignment,0.),7.5);
        outdoor=mix(outdoor,vec3(.57,.44,.38),.053);
        outdoor*=mix(vec3(.69,.654,.634),vec3(.97,.832,.781),cloudWarm);
        outdoor+=vec3(.44,.176,.03)*cloudWarm;
        outdoor+=vec3(6.3,2.71,.655)*pow(max(alignment,0.),118.);
        ${p.flight?`
        // every window has an hour of its own
        if(uHour>0.){float wz=cameraPosition.z+dir.z/max(abs(dir.x),.03)*(2.68-cameraPosition.x*sign(dir.x)),k=clamp((3.9-wz)/17.9,0.,1.);float y=dot(outdoor,vec3(.3,.59,.11));vec3 early=mix(vec3(.62,.86,1.22),vec3(.30,.58,1.10),smoothstep(-.05,.5,dir.y));
          outdoor=mix(outdoor,mix(outdoor*hourTint(wz),y*vec3(.74,.96,1.22)*.40+early*.52,.80*(1.-smoothstep(.10,.55,k))),uHour);}
        outdoor=mix(outdoor,outdoor*vec3(.86,.60,.50)+vec3(.05,.015,.03),dusk);
        // straight up through all of it
        if(veil>.002){
          float tr=1.;vec3 lightSum=vec3(0.);
          for(int j=0;j<16;j++){
            float d=.25+(float(j)+off)*.34;
            vec4 s4=texture(volume,vec3(cameraPosition.x*.041+dir.x*d,dir.y*d,cameraPosition.z*.041+dir.z*d)/vec3(9.,4.2,9.)+vec3(.31,scroll*1.15,.73));
            float e=1.-exp(-(.05+2.6*smoothstep(.10,.62,s4.r))*veil*.60);
            lightSum+=tr*e*mix(vec3(.13,.19,.36),vec3(1.30,1.10,.92),smoothstep(.12,.85,s4.g));tr*=1.-e;
          }
          outdoor=mix(outdoor,vec3(.20,.36,.72),veil*.75)*tr+lightSum*.86;
        }
        if(wisp>.002){vec3 q=dir*vec3(1.,1.,1.)*3.1+vec3(time*.012,0.,time*.007);float k=texture(volume,vec3(q.x,.52+.20*sin(q.y*2.),q.z)).r*.62+texture(volume,q.zxy*2.3+.37).a*.30+texture(volume,q.xzy*5.1).a*.16;
          outdoor=mix(outdoor,mix(vec3(.24,.38,.66),vec3(1.12,.98,.86),smoothstep(.22,.66,k)),wisp*.92*(1.-space));}
        // blue, a deeper blue, and none
        vec3 deep=mix(vec3(.16,.34,.78),vec3(.018,.055,.235),smoothstep(-.06,.42,dir.y));
        outdoor=mix(outdoor,deep,smoothstep(.0,.42,space)*(1.-veil*.8));
        float up=smoothstep(.30,1.,space);if(up>0.)outdoor=mix(outdoor,beyond(dir,px),up);
        if(moonK>.002){
          float th=acos(clamp(dot(dir,moonAt),-1.,1.));const float R=.030;
          if(th<R*1.1){vec3 e1=normalize(cross(vec3(0.,1.,0.),moonAt)),e2=cross(moonAt,e1);vec2 q=vec2(-dot(dir,e1),dot(dir,e2))/(sin(R)*1.089);vec4 m4=texture2D(moonTex,.5+.5*q);
            outdoor=mix(outdoor,m4.rgb*mix(vec3(1.02,.99,.93),vec3(.95,.97,1.),space)*1.05,m4.a*moonK);}
        }`:''}
      `:''}
      gl_FragColor=vec4(outdoor,1.);
    }`})
  const dome=new T.Mesh(new T.SphereGeometry(96,48,32),material)
  dome.name='Cloud sea';dome.renderOrder=900;scene.add(dome)
  return {time,volume}
}
