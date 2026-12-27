import * as T from 'three'
import {WIDTH,HEIGHT} from './webcorePlan.js'
import {AT,WIDE,HIGH,desk} from './webcorePixel.js'
import {page} from './webcorePage.js'
import {GAMES} from './webcoreY2K.js'
import {violets,hers,HEAD} from './webcoreViolets.js'
import HERS from './webcoreHers.json'

// Old windows, one over the other, stuck flat to the walls. Whoever comes near sets them off: they jump up one after the
// other, at once and without grace, as windows did then, the front ones furthest; when one has gone they are gone as fast.
// Only the window in front has a coloured title. A tap brings another one to the front, the front one goes to the back.
// Close to the eye they fall apart into pixels, so nobody has to walk through them.
const HW=WIDTH/2,BEAT=.085,NEAR=1.75,FAR=2.7
// whether something at this distance along the carriage is up: it takes less to stay up than to get up
export const called=(up,d)=>Math.abs(d)<(up?FAR:NEAR)
// the first instant is a little too far out
export const jump=(age)=>age<.06?1.16:1
// The wall is blue and stays so. They hang in front of it, over the gaps between the posters, with air behind them and a
// shadow on the wall: nowhere more than a quarter of it is covered.
export const AIR=.115
// wall, z, height, step from one to the next [along, up], millimetres a pixel, windows from back to front
// these keep their size, whatever they lie behind
const BIG={paint:3.7,files:3.6,note:3.8}
const HEAPS=[
  ['L',3.45,3.04,[-.17,-.10],3.6,['files','error']],
  ['L',-.10,.98,[-.17,.07],3.5,['days','mail','friends']],
  ['L',-4.05,2.30,[-.13,-.10],4.0,['error','error','memory','error']],
  ['L',-4.62,1.42,[0,0],2.5,['flower']],
  ['L',-8.11,1.72,[-.20,.05],2.8,['note','guest']],
  ['R',2.60,2.30,[-.11,-.10],3.2,['dial','files','copy']],
  ['R',-1.14,2.30,[-.12,-.11],3.8,['days','note']],
  ['R',-7.36,2.58,[-.13,-.10],3.7,['copy','paint','memory','leave']],
  ['R',-10.10,1.62,[-.11,-.11],3.8,['note','mail','mail','mail']]
]
// the soft shadow one of them drops on what is behind it
const B=.07
export const shade=many=>new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`${many?'attribute':'uniform'} vec2 size;varying vec2 q,z;void main(){z=size;q=(uv-.5)*(size+.28);gl_Position=projectionMatrix*viewMatrix*modelMatrix*${many?'instanceMatrix*':''}vec4(position,1.);}`,
  uniforms:many?{}:{size:{value:new T.Vector2()}},fragmentShader:`varying vec2 q,z;void main(){vec2 d=abs(q)-z*.5+${B};float s=length(max(d,0.))+min(max(d.x,d.y),0.);gl_FragColor=vec4(.002,.002,.02,.72*(1.-smoothstep(-.02,${(B*2).toFixed(2)},s)));}`})
export function windowShadow(w,h){
  const d=new T.Mesh(new T.PlaneGeometry(w+.28,h+.28),shade(false))
  d.material.uniforms.size.value.set(w,h);d.name='視窗的影子';d.userData.loose=true
  return d
}
export function stacks(scene,still){
  const list=[],heaps=[]
  for(const [wall,z,v,[a,u],size,names] of HEAPS){const h={wall,of:[]};names.forEach((n,i)=>{const [,,w,k]=AT[n],mm=BIG[n]||size;h.of.push({n,W:w*mm/1000,H:k*mm/1000,wall,s:wall==='L'?-1:1,i,y:v,z,a,u,m:(names.length-1)/2,k:0,v:0})});list.push(...h.of);heaps.push(h)}
  // what the messenger says when one has knocked (webcoreToys.js)
  const chat={n:'knock',W:AT.knock[2]*.0040,H:AT.knock[3]*.0040,at:[HW-.42,1.30,6.02],k:0,i:0,since:-9,until:-9};list.push(chat)
  // One card jumps out of the game, along the wall, off the top of the bar, and leaves itself behind on the way. It is a queen
  // at one end, and at the other a jack's clothes with nobody in them: at every bounce the other end is up. The last of it
  // stays, whichever way it fell
  const CARDS={z:GAMES[0].at[2],w:GAMES[0].w},cards=[],CW=.232,CH=CW*1.5;{const floor=.41+CH/2,arcs=[[1.90,.50,10],[floor,2.05,11],[floor,1.45,8],[floor,.85,5]];let z=CARDS.z-.12,n=0;arcs.forEach(([y0,v,steps],j)=>{const T1=j?2*v/9.8:(v+Math.sqrt(v*v+2*9.8*(y0-floor)))/9.8;for(let i=0;i<steps;i++){const u=i/steps,t=u*T1;cards.push({W:CW,H:CH,card:true,at:[HW-.30-.0035*n,y0+v*t-4.9*t*t,z],roll:Math.PI*(j+u*u*(3-2*u)),k:0,i:n++});z-=.0400-.0055*j}});const l=cards.at(-1);cards.push({...l,at:[l.at[0]-.004,floor,z],roll:4*Math.PI,k:0,i:n,rest:true});list.push(...cards)}
  // What is open while all is purple: two of a woman before the left wall, her page, and on the right a talk with her, two small ones with
  // others behind it. With the step across all of it goes down at once, and the same talk comes up with his name. Further on hangs a second
  // talk, which changes the same way; the small one beside it stays
  // [picture, wall, off it, height, along, millimetres a pixel]
  const open=(rows,far)=>rows.map(([n,side,out,y,z,mm],i)=>{const photo=!!HERS.at[n],[,,w,h]=photo?HERS.at[n]:AT[n];return {n,photo,far,side,W:w*mm/1000,H:h*mm/1000,at:[side*(HW-out),y,z],k:far?0:1,i,down:far?1:0}})
  const hers7=open([['reach',-1,.20,2.03,2.05,2.4],['hand',-1,.25,1.79,1.58,2.4],['home',-1,.21,1.44,-.36,2.5],['mate',1,.17,2.32,.06,2.7],['room',1,.21,1.40,-.04,2.7],['her',1,.29,1.84,1.12,2.5],['her2',1,.25,1.72,-4.25,3.0]]),his7=open([['him',1,.29,1.84,1.12,2.5],['him2',1,.25,1.72,-4.25,3.0]],true),moving7=[...hers7,...his7],stays=open([['work',1,.17,2.02,-3.42,2.9]]);list.push(...moving7,...stays)
  const N=list.length,g=new T.BoxGeometry(1,1,1),rect=new Float32Array(N*4),top=new Float32Array(N),o=new T.Object3D()
  list.forEach((q,i)=>{const [x,y,w,h]=q.card?[0,0,72,108]:q.photo?HERS.at[q.n]:AT[q.n];rect.set([x,y,w,h],i*4);top[i]=q.photo?3:q.card?2:/^h(er|im)2?$/.test(q.n)?1.25:q.h?0:1});g.setAttribute('rect',new T.InstancedBufferAttribute(rect,4));g.setAttribute('top',new T.InstancedBufferAttribute(top,1))
  const m=new T.MeshStandardMaterial({color:'#8f92b4',roughness:.45});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{nudge:page.nudge,eye:page.eye,desk:{value:desk.map},card:{value:desk.card},violets:{value:violets.map},hers:{value:hers.map}})
    s.vertexShader='attribute vec4 rect;attribute float top;uniform vec4 nudge;varying vec4 vRect;varying float vTop;varying vec3 vAt,vN,vRoom;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRect=rect;vTop=top;vAt=position;vN=normal;vRoom=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;').replace('#include <project_vertex>',`#include <project_vertex>
      if(nudge.y>0.){float k=nudge.y*(1.-smoothstep(1.5,8.,abs(vRoom.z-nudge.x)));mvPosition.xyz+=mat3(viewMatrix)*vec3(0.,nudge.w,nudge.z)*k*1.6;gl_Position=projectionMatrix*mvPosition;}`)
    s.fragmentShader='uniform sampler2D desk,card,hers;uniform vec3 eye;varying vec4 vRect;varying float vTop;varying vec3 vAt,vN,vRoom;\nfloat hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n'+HEAD.replaceAll('HIGHDESK',HIGH+'.').replaceAll('WIDEDESK',WIDE+'.')+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 shine=vec3(0.);{float d=distance(eye,vRoom);if(d<.95&&hh(floor(vAt.xy*vRect.zw/5.))>smoothstep(.45,.95,d))discard;}
      if(vTop>2.5){vec3 c=vN.z>.5?texture2D(hers,(vRect.xy+vec2(vAt.x+.5,.5-vAt.y)*vRect.zw)/vec2(${HERS.size.map(v=>v+'.').join()})).rgb:vec3(.55);diffuseColor.rgb=c*.26;shine=c*vec3(.46,.45,.50);}
      else if(vTop>1.5){vec2 q=abs(vAt.xy)*vec2(1.,1.5)-vec2(.5,.75)+.082;float r=length(max(q,0.))+min(max(q.x,q.y),0.)-.082;if(r>0.)discard;vec3 c=vN.z>.5?texture2D(card,vec2(vAt.x+.5,.5-vAt.y)).rgb:vec3(.8);c=mix(c,vec3(.10,.10,.22),.75*smoothstep(-.014-fwidth(r),-.008,r));diffuseColor.rgb=c*.30;shine=c*vec3(.52,.51,.62);}
      else if(vN.z>.5){vec2 p=vRect.xy+vec2(vAt.x+.5,.5-vAt.y)*vRect.zw,dx=dFdx(p)/vec2(${WIDE}.,${HIGH}.),dy=dFdy(p)/vec2(${WIDE}.,${HIGH}.),f=fract(p)-.5,w=max(fwidth(p),vec2(1e-4))*.5;p=floor(p)+.5+sign(f)*clamp((abs(f)-.5+w)/w,0.,1.)*.5;p=clamp(p,vRect.xy+.5,vRect.xy+vRect.zw-.5);
        vec3 c=headed(textureGrad(desk,p/vec2(${WIDE}.,${HIGH}.),dx,dy).rgb,p,dx,dy);vec2 px=vec2(vAt.x+.5,.5-vAt.y)*vRect.zw;if(vTop<.5&&px.y>2.&&px.y<19.&&px.x>2.&&px.x<vRect.z-18.)c=mix(vec3(.17,.17,.19),vec3(.52),smoothstep(.45,.9,min(c.r,min(c.g,c.b))));
        float lit=mix(.60,1.,min(vTop,1.));if(vTop>1.1){c=c*c*.80;lit=.82;}diffuseColor.rgb=c*.30*lit;shine=c*vec3(.52,.51,.62)*lit;}`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=shine;')
      // the photographs and the talk with her, or him, keep their own colours, whatever the room is
      .replace('#include <opaque_fragment>','vec3 own7=outgoingLight;\n#include <opaque_fragment>\n if(vTop>2.5||vTop>1.1&&vTop<1.5)gl_FragColor.rgb=own7;')}
  const mesh=new T.InstancedMesh(g,m,N);mesh.name='堆疊的視窗';mesh.userData.loose=true;mesh.frustumCulled=false;mesh.castShadow=true;scene.add(mesh)
  // each drops a soft shadow on what lies behind it
  const sg=new T.PlaneGeometry(1,1),size=new Float32Array(N*2);sg.setAttribute('size',new T.InstancedBufferAttribute(size,2))
  const dark=new T.InstancedMesh(sg,shade(true),N);dark.name='視窗的影子';dark.userData.loose=true;dark.frustumCulled=false;scene.add(dark)
  const right=new T.Vector3(),n=new T.Vector3(),up=new T.Vector3(),e=new T.Euler(0,0,0,'YXZ'),tops=g.attributes.top
  function pose(q){const k=q.k
    if(q.at){o.position.set(...q.at);if(q.down)o.position.y+=(.10-q.at[1])*q.down*q.down;else if(q.sway)o.position.y+=q.sway;e.set(0,(q.side||1)*-Math.PI/2,q.roll||0)}
    else if(q.wall==='T'){o.position.set(q.y,HEIGHT-.014-k*.34,q.z);e.set(1.5708-.62*k,0,0)}
    else{const f=q.i-q.m,open=.78+.42*k;o.position.set(q.s*(HW-AIR-.022*q.i-k*(.13+.085*q.i)),q.y+q.u*f*open,q.z+q.a*f*open);e.set(0,-q.s*Math.PI/2,0)}
    o.quaternion.setFromEuler(e)}
  // the shadow falls on the window behind, so one sees how far apart they are
  function put(i){const q=list[i],on=!q.at||q.k>0;pose(q);const near=1-.86*(q.down||0);if(on)o.scale.set(q.W*near,q.H*near,q.card?.002:.012);else{o.position.set(0,-9,0);o.scale.setScalar(.001)}o.updateMatrix();mesh.setMatrixAt(i,o.matrix);if(q.h)tops.setX(i,q.i===q.h.of.length-1?1:0)
    if(on&&!q.card){n.set(0,0,1).applyQuaternion(o.quaternion);up.set(0,1,0).applyQuaternion(o.quaternion);right.set(1,0,0).applyQuaternion(o.quaternion);o.position.addScaledVector(n,q.i||q.at?-.0076-.068*q.k:-.034-.13*q.k).addScaledVector(up,-.030-.062*q.k).addScaledVector(right,.022+.050*q.k);o.scale.set(q.W*near+.28,q.H*near+.28,1);size[i*2]=q.W*near;size[i*2+1]=q.H*near}else{o.position.set(0,-9,0);o.scale.setScalar(.001)}o.updateMatrix();dark.setMatrixAt(i,o.matrix)}
  const dirty=()=>{mesh.instanceMatrix.needsUpdate=dark.instanceMatrix.needsUpdate=sg.attributes.size.needsUpdate=tops.needsUpdate=true}
  heaps.forEach(h=>{h.up=0;h.goal=0;h.next=0;h.of.forEach(q=>{q.h=h;q.since=-9})});for(let i=0;i<N;i++)put(i)
  const plane=new T.Plane(),v=new T.Vector3();let now=0,spill=1e9,sound=()=>{}
  let shown=null,turned=-9
  return {mesh,heaps,list,cards,moving:moving7,set sound(f){sound=f},
    // somebody was called: the other side is not there
    chat(){sound('message');chat.since=now;chat.until=now+5.2},
    spill(){spill=now;cards.at(-1).roll=Math.random()<.5?0:Math.PI},get spilt(){return now>=spill&&now-spill<7},
    tick(time,cam,transit,blue=true){now=time
      const up=!blue;if(shown===null||transit){if(shown!==up){shown=up;turned=-9;for(const q of moving7){q.down=up===!q.far?0:1;q.k=1-q.down;q.sway=0;put(list.indexOf(q))}dirty()}}
      if(transit)return;let any=false
      if(shown!==up){shown=up;turned=time;sound('shut')}
      // down together, as when one asks for the empty desk; what comes up waits until they are gone
      for(const q of moving7){const here=up===!q.far,a=still?1:Math.max(0,Math.min(1,Math.ceil((time-turned-(here?.55:0))*20)/6)),down=here?1-a:a;if(down===1&&!q.k){q.down=1;continue}if(here&&q.down===1)sound('pop');q.down=down;q.k=down<1&&!q.away?1:0;q.sway=still||down?0:.010*Math.sin(time*.9-q.i*.8);put(list.indexOf(q));any=true}
      const {z}=cam.position
      for(const h of heaps){const q0=h.of[0],n=h.of.length;h.goal=called(h.goal>0,z-q0.z-(h.wall==='T'?1.6:0))?n:0
        if(h.up!==h.goal&&time>=h.next){if(h.goal>h.up){h.of[h.up].since=time;h.up++;h.next=time+BEAT;if(h.wall!=='T'||n>0)sound('pop')}else{h.up--;h.of[h.up].since=-9;h.next=time+BEAT*.5}}
        h.of.forEach((q,i)=>{const k=i<h.up?(still?1:jump(time-q.since)):0;if(k!==q.k){q.k=k;put(list.indexOf(q));any=true}})}
      {const k=time<chat.until?jump(time-chat.since):0;if(k!==chat.k){chat.k=k;put(list.indexOf(chat));any=true}}
      {const a=time-spill;cards.forEach((q,i)=>{const k=a>i*.050&&(q.rest||a<4.2+i*.035)?1:0;if(k!==q.k){q.k=k;put(list.indexOf(q));any=true}})}
      if(any)dirty()},
    hit(ray,hover){let best=null,far=4.4;for(const h of heaps)for(const q of h.of){pose(q);n.set(0,0,1).applyQuaternion(o.quaternion);if(ray.ray.direction.dot(n)>-.05)continue;plane.setFromNormalAndCoplanarPoint(n,o.position);if(!ray.ray.intersectPlane(plane,v))continue;const d=v.distanceTo(ray.ray.origin);if(d>=far)continue;right.set(1,0,0).applyQuaternion(o.quaternion);up.set(0,1,0).applyQuaternion(o.quaternion);v.sub(o.position);if(Math.abs(v.dot(right))<q.W/2&&Math.abs(v.dot(up))<q.H/2){best=[h,q];far=d}}
      if(!best)return null;if(hover)return {tone:'key'};const [h,q]=best,last=h.of.length-1,go=q.i===last?0:last;h.of.splice(q.i,1);h.of.splice(go,0,q);h.of.forEach((w,i)=>{w.i=i;w.k=i<h.up?1:0});q.since=now;if(q.i<h.up)q.k=jump(0);h.of.forEach(w=>put(list.indexOf(w)));dirty();return {tone:'pop'}}}
}
