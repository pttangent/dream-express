import {heirlooms} from './bedroomLamps.js'
import * as T from 'three'
import {objects,canvasMap} from './objects.js'
import {lamps,glowPos} from './bedroomPlan.js'
import {random} from './plan.js'
const brass=0xab7942,bronze=0x745030,ivory=0xe7cda7

function turned(batch,x,y,z,points,color=brass,finish='steel',scale=1){
  const shape=points.map(([r,h])=>new T.Vector2(r*scale,h*scale))
  batch.solid(new T.LatheGeometry(shape,36),color,[x,y,z],[0,0,0],finish)
}
// Pleated card with a stitched bias strip. The varying lower edge is the
// actual hem, so the pleats also change the lampshade silhouette from below.
function tableLamp(b,x,y,z,s=1){
  turned(b,x,y,z,[[.003,0],[.125,0],[.132,.007],[.132,.023],[.12,.028],[.114,.046],[.067,.058],[.044,.09],[.04,.118],[.056,.136],[.059,.167],[.039,.198],[.033,.219],[.048,.238],[.033,.265],[.026,.382],[.045,.386],[.047,.393],[.034,.411],[.023,.431],[.021,.525],[.01,.531]],brass,'steel',s)
  for(const [ry,rad] of [[.017,.132],[.042,.111],[.154,.061],[.246,.047],[.397,.046],[.444,.027]])b.cyl(0xe9b564,x,y+ry*s,z,rad*s,rad*s,.008*s,'steel')
  const N=76,positions=[],uv=[],indices=[]
  const profile=[[.234,.484],[.231,.501],[.134,.735],[.131,.75]]
  for(let j=0;j<profile.length;j++)for(let i=0;i<=N;i++){
    const [r,h]=profile[j],theta=i*2*Math.PI/N,k=i%2*.014
    positions.push((r+k)*Math.cos(theta)*s,(h+((i%2&&j<=1)?.013:0))*s,(r+k)*Math.sin(theta)*s)
    uv.push(i/N,j/3)
    const a=j*(N+1)+i
    if(i<N&&j<3)indices.push(a,a+N+1,a+1,a+N+1,a+N+2,a+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  const shade=g.toNonIndexed()
  shade.computeVertexNormals();g.dispose()
  const material=new T.MeshBasicMaterial({side:T.DoubleSide,color:0xffffff})
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 folds;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nfolds=uv;')
    shader.fragmentShader='varying vec2 folds;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float fold=sin(folds.x*238.761);
      float edge=1.-smoothstep(.033,.045,min(folds.y,1.-folds.y));
      float hot=1.-2.*pow2(folds.y-.58);
      outgoingLight=mix(vec3(2.02,.592,.086)*hot*(.76+.18*sign(fold)+.086*fold),vec3(.42,.15,.042),edge)*diffuse;
      #include <opaque_fragment>`)
  }
  const m=b.add(shade,material);m.position.set(x,y,z);m.name='Hand pleated parchment'
  b.bulb(0xffebc8,[x,y+.583*s,z],.071*s,'lit')
  b.bulb(brass,[x,y+.776*s,z],[.023*s,.031*s,.023*s],'steel')
}
export function roomLight(scene){
  const b=objects(scene,'Ceiling fixtures · brass')
  const ceilingMat=[false,true].map(on=>{
    const m=new T.MeshPhysicalMaterial({name:on?'Alabaster shade · warm':'Alabaster shade · off',
      color:on?0xe0c293:0xdac7ae,roughness:.327,clearcoat:.17,clearcoatRoughness:.19,
      emissive:on?new T.Color(.962,.664,.331):new T.Color(.011,.008,.005)})
    m.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 alabaster;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nalabaster=position;')
      shader.fragmentShader=`
        varying vec3 alabaster;
        float glassGrain(vec3 p){
          p=fract(p*.1031);
          p+=dot(p,p.zyx+33.33);
          return fract((p.x+p.y)*p.z);
        }
        float shadeNoise(vec3 p){
          vec3 t=floor(p),u=smoothstep(vec3(0.),vec3(1.),fract(p));
          return mix(mix(mix(glassGrain(t),glassGrain(t+vec3(1,0,0)),u.x),
            mix(glassGrain(t+vec3(0,1,0)),glassGrain(t+vec3(1,1,0)),u.x),u.y),
            mix(mix(glassGrain(t+vec3(0,0,1)),glassGrain(t+vec3(1,0,1)),u.x),
            mix(glassGrain(t+vec3(0,1,1)),glassGrain(t+vec3(1)),u.x),u.y),u.z);
        }
      `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        vec3 pos=alabaster*15.;
        float mottle=shadeNoise(pos)+.53*shadeNoise(pos*3.91)+.23*shadeNoise(pos*12.);
        float thread=clamp(1.-abs(.88-mottle)*9.,0.,1.);
        float radius=length(alabaster.xz);
        float collar=smoothstep(.009,.04,radius);
        float thickness=1.-smoothstep(.113,.171,radius);
        float milk=.64+.405*thickness+.13*alabaster.x;
        float density=.68+.305*mottle+.123*thread;
        totalEmissiveRadiance*=density*milk*(.53+.47*collar);
        diffuseColor.rgb*=density;
        #include <emissivemap_fragment>`)
    }
    m.customProgramCacheKey=()=>'marble-glass'
    return m
  })
  for(const [x,z,on] of lamps){
    // Stepped oxidised brass canopy, flared bowl, rolled bead and finial.
    turned(b,x,3.08,z,[[.154,-.084],[.166,-.083],[.173,-.076],[.175,-.064],
      [.171,-.061],[.18,-.058],[.192,-.041],[.193,-.028],[.197,-.024],[.195,-.008],[.188,0]],bronze)
    for(const [r,y,h,c] of [[.195,3.064,.005,brass],[.189,3.039,.004,brass],[.173,3.006,.004,brass]]){
      b.cyl(c,x,y,z,r,r,h,'steel',undefined,60)
    }
    const g=new T.SphereGeometry(1,48,20,0,Math.PI*2,Math.PI/2,Math.PI/2)
    g.scale(.159,.138,.159)
    const glass=b.add(g,ceilingMat[Number(on)]);glass.name='Milk glass · ceiling';glass.position.set(x,3.004,z)
    turned(b,x,2.867,z,[[0,-.038],[.006,-.034],[.008,-.027],[.006,-.018],[.012,-.015],[.024,-.011],[.033,-.002],[.033,.005],[.028,.008]],bronze)
    b.bulb(brass,[x,2.836,z],[.009,.011,.009],'steel')
  }
  tableLamp(b,glowPos[0],.7025,glowPos[2],1.058)
  heirlooms(scene)
  b.finish()
  const bulbs=scene.getObjectByName('Ceiling fixtures · brass lit')
  bulbs.material.color.setRGB(3.47,2.456,1.34)
}
export function dryAir(scene,air,p){
  const r=random(156),xyz=[],size=[]
  for(let j=0;j<3620;j++){
    xyz.push((r()-.5)*5.1,.19+2.66*r(),2.85-r()*15.87);size.push(.39+r()*1.48)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('seed',new T.Float32BufferAttribute(size,1))
  const time={value:0}
  const m=new T.ShaderMaterial({uniforms:{time,sunny:air.sunny,...air.uniforms},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float time,sunny;uniform vec4 jet;uniform vec3 inlet;attribute float seed;varying float opacity;
      void main(){
        vec3 q=position;
        q.xy+=.092*vec2(sin(seed*3.+time*.21),cos(position.x*7.+time*.29));
        q.z+=sin(q.x*2.7+time*.165)*.142;
        vec3 rel=q-inlet;
        float along=dot(rel,jet.xyz);
        vec3 radial=rel-jet.xyz*along;
        float coverage=smoothstep(.04,.57,along)*exp(-dot(radial,radial)/(.23+.4*max(0.,along)));
        q+=jet.w*coverage*jet.xyz*(.28+.38*sin(time*1.99+seed*19.2+along*1.71));
        q.y+=coverage*.102*jet.w*cos(time*3.4+seed*31.);
        vec4 p=modelViewMatrix*vec4(q,1.);
        float z=q.z+(2.71-q.x)*${p.sun[2].toFixed(5)};
        float y=q.y+(2.71-q.x)*${p.sun[1].toFixed(5)};
        float k=step(.93,y)*step(y,2.8)*max(step(-1.05,z)*step(z,1.4),step(-3.74,z)*step(z,-1.67));
        opacity=(.022+.37*k)*smoothstep(.25,1.2,-p.z)*(.5+.4*sin(seed*49.+time*.48))*sunny;
        gl_PointSize=clamp(seed*2.1/(-p.z+.02),.91,3.75);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying float opacity;void main(){gl_FragColor=vec4(1.,.813,.493,opacity*(1.-smoothstep(.07,.49,length(gl_PointCoord-.5))));}`
  })
  const dust=new T.Points(g,m);dust.userData.excludeProbe=true;dust.name='Drifting lint in the sun';scene.add(dust)
  return t=>time.value=t
}
