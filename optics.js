import {bankSource} from './src/bank.js'
import * as T from 'three'

// The sun's depth texture is used for both solid shadows and in-air scattering.
// A half resolution pass stores integrated visibility and linear eye depth.
export function optics(renderer,mobile,samples=0){
  const frame=new T.WebGLRenderTarget(1,1,{
    samples,resolveDepthBuffer:true,type:T.HalfFloatType,minFilter:T.LinearFilter,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  })
  const half=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
  const shaft=half(),vapour=half(),meters=[half(),half()]
  const pyramid=half()
  pyramid.texture.generateMipmaps=true
  pyramid.texture.minFilter=T.LinearMipmapLinearFilter
  let k=0
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Scene()
  const u={
    frame:{value:frame.texture},filteredFrame:{value:pyramid.texture},depthTex:{value:frame.depthTexture},lit:{value:shaft.texture},
    history:{value:null},weather:{value:null},cloudTex:{value:null},cloudFar:{value:null},cloudTexel:{value:new T.Vector2(1,1)},inCloud:{value:0},home:{value:0},near:{value:0},flare:{value:new T.Vector3()},lids:{value:1},daze:{value:0},white:{value:0},shadowDepth:{value:null},shadowVP:{value:null},
    invProj:{value:null},eyeToWorld:{value:null},eye:{value:null},
    source:{value:new T.Vector3()},solar:{value:new T.Vector3()},haze:{value:new T.Vector3()},grade:{value:new T.Vector3(1,1,1)},
    texel:{value:new T.Vector2()},mist:{value:0},density:{value:0},delta:{value:0},rush:{value:0},grain:{value:0},
    vignette:{value:.57},bloom:{value:1},ev:{value:1},dt:{value:0},fixedEV:{value:0}
  }
  const shared=`
    varying vec2 v;uniform sampler2D frame,filteredFrame,depthTex,lit,history;
    uniform highp sampler3D weather;uniform sampler2D cloudTex,cloudFar;uniform vec2 cloudTexel;uniform float inCloud,home,near,lids,daze,white;uniform vec3 flare;uniform highp sampler2DShadow shadowDepth;uniform mat4 shadowVP,invProj,eyeToWorld;
    uniform vec3 eye,source,solar,haze,grade;uniform vec2 texel;
    uniform float vignette,bloom,mist,density,delta,rush,grain,ev,dt,fixedEV;
    float sound1(float x){return x>=0.?min(x,512.):0.;}
    vec3 clean(vec3 c){return vec3(sound1(c.r),sound1(c.g),sound1(c.b));}
    vec3 blurred(vec2 uv,float lod){
      vec3 low=textureLod(filteredFrame,uv,max(0.,lod-1.)).rgb;
      if(lod>=1.)return low;
      return mix(clean(textureLod(frame,uv,0.).rgb),low,lod);
    }
    float ign(vec2 pixel){return fract(52.982*fract(dot(pixel,vec2(.06711056,.00583715))));}
    vec3 viewPos(vec2 uv){
      vec4 q=invProj*vec4(uv*2.-1.,texture2D(depthTex,uv).x*2.-1.,1.);
      return q.xyz/q.w;
    }
  `
  // Contact occlusion at furniture scale. Work in camera metres, use the
  // smoother neighbour on each axis and reject rays which hit a body far
  // in front of the receiver. Stored in the unused B slot of the shaft pass.
  const contact=`
    float proximity(vec3 p,float jitter,vec2 centre){
      vec2 xPixel=vec2(texel.x,0.),yPixel=vec2(0.,texel.y);
      vec3 a=viewPos(centre+xPixel)-p,b=p-viewPos(centre-xPixel);
      vec3 c=viewPos(centre+yPixel)-p,d=p-viewPos(centre-yPixel);
      vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d;
      vec3 n=normalize(cross(dx,dy)+vec3(0.,0.,1.e-12));
      float pixel=max(.00012,-2.*p.z*invProj[1][1]*texel.y);
      float rad=min(.165,65.*pixel),weight=0.,dark=0.;
      float phase=6.283185*jitter;
      vec2 off=vec2(cos(phase),sin(phase));
      const int samples=${mobile?8:14};
      for(int i=0;i<samples;i++){
        float u=(float(i)+.55)/float(samples);
        float dst=.94+rad/pixel*u*u;
        vec2 uv=centre+round(off*dst)*texel;
        vec3 q=viewPos(uv)-p;
        float dist2=max(dot(q,q),1.e-8);
        float lune=max(0.,dot(q,n)-.0018-pixel*.29)*inversesqrt(dist2);
        float age=1.-smoothstep(.026,rad+.045,sqrt(dist2));
        float screen=step(0.,min(uv.x,uv.y))*step(max(uv.x,uv.y),1.);
        dark+=lune*age*screen;
        weight+=1.;
        off=mat2(-.73737,.67549,-.67549,-.73737)*off;
      }
      return min(.64,2.58*dark/weight)*(1.-smoothstep(7.,16.,-p.z));
    }
  `
  function pass(name,code){
    return new T.ShaderMaterial({uniforms:u,name,depthWrite:false,depthTest:false,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:shared+(name==='Aerial perspective'?contact:'')+'\nvoid main(){\n'+code+'\n}'})
  }
  const bank=pass('Cloud bank',bankSource(mobile))
  const scatter=pass('Aerial perspective',`
    vec3 p=viewPos(v);
    float farD=length(p),d=min(30.,farD);
    vec3 direction=mat3(eyeToWorld)*normalize(p);
    // End the local dust volume at the open sash. Exterior atmosphere
    // has its own extinction, including the moving cloud bank.
    if(home>.5&&direction.x>.01)d=min(d,max(0.,(2.782-eye.x)/direction.x));
    vec3 start=(shadowVP*vec4(eye,1.)).xyz;
    vec3 deltaP=(shadowVP*vec4(direction*d,0.)).xyz;
    const int N=${mobile?20:44};
    float j=ign(gl_FragCoord.xy),sum=0.;
    // no dust in the air, nothing to add up
    if(density>0.)for(int i=0;i<N;i++){
      float s=(float(i)+j)/float(N);
      vec3 pos=start+s*deltaP;
      if(min(pos.x,pos.y)>0.&&max(pos.x,pos.y)<1.){
        float visibility=texture(shadowDepth,pos);
        sum+=visibility*exp(-mist*d*s);
      }
    }
    float cosA=dot(direction,source);
    float phase=.066+.043/pow(max(.1,1.3025-1.1*cosA),1.5);
    // Align a half-resolution sample with an actual full-resolution
    // depth texel. An exact half-pixel tie is unstable on a grazing plane.
    vec2 centre=(floor(v/texel+.001)+.5)*texel;
    float occlusion=near>.5&&farD<17.?proximity(viewPos(centre),j,centre):0.;
    gl_FragColor=vec4(sum*d*phase/float(N),min(farD,100.),occlusion,1.);
  `)
  // A single half-float overflow can light up an entire mip. Bound each
  // highlight before filtering, keeping the original frame for sharp detail.
  const reduce=pass('Highlight downsample',`
    ivec2 at=ivec2(gl_FragCoord.xy)*2,last=textureSize(frame,0)-1;
    vec4 sum=vec4(0.);
    for(int i=0;i<4;i++){
      vec3 c=texelFetch(frame,min(at+ivec2(i%2,i/2),last),0).rgb;
      if(!any(isnan(c)))sum+=vec4(clean(c),1.);
    }
    gl_FragColor=sum*.25;
  `)
  const measure=pass('Pupil response',`
    vec3 avg=clean(textureLod(filteredFrame,vec2(.5),15.).rgb);
    float l=dot(avg,vec3(.2126,.7152,.0722));
    float target=fixedEV>0.?fixedEV:ev*clamp(pow(.25/(.072+l),.38),.64,1.76);
    float previous=sound1(texture2D(history,v).r);
    float current=previous<.001||fixedEV>0.?target:mix(previous,target,1.-exp(-delta*(target>previous?.82:3.8)));
    gl_FragColor=vec4(current);
  `)
  const display=pass('Optical composite',`
    vec3 p=viewPos(v);
    float d=length(p);
    float t=0.,weights=0.,ao=0.,aoWeight=0.;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 dv=vec2(i,j);
      vec3 b=texture2D(lit,v+dv*texel*2.).rgb;
      float w=exp(-dot(dv,dv)*.67-abs(b.g-min(d,100.))*3./max(.6,d*.13));
      t+=b.r*w;weights+=w;
      if(near>.5){
        float joint=w*exp(-abs(b.g-min(d,100.))*57./max(.56,d*.7));
        ao+=joint*b.b;aoWeight+=joint;
      }
    }
    float beam=weights>.001?t/weights:texture2D(lit,v).r;
    vec3 raw=texelFetch(frame,ivec2(gl_FragCoord.xy),0).rgb;
    vec3 c=clean(raw);
    // Some drivers turn overflow into NaN. Reconstruct only those pixels
    // from valid neighbours, using alpha as the fraction that survived.
    if(any(isnan(raw))){
      vec4 around=textureLod(filteredFrame,v,3.);
      c=around.rgb/max(around.a,.001);
    }
    if(near>.5&&aoWeight>.0001){
      // Retain the colour of the bounce in small recesses. A luminous
      // phosphor, bright brass highlight or sun stripe stays bright.
      float value=dot(c,vec3(.213,.715,.072));
      c*=1.-vec3(.979,1.,1.028)*(ao/aoWeight)*(1.-.8*smoothstep(.29,1.24,value));
    }
    if(inCloud>1.5){vec4 fogBank=texture2D(cloudTex,v);c=c*(1.-fogBank.a)+fogBank.rgb;}
    else if(inCloud>.5){
      // Clouds are drawn at half size. Take from the four around this pixel only those
      // that looked as far as it does, so stone keeps its edge against the white.
      vec2 g=v/cloudTexel-.5,b=floor(g),f=g-b;vec4 bank=vec4(0.);float sum=0.;
      for(int j=0;j<2;j++)for(int i=0;i<2;i++){
        vec2 q=(b+vec2(i,j)+.5)*cloudTexel;float far=texture2D(cloudFar,q).g;
        float w=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)*exp(-min(30.,abs(far-min(d,1000.))*18./max(.4,d)))+1e-5;
        bank+=texture2D(cloudTex,q)*w;sum+=w;
      }
      bank/=sum;c=c*(1.-bank.a)+bank.rgb;}
    if(daze>.002){
      // Only just awake: nothing is sharp, and the two eyes do not agree yet.
      vec3 sum=vec3(0.);float turn=6.283*ign(gl_FragCoord.xy),wide=.030*daze;
      for(int j=0;j<14;j++){
        float r=sqrt((float(j)+.5)/14.)*wide,a=turn+2.39996*float(j);
        vec2 at=clamp(v+vec2(cos(a)*texel.x/texel.y,sin(a))*r+vec2((j&1)==0?.017:-.017,0.)*daze*daze,vec2(.002),vec2(.998));
        vec3 one=blurred(at,4.3*sqrt(daze));
        if(inCloud>.5){vec4 fogBank=texture2D(cloudTex,at);one=one*(1.-fogBank.a)+fogBank.rgb;}
        sum+=one;
      }
      c=mix(c,sum/14.,smoothstep(.002,.09,daze));
    }
    if(rush>.001){
      for(int j=1;j<14;j++)c+=blurred(mix(v,vec2(.5),rush*float(j)*.023),rush*2.);
      c/=14.;
    }
    vec3 glow=max(clean(textureLod(filteredFrame,v,2.40).rgb)-.51,vec3(0.))*.092+
              max(clean(textureLod(filteredFrame,v,4.80).rgb)-.31,vec3(0.))*.13+
              max(clean(textureLod(filteredFrame,v,6.10).rgb)-.23,vec3(0.))*.061;
    float sky=step(60.,d);
    float tau=exp(-min(d,26.)*mist);
    c=mix(haze,c,mix(tau,.95,sky))+solar*beam*density+glow*bloom*(1.+1.4*daze);
    if(flare.z>.001){
      // Light that has gone astray in the glass: a few rings on the line through the middle, and a
      // breath of it over that whole side of the picture. Only while the sun itself can be seen.
      float seen=0.;for(int j=0;j<9;j++){vec2 at=flare.xy+vec2(float(j%3)-1.,float(j/3)-1.)*vec2(texel.x/texel.y,1.)*.006;if(at.x>0.&&at.x<1.&&at.y>0.&&at.y<1.)seen+=step(60.,-viewPos(at).z);else seen+=.55;}
      seen*=flare.z/9.;vec2 ratio=vec2(texel.y/texel.x,1.),sunAt=(flare.xy-.5)*ratio,here=(v-.5)*ratio;
      float r=length(here-sunAt);
      c+=seen*vec3(1.,.62,.36)*(.20*exp(-r*3.)+.035*exp(-r*.95));
      for(int j=0;j<4;j++){
        float k=j==0?-.32:j==1?-.62:j==2?.38:-1.05,size=j==0?.050:j==1?.115:j==2?.034:.205,q=length(here-sunAt*k)/size;
        vec3 hue=j==0?vec3(1.,.72,.42):j==1?vec3(.52,.78,.62):j==2?vec3(1.,.55,.40):vec3(.58,.55,.95);
        c+=seen*hue*(j==1||j==3?.022:.040)*(smoothstep(1.,.90,q)*(.45+.55*q*q));
      }
    }
    if(home>.5){
      vec3 ray=mat3(eyeToWorld)*normalize(p);
      float align=max(0.,dot(ray,source));
      vec3 sunHalo=max(clean(textureLod(filteredFrame,v,3.61).rgb)-.45,vec3(0.))*.116+
        max(clean(textureLod(filteredFrame,v,5.75).rgb)-.2,vec3(0.))*.156;
      // before the sun is up only the red of the air's edge is bright enough: that must not spread as a red patch
      sunHalo.r=min(sunHalo.r,1.7*sunHalo.g+.002);
      c+=sunHalo*vec3(1.48,.81,.42)*(.45+1.41*pow(align,29.));
    }
    c*=grade*texture2D(history,vec2(.5)).r;
    vec2 pos=(v-.5)*vec2(1.12,.9);
    c*=1.-dot(pos,pos)*vignette;
    if(lids<.999){
      // Lids: the upper one does most of the work
      float x=2.*v.x-1.,soft=.035+.11*lids+.05*daze,up=mix(.40,1.62,lids)-.22*x*x*(1.-lids),low=mix(.40,-.62,lids)+.13*x*x*(1.-lids);
      c=mix(vec3(.0035,.0012,.0008),c*(1.+.5*daze),smoothstep(up+soft,up-soft,v.y)*smoothstep(low-soft,low+soft,v.y)*smoothstep(0.,.06,lids));
    }
    // out of a passage one comes into the light, and for a moment there is nothing else
    if(white>.001)c=mix(c*(1.+3.*white),vec3(7.,7.1,7.2),white*white);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=grain*(fract(52.982*fract(dot(fract(vec2(.10331,.10873)*gl_FragCoord.xy+floor(dt*13.)*.0171),fract(gl_FragCoord.yx*.1331))))-.5);
  `)
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),display)
  quad.add(plane)
  const aside=new T.Vector3()
  function drawPass(m,target){
    plane.material=m
    renderer.setRenderTarget(target)
    renderer.render(quad,ortho)
  }
  return function draw(world,cam,dt,blur,t,lock=0,eyes=null){
    const {p,sun,scene}=world
    const w=renderer.domElement.width,h=renderer.domElement.height
    frame.setSize(w,h);shaft.setSize(Math.ceil(w/2),Math.ceil(h/2))
    const above=world.above;if(above)above.direct.value=0
    world.before?.(renderer)
    renderer.setRenderTarget(frame);renderer.render(scene,cam)
    if(above)above.direct.value=1
    u.depthTex.value=frame.depthTexture
    u.shadowDepth.value=sun.shadow.map.depthTexture;u.shadowVP.value=sun.shadow.matrix
    u.invProj.value=cam.projectionMatrixInverse;u.eyeToWorld.value=cam.matrixWorld;u.eye.value=cam.position
    u.source.value.fromArray(p.sun).normalize();u.solar.value.fromArray(p.sunRGB)
    u.haze.value.fromArray(p.air);u.mist.value=p.fog;u.density.value=p.scatter
    u.texel.value.set(1/w,1/h)
    u.vignette.value=p.vignette??(world.person?.pads?.16:p.id===4?.42:.57)
    u.bloom.value=p.bloom??1;u.ev.value=p.exposure;u.fixedEV.value=lock;u.delta.value=dt;u.dt.value=t;u.rush.value=blur;u.grain.value=p.grain
    u.grade.value.lerp(new T.Vector3(...p.tint),1-Math.exp(-2.3*dt))
    u.weather.value=world.volume
    u.inCloud.value=above?1:p.id===0?2:0;u.home.value=Number(p.id===5);u.near.value=Number(p.id===5||p.id===0||p.id===11)
    u.flare.value.z=0
    if(p.id===0){const q=aside.copy(u.source.value).multiplyScalar(80).add(cam.position).project(cam);if(q.z<1&&Math.abs(q.x)<1.35&&Math.abs(q.y)<1.35)u.flare.value.set(q.x*.5+.5,q.y*.5+.5,T.MathUtils.smoothstep(1.35-Math.max(Math.abs(q.x),Math.abs(q.y)),0,.35))}
    u.lids.value=eyes?eyes.lids:1;u.daze.value=eyes?eyes.daze:0;u.white.value=eyes?.white||0
    if(p.id===0){const gain=mobile?.53:.72;vapour.setSize(Math.ceil(w*gain),Math.ceil(h*gain));drawPass(bank,vapour);u.cloudTex.value=vapour.texture}
    if(above){
      const [colour,far]=above.view.render(cam,frame.depthTexture,w,h,sun,Math.min(.05,Math.max(0,t-(u.dt.was??t))))
      u.dt.was=t
      u.cloudTex.value=colour;u.cloudFar.value=far;u.cloudTexel.value.set(1/colour.image.width,1/colour.image.height)
    }
    renderer.toneMapping=p.tone==='neutral'?T.NeutralToneMapping:T.ACESFilmicToneMapping
    pyramid.setSize(shaft.width,shaft.height)
    drawPass(reduce,pyramid)
    drawPass(scatter,shaft)
    u.history.value=meters[k].texture;k=1-k;drawPass(measure,meters[k])
    u.history.value=meters[k].texture;drawPass(display,null)
  }
}
