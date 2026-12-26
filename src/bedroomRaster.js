import * as T from 'three'

// CRT faceplate, viewed through glass. Horizontal beam position follows
// the deflection on the *tube*, so turning your head changes its projection.
// The beam and the phosphor mask do not run in fullscreen coordinates.
export function tubeMaterial(tex,rate,kind){
  const pc=kind==='Desktop',old=kind==='Portable'
  const m=new T.MeshPhysicalMaterial({
    name:'CRT · tinted faceplate / '+kind,
    color:old?0x262929:0x101619,roughness:old?.105:.092,metalness:0,
    emissiveMap:tex,emissive:0xffffff,ior:1.539,clearcoat:.33,clearcoatRoughness:.12,
    specularIntensity:1,envMapIntensity:1.9
  })
  m.onBeforeCompile=shader=>{
    shader.uniforms.rasterTime=rate
    shader.fragmentShader=`
      uniform float rasterTime;
      // Approximate a triad of elongated phosphor deposits and a Gaussian
      // line profile. Low-pass harmonics separately before the first alias.
      float lineMask(float cy,float footprint,float lum){
        float amp=1.-smoothstep(.32,.66,footprint);
        float a=cos(cy*6.2831853);
        float b=2.*a*a-1.;
        return 1.-amp*mix(.764,.455,clamp(lum,0.,1.))*a+
               (1.-smoothstep(.12,.32,footprint))*.092*b;
      }
      vec3 triads(vec2 px,vec2 footprint){
        float pass=1.-smoothstep(.175,.41,max(footprint.x,footprint.y*.51));
        float x=px.x*6.2831853+.65*sin(px.y*3.1415926);
        return 1.+pass*(.18*cos(x+vec3(0.,-2.0944,2.0944))-.04*cos(12.56637*px.y));
      }
      float rectangle(vec2 v,vec2 b,float r){
        vec2 q=abs(v)-b+vec2(r);
        return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
      }
    `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      vec2 tube=vEmissiveMapUv-.5;
      vec2 bend=tube*(1.+${pc?'0.047':'0.119'}*tube.yx*tube.yx+.029*tube*tube);
      float corner=rectangle(bend,vec2(.494,.495),.093);
      float border=1.-smoothstep(-.013,.001,corner);
      float spot=dot(tube,tube);
      vec2 v=clamp(bend*.981+.5,vec2(.0025),vec2(.9975));
      vec2 size=vec2(288.,216.);
      vec2 px=v*size;
      vec2 filterW=vec2(length(vec2(dFdx(px.x),dFdy(px.x))),length(vec2(dFdx(px.y),dFdy(px.y))));
      // Slight chroma misconvergence near the rim, not an RGB offset on the
      // room. The nominal source and neighbours are all sampled in linear light.
      vec2 spread=(.16+spot*.83)*vec2(1.,.055)/size;
      vec3 mid=texture2D(emissiveMap,v).rgb;
      vec3 l=texture2D(emissiveMap,v-spread).rgb;
      vec3 r=texture2D(emissiveMap,v+spread).rgb;
      vec3 sig=mix(mid,vec3(l.r,mid.g,r.b),${pc?'.38':'.83'});
      vec3 blur=textureLod(emissiveMap,v,2.14).rgb;
      float lum=dot(sig,vec3(.213,.715,.072));
      float flyback=exp(-pow(abs(fract(1.-v.y-rasterTime*.158)-.5)*15.,2.));
      float scan=lineMask(px.y,filterW.y,lum);
      // As the beam becomes smaller than a display pixel, a very soft
      // composite-video field texture takes over instead of a crawling grid.
      float group=smoothstep(.4,.68,filterW.y)*(1.-smoothstep(1.18,2.26,filterW.y));
      scan*=1.-group*.174*cos(px.y*1.570796);
      sig*=triads(px*vec2(1.225,1.),filterW*vec2(1.225,1.))*scan;
      vec3 phosphor=sig*.945+blur*.098+max(blur-.45,vec3(0.))*.093;
      float vign=clamp(1.061-.86*spot,.45,1.);
      totalEmissiveRadiance*=phosphor*border*vign*(.979+.046*flyback);
    `).replace('#include <opaque_fragment>',`
      // Secondary internal reflection from the room, subdued at normal
      // incidence. The actual view-dependent room reflection comes from PMREM.
      float edgeFall=1.-smoothstep(-.018,.011,corner);
      float fres=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
      outgoingLight+=vec3(.011,.016,.021)*(.55+spot+fres);
      outgoingLight*=.57+.43*edgeFall;
      #include <opaque_fragment>
    `)
  }
  m.customProgramCacheKey=()=>'beam-05-'+kind
  return m
}
