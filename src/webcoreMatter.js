import * as T from 'three'
import labels from './webcoreLabels.json'
import {page} from './webcorePage.js'

// What things are made of. One row per material, and the same row answers every question:
// how it shines, and how heavy, how slippery and how springy it is. blender/webcore_things.py
// uses these names; webcoreBody.js reads the last three figures.
//
//  tile    fine structure, from room 06 (public/trauma/tex, measured scans), and repeats per metre
//  rough   roughness of the finish          metal   bare metal or not       bump   depth of the structure
//  coat    clear lacquer on top [amount, roughness]
//  clear   lets light through: how opaque it still is
//  kg      kilograms per litre              grip    friction against the floor     spring   how much of a fall comes back
const M={
  wood:   {tile:'wood',per:1/.9,rough:.36,bump:1,kg:.68,grip:.45,spring:.25},
  enamel: {tile:'paint',per:4,rough:.30,bump:.6,coat:[.6,.12],kg:7.8,grip:.4,spring:.2},
  abs:    {tile:'paint',per:7,rough:.44,bump:1.6,kg:1.05,grip:.35,spring:.42},
  polish: {tile:'paint',per:3,rough:.14,bump:.25,coat:[1,.05],kg:1.1,grip:.3,spring:.45},
  rubber: {tile:'paint',per:9,rough:.74,bump:2,kg:1.2,grip:.95,spring:.55},
  vinyl:  {tile:'paint',per:5,rough:.34,bump:.8,kg:1.3,grip:.7,spring:.35},
  sheen:  {tile:'paint',per:12,rough:.30,bump:1.4,kg:1.3,grip:.7,spring:.35},
  foam:   {tile:'cloth',per:1/.06,rough:.95,bump:.8,kg:.1,grip:.8,spring:.1},
  cloth:  {tile:'cloth',per:1/.075,rough:.90,bump:1,fuzz:1,both:true,kg:.3,grip:.6,spring:.03},
  quilt:  {tile:'cloth',per:1/.075,rough:.90,bump:1,fuzz:1,both:true,check:true,kg:.3,grip:.6,spring:.03},
  wool:   {tile:'cloth',per:1/.05,rough:.94,bump:1.5,fuzz:1.6,both:true,kg:.35,grip:.7,spring:.02},
  satin:  {tile:'cloth',per:1/.02,rough:.36,bump:.25,both:true,kg:.3,grip:.3,spring:.02},
  paper:  {tile:'paper',per:10,rough:.82,bump:1,both:true,kg:.8,grip:.4,spring:.05},
  crease: {tile:'crease',per:9,rough:.80,bump:1.2,both:true,kg:.09,grip:.5,spring:.22},
  card:   {tile:'paper',per:6,rough:.62,bump:1.4,kg:.55,grip:.42,spring:.16},
  cork:   {tile:'wall',per:5,rough:.92,bump:3,kg:.24,grip:.7,spring:.3},
  earth:  {tile:'wall',per:4,rough:.90,bump:1.6,kg:1.9,grip:.6,spring:.1},
  plaster:{tile:'wall',per:3,rough:.93,bump:3,kg:1.6,grip:.7,spring:.1},
  soil:   {tile:'wall',per:9,rough:1,bump:5,kg:1.3,grip:.8,spring:0},
  ceramic:{tile:'paint',per:2,rough:.10,bump:.3,coat:[1,.03],kg:2.4,grip:.35,spring:.3},
  leaf:   {tile:'wall',per:14,rough:.46,bump:.7,both:true,through:.3,kg:.5,grip:.4,spring:0},
  petal:  {tile:'cloth',per:60,rough:.62,bump:.3,both:true,through:.35,kg:.3,grip:.4,spring:0},
  steel:  {tile:'metal',per:4,rough:.32,metal:1,bump:1,kg:7.8,grip:.35,spring:.3},
  chrome: {tile:'metal',per:4,rough:.09,metal:1,bump:.4,kg:7.8,grip:.25,spring:.3},
  alu:    {tile:'metal',per:4,rough:.36,metal:1,bump:1.4,kg:2.7,grip:.35,spring:.3},
  brass:  {tile:'metal',per:4,rough:.17,metal:1,bump:.6,kg:8.5,grip:.3,spring:.3},
  disc:   {tile:'metal',per:4,rough:.12,metal:1,bump:.2,rainbow:true,kg:1.2,grip:.25,spring:.35},
  pcb:    {tile:'paint',per:9,rough:.5,bump:2,kg:1.8,grip:.4,spring:.3},
  glass:  {rough:.03,clear:.12,kg:2.5,grip:.3,spring:.35},
  pane:   {rough:.04,clear:.06,one:true,kg:2.5,grip:.3,spring:.3},
  flask:  {rough:.05,clear:.30,kg:2.5,grip:.3,spring:.3},
  candy:  {rough:.09,clear:.52,kg:1.05,grip:.35,spring:.5},   // see-through coloured plastic, inflated or moulded
  acrylic:{rough:.05,clear:.16,kg:1.19,grip:.3,spring:.4},
  amber:  {rough:.12,clear:.74,kg:1.1,grip:.35,spring:.4},
  water:  {rough:.03,clear:.62,kg:1,grip:0,spring:0},
  tube:   {rough:.10,clear:.20,kg:2.5,grip:.3,spring:.3},
  pearl:  {rough:.13,bump:0,kg:2.4,grip:.3,spring:.3},
  'lit-blue':{glow:[.35,1.1,2.6]},'lit-red':{glow:[2.2,.3,.25]},'led-green':{glow:[.3,2.4,.5]},'led-amber':{glow:[2.6,1.2,.2]}
}
export const MATTER=M
// printing: everything small enough to need no file of its own, drawn when the room opens
export function sheet(){
  const c=document.createElement('canvas');c.width=c.height=labels.size;const g=c.getContext('2d'),on=(n,f)=>{const [x,y,w,h]=labels[n];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);f(w,h);g.restore()},R=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const text=(s,x,y,px,c,o={})=>{g.fillStyle=c;g.font=`${o.w||600} ${px}px ${o.f||'"Helvetica Neue",Arial,sans-serif'}`;g.textAlign=o.a||'center';g.textBaseline='middle';g.fillText(s,x,y)},lines=(x,y,w,n,d,c)=>{g.strokeStyle=c;g.lineWidth=1.4;for(let i=0;i<n;i++){g.beginPath();g.moveTo(x,y+i*d);g.lineTo(x+w,y+i*d);g.stroke()}}
  // handwriting nobody is meant to read: only that somebody wrote it
  let k=7;const r=()=>{k=(k*16807)%2147483647;return k/2147483647},scrawl=(x,y,w,n,d,c,t=1.6)=>{g.strokeStyle=c;g.lineWidth=t;g.lineCap='round';for(let i=0;i<n;i++){let u=x+r()*4;const end=x+w*(i===n-1?.55:.86+r()*.14);while(u<end){const l=6+r()*20;g.beginPath();g.moveTo(u,y+i*d);for(let q=0;q<l;q+=3)g.lineTo(u+q,y+i*d+(r()-.5)*d*.42);g.stroke();u+=l+5}}}
  const violet=(x,y,s,c='#6f49c4')=>{g.save();g.translate(x,y);g.scale(s,s);for(const [a,l] of [[-2,1],[-1.14,1],[.15,.9],[2.99,.9],[1.57,1.12]]){g.save();g.rotate(a);g.fillStyle=c;g.beginPath();g.ellipse(l*.55,0,l*.55,l*.36,0,0,7);g.fill();g.restore()}g.fillStyle='#f6cf4a';g.beginPath();g.arc(0,.05,.17,0,7);g.fill();g.restore()}
  // digit and letters side by side, drawn narrow: a key is nearly twice as wide as high
  on('keypad',(w,h)=>{g.clearRect(0,0,w,h);const S=['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','',''];[...'123456789*0#'].forEach((s,i)=>{g.save();g.translate((i%3)*64,Math.floor(i/3)*64);g.scale(64/118,1);text(s,S[i]?36:59,34,46,'#1c2b66');if(S[i])text(S[i],82,36,S[i].length>3?20:24,'#1c2b66',{w:500});g.restore()})})
  on('ckey',(w,h)=>{g.clearRect(0,0,w,h);text('C',32,35,50,'#1c2b66')});on('arrows',(w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#1c2b66';g.lineWidth=6;g.lineCap=g.lineJoin='round';for(const s of [-1,1]){g.beginPath();g.moveTo(20,32+s*12);g.lineTo(32,32+s*23);g.lineTo(44,32+s*12);g.stroke()}})
  on('stripes',(w,h)=>{R('#dfeaf8',0,0,w,h)})
  {const [x,y,w,h]=labels.stripes;g.save();g.beginPath();g.rect(x,y,w,h);g.clip();for(let i=-4;i<9;i++){g.fillStyle='#1f45e0';g.beginPath();g.moveTo(x+i*14,y+h);g.lineTo(x+i*14+7,y+h);g.lineTo(x+i*14+19,y);g.lineTo(x+i*14+12,y);g.fill()}g.restore()}
  on('cd',(w,h)=>{const q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,'#cfd6ea');q.addColorStop(1,'#f3e8f6');g.fillStyle=q;g.fillRect(0,0,w,h);g.strokeStyle='#7c84a4';for(const d of [48,60])for(const s of [-1,1]){g.beginPath();g.moveTo(26,h/2+s*d);g.lineTo(w-26,h/2+s*d);g.stroke()}scrawl(66,72,120,1,20,'#2a3a8a',2.4);text('700MB',206,150,13,'#5a6484');text('80min',50,150,13,'#5a6484')})
  for(let i=0;i<4;i++)on('floppy'+i,(w,h)=>{R(['#fdfbf4','#fff','#fdf6e8','#f6f4ff'][i],0,0,w,h);R(['#d8436e','#2f62c8','#7a4fc8','#2a9a7a'][i],0,0,w,20);lines(10,40,w-20,4,18,'#c3c8d8');scrawl(14,36,w-40,1+i%3,18,['#26356e','#1c1c28','#5a2a6a','#26356e'][i],1.8);if(i===2)violet(w-22,h-22,12)})
  on('modem',(w,h)=>{R('#2a2630',0,0,w,h);['PWR','HS','CD','OH','RD','SD','TR'].forEach((s,i)=>text(s,30+i*32,46,10,'#cfc8b8'));text('56K',w-40,30,20,'#e9e2d0')})
  on('pet',(w,h)=>{R('#b9c6a4',0,0,w,h);g.strokeStyle='#a3b18f';g.lineWidth=.6;for(let i=0;i<=w;i+=4){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.moveTo(0,i);g.lineTo(w,i);g.stroke()}['....XXXX....','..XXXXXXXX..','.XX.XXXX.XX.','.XXXXXXXXXX.','.XXXX..XXXX.','..XXXXXXXX..','...XX..XX...'].forEach((s,j)=>[...s].forEach((c,i)=>c==='X'&&R('#2a3322',24+i*4,36+j*4,4,4)))})
  on('marquee',(w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#0a1478');q.addColorStop(.55,'#2a52f0');q.addColorStop(1,'#a9dcff');g.fillStyle=q;g.fillRect(0,0,w,h);const P=[['#3fd0ff',[[0,0],[1,0],[2,0],[3,0]]],['#ffd23a',[[0,0],[1,0],[0,1],[1,1]]],['#c79aff',[[0,0],[1,0],[2,0],[1,1]]],['#ff5a8a',[[0,0],[0,1],[0,2],[1,2]]],['#6ae08a',[[1,0],[2,0],[0,1],[1,1]]]];P.forEach(([c,b],i)=>b.forEach(([a,d])=>{const x=34+i*98+a*21,y=36+d*21;R(c,x,y,19,19);R('rgba(255,255,255,.45)',x,y,19,4);R('rgba(0,0,0,.22)',x,y+15,19,4)}))})
  on('envelope',(w,h)=>{R('#f7f1e4',0,0,w,h);g.strokeStyle='#ddd3bf';g.lineWidth=1.2;g.beginPath();g.moveTo(0,0);g.lineTo(w/2,h*.52);g.lineTo(w,0);g.stroke();scrawl(92,104,96,3,18,'#33416e');R('#e8dcf6',w-46,12,34,40);violet(w-29,32,13);g.strokeStyle='#8a86a0';for(let i=0;i<3;i++){g.beginPath();g.arc(w-58,28,13+i*4,0,7);g.stroke()}for(let i=0;i<w;i+=22){R('#c8506e',i,h-6,11,6);R('#4a68b8',i+11,h-6,11,6)}})
  on('letter',(w,h)=>{R('#fbf7ec',0,0,w,h);lines(12,34,w-24,12,16,'#d6dceb');scrawl(16,30,w-34,11,16,'#3a3f7a')})
  on('tag',(w,h)=>{R('#efe4c8',0,0,w,h);scrawl(14,24,96,2,20,'#5a4630')});on('files',(w,h)=>{R('#f6ecd0',0,0,w,h);scrawl(12,34,100,1,20,'#38405e',2.4)})
  on('note0',(w,h)=>{R('#f6e680',0,0,w,h);scrawl(10,30,72,3,20,'#30406e')});on('note1',(w,h)=>{R('#f4bcd6',0,0,w,h);scrawl(10,30,72,2,20,'#4a2a5e');violet(66,72,13)})
  on('photo0',(w,h)=>{R('#fff',0,0,w,h);const q=g.createLinearGradient(0,8,0,h-14);q.addColorStop(0,'#6f9cd8');q.addColorStop(.55,'#f3d6c0');q.addColorStop(.56,'#dfe6f2');q.addColorStop(1,'#aebfdc');g.fillStyle=q;g.fillRect(8,8,w-16,h-24)});on('photo1',(w,h)=>{R('#fff',0,0,w,h);R('#5c7a4a',8,8,w-16,h-24);for(let i=0;i<22;i++)violet(14+r()*(w-28),14+r()*(h-38),4+r()*5,['#6f49c4','#8a63d8'][i%2])})
  on('ticket',(w,h)=>{R('#e9dcc0',0,0,w,h);R('#7a2f4a',0,0,w,16);R('#7a2f4a',0,h-6,w,6);g.setLineDash([4,4]);g.strokeStyle='#8a7a60';g.beginPath();g.moveTo(w*.7,16);g.lineTo(w*.7,h);g.stroke();g.setLineDash([]);text('ACT  I · II · III',w*.35,38,13,'#4a2638',{f:'Georgia,serif'});text('F 14',w*.85,44,17,'#4a2638',{f:'Georgia,serif'});scrawl(14,58,96,1,14,'#8a7a60',1)})
  for(let i=0;i<6;i++)on('spine'+i,(w,h)=>{const c=['#e8cf8a','#f4ead8','#d8b04a','#f0e2ee','#1c1c28','#efe4c8'][i];R(['#4d3260','#a85a78','#28506a','#a8843a','#d8cfbf','#7a3040'][i],0,0,w,h);R(c,4,14,w-8,2.5);R(c,4,h-18,w-8,2.5);g.save();g.translate(w/2,h*.46);g.rotate(Math.PI/2);R(c,-52,-4,70+i*7,4);R(c,-52,4,40+i*9,2.5);g.restore();violet(w/2,h-38,6,c)})
  on('smile',(w,h)=>{g.clearRect(0,0,w,h);g.fillStyle=g.strokeStyle='#241c10';for(const s of [-1,1]){g.beginPath();g.ellipse(w/2+s*32,h*.40,9,20,0,0,7);g.fill()}g.lineWidth=9;g.lineCap='round';g.beginPath();g.arc(w/2,h*.46,66,.22*Math.PI,.78*Math.PI);g.stroke()})
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=8;return t
}
const LOADER=new T.TextureLoader()
export const load=(file,colour)=>LOADER.loadAsync(import.meta.env.BASE_URL+file).then(t=>{t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;if(colour)t.colorSpace=T.SRGBColorSpace;return t})
// normal in red and green, roughness in blue: one picture does both
const structure=(m,{fuzz=0,through=0,rainbow=false,packed=true,weave=null,out=false,check=false,per=1}={})=>{
  m.onBeforeCompile=s=>{
    if(weave)s.uniforms.weave={value:weave[0]}
    // gingham: threads of two colours crossing; the wrong side is plain
    if(check)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec2 q=vMapUv/${per.toFixed(4)};if(q.x<3.){vec2 f=fract(q/.056),w=fwidth(q/.056)+.02;vec2 b=smoothstep(.25-w,.25+w,abs(f-.5));float k=(b.x+b.y)*.5;diffuseColor.rgb*=mix(vec3(1.),vec3(.050,.115,.62),k*k*.35+k*.65);}}`)
    s.fragmentShader=s.fragmentShader
      .replace('#include <roughnessmap_fragment>',packed?`#include <roughnessmap_fragment>
        #ifdef USE_NORMALMAP
         roughnessFactor=clamp(roughnessFactor*texture2D(normalMap,vNormalMapUv).b*2.,.04,1.);
        #endif`:'#include <roughnessmap_fragment>')
      // blue holds roughness here, so the third part of the normal has to be worked out
      .replace('#include <normal_fragment_maps>',weave===null?T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;','mapN.xy *= normalScale;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));'):weave?`#include <normal_fragment_maps>
        {vec2 k=vNormalMapUv*${weave[1].toFixed(1)};vec3 d=texture2D(weave,k).xyz*2.-1.;normal=normalize(normal+tbn*vec3(d.x,-d.y,0.)*.9);}`:'#include <normal_fragment_maps>')
      .replace('#include <opaque_fragment>',`${fuzz?`{float e=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*(reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.05)))*e*e*e*${(fuzz*.45).toFixed(3)};}`:''}
        ${rainbow?`{vec3 v=normalize(vViewPosition);float c=dot(normal,v),a=fract(1.9*c+.35*dot(normalize(vViewPosition.xy+1e-4),vec2(.6,.8)));vec3 h=clamp(abs(fract(a+vec3(0.,.67,.33))*6.-3.)-1.,0.,1.);float l=dot(outgoingLight,vec3(.3,.6,.1));outgoingLight=mix(outgoingLight,(outgoingLight*.5+l*h*1.5),.62*smoothstep(.98,.35,c)+.12);}`:''}
        ${out?'outgoingLight+=diffuseColor.rgb*.42;':''}
        ${through?`outgoingLight+=diffuseColor.rgb*reflectedLight.indirectDiffuse*${through.toFixed(2)};`:''}
        #include <opaque_fragment>`)
  }
  if(weave){const f=m.onBeforeCompile;m.onBeforeCompile=q=>{f(q);q.fragmentShader='uniform sampler2D weave;\n'+q.fragmentShader}}
  m.customProgramCacheKey=()=>'matter '+[fuzz,through,rainbow,packed,weave?.[1],out,check]
  return m
}
// every material of the room by name, each made once
export async function matter(mobile){
  const tiles=[...new Set(Object.values(M).map(m=>m.tile).filter(Boolean))],pics={},cache=new Map(),print=sheet()
  await Promise.all(tiles.flatMap(t=>[load(`trauma/tex/${t}.avif`,true).then(x=>pics[t]=x),load(`trauma/tex/${t}_nr.avif`).then(x=>pics[t+'_nr']=x)]))
  const fit=(t,per)=>{const c=pics[t].clone();c.repeat.setScalar(per);c.needsUpdate=true;return c}
  const make=async name=>{
    const out=name.endsWith('~');name=name.replace('~','');const [head,...tail]=name.split(':'),base={vertexColors:true}
    if(head==='soft'){const n=tail[0],[map,normalMap,rm]=await Promise.all([load(`webcore/soft/${n}_color.webp`,true),load(`webcore/soft/${n}_normal.webp`),load(`webcore/soft/${n}_rm.webp`)]);const m=new T.MeshStandardMaterial({map,normalMap,roughnessMap:rm,...(n==='rabbit'?{normalMap:null,roughnessMap:null}:{}),metalnessMap:n==='suitcase'?rm:null,metalness:n==='suitcase'?1:0,roughness:1,side:T.DoubleSide,color:n==='uniform'?new T.Color(1.25,1.25,1.25):n==='rabbit'?new T.Color(.42,1.0,1.55):0xffffff});m.normalScale.set(.9,-.9);return structure(m,{packed:false,fuzz:n==='suitcase'?0:1.3,weave:n==='uniform'?[pics.cloth_nr,26]:false})}
    if(head==='print'||head==='decal'){
      const glow=tail[0]==='glow',what=tail.at(-1);let map=print
      if(what==='pages'){map=page.print.value.clone();map.repeat.set(1,-1);map.offset.set(0,1);map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true}
      if(glow)return new T.MeshStandardMaterial({color:0,emissive:0xffffff,emissiveMap:map,emissiveIntensity:1.25,roughness:.2})
      return structure(new T.MeshStandardMaterial({...base,map,normalMap:fit('paper_nr',1),roughness:what==='pages'?.38:.7,side:T.DoubleSide,transparent:head==='decal',polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),{packed:false})
    }
    if(head==='pearl')return pearl()
    const d=M[head];if(!d)throw Error('No such material: '+name)
    if(d.glow)return new T.MeshStandardMaterial({color:0x101010,emissive:new T.Color(...d.glow),roughness:.3})
    const kind=d.coat&&!mobile?T.MeshPhysicalMaterial:T.MeshStandardMaterial,m=new kind({...base,roughness:d.rough,metalness:d.metal||0,side:d.both||d.clear&&!d.one?T.DoubleSide:T.FrontSide})
    if(d.tile&&d.bump!==0){m.map=fit(d.tile,d.per);m.normalMap=fit(d.tile+'_nr',d.per);m.normalScale.set(d.bump,-d.bump)}
    if(d.coat&&!mobile){m.clearcoat=d.coat[0];m.clearcoatRoughness=d.coat[1]}
    if(d.clear){Object.assign(m,{transparent:true,opacity:d.clear,depthWrite:false});glassy(m,{candy:1.5,amber:1.2,flask:.8}[head]||0);return m}
    return structure(m,{...d,out})
  }
  return {pics,get:name=>{if(!cache.has(name))cache.set(name,make(name));return cache.get(name)},print,all:()=>Promise.all(cache.values())}
}
// Glass is not grey: what it reflects stays as bright as it is, only what is behind shows through.
function glassy(m,milk){
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`{float e=1.-abs(dot(normal,normalize(vViewPosition)));float edge=e*e*e;vec3 body=diffuseColor.rgb*(reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.05)))*${milk.toFixed(2)};outgoingLight+=body;vec3 shine=reflectedLight.directSpecular+reflectedLight.indirectSpecular;float a=clamp(diffuseColor.a+edge*.42+dot(shine,vec3(.4)),0.,1.);outgoingLight=(outgoingLight-shine)*(diffuseColor.a+edge*.42)/max(a,.001)+shine/max(a,.001);diffuseColor.a=a;}
    #include <opaque_fragment>`)};m.customProgramCacheKey=()=>'matter glass '+milk
}

// The friend on the other end. Is it he, is it she: the glass goes from one to the other and never stops at either.
function pearl(){
  const m=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.13,metalness:.35,clearcoat:1,clearcoatRoughness:.03,vertexColors:true})
  m.onBeforeCompile=s=>{s.uniforms.t=page.t;s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;')
    s.fragmentShader='uniform float t;varying vec3 vP;\nvec3 between(float a){a=fract(a);vec3 b=vec3(.10,.26,1.),v=vec3(.42,.12,1.),p=vec3(1.,.16,.62);return a<.33?mix(b,v,smoothstep(0.,.33,a)):a<.66?mix(v,p,smoothstep(.33,.66,a)):mix(p,b,smoothstep(.66,1.,a));}\n'+s.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        float film;{vec3 n0=normalize(vNormal),v0=normalize(vViewPosition);film=.62*dot(n0,v0)+vP.y*1.15+.10*sin(vP.x*9.+vP.y*13.+t*.7)+t*.085;}
        vec3 tone=between(film);diffuseColor.rgb=tone*tone*.75;`)
      .replace('#include <opaque_fragment>',`{float e=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=tone*(.10+.16*e)+between(film+.38)*pow(e,3.)*.85;outgoingLight=mix(outgoingLight,outgoingLight*between(film+.2)*1.7+.02,.35);}
        #include <opaque_fragment>`)}
  m.customProgramCacheKey=()=>'matter pearl';return m
}
