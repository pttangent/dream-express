import * as T from 'three'
import {parallax} from './mallOptics.js'
import {scans} from './scan_data.js'
import {bytes,picture} from './download.js'
import {FIELD,fieldUniforms} from './patina.js'
const textures={}
const loader=new T.TextureLoader()
export function scan(name){
  if(typeof document==='undefined')return null
  if(!textures[name]){
    const t=loader.load(scans[name])
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6
    t.userData.permanent=true
    textures[name]=t
  }
  return textures[name]
}
// Photographs of real surfaces, for what one walks past closely. The mean is taken out, so that the
// colour of the material in the plan, which is what the bake works with, stays the colour on screen.
const MEAN={boards:[.119,.103,.092],inner:[.062,.073,.084],floor:[.256,.211,.164],paving:[.322,.296,.252],ballast:[.183,.170,.155]},photos={}
export function photo(name){
  if(typeof document==='undefined')return null
  return photos[name]??=(()=>{
    const get=(file,space)=>{const t=new T.Texture();t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.colorSpace=space;t.userData.permanent=true
      t.ready=picture('platform/'+file+'.webp').then(i=>{t.image=i;t.needsUpdate=true});return t}
    const colour=get(name,T.SRGBColorSpace),relief=get(name+'-relief',T.NoColorSpace)
    return {colour,relief,ready:Promise.all([colour.ready,relief.ready]).catch(e=>{delete photos[name];throw e})}
  })()
}
export const developed=plan=>Promise.all(Object.values(plan.materials).filter(m=>m.photo).map(m=>photo(m.photo.name).ready))
const finishes={
  cast:['cast',2.64,1.38,.54,.0037],
  concrete:['cast',3.25,1.66,.72,.0045],
  screed:['lime',2.45,1.52,1.18,.003],
  lime:['lime',1.44,1.0,.45,.0015],
  plaster:['lime',2.54,1.36,.86,.0029],
  opal:['lime',.32,.0,.0,.0],
  smoke:['steel',.58,.47,.23,.000068],
  vinyl:['paint',.74,.34,.39,.00074],
  paint:['paint',.88,.7,.73,.00065],
  steel:['steel',.64,.34,.72,.00022],
  tile:['lime',.64,.34,.56,.00035],
  wood:['wood',1.6,1.78,.78,.0014],
  plain:['paint',.75,0,0,0],
  // 00, out of doors
  pave:['cast',2.3,.50,.34,.0014],
  ballast:['cast',1.1,.5,.2,.001],
  wash:['lime',1.7,.42,.4,.0017],
  coach:['paint',1.3,.028,.10,.00003],
  sheet:['paint',.9,.12,.2,.0002],
  plank:['wood',1.2,1.25,.6,.0011],
  // 11, a train that has been running for forty years; how each of them wears is in patina.js
  lino:['lime',1.9,.30,.26,.00035],
  moquette:['paint',.5,.10,.05,.0003],
  enamel:['paint',1.1,.10,.16,.00008]
}
export async function illumination(plan,bounce,suffix=''){
  const {atlasWidth:w,atlasHeight:h,grid:[nx,ny,nz]}=plan
  // a room that has not been baked yet: from everywhere the same little light. Enough to walk about in it, not enough to believe it
  const even=()=>Uint8Array.from({length:6*(w*h+6*nx*ny*nz)},(_,i)=>i<3*w*h||i>=6*w*h&&i<6*w*h+18*nx*ny*nz?[126,131,138][i%3]:0)
  const data=plan.unbaked?even():new Uint8Array(await bytes('gi/'+plan.id+suffix+'.bin'))
  let offset=0
  function part(x,y,z){
    const n=x*y*(z||1)*3
    const buf=data.subarray(offset,offset+n)
    offset+=n
    const t=z?new T.Data3DTexture(buf,x,y,z):new T.DataTexture(buf,x,y)
    t.format=T.RGBFormat;t.internalFormat="RGB8"
    t.minFilter=t.magFilter=T.LinearFilter
    t.generateMipmaps=false;t.unpackAlignment=1;t.needsUpdate=true
    return {value:t}
  }
  const uniforms={
    uSkyLM:part(w,h),uBounceLM:part(w,h),
    uSkyVol:part(nx,ny,nz*6),uBounceVol:part(nx,ny,nz*6),
    uOrigin:{value:new T.Vector3(...plan.probeMin)},
    uRoom:{value:new T.Vector3(...plan.probeSize)},uGrid:{value:new T.Vector3(nx,ny,nz)},
    uBounce:bounce,uSec:{value:0},uSun:{value:new T.Vector3(...plan.sun)},
    ...(plan.id===5?{uDay:{value:new T.Vector3(1,1,1)},uNight:{value:new T.Vector3()},uGreen:{value:0},uHour:{value:1}}:{})
  }
  if(data.length!==offset)throw new Error('烘焙資料與場景尺寸不符，請重新執行 npm run bake -- '+plan.id)
  return uniforms
}
const shared=`
varying vec3 dWorld;
varying vec2 dAtlas;
uniform sampler2D uSkyLM,uBounceLM;
uniform highp sampler3D uSkyVol,uBounceVol;
uniform vec3 uOrigin,uRoom,uGrid,uSun;
uniform float uBounce,uSec;
vec3 unpackLight(vec3 e){e*=e;return e*e*4.;}
vec3 probe(vec3 uvw,float axis){
  vec3 pos=vec3(uvw.xy,(uvw.z+axis)/6.);
  return unpackLight(texture(uSkyVol,pos).rgb)+uBounce*unpackLight(texture(uBounceVol,pos).rgb);
}
#ifdef DEEP
// A flat panel keeps one number for its light and does not know which way it came. For a dent in it one asks the
// volume: how much more, or less, the side of the dent sees than the panel does.
float lum6(vec3 q,float axis){vec3 pos=vec3(q.xy,(q.z+axis)/6.);return dot(unpackLight(texture(uSkyVol,pos).rgb)+uBounce*unpackLight(texture(uBounceVol,pos).rgb)MORELIGHT,vec3(.3,.5,.2));}
float leanTo(vec3 p,vec3 flat_,vec3 bent){
  vec3 edge=.5001/uGrid,q=clamp((p-uOrigin+flat_*.138)/uRoom,edge,1.-edge);
  vec3 a=vec3(lum6(q,0.),lum6(q,2.),lum6(q,4.)),b=vec3(lum6(q,1.),lum6(q,3.),lum6(q,5.)),d=(a-b)*.5;float all=dot(a+b,vec3(1./6.))+1.e-4;
  return clamp(max(all*.25,all+dot(d,bent))/max(all*.25,all+dot(d,flat_)),.35,2.2);
}
#endif
vec3 lightField(vec3 p,vec3 n){
  vec3 edge=.5001/uGrid;
  vec3 uvw=clamp((p-uOrigin+n*.138)/uRoom,edge,1.-edge);
  return probe(uvw,n.x>=0.?0.:1.)*n.x*n.x+
         probe(uvw,n.y>=0.?2.:3.)*n.y*n.y+
         probe(uvw,n.z>=0.?4.:5.)*n.z*n.z;
}
`
// 05: the length of this room is one day. Morning is cool, the desk has the middle of it,
// and by the far door it is late.
export const HOUR=`vec3 hourTint(float z){
  // against a light that was baked late in the day: what it takes to make it early
  float k=clamp((3.9-z)/17.9,0.,1.);
  vec3 c=k<.30?mix(vec3(.50,.95,1.95),vec3(.96,1.14,1.55),smoothstep(0.,.30,k)):k<.60?mix(vec3(.96,1.14,1.55),vec3(1.06,1.0,.98),smoothstep(.30,.60,k)):mix(vec3(1.06,1.0,.98),vec3(1.02,.60,.34),smoothstep(.60,1.,k));
  return mix(vec3(1.),c,uHour);
}`
export const HOURS=`
uniform vec3 uDay,uNight;uniform float uHour,uGreen;
${HOUR}
`
const details=`
uniform sampler2D uSurface;
uniform vec4 uFinish;
uniform float uJoint;
float speckle(vec2 p){
  vec3 s=fract(p.xyx*vec3(.1013,.1031,.0973));
  s+=dot(s,s.yxz+33.33);
  return fract((s.x+s.y)*s.z);
}
#ifdef PHOTO
uniform sampler2D uPhoto,uRelief;uniform vec3 uMean;uniform vec4 uPrint;uniform float uFade;    // metres to a tile, which way the grain runs, boards to a tile, depth
#endif
vec2 wallCoords(vec3 p,vec3 n){
  vec3 a=abs(n);
  return a.y>max(a.z,a.x)?p.xz:(a.x>a.z?p.zy:p.xy);
}
#ifdef VINYL
float softPanel(vec2 p,vec2 lamp,float blur){
  vec2 dist=max(abs(p-lamp)-vec2(.47,.49),0.);
  return exp(-dot(dist,dist)/blur);
}
float grainNoise(vec2 q){
  vec2 f=fract(q),p=floor(q);
  f=f*f*(3.-2.*f);
  return mix(mix(speckle(p),speckle(p+vec2(1,0)),f.x),
             mix(speckle(p+vec2(0,1)),speckle(p+1.),f.x),f.y)-.5;
}
#endif
float groove(vec2 uv,vec2 pitch,float w){
  vec2 d=abs(fract(uv/pitch+.5)-.5)*pitch;
  float r=max(.0005,.52*length(fwidth(uv)));
  return min(1.,w/r)*(1.-smoothstep(w-r,w+r,min(d.x,d.y)));
}
vec3 reliefNormal(vec3 n,vec3 p,float h){
  vec3 a=dFdx(p),b=dFdy(p),u=cross(b,n),v=cross(n,a);
  float area=dot(a,u);
  return normalize(n-(u*dFdx(h)+v*dFdy(h))*sign(area)/max(1.e-10,abs(area)));
}
`
const pattern=`
 #ifdef PHOTO
   vec3 exposed=vec3(1.),slope=vec3(0.,0.,1.),alongU,alongV;float coarse=roughnessFactor;
 #endif
 vec3 wn=normalize(inverseTransformDirection(normal,viewMatrix));
 vec2 st=wallCoords(dWorld,wn);
 vec2 fp=st/uFinish.x;
 vec3 readout=texture2D(uSurface,fp).rgb*.67+
              texture2D(uSurface,mat2(.56,-1.38,1.38,.56)*fp+.42).rgb*.33-.502;
 float relief=readout.b*uFinish.w;
 float reflectivity=readout.g*uFinish.z;
 vec3 surfaceTint=vec3(max(.34,1.+readout.r*uFinish.y));
 #ifdef CONCRETE
    vec2 pitch=vec2(1.52,1.06);
    float line=groove(st,pitch,.004);
    vec2 hole=mod(st+.19,pitch*.5)-pitch*.25;
    float aa=max(.0005,length(fwidth(st)));
    float d=length(hole);
    float pin=1.-smoothstep(.012-aa,.012+aa,d);
    float panel=speckle(floor(st/pitch));
    float rain=texture2D(uSurface,st*vec2(.42,.049)).r-.5;
    surfaceTint*=max(.32,.946+panel*.102-.38*line-.44*pin+.59*rain);
    relief-=line*.003+pin*.005;
    reflectivity+=.19*line;
 #endif
 #ifdef SCREED
    float joint=groove(st+vec2(.7,.45),vec2(1.44,1.98),.003);
    float wax=texture2D(uSurface,fp*.41+.24).r-.5;
    surfaceTint*=.96-.34*joint+.6*wax;
    relief-=joint*.002;
    reflectivity+=.29*joint-.54*wax;
 #endif
 #ifdef TILE
    float spacing=uJoint;
    vec2 cell=floor((st+.0001)/spacing);
    float mortar=groove(st,vec2(spacing),.00155);
    float bevel=groove(st,vec2(spacing),.0035);
    float strength=1.-smoothstep(.2,1.2,length(fwidth(st))/spacing);
    float perTile=(speckle(cell)-.5)*strength;
    vec2 edge=fract(st/spacing)-.5;
    float lean=dot(edge,vec2(perTile,speckle(cell+13.)-.5))*strength;
    surfaceTint*=vec3(1.+.126*perTile-.33*mortar-.028*bevel);
    reflectivity+=.55*mortar+.075*perTile;
    relief-=.0017*mortar+.0004*bevel+.00068*lean;
 #endif
 #ifdef VINYL
    // Padded panels pull tight at each vertical welt. Add broad tension
    // wrinkles, soft puckering near the seam and a narrow welded channel.
    float t=abs(fract((4.-dWorld.z)*17./19.+.5)-.5)*19./17.;
    float seam=1.-smoothstep(.002,.022,t);
    float crease=texture2D(uSurface,vec2(dWorld.z*.52,dWorld.y*1.57)).r-.5;
    float wobble=.55*sin(st.y*5.5+st.x*11.)+.48*sin(st.x*8.+st.y*9.2);
    float wide=grainNoise(st*vec2(4.,4.32));
    float fold=grainNoise(st*vec2(5.6,29.)+wide*vec2(1.,5.));
    float smallFold=grainNoise(st*vec2(17.,34.)+wide*vec2(2.,6.));
    float wrin=sin(31.*st.y+st.x*2.+wobble+sin(12.*st.x)+crease*.67);
    float line=abs(t-.0255);
    float aa=max(.0008,.66*length(fwidth(st)));
    float stitch=(1.-smoothstep(.0012,.0017+aa,line))*min(.0016/aa,1.);
    float thread=stitch*smoothstep(.1,.42,abs(fract(106.*dWorld.y)-.5));
    float wrinkled=exp(-6.5*t)+.39*exp(-abs(3.22-dWorld.y)*4.);
    relief+=.003*(1.-exp(-8.*t))-.0018*seam;
    relief+=.0097*wide+.00074*smallFold+.00053*thread-.00085*stitch;
    relief+=(.00087*wrin+.002*crease+.0038*wobble+.0027*fold)*(.31+wrinkled);
    // the shape of it without the grain: what a lamp is mirrored in
    vec3 taut=reliefNormal(normal,-vViewPosition,.003*(1.-exp(-8.*t))+.0097*wide+(.00087*wrin+.0038*wobble+.0027*fold)*(.31+wrinkled));
    surfaceTint*=1.-.235*seam-.07*exp(-15.*t)+crease*.16+.054*wide-.36*stitch+.47*thread;
    reflectivity+=.022*wobble+.044*wide+.05*seam+.19*thread;
 #endif
 #ifdef OPAL
    vec2 grid=dWorld.xz*129.;
    float prism=(1.-smoothstep(.28,.91,length(fwidth(grid))))*(.5+.5*cos(6.28318*grid.x)*cos(6.28318*grid.y));
    surfaceTint*=.39+.06*prism;
 #endif
 #ifdef SMOKE
    float fibre=texture2D(uSurface,st*vec2(5.5,1.8)).b-.5;
    reflectivity+=.272*abs(fibre);
    relief+=fibre*.00008;
 #endif
 #ifdef PLASTER
    float wear=texture2D(uSurface,st*vec2(.32,.078)).r-.5;
    surfaceTint*=1.+wear*.48;
 #endif
 #ifdef WOOD
    float joinery=groove(st,vec2(.21,2.65),.002);
    relief-=.0014*joinery;
    surfaceTint*=1.-.31*joinery;
 #endif
 #ifdef PAVE
    // Half-metre slabs, laid by hand and walked on for forty years. A white line a metre from the edge.
    vec2 pg=(dWorld.xz-vec2(0.,.06))/.5;pg.x+=.5*mod(floor(pg.y),2.);
    vec2 pc=floor(pg),pf=(fract(pg)-.5)*.5;
    float pr=max(.0007,.6*length(fwidth(dWorld.xz))),pe=.25-max(abs(pf.x),abs(pf.y)),one=speckle(pc+3.),two=speckle(pc+17.);
    float gap=min(1.,.0055/pr)*(1.-smoothstep(.0050-pr,.0050+pr,pe)),lip=1.-smoothstep(.004,.022,pe);
    float cloudy=texture2D(uSurface,dWorld.xz*.071).r-.5,fine=texture2D(uSurface,dWorld.xz*.41+.3).r-.5,grit=texture2D(uSurface,dWorld.xz*1.9+one).r-.5;
    float foot=(1.-smoothstep(.2,1.5,abs(dWorld.z+.35+.5*cloudy)))*.8+(1.-smoothstep(.2,1.,abs(dWorld.x+.4)+.4*fine))*.4;
    float damp=smoothstep(2.6,4.1,dWorld.z+1.1*cloudy+.5*fine);
    float bend=texture2D(uSurface,dWorld.xz*.93+two).r-.5,crack=step(.93,two)*(1.-smoothstep(0.,.0014+pr,abs(pf.x*(one-.5)*3.+pf.y*.7+.12*bend+.05*(one-.5))));
    #ifdef PHOTO
      // every slab is a different piece of the picture, and some lie the other way round
      vec2 cut=pf/uPrint.x,far_=vec2(one,two)*7.31;cut=two>.5?cut:cut.yx*vec2(1.,-1.);
      vec2 cx=dFdx(dWorld.xz)/uPrint.x,cy=dFdy(dWorld.xz)/uPrint.x;if(two<=.5){cx=cx.yx*vec2(1.,-1.);cy=cy.yx*vec2(1.,-1.);}
      exposed=pow(textureGrad(uPhoto,cut+far_,cx,cy).rgb/uMean,vec3(uFade));vec3 rl=textureGrad(uRelief,cut+far_,cx,cy).rgb;coarse=rl.b;slope=vec3(rl.rg*2.-1.,1.);if(two<=.5)slope.xy=vec2(-slope.y,slope.x);slope.z=1.;
      diffuseColor.rgb*=exposed;exposed=vec3(1.);cloudy*=.6;fine*=.45;grit*=.0;
    #endif
    surfaceTint*=(1.+.22*(one-.5)+.34*cloudy+.22*fine+.30*grit)*(1.-.60*gap-.10*lip-.30*crack);
    surfaceTint*=mix(vec3(1.),vec3(1.09,1.02,.94),step(.7,two)*.7)*mix(vec3(1.),vec3(1.06,1.045,1.02),clamp(foot,0.,1.))*mix(vec3(1.),vec3(.66,.70,.70),damp);
    reflectivity+=-.10*clamp(foot,0.,1.)-.20*damp+.16*gap+.06*(one-.5);
    float close=1.-smoothstep(.0013,.0040,pr);
    relief+=.0011*(one-.5)*(pf.x*2.+pf.y*1.4)*4.+close*(-.0007*lip+.0006*grit);
    // paint, two coats, most of it still there
    float line=smoothstep(.052+pr,.052-pr,abs(dWorld.z+.93)),kept;{vec4 n1=fld(vec3(dWorld.xz*1.3,.2)),n2=fld(vec3(dWorld.xz*7.7,.6)),n3=fld(vec3(dWorld.xz*37.,.1));line*=smoothstep(.0,.25,(.052-abs(dWorld.z+.93))/.030+n2.r*.9-.15);kept=line*smoothstep(.70,.52,n1.r*.34+n2.g*.36+n3.r*.30+.10*lip)*(1.-.8*gap);}
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.63,.57),kept);surfaceTint=mix(surfaceTint,vec3(.80+.2*fine)+.24*(fld(vec3(dWorld.xz*3.1,.4)).g-.5),kept);
 #endif
 #ifdef BALLAST
    #ifndef PHOTO
    // Broken stone. Two sizes, each its own cell, its own colour and its own tilt.
    vec3 heap=vec3(0.);float shade=1.;vec2 lean=vec2(0.);
    for(int k=0;k<2;k++){
      vec2 u=dWorld.xz*(k==0?17.:31.)+float(k)*7.3,c0=floor(u),f0=fract(u);float d1=9.,d2=9.;vec2 who=c0,to=vec2(0.);
      for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 g=vec2(a,b),h=vec2(speckle(c0+g),speckle(c0+g+41.));vec2 r=g+h-f0;float d=dot(r,r);if(d<d1){d2=d1;d1=d;who=c0+g;to=r;}else if(d<d2)d2=d;}
      float seam=smoothstep(.02,.24,sqrt(d2)-sqrt(d1)),amt=k==0?1.:.45;
      shade*=mix(1.,(.32+.68*seam)*(.62+.76*speckle(who+5.)),amt);lean+=amt*(vec2(speckle(who+9.),speckle(who+21.))-.5);
      heap.x+=amt*(seam*.011-dot(to,to)*.006);
    }
    float near_=1.-smoothstep(.25,1.1,length(fwidth(dWorld.xz))*17.);
    surfaceTint*=mix(.55,shade,near_);relief+=near_*(heap.x+dot(lean,dWorld.xz)*.0)*1.;
    #endif
    // rust from the rails, oil down the middle
    surfaceTint*=mix(vec3(1.),vec3(1.12,.90,.74),.55*(1.-smoothstep(.12,.42,abs(abs(dWorld.z+3.65)-.75))));
    surfaceTint*=1.-.35*(1.-smoothstep(.1,.5,abs(dWorld.z+3.65)));
 #endif
 #ifdef SHEET
    // Corrugated iron. The waves are drawn, and go flat before they get too fine to draw.
    float wave=dWorld.x/.076*6.28318,keep=1.-smoothstep(.9,2.6,fwidth(wave)),rib_=cos(wave);
    float rust=texture2D(uSurface,dWorld.xz*vec2(.9,.11)+.3).r-.5,spot=texture2D(uSurface,dWorld.xz*.33).r-.5;
    relief+=.0075*rib_*keep;surfaceTint*=1.+.22*rib_*keep+.34*rust+.3*spot;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.075,.035),smoothstep(.10,.34,rust+.5*spot)*.55);
    // one sheet laps over the next
    float lap=abs(fract(dWorld.x/.836)-.5)*.836;surfaceTint*=1.-.45*(1.-smoothstep(.002,.004+fwidth(dWorld.x),lap));
 #endif
 #ifdef WASH
    // Cast, and left out in all weathers
    float brush=texture2D(uSurface,st*vec2(.21,.9)+.1).r-.5,patchy=texture2D(uSurface,st*.13+.6).r-.5,pore=texture2D(uSurface,st*2.7).r-.5;
    surfaceTint*=1.+.16*brush+.40*patchy+.20*pore;relief+=.0011*brush+.0009*pore;
    surfaceTint*=1.-.18*(1.-smoothstep(.0,.16+.2*brush,abs(dWorld.y)))*(1.-smoothstep(.3,.8,abs(wn.y)));
 #endif
 #ifdef COACH
    // Steel sheet under many coats. It is never flat; rain has drawn its lines down from every sill,
    // and what the wheels throw up has settled on the lower half.
    float side_=1.-smoothstep(.3,.8,abs(wn.y)),swell=.30*sin(st.x*1.71+1.4*sin(st.y*1.93))*sin(st.y*3.3+.7*sin(st.x*.63))+.16*sin(st.x*4.9+st.y*3.1);
    float broad=texture2D(uSurface,st*.09+.2).r-.5,chalk=texture2D(uSurface,st*vec2(.5,.6)).r-.5;
    float streak=texture2D(uSurface,vec2(st.x*1.13,st.y*.052+.2)).r-.5,thin=texture2D(uSurface,vec2(st.x*4.1,st.y*.11+.6)).r-.5;
    float dust=side_*(1.-smoothstep(.05,1.15+.6*broad,dWorld.y))*(.75+1.1*chalk);
    surfaceTint*=1.+.30*broad+.16*chalk+side_*(.26*streak+.07*thin);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.095,.078,.058),clamp(dust,0.,1.)*uJoint);
    // old paint goes grey where the sun gets at it
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*1.5+.010,.07+.3*max(0.,chalk));
    {
      // Along the car, folded in the middle, for both halves are alike. Water stands in the lower corners of every window and door,
      // gets under the paint there, and runs down brown.
      float mm=length(fwidth(dWorld)),fine=1.-smoothstep(.0008,.005,mm),x=mod(dWorld.x+3.35,20.);x=min(x,19.5-x);vec4 n1=fld(dWorld*1.1),n2=fld(dWorld*5.9+.3),n3=fld(dWorld*27.+n1.rgb*4.+n2.gbr*1.5);
      const vec3 HOLE[8]=vec3[8](vec3(2.33,.23,1.18),vec3(3.35,.66,.185),vec3(4.42,.23,1.18),vec3(5.26,.38,1.18),vec3(6.10,.38,1.18),vec3(7.00,.38,1.18),vec3(7.84,.38,1.18),vec3(8.68,.23,1.18));
      float weep=0.,sore=0.;for(int i=0;i<8;i++){vec3 q=HOLE[i];float d=abs(abs(x-q.x)-q.y),drop=q.z-dWorld.y;weep=max(weep,smoothstep(.045+.02*n2.r,.0,d+.018*(n2.g-.5))*smoothstep(-.01,.02,drop)*exp(-max(0.,drop)*(2.2+3.*n1.r)));sore=max(sore,smoothstep(.10,.0,length(vec2(d,drop-.02))));}
      weep*=side_;sore=max(sore,.8*smoothstep(.27,.15,dWorld.y))*side_;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.46,.34,.24)+vec3(.016,.008,.003),weep*(.35+.7*n2.r)*uJoint/.106*.85);
      float blister=smoothstep(.60,.70,n2.r*.42+n3.g*.34+.30*sore),bad=smoothstep(.70,.78,n2.r*.42+n3.g*.34+.30*sore);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.070,.026)*(.6+.8*n3.r),bad);relief+=.00028*blister-.00022*bad;reflectivity+=.5*bad;
      // stones thrown up from the bed, and hard brushes in the depot
      float stone_=smoothstep(.770,.785,n3.r*.5+fld(dWorld*13.+n1.gbr*3.).g*.5+.05*smoothstep(.9,.2,dWorld.y))*smoothstep(.50,.66,n2.r*.5+n1.g*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.32,.28),stone_*side_*.8);relief-=.0002*stone_;
      float wash_=hair(dWorld*vec3(.7,11.,4.),.012)*smoothstep(.45,.65,n1.g);diffuseColor.rgb*=1.+.14*wash_*side_;reflectivity+=.10*wash_+.10*(n2.g-.5);
      relief+=fine*.00006*(fld(dWorld*43.).r-.5)+.0010*(n1.r-.5);
    }
    relief+=.0019*swell*side_+.00004*thin;reflectivity+=.34*clamp(dust,0.,1.)+.16*chalk+.12*streak;
 #endif
 #ifdef LINO
    // Sheets a little under two metres long, marbled. Waxed every night: the wax is gone where people walk, and
    // has gone brown where the mop does not reach.
    vec3 car=(uCar*vec4(dWorld,1.)).xyz;float mm=length(fwidth(dWorld)),fine=1.-smoothstep(.0008,.005,mm);
    vec4 n1=fld(vec3(car.x*.83,.2,car.z*.61)),n2=fld(vec3(car.x*3.9,.5,car.z*2.7)),n3=fld(vec3(car.x*17.,.1,car.z*13.)),n4=fld(vec3(car.x*61.,.7,car.z*61.));
    float seam=abs(fract(car.z/1.82+.13)-.5)*1.82,ar=max(.0006,fwidth(car.z)*.6),cut=(1.-smoothstep(.0012,.0016+ar,seam))*min(1.,.0016/ar),lifted=smoothstep(.020,.0,seam)*n2.r;
    // where feet go: the aisle, and in front of every door
    float doorway_=min(min(abs(car.z),abs(car.z+6.4)),abs(car.z+12.8)),trod=max(1.-smoothstep(.13,.40,abs(car.x)+.16*(n1.r-.5)),smoothstep(.75,.35,doorway_+.2*(n1.g-.5))*smoothstep(1.36,1.1,abs(car.x)));
    float edge_=smoothstep(1.20,1.36,abs(car.x)+.10*(n2.g-.5))+smoothstep(.75,.62,doorway_)*0.+(1.-smoothstep(.75,.62,doorway_))*smoothstep(.075,.0,abs(abs(car.x)-.455)+.03*(n2.r-.5))*.8;
    surfaceTint=vec3(1.+.20*(n1.r-.5)+.22*(n2.r-.5)+.16*(n3.g-.5)+fine*(.26*(n4.a-.5)+.18*(n4.r-.5)));
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.30+vec3(.012,.012,.007),trod*(.45+.7*n2.g));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.070,.050,.026)*(.7+.6*n3.r),clamp(edge_*.72+.16*smoothstep(.55,.75,n1.g)*(1.-trod),0.,.85));
    // heels draw short black strokes, all more or less the way one walks
    float heel=(hair(vec3(car.x*7.+1.7*n1.r,.3,car.z*2.3),.030)*smoothstep(.62,.70,n2.g)+hair(vec3(car.x*5.,.8,car.z*6.1),.022)*smoothstep(.64,.72,n2.r))*(.35+.65*trod);
    diffuseColor.rgb*=1.-.62*clamp(heel,0.,1.);
    // a cup went over here once
    float spill=length((car.xz-vec2(.10,-4.35))*vec2(1.,.74))/.155+.55*(n2.r-.5);diffuseColor.rgb*=1.-.30*smoothstep(.10,.0,abs(spill-1.))-.12*smoothstep(1.,.9,spill);
    diffuseColor.rgb*=1.-.50*cut-.12*lifted;
    reflectivity=.13*trod*(.4+n2.g)+.26*(n2.r-.5)*n1.g+.20*heel+.34*clamp(edge_,0.,1.)+.2*cut-.05;relief=.0008*(n1.g-.5)+.00025*(n2.r-.5)-.0006*cut+.0007*lifted-fine*.00003*n4.r;
 #endif
 #ifdef MOQUETTE
    // Short pile, brushed every way by everybody who sat there. Where they sat it is flat, pale and shines;
    // in the folds it is as dark as on the first day. vRub: how much it was sat on, how near a seam it is.
    float sat=vRub.x,near_=vRub.y,mm=length(fwidth(dWorld));vec4 n1=fld(dWorld*1.31),n2=fld(dWorld*5.3+.4),n3=fld(dWorld*21.);
    float pile=1.-smoothstep(.0005,.0032,mm),tuft=(fld(dWorld*61.).r-.5)*.8+(n3.a-.5)*.5,row=cos(dot(st,vec2(.18,1.))/.0024*6.28318)*(1.-smoothstep(.25,.6,mm/.0024));
    float swept=smoothstep(.40,.60,n2.r*.62+n1.g*.38)-.5,blot=n1.r-.5,thin=smoothstep(.62,1.05,sat*.72+.46*(n2.g-.2)+.22*(n3.r-.5));
    surfaceTint=vec3(1.+.26*blot+.20*swept+.12*(n3.g-.5)+pile*(.50*tuft+.025*row));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.42,.45,.13)))*vec3(1.30,.99,.80)+.012,.06+.26*sat*(.55+.8*n2.g));diffuseColor.rgb*=1.+.16*sat;
    // down to the backing at the worst of it
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.285,.195,.130)*(.8+.4*n3.r+.35*row),thin*.30);
    diffuseColor.rgb*=1.-.50*near_*near_;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.45,.40),smoothstep(.56,.76,n1.g*.6+n2.r*.4)*.55);
    relief=pile*(.00036*tuft+.00003*row)+.00028*swept*(1.-near_)+.0016*near_*(n2.r-.5);
    reflectivity=-.13*sat+.06*swept-.05*thin;
    // seen along the pile it goes pale
    float along=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.6);diffuseColor.rgb+=vec3(.075,.044,.034)*along*(1.+1.4*swept)*(1.-.5*near_);
    // one corner has come open, and shows what is inside
    {vec3 q=(uCar*vec4(dWorld,1.)).xyz-vec3(.478,.428,-2.672);q.x*=.62;float r=length(q)+.030*(n2.r-.5)+.016*(n3.g-.5),open=smoothstep(.040,.036,r),frayed=smoothstep(.052,.040,r)-open;
      vec4 pore=fld(dWorld*37.);float hole=smoothstep(.34,.08,pore.b);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45+vec3(.05,.035,.022)*pore.a,clamp(frayed,0.,1.));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.60,.42,.17),vec3(.34,.19,.065),smoothstep(.25,.75,n3.r*.6+r*9.))*(1.-.55*hole),open);surfaceTint=mix(surfaceTint,vec3(1.),open);
      relief+=-.0060*smoothstep(.044,.030,r)-.0011*hole*open*pile;reflectivity+=.08*open;}
 #endif
 #ifdef ENAMEL
    // Sprayed on steel, many times. Up close it is the skin of an orange; bags, shoes and wet umbrellas have been at it.
    vec3 car=(uCar*vec4(dWorld,1.)).xyz;float mm=length(fwidth(dWorld)),fine=1.-smoothstep(.0007,.0045,mm);
    vec4 n1=fld(car*.93),n2=fld(car*4.7+.2),n3=fld(car*23.+n1.rgb*4.+n2.gbr*1.5);float wall=1.-smoothstep(.5,.85,abs(wn.y)),over=step(.5,-wn.y);
    surfaceTint=vec3(1.+.13*(n1.r-.5)+.08*(n2.g-.5)+.05*(n3.a-.5)*fine);
    relief=.0006*(n1.g-.5)+fine*(.000075*(fld(car*47.).r-.5));reflectivity=.16*(n1.r-.5)+.20*(n2.r-.5)*n1.g;
    // yellow from the smokers, who were allowed to until 1989
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.,.93,.77),(.25+.75*smoothstep(.6,2.1,car.y))*(.35+.6*n1.g));
    // scratches: across at the height of bags, any way further down
    float low=smoothstep(1.35,.55,car.y)*wall,line=scores(flat2(car,wn),.010);
    line=clamp(line,0.,1.)*low;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+.05,.55*line*step(.5,n1.r+.12));diffuseColor.rgb*=1.-.38*line*step(n1.r+.12,.5);relief-=.00005*line;reflectivity+=.18*line;
    // black rubber from the sides of shoes, and what the mop leaves above the floor
    float kick=smoothstep(.30,.04,car.y)*wall,scuff=smoothstep(.60,.72,fld(car*vec3(4.,15.,3.1)+.7+n1.rgb*.6).r)*smoothstep(.52,.12,car.y)*wall*smoothstep(.46,.62,n1.r*.5+n2.r*.5),tide=smoothstep(.09+.10*n2.g,.0,car.y)*wall;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.050,.046,.038),clamp(.55*scuff*n2.g+.24*kick*(.4+n2.r)+.62*tide,0.,.9));reflectivity+=.30*tide+.10*kick;
    // hands, where a hand goes
    float palm=smoothstep(.42,.70,n2.r*.6+n1.r*.4)*smoothstep(.34,.0,abs(car.y-1.18))*wall;diffuseColor.rgb*=1.-.15*palm;reflectivity-=.10*palm;
    // rain that got in, run down from the sills
    float run=smoothstep(.60,.78,fld(vec3(car.x*2.,car.y*.34,car.z*5.3+.4*n1.r)).g*.7+n1.g*.3)*(.5+.8*n2.r)*smoothstep(.45,.87,car.y)*step(car.y,.875)*wall*step(1.,abs(car.x));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.70,.58,.40),.60*run);
    // chips, down to the grey and in the middle to the iron
    float hit=n3.r*.45+n2.g*.35+fld(car*11.+n1.gbr*3.).g*.20+.05*low-.07*smoothstep(.62,.46,n1.g),chip=smoothstep(.705,.717,hit)*step(car.y,1.9)*wall,deep_=smoothstep(.732,.744,hit)*wall;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.29,.26),chip);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.052,.026),deep_);relief-=.00022*chip;reflectivity+=.25*chip;
    // the ceiling: dust that the vents blow out, in the direction they blow it
    if(over>.5){float v=mod(-car.z+3.35-3.1+.85,1.70)-.85,d=length(vec2(max(0.,abs(car.x)-.33),max(0.,abs(v)-.105)));float soot=exp(-d*7.5)*smoothstep(.30,.72,fld(car*vec3(1.4,1.,6.5)).r*.6+n2.g*.4);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.38,.33),clamp(soot*.95,0.,.8));diffuseColor.rgb*=1.-.10*smoothstep(.5,.75,n1.g);reflectivity+=.22*soot;}
 #endif
 #ifdef PHOTO
   {
     vec3 an=abs(wn);bool flat_=an.y>max(an.z,an.x),side_x=!flat_&&an.x>an.z;
     alongU=side_x?vec3(0.,0.,1.):vec3(1.,0.,0.);alongV=flat_?vec3(0.,0.,1.):vec3(0.,1.,0.);
     #if !defined(PAVE)
     if(uPrint.y>.5){
       // timber: the grain runs the length of the piece, whichever way that is
       vec3 g=uPrint.y<1.5?vec3(1.,0.,0.):uPrint.y<2.5?vec3(0.,1.,0.):vec3(0.,0.,1.);
       if(abs(dot(g,alongU))>.5){alongU=alongV;alongV=g;}
     }
     vec2 q=vec2(dot(dWorld,alongU),dot(dWorld,alongV))/uPrint.x,gx=dFdx(q),gy=dFdy(q);float gap_=0.;
     if(uPrint.z>.5){
       float n=uPrint.z,b=floor(q.x*n),f=fract(q.x*n),pick=floor(speckle(vec2(b,floor(dot(dWorld,wn)*4.)+7.))*7.999);
       // one board after another, each from another place in the picture; on timber only the face of a board
       if(uPrint.y>.5)f=.16+.68*f;else gap_=1.-smoothstep(.010,.030+fwidth(q.x)*n,min(f,1.-f));
       q=vec2((pick+f)/n,q.y+speckle(vec2(b,3.))*.83);
     }
     exposed=pow(textureGrad(uPhoto,q,gx,gy).rgb/uMean,vec3(uFade))*(1.-.7*gap_);vec3 rl=textureGrad(uRelief,q,gx,gy).rgb;coarse=rl.b;slope=vec3(rl.rg*2.-1.,1.);
     surfaceTint=mix(vec3(1.),surfaceTint,.45);
     #endif
     diffuseColor.rgb*=exposed;roughnessFactor*=coarse/.75;
     wn=normalize(wn+(alongU*slope.x+alongV*slope.y)*uPrint.w);
     normal=normalize((viewMatrix*vec4(wn,0.)).xyz);
   }
 #endif
 diffuseColor.rgb*=surfaceTint;
 roughnessFactor=clamp(roughnessFactor+reflectivity,.075,.99);
 normal=reliefNormal(normal,-vViewPosition,relief);
`
// finishes that are worn with the noise of patina.js on top of their scan
const WORN=new Set(['moquette','enamel','lino','coach','pave'])
export function decorate(m,uniforms,finish=null,plan=null){
  if(m.userData.hasGI||!m.isMeshStandardMaterial)return
  m.userData.hasGI=true
  const old=m.onBeforeCompile,oldKey=m.customProgramCacheKey()
  const kind=finish?.kind||(m.userData.useAtlas?'chart':'object')
  const [name,...recipe]=finishes[kind]||finishes.lime
  if(kind==='moquette')(m.defines??={}).RUBBED=''
  const patina=!finish&&m.userData.patina||null,field=patina||WORN.has(kind),rubbed=m.defines?.RUBBED!==undefined,deep=!!(field&&uniforms.uDeep?.value)
  const surface=finish?scan(name):null,seen=finish?.photo&&typeof document!=='undefined'?photo(finish.photo.name):null
  m.onBeforeCompile=function(shader,renderer){
    old.call(this,shader,renderer)
    Object.assign(shader.uniforms,uniforms)
    if(field)Object.assign(shader.uniforms,fieldUniforms(uniforms),patina?.uniforms)
    if(finish){
      shader.uniforms.uSurface={value:surface}
      shader.uniforms.uFinish={value:new T.Vector4(...recipe)}
      shader.uniforms.uJoint={value:finish.spacing||.106}
      if(seen){const {name,size=1.6,grain=0,boards=0,depth=1,contrast=1}=finish.photo;shader.uniforms.uFade={value:contrast};shader.uniforms.uPhoto={value:seen.colour};shader.uniforms.uRelief={value:seen.relief};shader.uniforms.uMean={value:new T.Vector3(...MEAN[name])};shader.uniforms.uPrint={value:new T.Vector4(size,grain,boards,depth)}}
    }
    shader.vertexShader='varying vec3 dWorld;varying vec2 dAtlas;\n'+(rubbed?'attribute vec4 rub;varying vec4 vRub;\n':'')+(patina?'varying vec3 vOwn;\n':'')+shader.vertexShader
      .replace('#include <project_vertex>',`
        vec4 dPos=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          dPos=instanceMatrix*dPos;
        #endif
        dWorld=(modelMatrix*dPos).xyz;
        dAtlas=${finish||m.userData.useAtlas?'uv':'vec2(-1.)'};
        ${rubbed?'vRub=rub;':''}
        ${patina?`vOwn=position;
        #ifdef USE_INSTANCING
          vOwn+=instanceMatrix[3].xyz*3.7;
        #endif`:''}
        #include <project_vertex>
      `)
    shader.fragmentShader=(deep?'#define DEEP\n':'')+(uniforms.uLampVol?shared.replace('MORELIGHT','+uLamp*unpackLight(texture(uLampVol,pos).rgb)').replace('vec3 unpackLight','uniform highp sampler3D uLampVol;uniform float uLamp;\nvec3 unpackLight'):shared.replace('MORELIGHT',''))+(rubbed?'varying vec4 vRub;\n':'')+(patina?patina.head:field?FIELD:'')+(uniforms.uDay?HOURS:'')+(finish?'\n#define '+kind.toUpperCase()+(seen?'\n#define PHOTO':'')+'\n'+details:'')+shader.fragmentShader
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(finish?pattern:patina?patina.body:''))
      .replace('#include <lights_fragment_maps>',`
        vec3 worldN=normalize(inverseTransformDirection(normal,viewMatrix));
        vec3 diffuseField;
        if(dAtlas.x>=0.)
          diffuseField=unpackLight(texture2D(uSkyLM,dAtlas).rgb)+uBounce*unpackLight(texture2D(uBounceLM,dAtlas).rgb);
        else diffuseField=lightField(dWorld,worldN);
        ${uniforms.uDay?'diffuseField=diffuseField*uDay*hourTint(dWorld.z)+uNight*(.36+.64*max(0.,dot(worldN,vec3(.86,-.42,-.29))))*(.40+.60*smoothstep(-2.7,2.7,dWorld.x))+vec3(.0016,.0105,.0032)*uGreen*max(0.,worldN.y+.35);':''}
        ${deep?'float leaning=leanTo(dWorld,normalize(inverseTransformDirection(nonPerturbedNormal,viewMatrix)),worldN);':''}
        irradiance+=PI*diffuseField${deep?'*leaning':''};
        #include <lights_fragment_maps>
        #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
           iblIrradiance=vec3(0.);
        #endif
      `)
    if(kind==='vinyl'||kind==='smoke')shader.fragmentShader=shader.fragmentShader
      .replace('#include <envmap_physical_pars_fragment>',kind==='vinyl'?parallax('.78',.64):parallax('.945',2.6))
    if(kind==='opal')shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      // Prismatic cover, heat tint at the ballast and four broad tubes above.
      float diffuserX=dWorld.x;
      if(dWorld.z<1.55)diffuserX+=1.18;
      if(dWorld.z<-.9)diffuserX-=1.58;
      if(dWorld.z<-3.1)diffuserX+=.66;
      if(dWorld.z<-6.1)diffuserX-=1.02;
      if(dWorld.z<-9.5)diffuserX+=1.28;
      if(dWorld.z<-12.3)diffuserX-=.52;
      float tube=.88-.093*cos(diffuserX*26.71);
      totalEmissiveRadiance*=tube*(.91+.12*prism+.13*readout.r)*(1.-.33*smoothstep(.421,.482,abs(diffuserX)));
    `)
    if(kind==='vinyl')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Reflected rectangular diffusers. Compute the hit on the physical
      // ceiling plane, so glints travel over the creases with the viewer.
      vec3 reflected=reflect(normalize(dWorld-cameraPosition),normalize(inverseTransformDirection(normalize(mix(normal,taut,.85)),viewMatrix)));
      // The flatter it comes in, the further off it strikes, and the wider every crease and every pixel sweeps the
      // ceiling: the lamp goes soft by as much, or the wrinkles break up into dashes.
      float rise=max(.05,reflected.y);
      vec2 h=dWorld.xz+reflected.xz*((3.215-dWorld.y)/rise),swept=min(fwidth(h),6.);
      if(reflected.y>.05){
        float near_=.245+.081/rise,far_=.05*(3.215-dWorld.y)/(rise*rise),blur=near_+far_*far_+dot(swept,swept);
        float glint=softPanel(h,vec2(0.,2.83),blur)+softPanel(h,vec2(-1.18,.22),blur)
          +softPanel(h,vec2(.4,-2.24),blur)+softPanel(h,vec2(-.26,-5.41),blur)
          +softPanel(h,vec2(.76,-8.49),blur)+softPanel(h,vec2(-.52,-11.41),blur)
          +softPanel(h,vec2(0.,-14.24),blur);
        outgoingLight+=vec3(.214,.178,.151)*glint*sqrt(near_/blur)*smoothstep(.05,.24,reflected.y)*(.7+reflected.y);
      }
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=>oldKey+'-transport-'+kind+(seen?'-photo':'')+(patina?'-'+patina.key:'')
}
