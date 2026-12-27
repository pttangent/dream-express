import {figures} from './clock.js'
import * as T from 'three'
import {blob,json,picture} from './download.js'
import {TURNED} from './analogTurned.js'
// The sets, the lines and the room, as they were modelled, stacked and lit beforehand. The light of every group of
// lamps was traced by itself; here they are only added up, each as bright as it is at the moment.
const LAYERS=['A','B','C','lamp','window','door']
async function unpack(file){
  const z=await blob(file),raw=await new Response(z.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(),n=new Uint32Array(raw,0,1)[0],H=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,n))),at=4+n
  const KIND={float32:Float32Array,uint8:Uint8Array,int8:Int8Array,uint16:Uint16Array,uint32:Uint32Array}
  const get=i=>{const [type,r,count,pos,delta]=H.arrays[i],K=KIND[type],w=K.BYTES_PER_ELEMENT*r,src=new Uint8Array(raw,at+pos,count*w),out=new Uint8Array(count*w)
    for(let c=0;c<w;c++){let p=0;const o=c*count;if(delta)for(let k=0;k<count;k++){p=p+src[o+k]&255;out[k*w+c]=p}else for(let k=0;k<count;k++)out[k*w+c]=src[o+k]}
    return new K(out.buffer)}
  return [H,get]
}
// the green figures on the front of a recorder, where the model has them
const DECK={at:[.0880,.1015,.1330,.1465],colon:.1173,y:.0720,z:.1777,flat:[.0065,.0014],up:[.0014,.0062],wide:.0036,high:.0075,dot:.0022,apart:.0040}
const NAMES=['veneer','wood','wall','metal','paint','cloth','pile'],tiles=new Map()
async function tile(name,colour){const f=name+(colour?'':'_n');if(!tiles.has(f))tiles.set(f,(async()=>{const t=new T.Texture(await picture('analog/tex/'+f+'.webp'));t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(colour)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t})());return tiles.get(f)}
// what it is made of: [picture, relief, times to the metre, roughness, metal, depth of the relief, how much dust it keeps, fibres]
const MADE={
  skin:['paint','grain',9,.43,0,.55,1],dark:['paint','grain',9,.36,0,.35,.8],panel:['paint','paint',3,.26,0,.4,.5],slate:['wall','wall',3,.42,0,.5,.6],gloss:['paint','paint',4,.10,0,.2,.3],
  metal:['metal','metal',4,.30,1,1,.5],brass:['metal','metal',5,.27,1,.8,.4],coppr:['metal','metal',5,.30,1,1,.4],copper:['metal','metal',6,.32,1,1,.3],
  veneer:['veneer','veneer',.9,.36,0,.8,1],wood:['wood','wood',1.1,.80,0,1.1,.7],wood2:['wood','wood',1.4,.40,0,.8,.6],worn:['wood','wood',1.4,.26,0,.5,.1],ply:['wood','wood',.42,.72,0,.8,.3],ply2:['wood','wood',.5,.8,0,1,0],
  board:['wall','wall',4,.84,0,.8,.7],pcb:['paint','paint',6,.38,0,.4,1],paint:['paint','paint',3,.42,0,1,.7],hammer:['paint','paint',7,.34,0,4,.8],enamel:['paint','paint',3,.17,0,.6,1],trim:['paint','paint',2.5,.46,0,1,.8],
  cloth:['cloth','cloth',13,.95,0,1.2,.3,.25],fabric:['cloth','cloth',11,.88,0,.9,.2,.40],rubber:['paint','paint',6,.70,0,1,1],line:['paint','paint',6,.40,0,.4,.9],paper:['wall','wall',5,.82,0,.5,.3],white:['paint','paint',5,.50,0,.5,.3],film:['paint','paint',5,.22,0,.3,.4],
  lens:['paint','paint',5,.05,0,0,.1],glass:['paint','paint',5,.07,0,0,.2],
  wallpaper:['wall','wall',.8,.80,0,.8,0],carpet:['pile','pile',2.2,.97,0,1.1,0,.30],floor:['wall','wall',.7,.62,0,1.2,0],ceil:['wall','wall',.8,.92,0,.8,0]
}
export {TURNED}
export async function heap(renderer,{paper,mobile}){
  const [[H,get],laid]=await Promise.all([unpack('analog/room.bin'),json('analog/leads.json'),...NAMES.flatMap(n=>[tile(n,true),tile(n,false)]),tile('grain',false)])
  const tex=async(f,data)=>{const t=new T.Texture(await picture('analog/'+f));t.flipY=true;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.needsUpdate=true;return t}
  const charts=await Promise.all(['A','B','C','M'].map(n=>tex('light-'+n+'.webp')))
  // light: how bright each group is. Colour for the three that have none of their own
  const v3=()=>new T.Vector3(1,1,1),lamps={A:v3(),B:v3(),C:v3(),lamp:v3(),window:v3(),door:v3()},near={},wide={};for(const n of LAYERS){near[n]={value:v3()};wide[n]={value:v3()}}
  const update=()=>{for(const n of LAYERS){near[n].value.copy(lamps[n]).multiplyScalar(H.scale[n]);wide[n].value.copy(lamps[n]).multiplyScalar(H.chart[n])}}
  const sheets=charts.map(value=>({value})),W=2048,raw=get(H.tvLight),n=raw.length/12,rows=Math.ceil(n/W),light=[0,1,2].map(k=>{const d=new Uint8Array(W*rows*4);for(let i=0;i<n;i++)for(let c=0;c<4;c++)d[4*i+c]=raw[12*i+4*k+c];const t=new T.DataTexture(d,W,rows,T.RGBAFormat);t.needsUpdate=true;return {value:t}})
  // the reflections: what is seen from the middle of either half. Black until it has been looked at
  const pm=new T.PMREMGenerator(renderer),none=new T.Scene();none.background=new T.Color(0);const black=pm.fromScene(none,0,.1,10,{size:256}),mats=[]
  const cubes={};for(const [k,p] of [['front',[.25,1.45,.75]],['back',[.15,1.55,-9.1]]]){const t=new T.WebGLCubeRenderTarget(mobile?128:256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),c=new T.CubeCamera(.05,40,t);c.position.set(...p);cubes[k]={t,c,probe:null}}
  const PARS=`varying vec3 aWorld;uniform vec3 gA,gB,gC,gL,gW,gD;
    #ifdef CHART
      centroid varying vec2 aChart;uniform sampler2D cA,cB,cC,cM;
    #else
      centroid varying vec4 l0,l1,l2;
    #endif
    vec3 q4(vec3 e){e*=e;return e*e;}
    vec3 aField(){
      #ifdef CHART
        vec3 m=q4(texture2D(cM,aChart).rgb);return q4(texture2D(cA,aChart).rgb)*gA+q4(texture2D(cB,aChart).rgb)*gB+q4(texture2D(cC,aChart).rgb)*gC+m.r*gL+m.g*gW+m.b*gD;
      #else
        vec3 m=q4(vec3(l0.a,l1.a,l2.a));return q4(l0.rgb)*gA+q4(l1.rgb)*gB+q4(l2.rgb)*gC+m.r*gL+m.g*gW+m.b*gD;
      #endif
    }
    float h2(vec2 p){vec3 s=fract(p.xyx*.1031);s+=dot(s,s.yzx+33.33);return fract((s.x+s.y)*s.z);}
    float cloudy(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  `
  // The room is long: a reflection is bent to the wall it meets, from where the picture was taken
  const boxed=T.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );',`reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
    {vec3 e=REAR>0.?vec3(.15,1.55,-9.1):vec3(.25,1.45,.75),r=reflectVec+vec3(1e-5),hi=(vec3(3.6,5.2,REAR>0.?-6.2:3.9)-aWorld)/r,lo=(vec3(-3.6,0.,REAR>0.?-14.5:-2.4)-aWorld)/r,q=max(hi,lo);float d=max(.05,min(min(q.x,q.y),q.z));reflectVec=normalize(mix(normalize(aWorld+r*d-e),reflectVec,roughness*roughness));}`)
  if(boxed===T.ShaderChunk.envmap_physical_pars_fragment)throw Error('shader text has changed')
  const made={}
  async function material(name,{chart=false,sets=false,rear=false}={}){
    const key=[name,+chart,+sets,+rear].join();return made[key]??=(async()=>{
      if(name==='lit'){const m=new T.MeshBasicMaterial({vertexColors:true});m.color.setScalar(2.4);return m}
      const [a,b,repeat,rough,metal,bump,dust,fuzz=0]=MADE[name]??MADE.paint,[map,nr]=await Promise.all([tile(a,true),tile(b,false)]),m=new T.MeshStandardMaterial({vertexColors:true,roughness:rough,metalness:metal,map,normalMap:nr,envMap:black.texture});m.name=name;if(name==='coppr')m.color.setRGB(.55,.95,1.5);m.normalScale.setScalar(bump);m.shadowSide=T.DoubleSide
      m.defines={...m.defines,REAR:rear?'1.':'0.',...(chart?{CHART:1}:{}),...(sets?{SETS:1}:{}),...(sets&&name==='skin'?{SKIN:1}:{}),...(name==='veneer'?{VENEER:1}:{}),...(name==='wallpaper'?{PAPER:1}:{}),...(name==='ply'?{PLY:1}:{}),...(name==='floor'?{SCREED:1}:{}),...(name==='line'?{WIRE:1}:{}),...(name==='carpet'?{CARPET:1}:{})}
      m.onBeforeCompile=s=>{
        const g=chart?wide:near;Object.assign(s.uniforms,{gA:g.A,gB:g.B,gC:g.C,gL:g.lamp,gW:g.window,gD:g.door,cA:sheets[0],cB:sheets[1],cC:sheets[2],cM:sheets[3],s0:light[0],s1:light[1],s2:light[2],paper:{value:paper}})
        s.vertexShader='varying vec3 aWorld;varying vec2 aUv;\n'+(chart?'attribute vec2 aL;centroid varying vec2 aChart;':'centroid varying vec4 l0,l1,l2;'+(sets?'uniform sampler2D s0,s1,s2;attribute float aBase;attribute vec3 aTone;varying vec3 vTone;':'attribute vec4 a0,a1,a2;'))+'\n'+s.vertexShader.replace('#include <project_vertex>',`
          vec4 aP=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            aP=instanceMatrix*aP;
          #endif
          aWorld=(modelMatrix*aP).xyz;aUv=uv;
          ${chart?'aChart=aL;':sets?`int id=int(aBase+.5)+gl_VertexID;ivec2 c=ivec2(id%${W},id/${W});l0=texelFetch(s0,c,0);l1=texelFetch(s1,c,0);l2=texelFetch(s2,c,0);vTone=aTone;`:'l0=a0;l1=a1;l2=a2;'}
          #include <project_vertex>`)
        s.fragmentShader=PARS+'varying vec2 aUv;'+(sets?'varying vec3 vTone;':'')+'uniform sampler2D paper;\n'+s.fragmentShader
          .replace('#include <envmap_physical_pars_fragment>',boxed)
          .replace('#include <map_fragment>',`vec2 tU=aUv*${repeat.toFixed(3)};
            #ifdef PLY
              // sheets of four feet by eight, each cut from another place, a nail every foot along the studs
              vec2 sh=vec2(aUv.x/1.22,aUv.y/2.44),id=floor(sh),fr=fract(sh);tU=(aUv+vec2(h2(id),h2(id+7.))*5.)*vec2(1.,.55)*${repeat.toFixed(3)};
            #endif
            diffuseColor.rgb*=texture2D(map,tU).rgb*2.;
            #ifdef WIRE
              // a line one walks through goes out of focus and is gone, before the eye is inside it
              {float d=distance(cameraPosition,aWorld);if(smoothstep(.07,.24,d)<h2(floor(gl_FragCoord.xy))+.004&&d<.24)discard;}
            #endif
            #ifdef PLY
              {vec2 e=min(fr,1.-fr)*vec2(1.22,2.44);float w=max(.0012,fwidth(aUv.x)+fwidth(aUv.y)),gap=1.-smoothstep(.0014,.0014+w,min(e.x,e.y));diffuseColor.rgb*=(.80+.40*h2(id+3.))*(1.-.75*gap)*(.86+.28*cloudy(aUv*vec2(9.,.7)))*(.90+.2*cloudy(aUv*1.3));
               vec2 nl=vec2(mod(aUv.x,.61),mod(aUv.y+.1,.305))-vec2(.018,.15);float nd=length(nl);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.045,.038),1.-smoothstep(.0042,.0042+w,nd));diffuseColor.rgb*=1.-.35*exp(-nd*nd*2600.);}
            #endif
            #ifdef PAPER
              // printed paper on it, in lengths; brown where damp has been, paler where something hung
              {vec2 pq=aUv/1.06;float seam=1.-smoothstep(.0009,.0009+fwidth(aUv.x),abs(fract(aUv.x/.53+.5)-.5)*.53);diffuseColor.rgb*=texture2D(paper,pq).rgb*2.;diffuseColor.rgb*=1.-.22*seam;
               float damp=smoothstep(.52,.80,cloudy(aUv*vec2(.55,.35)+3.)*.65+cloudy(aUv*2.1)*.25+.18*smoothstep(3.6,5.2,aWorld.y)),low=1.-smoothstep(.1,.9,aWorld.y);diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.58,.40),damp*.75)*(1.-.16*low*cloudy(aUv*3.));}
            #endif
            #ifdef SCREED
              {float c1=cloudy(aUv*.8),c2=cloudy(aUv*4.3),wide_=cloudy(aUv*vec2(.31,.27)+9.);diffuseColor.rgb*=(.62+.5*c1+.25*c2);diffuseColor.rgb*=mix(1.,.55,smoothstep(.55,.8,wide_*.7+c2*.3));vec2 j=abs(fract(aUv/vec2(1.8,1.8)+.5)-.5)*1.8;diffuseColor.rgb*=1.-.45*(1.-smoothstep(.002,.002+fwidth(aUv.x)+fwidth(aUv.y),min(j.x,j.y)));}
            #endif
            #ifdef CARPET
              {float trod=exp(-pow((aWorld.x+2.9)*1.5,2.))*step(aWorld.z,1.5)+exp(-pow(aWorld.x*.9,2.))*smoothstep(3.4,1.6,aWorld.z)*smoothstep(-.6,1.2,aWorld.z);diffuseColor.rgb*=(.72+.5*cloudy(aUv*.9))*(.85+.3*cloudy(aUv*7.));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35,trod*.5);
              diffuseColor.rgb*=.80+.4*cloudy(aUv*vec2(38.,31.));}
            #endif
            #ifdef SKIN
              diffuseColor.rgb*=vTone;
            #endif
            #ifdef VENEER
              diffuseColor.rgb*=vec3(.205,.112,.062)*${sets?'vTone':'vec3(1.)'};
            #endif`)
          .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness*texture2D(normalMap,tU).b*2.;float keeps=0.;
            {float flat_=smoothstep(.55,.95,inverseTransformDirection(normalize(vNormal),viewMatrix).y);
             // years of dust on everything that lies, and thumbs through it here and there
             keeps=${dust.toFixed(2)}*flat_*(.45+.55*cloudy(aWorld.xz*23.+aWorld.y*7.))*(.55+.6*cloudy(aWorld.xz*3.1));keeps*=1.-.7*smoothstep(.62,.70,cloudy(aWorld.xz*11.+4.));
             // and grease on what stands
             roughnessFactor*=.82+.36*cloudy(aUv*vec2(5.,3.)+aWorld.y);
             diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.140,.120),keeps*.55);roughnessFactor=mix(roughnessFactor,.96,keeps*.85);}
            roughnessFactor=clamp(roughnessFactor,.045,1.);`)
          .replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*(1.-keeps*.8);')
          .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv )','texture2D( normalMap, tU )').replace('mapN.xy *= normalScale;','mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));mapN.xy*=normalScale*(1.-keeps*.6);'))
          .replace('#include <lights_fragment_maps>',`
            vec3 field=aField();
            #if defined(USE_ENVMAP) && defined(STANDARD)
              // the traced light has no direction; which way most of it comes from the reflections know
              vec3 K=vec3(.3,.5,.2);float e0=dot(getIBLIrradiance(nonPerturbedNormal),K)+1e-4,e1=dot(getIBLIrradiance(normal),K)+1e-4;field*=clamp(e1/e0,.45,1.7);
            #endif
            irradiance+=PI*field;
            #include <lights_fragment_maps>
            #if defined(USE_ENVMAP) && defined(STANDARD)
              iblIrradiance=vec3(0.);radiance*=clamp(dot(field,K)*PI/e1,.02,2.2);
            #endif
            ${fuzz?`reflectedLight.indirectDiffuse+=diffuseColor.rgb*field*${fuzz.toFixed(2)}*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*2.2;`:''}`)
      }
      m.customProgramCacheKey=()=>'analog-'+key;m.userData.rear=rear;mats.push(m);return m})()
  }
  const root=new T.Group(),geo=(o,extra)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(get(o.p),3));g.setAttribute('normal',new T.BufferAttribute(get(o.n),3,true));const c=get(o.c),f=new Uint8Array(c.length);g.setAttribute('uv',new T.BufferAttribute(get(o.u),2))
    const lin=new Float32Array(c.length);for(let i=0;i<c.length;i++)lin[i]=(c[i]/255)**2;g.setAttribute('color',new T.BufferAttribute(lin,3));g.setIndex(new T.BufferAttribute(get(o.f),1));return g}
  const lit=(g,l)=>{const b=new T.InterleavedBuffer(l,12);for(let k=0;k<3;k++)g.setAttribute('a'+k,new T.InterleavedBufferAttribute(b,4,4*k,true));return g}
  // flats
  await Promise.all(H.flats.map(async o=>{const g=geo(o);g.setAttribute('aL',new T.BufferAttribute(get(o.l),2));const rear=o.name==='ply'||o.name==='floor',m=new T.Mesh(g,await material(o.name,{chart:true,rear}));if(o.name==='ceil')m.material.envMapIntensity=.3;m.name=o.name;root.add(m)}))
  // everything else in the room; what moves is a piece by itself
  const pieces={}
  await Promise.all(H.things.map(async o=>{const [piece,name]=o.name.includes('|')?o.name.split('|'):[null,o.name],g=lit(geo(o),get(o.light));g.computeBoundingSphere();const rear=piece?!piece.startsWith('knob'):['wood','ply2','hammer','slate','coppr','film','enamel','lens'].includes(name)||(name==='metal'&&false),m=new T.Mesh(g,await material(name,{rear}));m.name=o.name;if(piece){(pieces[piece]??=new T.Group()).add(m)}else root.add(m)}))
  // the sets: one model to a kind, many times. Their light is in a picture, one point to a corner
  const list=[];for(const q of H.sets){const k=H.kinds[q.key],at=new T.Matrix4().fromArray(q.m),[w,h]=k.size;list.push({...q,at,inv:at.clone().invert(),screen:k.screen,bulge:k.bulge,box:new T.Box3(new T.Vector3(-w/2,0,k.z[0]),new T.Vector3(w/2,h,k.z[1])),place:new T.Vector3(0,h/2,0).applyMatrix4(at),life:1,want:1,wait:0})}
  // A few at the back of the heap were stacked with their faces to the others, where nobody would ever see them. They are turned
  // about where they stand, so that whoever pulls the switch has them before their eyes. Each corner takes the light that was
  // worked out for the corner now nearest to its place
  const swaps={},tubes=list.filter(q=>q.screen);for(const i of TURNED){const q=tubes[i],k=H.kinds[q.key],c=(k.z[0]+k.z[1])/2,back=new T.Matrix4().makeRotationY(Math.PI).setPosition(0,0,2*c)
    const near=swaps[q.key]??=(()=>{const g=geo(k),P=g.attributes.position,N=g.attributes.normal,S=.07,cells=new Map(),id=(x,y,z)=>Math.floor(x/S)*73856093^Math.floor(y/S)*19349663^Math.floor(z/S)*83492791,out=new Uint32Array(P.count)
      for(let j=0;j<P.count;j++){const h=id(P.getX(j),P.getY(j),P.getZ(j));(cells.get(h)??cells.set(h,[]).get(h)).push(j)}
      for(let j=0;j<P.count;j++){const x=-P.getX(j),y=P.getY(j),z=2*c-P.getZ(j),a=-N.getX(j),b=N.getY(j),d=-N.getZ(j);let best=j,least=1e9
        for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(let w=-1;w<2;w++)for(const l of cells.get(id(x+u*S,y+v*S,z+w*S))??[]){const e=(P.getX(l)-x)**2+(P.getY(l)-y)**2+(P.getZ(l)-z)**2+.012*(1-(N.getX(l)*a+N.getY(l)*b+N.getZ(l)*d));if(e<least){least=e;best=l}}
        out[j]=best}
      g.dispose();return out})()
    for(const t of light){const d=t.value.image.data,was=d.slice(4*q.base,4*(q.base+near.length));for(let j=0;j<near.length;j++)for(let e=0;e<4;e++)d[4*(q.base+j)+e]=was[4*near[j]+e];t.value.needsUpdate=true}
    q.at.multiply(back);q.inv.copy(q.at).invert();q.place.set(0,k.size[1]/2,0).applyMatrix4(q.at);q.turned=true;q.back=false}
  // the lines: a tube round every run of points. Those that would hang over the sets that were turned have been laid anew
  // (tools/analog-leads.mjs), with other points; each finds its light between two of the old ones
  {const L=H.lines,p=get(L.p),a=get(L.a),l=get(L.light),S=5,G=12,anew=new Map(laid),runs=[];let N=0
    for(let k=0;k+1<a.length;k++){const q=anew.get(k),n=q?q.length/4:a[k+1]-a[k];if(!n)continue;runs.push({k,q,n,at:N});N+=n}
    const P=new Float32Array(N*S*3),Q=new Float32Array(N*S*3),C=new Float32Array(N*S*3),U=new Float32Array(N*S*2),light=new Uint8Array(N*S*G),I=[],t=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3(),o=new T.Vector3(),c=new T.Color()
    for(const {k,q,n,at} of runs){const A=a[k],r=L.r[k],x=(i,d)=>q?q[4*i+d]/1000:p[3*(A+i)+d];c.set(L.col[k]);let len=0
      for(let j=0;j<n;j++){const h=Math.min(n-1,j+1),b=Math.max(0,j-1),i=at+j;t.set(x(h,0)-x(b,0),x(h,1)-x(b,1),x(h,2)-x(b,2)).normalize();u.set(0,1,0).addScaledVector(t,-t.y);if(u.length()<.2)u.set(1,0,0).addScaledVector(t,-t.x);u.normalize();w.crossVectors(t,u);if(j)len+=Math.hypot(x(j,0)-x(b,0),x(j,1)-x(b,1),x(j,2)-x(b,2))
        const from=q?q[4*j+3]/50:j,f0=A+Math.floor(from),f1=Math.min(a[k+1]-1,f0+1),g=from%1
        for(let s=0;s<S;s++){const f=s/S*2*Math.PI,z=i*S+s;o.copy(u).multiplyScalar(Math.cos(f)).addScaledVector(w,Math.sin(f));for(let d=0;d<3;d++){Q[3*z+d]=o.getComponent(d);P[3*z+d]=x(j,d)+o.getComponent(d)*r}C[3*z]=c.r;C[3*z+1]=c.g;C[3*z+2]=c.b;U[2*z]=s/S*.05;U[2*z+1]=len
          for(let e=0;e<G;e++){const v=l[(f0*S+s)*G+e];light[z*G+e]=g?v+(l[(f1*S+s)*G+e]-v)*g:v}
          if(j<n-1){const s2=(s+1)%S;I.push(z,i*S+s2,(i+1)*S+s2,z,(i+1)*S+s2,(i+1)*S+s)}}}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(Q,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setIndex(I);const m=new T.Mesh(lit(g,light),await material('line'));m.name='lines';root.add(m)}
  const jobs=[],times=[];for(const [key,k] of Object.entries(H.kinds)){const all=list.filter(q=>q.key===key);for(const rear of [false,true]){const some=all.filter(q=>(q.place.z<-4.4)===rear);if(!some.length)continue;jobs.push((async()=>{const g=geo(k);const time=key==='deck'?figures(DECK):null;k.groups.forEach(([n,a,c],i)=>{if(!(time&&n==='lit'))g.addGroup(a,c,i)});g.setAttribute('aBase',new T.InstancedBufferAttribute(new Float32Array(some.map(q=>q.base)),1));g.setAttribute('aTone',new T.InstancedBufferAttribute(new Float32Array(some.flatMap(q=>q.tone)),3))
    const m=new T.InstancedMesh(g,await Promise.all(k.groups.map(([n])=>material(n,{sets:n!=='lit',rear}))),some.length);some.forEach((q,i)=>m.setMatrixAt(i,q.at));m.name='sets '+key;m.computeBoundingSphere();root.add(m);if(time){const o=new T.InstancedMesh(time.geometry,new T.MeshBasicMaterial({color:new T.Color(.17,2.09,1.27)}),some.length);some.forEach((q,i)=>o.setMatrixAt(i,q.at));o.name='the time';o.computeBoundingSphere();root.add(o);times.push(time.tick)}})())}}
  await Promise.all(jobs)
  function look(scene,glasses=[]){   // see what there is to be reflected; meanwhile the glass itself shows the other half of the room
    const old=renderer.getRenderTarget(),hide=[];scene.traverse(o=>{if(o.visible&&o.userData.excludeProbe){o.visible=false;hide.push(o)}})
    for(const k in cubes){const c=cubes[k],o=cubes[k==='front'?'back':'front'].t.texture;for(const g of glasses)for(const n of ['room','rear'])if(g[n])g[n].value=o;
      c.c.update(renderer,scene);for(const g of glasses){if(g.room)g.room.value=cubes.front.t.texture;if(g.rear)g.rear.value=cubes.back.t.texture}
      const p=pm.fromCubemap(c.t.texture);c.probe?.dispose();c.probe=p;for(const m of mats)if(m.userData.rear===(k==='back'))m.envMap=p.texture}
    for(const o of hide)o.visible=true;renderer.setRenderTarget(old)}
  return {root,H,list,pieces,lamps,update,time(){for(const t of times)t()},look,material,glass:{front:cubes.front.t.texture,back:cubes.back.t.texture},dispose(){charts.forEach(t=>t.dispose());light.forEach(t=>t.value.dispose());black.dispose();pm.dispose();for(const k in cubes){cubes[k].t.dispose();cubes[k].probe?.dispose()}}}
}
