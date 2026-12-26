import * as T from 'three'

// What is flat in this room: posters, the windows that open, the floor, and the places where there is no wall.
// The posters are drawn live (webcoreLive.js); here they are hung, lit, broken and touched.
import {ATLAS,HIGH,PAGES} from './webcoreAtlas.js'
export const POPS=6,RINGS=6
// all pages share one picture: lower left corner and size in it
export const frame=id=>{const r=PAGES[id];return r?[r[0]/ATLAS,1-(r[1]+r[3])/HIGH,r[2]/ATLAS,r[3]/HIGH]:[0,0,0,0]}
// the finished pages as a still: for what is printed on boxes, and until the live ones are there
export async function openAtlas(){
  const file=await fetch(import.meta.env.BASE_URL+'webcore/pages.webp').then(r=>r.blob())
  const x=new T.Texture(await createImageBitmap(file,{imageOrientation:'flipY',premultiplyAlpha:'none'}))
  Object.assign(x,{flipY:false,colorSpace:T.SRGBColorSpace,minFilter:T.LinearMipmapLinearFilter,anisotropy:4,needsUpdate:true});page.print.value=page.atlas.value=x;return x
}
export const page={atlas:{value:null},print:{value:null},oakMap:{value:null},oakNr:{value:null},paper:{value:null},t:{value:0},nudge:{value:new T.Vector4()},eye:{value:new T.Vector3()},still:{value:0},travel:{value:new T.Vector3()}, // metres walked in one exposure
  // somebody touched something that is not there: where, and when
  ring:{value:Array.from({length:RINGS},()=>new T.Vector4(0,-9,0,-99))},
  // open pop-ups, for the shadow they drop on the page: wall sign, z, y, reach / half size
  pop:{value:Array.from({length:POPS},()=>new T.Vector4())},popSize:{value:Array.from({length:POPS},()=>new T.Vector2())}}
let turn=0;export const touch=(x,y,z)=>page.ring.value[turn++%RINGS].set(x,y,z,page.t.value)
const NOISE=`
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`
// The floor changes three times, always by whole squares of 0.6 m: her boards, the grid of the net, and at the
// far end the tiles somebody really laid. webcoreGarden.js plants by the same functions.
export const SOIL=NOISE+`
float soil(vec2 w){float d=length(max(abs(w-vec2(-3.4,-11.5))-vec2(.6,2.),vec2(0.))*vec2(1.,.8));return smoothstep(.16,-.12,d-.95*(vn(w*1.5)*.72+vn(w*7.)*.28)-.62);}
vec2 square(vec2 w){return floor((w+vec2(2.7,15.2))/.6);}
float board(vec2 w){vec2 c=square(w);return step(h1(c*.37+3.1),smoothstep(1.2,4.6,c.y*.6-14.9));}
float tile(vec2 w){vec2 c=square(w),m=(c+.5)*.6-vec2(2.7,15.2);return step(h1(c*.41+5.3),smoothstep(-6.2,-9.2,m.y+.30*(m.x+2.7))+.001);}
// eight-sided tiles of 15 cm with a small square between them. x: 0 joint, 1 tile, 2 square; y: metres to its edge; zw: its middle
vec4 piece(vec2 w){const float S=.15;vec2 g=w/S,i=floor(g),f=g-i-.5,a=abs(f);float o=max(max(a.x,a.y)-.486,(a.x+a.y-.757)*.7071),d=(.780-a.x-a.y)*.7071;return o<0.?vec4(1.,-o*S,(i+.5)*S):d<0.?vec4(2.,-d*S,(i+step(0.,f))*S):vec4(0.,0.,w);}
// a tile is there or it is not
float missing(vec4 p,vec2 w){return p.x<.5?step(.62,soil(w)):step(.5,soil(p.zw)+(h1(floor(p.zw*37.+.5))-.5)*.35);}
// one plank: x its number, y a tone of its own, z grain, w the joint
vec4 plank(vec2 w){float row=floor(w.x/.12),len=w.y/1.35+h1(vec2(row,7.)),tone=h1(vec2(row,floor(len)));
 float wx=fwidth(w.x/.12),wz=fwidth(len),gap=smoothstep(.482-wx,.5,abs(fract(w.x/.12)-.5))*min(1.,.03/wx)+smoothstep(.4985-wz,.5,abs(fract(len)-.5))*min(1.,.003/wz);return vec4(tone,0.,0.,min(1.,gap));}`
export const PICTURE=SOIL+`
uniform float t,still;uniform vec3 eye,travel;varying vec3 vRoom;
uniform sampler2D atlas,oakMap,oakNr,paper;varying vec4 vRect;
const vec3 INK=vec3(.0008,.0012,.006),ULT=vec3(.010,.020,1.),BLU=vec3(.03,.14,1.),ICE=vec3(.40,.70,1.);
vec3 drawn(vec2 m,vec2 sz){vec2 q=clamp(m/sz,.002,.998),dx=dFdx(m/sz)*vRect.zw,dy=dFdy(m/sz)*vRect.zw;return textureGrad(atlas,vRect.xy+q*vRect.zw,dx,dy).rgb;}
// lines every 0.6 m, never thinner than what the eye can hold still
float wires(vec2 w,vec2 fw,float W){vec2 f=abs(fract(w/.6+.5)-.5)*.6,a=fw*.8+.0006,k=(1.-smoothstep(vec2(W),vec2(W)+a*1.6,f))*min(vec2(1.),W*2.2/a);return max(k.x,k.y);}
// parcels on their way along the lines
float sent(vec2 w){vec2 c=floor(w/.6+.5),f=abs(fract(w/.6+.5)-.5)*.6;float a=fract(w.y*.11+t*.21+h1(vec2(c.x,3.))),b=fract(w.x*.11-t*.17+h1(vec2(c.y,8.)));return max(exp(-a*26.)*step(f.x,.007)*step(.55,h1(vec2(c.x,1.))),exp(-b*26.)*step(f.y,.007)*step(.55,h1(vec2(c.y,2.))));}
// behind the wall that is not there: the same grid, floor, ceiling, and a far side
vec3 beyond(vec3 n){vec3 r=vRoom-eye;float wall=dot(n,vRoom),side=abs(n.x);vec3 lo=vec3(0.);
  float tf=((r.y<0.?0.:${'3.6'})-eye.y)/(abs(r.y)<1e-4?1e-4:r.y),tb=(wall-9.-dot(n,eye))/dot(n,r);vec3 a=eye+r*tf,b=eye+r*tb;vec2 ua=a.xz+vec2(2.7,15.2),ub=vec2(side>.5?b.z+15.2:b.x+2.7,b.y);
  vec2 fa=fwidth(ua),fb=fwidth(ub);bool up=tf<tb;vec3 h=up?a:b;float deep=max(0.,wall-dot(n,h)),k=up?wires(ua,fa,.004):wires(ub,fb,.004),s=up?sent(ua):0.,fog=exp(-deep*.20);
  vec3 c=mix(vec3(.004,.012,.17),vec3(.002,.004,.030),fog);if(!up)c+=vec3(.004,.02,.26)*exp(-abs(b.y-1.2)*1.1);
  return c+(k*mix(BLU*.9,ICE*.8,.22)*(up&&r.y>0.?.45:1.)+s*ICE*1.2)*fog;}
`
// Her wallpaper ends square by square: some squares have gone over into pixels, some are already the net, and a few
// pixels are still left where the net has begun. Past two metres and a half there is only the blue.
export const HERS=`
// 1: this square of 0.3 m already glows; 0: it is still paper. Both sides of the seam ask the same
float woven(vec2 h){return step(h1(h*.77+1.31),smoothstep(3.6,11.4,h.x*.5+(h1(floor(h*.5)*.61+4.)-.5)*2.4));}
float came(vec3 at){vec2 h=floor(vec2(8.8-at.z,at.y)/.3);return step(h1(h*.531+2.7),.62*smoothstep(11.6,7.6,h.x*.5));}
vec3 ground(vec3 at){vec2 w=vec2(8.8-at.z,at.y)/.6,h=floor(w*2.);float n=h1(h*.29+9.1)<smoothstep(8.,11.,w.x)*.8?10.:80.;
 vec3 p=n<79.?textureLod(paper,(floor(w*n)+.5)/n,0.).rgb:textureGrad(paper,w,dFdx(w),dFdy(w)).rgb;return p*vec3(.60,.58,1.)*.24;}
`
// info: picture, seed, lit, centre along the room + 100 (0: measure per pixel)
// cell: metres from the lower left corner, size in metres
export function pageMaterial({baked=false,color='#c9c9d6'}={}){
  const m=new T.MeshStandardMaterial({color,roughness:.42,metalness:.03,flatShading:!baked})
  m.userData.useAtlas=baked;m.userData.page=true
  m.onBeforeCompile=s=>{
    for(const k of ['atlas','paper','oakMap','oakNr','nudge','t','eye','travel','pop','popSize','ring','still'])s.uniforms[k]=page[k]
    s.vertexShader='uniform vec4 nudge;attribute vec4 info,rect;varying vec4 vRect;varying vec4 vI;varying vec4 vCell;varying vec3 vFace,vRoom;\n'+(baked?'attribute vec4 cell;\n':'')+
      s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vI=info;vRect=rect;vFace=normal;
      ${baked?'vCell=cell;':'vec2 sz=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));vCell=vec4((position.xy+.5)*sz,sz);'}
      vec4 rp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        rp=instanceMatrix*rp;
      #endif
      vRoom=(modelMatrix*rp).xyz;`).replace('#include <project_vertex>',`#include <project_vertex>
      if(nudge.y>0.&&info.x>11.5){ // somebody rang
        float hold=vRoom.x<-1.2?smoothstep(1.2,-7.4,vRoom.z):0.,k=nudge.y*(1.-smoothstep(1.5,8.,abs(vRoom.z-nudge.x)))*(1.-hold);
        mvPosition.xyz+=mat3(viewMatrix)*vec3(abs(vRoom.x)<2.?nudge.z:0.,nudge.w,nudge.z)*k;gl_Position=projectionMatrix*mvPosition;}`)
    s.fragmentShader=`varying vec4 vI,vCell;varying vec3 vFace;uniform vec4 pop[${POPS}],ring[${RINGS}];uniform vec2 popSize[${POPS}];\n`+PICTURE+HERS+
      s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 glow=vec3(0.);float rough=-1.,high=0.,net=0.;vec2 lean=vec2(0.);
      ${baked?'if(vI.x>-.5){vec3 nn=vFace;':'if(vFace.z>.5&&vI.x>-.5){vec3 nn=normalize(cross(dFdx(vRoom),dFdy(vRoom)));'}
        vec2 m=vCell.xy,sz=vCell.zw;int id=int(vI.x+.5);
        // Where something real stands in something that is not, the picture breaks up into its pixels round it. So it does
        // for the visitor, and a knock or a footstep runs out in a ring
        float real=0.,wave=0.;vec2 pc=floor(m/.03);
        {float a=max(solid(vRoom+nn*.045,.4),solid(vRoom+nn*.12,1.));real=smoothstep(.05,.55,a)*(id==11?.55:1.);if(id!=11)real=max(real,.9-smoothstep(.45,.95,distance(eye,vRoom)));
         vec3 pw=(floor(vRoom/.04)+.5)*.04;for(int i=0;i<${RINGS};i++){float age=t-ring[i].w;if(age>1.8||age<0.)continue;float d=distance(pw,ring[i].xyz)-age*1.7;wave+=exp(-d*d*150.)*exp(-age*2.4);}}
        float cell=h1(pc*.713+floor(t*3.*(1.-still)+h1(pc)*3.)*.37);
        if(id==11){
          vec2 w=vRoom.xz,fw=fwidth(w);
          if(tile(w)>.5){ // laid by hand, a long time ago
            vec4 p=piece(w);float ground=soil(w),dirt=smoothstep(1.,0.,length(max(abs(w-vec2(-3.4,-11.5))-vec2(.6,2.),vec2(0.)))/3.4),one=h1(floor(p.zw*37.+.5)),far=smoothstep(.004,.030,max(fw.x,fw.y)),n1=vn(w*31.),n2=vn(w*7.),n3=vn(w*110.);
            vec3 body=p.x>1.5?vec3(.030,.055,.170)*(.7+.6*one):mix(vec3(.36,.355,.33),vec3(.45,.44,.405),one)*(.90+.16*n2);body=mix(body,body*vec3(.62,.56,.44),smoothstep(.35,.95,dirt*.7+n2*.5-.12));
            float crack=0.;if(one<.04+.13*dirt&&p.x<1.5){vec2 v=(w-p.zw)*9.;float c=v.x*cos(one*40.)+v.y*sin(one*40.)+.55*(vn(w*24.+one*9.)-.5);crack=1.-smoothstep(.0,.028+fw.x*14.,abs(c+.12*(n3-.5)));}
            float edge=smoothstep(0.,.0035,p.y);vec3 joint=mix(vec3(.17,.155,.13),vec3(.055,.085,.022),smoothstep(.35,.75,dirt+n2*.4-.15))*(.7+.6*n3);
            vec3 c=mix(joint,body*(.80+.20*edge),p.x>.5?1.:0.);c=mix(c,vec3(.09,.08,.065),crack*.85);rough=p.x>.5?mix(.20,.52,clamp(dirt*.6+n1*.35,0.,1.)):.95;high=(p.x>.5?edge*.0012-crack*.001:-.0016)*(1.-far);
            c=mix(c,vec3(.325,.325,.315)*mix(vec3(1.),vec3(.78,.72,.6),dirt),far*.75);
            float g=missing(p,w);if(g>.5){ // bedding and earth where tiles have come up
              float lit=missing(piece(w+vec2(.012,.010)),w+vec2(.012,.010));c=mix(mix(vec3(.115,.082,.050),vec3(.190,.145,.095),n1),mix(vec3(.040,.072,.014),vec3(.085,.135,.028),n3),smoothstep(.22,.55,n2+ground*.35))*(.55+.75*vn(w*190.));c*=mix(.32,1.,lit);rough=1.;high=-.012+.006*n1+.002*n3;}
            diffuseColor.rgb=c;
          }else if(board(w)>.5){
            // the same photographed oak as the desks of carriage 06, stained dark; every board is cut from another place of it
            vec4 q=plank(w);float row=floor(w.x/.12),one=floor(w.y/1.35+h1(vec2(row,7.)));vec2 cut=vec2(h1(vec2(row+3.,one)),h1(vec2(row,one+11.)));
            float turn=cut.y>.5?1.:-1.;vec2 ou=vec2(fract(w.x/.12)*.1333+cut.x,w.y/.9*turn+cut.y*5.),ox=dFdx(w)/.9,oy=dFdy(w)/.9;
            vec3 tx=textureGrad(oakMap,ou,ox,oy).rgb;vec3 nr=textureGrad(oakNr,ou,ox,oy).rgb;float foot=vn(w*1.7)*.6+vn(w*5.3)*.4;
            diffuseColor.rgb=mix(vec3(.150,.092,.062),vec3(.235,.152,.104),q.x)*pow(tx,vec3(2.1))*1.45*(.86+.28*foot)*(1.-.78*q.w);
            lean=(nr.xy*2.-1.)*vec2(1.,-turn);rough=clamp(.44*nr.b*2.*(.80+.5*foot)+.35*q.w,.16,1.);high=-q.w*.0011;
          }else{ // the net has a floor of its own: black glass with lines in it
            vec2 g=w+vec2(2.7,15.2),f2=fw+abs(travel.xz)*.5;float k=wires(g,f2,.0026);diffuseColor.rgb=vec3(.005,.008,.042);rough=.14;net=1.;glow=BLU*k*.55+ICE*sent(g)*.8;
            float e=real*step(cell,real*.8)+wave*step(.35,cell);glow+=mix(BLU,ICE,cell)*e*.75;
          }
        }else if(id==10){vec2 e=min(m,sz-m);diffuseColor.rgb=vec3(.7);glow=vec3(.72,.95,1.5)*mix(.55,1.,smoothstep(.0,.05,min(e.x,e.y)));
        }else if(id==1){
          glow=beyond(nn);diffuseColor.rgb=vec3(.002,.003,.012);rough=.10;
          if(nn.x>.5&&vRoom.z>1.){vec3 b=ground(vRoom);float a=came(vRoom);glow=mix(glow,b,a);diffuseColor.rgb=mix(diffuseColor.rgb,b*.3,a);rough=mix(rough,.5,a);}
          glow+=mix(BLU,ICE,cell)*(real*step(cell,real*.7)+wave*step(.3,cell))*.8;
        }else{
          // Failure, not motion: most of the time a page is sound. Then for half a second it is not, twelve wrong pictures
          // a second, each one frozen; and it is sound again as if nothing had been.
          float hurt=vRoom.x<0.?smoothstep(4.,-6.,vRoom.z):.35,T=floor(t*12.),S=floor(t*.36+vI.y*7.),ph=fract(t*.36+vI.y*7.);vec2 q=m;float split=0.,hiss=0.,wrong=0.;
          bool bad=still<.5&&h1(vec2(S,vI.y*91.))<.35+.45*hurt&&ph<.10+.22*hurt&&h1(vec2(T,vI.y*13.))<.72;
          if(bad){
            float tall=.05+.30*h1(vec2(T,2.)),band=floor((m.y+h1(vec2(T,1.))*.5)/tall),n=h1(vec2(band*.71+vI.y,T*.31));
            if(n<.34){float row=floor(m.y/.028)*step(.6,h1(vec2(band,T+4.)));q.x+=(h1(vec2(band*3.1+row,T+2.))-.5)*sz.x*.55;split=.045*sz.x*(h1(vec2(band,T+9.))-.3);}
            else if(n>.93)hiss=1.;
            float a=h1(vec2(S,5.))*sz.x*.8;if(h1(vec2(S,6.))<.55&&m.x>a&&m.x<a+sz.x*.24)q.y=max(q.y,sz.y*(.25+.6*h1(vec2(floor(T/4.),7.)))); // a column that only repeats its last line
            vec2 b=floor(m/vec2(.18,.09));if(h1(b*.37+vec2(floor(T/3.),vI.y*5.))<.09){q=(floor(q/.03)+.5)*.03+(vec2(h1(b+T),h1(b-T))-.5)*sz;wrong=1.;}
            q=mod(q,sz);
          }
          if(cell<real*.8)q=(pc+.5)*.03;
          vec3 px=drawn(q,sz);if(split!=0.){px=vec3(drawn(mod(q+vec2(split,0.),sz),sz).r,px.g,drawn(mod(q-vec2(split,0.),sz),sz).b);}
          if(hiss>.5){float z=h1(floor(m/.012)+T*3.7);px=mix(INK,ICE,z*z);}
          {float d=abs(m.x-sz.x*(.08+.84*h1(vec2(vI.y,3.)))),dead=step(d,.0035)*step(h1(vec2(vI.y,8.)),.25+.7*hurt);px=mix(px,ICE*.8,dead*.8);} // a line of dead cells
          px=mix(px,vec3(dot(px,vec3(.25,.55,.2)))*vec3(.8,.9,1.15),smoothstep(.55,1.,hurt)*.35);
          if(cell<real*.8)px=cell<real*.22?ICE*.9:cell<real*.42?INK:px;
          px+=mix(BLU,ICE,cell)*wave*step(.3,cell)*.9;
          glow=px*.92*(.94+.06*step(.5,fract(m.y*90.)));diffuseColor.rgb=px*.18+.004;rough=.26;
        }
        ${baked?`float shade=1.;
        for(int i=0;i<${POPS};i++){vec4 w=pop[i];if(w.w<.01||w.x*vRoom.x<0.)continue;
          vec2 d=abs(vRoom.zy-vec2(w.y,w.z-.5*w.w))-popSize[i];float sd=length(max(d,0.))+min(max(d.x,d.y),0.),bl=.03+.42*w.w;
          shade*=1.-.62*(1.-smoothstep(-bl,bl,sd));}
        diffuseColor.rgb*=shade;glow*=mix(1.,shade,.6);`:''}
      }`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=glow;')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n if(rough>=0.)roughnessFactor=rough;')
      .replace('#include <aomap_fragment>','if(net>.5)reflectedLight.directSpecular*=.05; // the reflection is drawn, a glint of the sun on top would only burn a hole\n#include <aomap_fragment>')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        if(vI.x>10.5&&vI.x<11.5){normal=normalize(normal+(viewMatrix*vec4(lean.x*1.1,0.,lean.y*1.1,0.)).xyz);vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),u=cross(b,normal),v=cross(normal,a);float D=dot(a,u);normal=normalize(normal-(u*clamp(dFdx(high),-.004,.004)+v*clamp(dFdy(high),-.004,.004))*sign(D)/max(1e-9,abs(D))*(1.-smoothstep(2.,6.,length(vViewPosition))));}`)
  }
  m.customProgramCacheKey=()=>'webcore page 15 '+baked
  return m
}
// boxes whose +z face is a window: [{at,size,yaw,pitch,page,seed}]
export function windows(list,color,shape){
  const g=shape||new T.BoxGeometry(1,1,1),r=new Float32Array(list.length*4),i=new T.InstancedMesh(g,pageMaterial({color}),list.length),a=new Float32Array(list.length*4),o=new T.Object3D()
  list.forEach((p,n)=>{o.position.set(...p.at);o.rotation.set(p.pitch||0,p.yaw||0,p.roll||0);o.scale.set(...p.size);o.updateMatrix();i.setMatrixAt(n,o.matrix);r.set(p.rect||frame(p.page),n*4);a.set([p.id??12,p.seed??.3,.25,p.world?100+p.at[2]:0],n*4)})
  g.setAttribute('rect',new T.InstancedBufferAttribute(r,4))
  g.setAttribute('info',new T.InstancedBufferAttribute(a,4));i.castShadow=i.receiveShadow=true;i.frustumCulled=false
  return i
}
