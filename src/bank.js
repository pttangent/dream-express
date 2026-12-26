// The clouds the train goes into. Integrated only as far as whatever solid is in the way, so a
// coach, a rail or a fence post stands in them and not in front of them. They lie just under the
// platform and climb over the cars behind it; far ahead they only come up to the rails.
export const bankSource=mobile=>`
  vec3 solid=viewPos(v),dir=mat3(eyeToWorld)*normalize(solid);
  float limit=min(150.,length(solid)),trans=1.;vec3 accum=vec3(0.);
  const float E=15.,W=-40.;
  float t=min(eye.x>E?0.:dir.x>1.e-4?(E-eye.x)/dir.x:1.e4,eye.x<W?0.:dir.x<-1.e-4?(W-eye.x)/dir.x:1.e4);
  float corona=pow(max(0.,dot(dir,source)),18.),stride=.16;
  float toward=.5+.5*dot(normalize(dir.xz+1.e-5),normalize(source.xz));toward*=toward;
  vec3 rim=mix(vec3(.78,.54,.70),vec3(1.46,.74,.36),toward);
  float jitter=ign(gl_FragCoord.xy);
  t+=jitter*stride*2.;
  for(int j=0;j<${mobile?40:64};j++){
    if(t>limit||trans<.01)break;
    vec3 q=eye+dir*t;
    // behind the platform they climb over the cars; far ahead they only come up to the rails
    float out_=max(0.,q.x-E),climb=smoothstep(0.,17.,out_),ahead=smoothstep(0.,34.,W-q.x);
    // highest where the rails go in, and low enough at the sides to leave the horizon open
    float lump=texture(weather,vec3(q.x*.0091+.13,.52,q.z*.0091+dt*.0004+.4)).r;
    float aside=abs(q.z+3.5)*.034,thin=smoothstep(0.,.2,max(climb,ahead));
    float top=mix(-4.5,4.9+6.*lump*max(.2,1.-1.1*aside)-13.*aside*aside-1.4*aside,smoothstep(0.,1.,climb)),h;top=mix(top,.7+2.4*lump-.019*(q.z+3.5)*(q.z+3.5),ahead);h=q.y-top;
    if(h<2.4){
      vec3 uvw=vec3(q.x*.040+dt*.0011,.42+q.y*.052,q.z*.040-dt*.0016)+vec3(.31,0.,.62);
      vec4 medium=texture(weather,uvw);
      float grit=texture(weather,uvw*3.3+vec3(0.,.0021*dt,.0012*dt)).a;
      float body=1.-smoothstep(-2.2,2.3,h),d=clamp(medium.r*1.15+(grit-.55)*.55-1.25*(1.-body)+.42*smoothstep(8.,17.,out_)*smoothstep(1.5,-1.5,h)-.6*smoothstep(.8,2.2,h),0.,1.);
      if(d>.004){
        float opacity=1.-exp(-d*stride*(1.1+1.5*climb)*thin*(1.-smoothstep(95.,140.,t)));
        float lit=smoothstep(.16,.92,medium.g)*(.55+.45*smoothstep(-3.5,1.2,h));
        // the thin top edge lets the light through instead of holding a shadow
        lit=mix(lit,.80,smoothstep(-.6,1.5,h));
        vec3 light=mix(vec3(.13,.17,.33),vec3(.40,.41,.55),medium.b)+vec3(1.22,.70,.42)*lit*(.62+1.2*corona);
        light=mix(light,rim,.10+.46*smoothstep(8.,60.,t));
        accum+=trans*opacity*light*.95;trans*=1.-opacity;
      }
    }
    t+=stride;stride*=${mobile?'1.066':'1.041'};
  }
  gl_FragColor=vec4(accum,1.-trans);
`
