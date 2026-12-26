import * as T from 'three'

// Between two carriages: the way he goes in the last one. Pleated rubber on either side, a plate of steel to walk on, and at
// the end of it the next door, which stands open, and light. It is the same behind every door of the train, whether that is
// shut, ajar or open, and whichever way one looks through it. Nothing is baked and nothing is fetched: the one lamp is the
// doorway at the far end, and how much of that a place sees can be worked out where it is drawn.
export const WAY={w:1.16,h:2.34,l:5.6,door:{w:.90,h:2.06}}
const PLEAT=.105,DEEP=.042,SIDES=11
const vertex=`attribute float fold;varying vec3 q,m;varying float f;varying vec3 eye;
void main(){q=position;m=normal;f=fold;eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const light=`uniform float gain,lit;varying vec3 q,m;varying float f;varying vec3 eye;
const vec2 HALF=vec2(${(WAY.door.w/2).toFixed(3)},${(WAY.door.h/2).toFixed(3)});
float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),r=fract(p);r=r*r*(3.-2.*r);return mix(mix(h1(i),h1(i+vec2(1,0)),r.x),mix(h1(i+vec2(0,1)),h1(i+1.),r.x),r.y);}
// what a lit rectangle gives to a small surface: Lambert, along its four edges
float round_(){return .115*exp(-(q.z+${WAY.l.toFixed(3)})/2.1)+.020;}
float edge(vec3 a,vec3 b,vec3 n){float c=clamp(dot(a,b),-.9999,.9999);vec3 x=cross(a,b);return acos(c)*dot(x,n)/max(1e-5,length(x));}
float doorway(vec3 p,vec3 n){
  vec3 c=vec3(0.,HALF.y,-${WAY.l.toFixed(3)});vec3 a=normalize(c+vec3(-HALF.x,-HALF.y,0.)-p),b=normalize(c+vec3(HALF.x,-HALF.y,0.)-p),d=normalize(c+vec3(HALF.x,HALF.y,0.)-p),e=normalize(c+vec3(-HALF.x,HALF.y,0.)-p);
  return max(0.,edge(a,b,n)+edge(b,d,n)+edge(d,e,n)+edge(e,a,n))/6.2831853;
}
// and what of it shows in something smooth
float gleam(vec3 p,vec3 r,float soft){if(r.z>-.02)return 0.;float t=(-${WAY.l.toFixed(3)}-p.z)/r.z;vec2 h=abs((p+r*t).xy-vec2(0.,HALF.y))-HALF;float s=soft*t+.01;return smoothstep(s,-s,h.x)*smoothstep(s,-s,h.y);}`
const material=(name,body,uniforms,side=T.FrontSide)=>new T.ShaderMaterial({name,side,uniforms,vertexShader:vertex,fragmentShader:light+'\nvoid main(){vec3 n=normalize(m),d=normalize(q-eye);if(dot(n,d)>0.)n=-n;float e=doorway(q,n);vec3 c;\n'+body+'\ngl_FragColor=vec4(c*gain,1.);}'})

let shapes
function build(){
  const {w,h,l,door}=WAY,R=.11
  // the pleats: one round-cornered loop after another, further in and further out by turns
  const loop=[],corner=(x,y,a)=>{for(let i=0;i<=3;i++){const t=a+i/3*Math.PI/2;loop.push([x+R*Math.cos(t),y+R*Math.sin(t),Math.cos(t),Math.sin(t)])}}
  const straight=(x0,y0,x1,y1,nx,ny,n)=>{for(let i=1;i<n;i++)loop.push([x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,nx,ny])}
  loop.push([w/2,0,1,0]);straight(w/2,0,w/2,h-R,1,0,SIDES);corner(w/2-R,h-R,0);straight(w/2-R,h,-w/2+R,h,0,1,6);corner(-w/2+R,h-R,Math.PI/2);straight(-w/2,h-R,-w/2,0,-1,0,SIDES);loop.push([-w/2,0,-1,0])
  const n=Math.round(l/PLEAT),P=[],F=[],I=[],rings=[]
  for(let i=0;i<=n;i++)for(const [z,k] of i<n?[[i,0],[i+.13,.05],[i+.36,.86],[i+.5,1],[i+.64,.86],[i+.87,.05]]:[[i,0]])rings.push([-z*l/n,k])
  rings.forEach(([z,k],j)=>{loop.forEach(([x,y,nx,ny])=>{P.push(x+nx*k*DEEP,y+ny*k*DEEP,z);F.push(k)});if(j)for(let i=0;i<loop.length-1;i++){const a=(j-1)*loop.length+i,b=a+loop.length;I.push(a,a+1,b,a+1,b+1,b)}})
  const walls=new T.BufferGeometry();walls.setAttribute('position',new T.Float32BufferAttribute(P,3));walls.setAttribute('fold',new T.Float32BufferAttribute(F,1));walls.setIndex(I);walls.computeVertexNormals()
  // what is flat: floor, the wall at either end with a hole in it, and the outside
  const flat=quads=>{const p=[],m=[],i=[];quads.forEach(([a,b,c,d])=>{const v=[a,b,c,d].map(q=>new T.Vector3(...q)),o=v[1].clone().sub(v[0]).cross(v[3].clone().sub(v[0])).normalize(),s=p.length/3;for(const q of v){p.push(q.x,q.y,q.z);m.push(o.x,o.y,o.z)}i.push(s,s+1,s+2,s,s+2,s+3)});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(m,3));g.setAttribute('fold',new T.Float32BufferAttribute(new Array(p.length/3).fill(0),1));g.setIndex(i);return g}
  const X=w/2+DEEP,x=door.w/2,E=-l,t=.05
  const floor=flat([[[-X,0,0],[X,0,0],[X,0,E-.6],[-X,0,E-.6]]])
  const end=flat([[[-X,0,E],[-x,0,E],[-x,h+DEEP,E],[-X,h+DEEP,E]],[[x,0,E],[X,0,E],[X,h+DEEP,E],[x,h+DEEP,E]],[[-x,door.h,E],[x,door.h,E],[x,h+DEEP,E],[-x,h+DEEP,E]],
    [[-x,0,E],[-x,0,E-t],[-x,door.h,E-t],[-x,door.h,E]],[[x,0,E-t],[x,0,E],[x,door.h,E],[x,door.h,E-t]],[[-x,door.h,E],[-x,door.h,E-t],[x,door.h,E-t],[x,door.h,E]]])
  const beyond=flat([[[-1.2,-.4,E-.5],[1.2,-.4,E-.5],[1.2,2.6,E-.5],[-1.2,2.6,E-.5]],[[-1.2,-.4,E-.5],[-1.2,2.6,E-.5],[-1.2,2.6,E-t],[-1.2,-.4,E-t]],[[1.2,-.4,E-.5],[1.2,-.4,E-t],[1.2,2.6,E-t],[1.2,2.6,E-.5]],[[-1.2,2.6,E-t],[-1.2,2.6,E-.5],[1.2,2.6,E-.5],[1.2,2.6,E-t]]])
  const o=X+.03,H=h+DEEP+.03,skin=flat([[[o,-.12,0],[o,-.12,E],[o,H,E],[o,H,0]],[[-o,-.12,E],[-o,-.12,0],[-o,H,0],[-o,H,E]],[[-o,H,0],[o,H,0],[o,H,E],[-o,H,E]]])
  return {walls,floor,end,beyond,skin}
}
// How the leaves go: those that stand proud of the wall, with their windows and handles, step back first and then slide
// into it, or all of that would come through the frame. The leaves of the stone rooms are flat enough as they are.
export function pocket(p,doors){
  if(p.mason||!doors?.materials)return
  const b=new T.Box3();let far=0;for(const d of doors){d.updateWorldMatrix(true,true);b.setFromObject(d);far=Math.max(far,b.max.z-p.front)}
  p.pocket={back:Math.max(0,far)+.010,way:.468}
}
export const inset=p=>p.pocket?Math.max(.115,p.pocket.back+.064):.115
// p: the room; rear: behind the door one came in by
export function passage(scene,p,rear=false,leaves=null){
  shapes??=build()
  const u={gain:{value:1/(p.exposure||1)},lit:{value:1}},root=new T.Group();root.name=rear?'Way back':'Way on'
  const wide=rear?p.gate.x:0,sill=p.threshold||0,dw=p.doorWidth/2,dh=(rear?p.gate.height:p.doorHeight)||2.84,{w,h}=WAY
  // behind the leaves, wherever in the thickness of the wall those hang
  let far=p.back+inset(p)-.10;if(rear&&leaves){const b=new T.Box3();for(const d of leaves){d.updateWorldMatrix(true,true);b.setFromObject(d,true);far=Math.max(far,b.max.z+.006)}}
  root.position.set(wide,sill,rear?far:p.front-inset(p));if(rear)root.rotation.y=Math.PI
  const mats={
    walls:material('Bellows',`float dust=noise(q.zy*vec2(9.,5.))*.5+noise(q.xz*31.)*.5,low=smoothstep(.55,.0,q.y);vec3 k=mix(vec3(.115,.128,.150),vec3(.235,.225,.205),clamp(.30*dust+.55*low*dust+.25*(1.-f)*dust,0.,1.));
      // down in a fold there is less of the door to be seen
      float ao=mix(1.,.30,f*f);vec3 r=reflect(d,n);c=k*(e*11.*ao+round_()*3.2*mix(1.,.34,f)*(1.+.35*n.z)*vec3(.90,.97,1.10))+vec3(.90,.95,1.)*gleam(q,r,.42)*ao*.30*(.2+pow(1.-abs(dot(n,d)),3.));`,u),
    floor:material('Tread plate',`vec2 g=vec2(q.x,q.z)/.052;vec2 id=floor(g),v=fract(g)-.5;float a=mod(id.x+id.y,2.)<1.?.785:-.785;vec2 s=mat2(cos(a),-sin(a),sin(a),cos(a))*v;float px=length(fwidth(g)),bar=smoothstep(.13+px,.13-px,length(vec2(max(0.,abs(s.x)-.26),s.y)))*(1.-smoothstep(.5,1.6,px));
      float seam=smoothstep(.006,.002,abs(q.z+2.62))+smoothstep(.006,.002,abs(abs(q.x)-.44)),worn=smoothstep(.36,.05,abs(q.x))*(.6+.4*noise(q.xz*6.)),grime=noise(q.xz*3.)*.6+noise(q.xz*17.)*.4;
      vec3 k=mix(vec3(.105,.108,.112),vec3(.205,.205,.20),worn*.6+bar*.5)*(.65+.5*grime)*(1.-.75*clamp(seam,0.,1.));vec3 r=reflect(d,normalize(n+vec3((noise(q.xz*60.)-.5)*.07+(bar-.3)*.05,0.,(noise(q.zx*60.)-.5)*.07)));
      float fr=.10+.9*pow(1.-max(0.,-d.y),5.);float side=smoothstep(.0,.16,${(w/2).toFixed(2)}+.03-abs(q.x));c=k*(e*11.*mix(.45,1.,side)+round_()*2.4)+vec3(.93,.97,1.)*gleam(q,r,.20)*fr*(3.2*(.45+.55*worn))*(1.-.6*grime);`,u),
    end:material('Next door frame',`float rim=smoothstep(.030,.0,abs(max(abs(q.x)-${(WAY.door.w/2).toFixed(3)},q.y-${WAY.door.h.toFixed(3)})-.02));bool jamb=abs(n.z)<.5;c=vec3(.17,.20,.19)*(.30+.45*rim)*(.75+.5*noise(q.xy*7.));if(jamb)c=vec3(.42,.47,.47)*3.2;`,u),
    beyond:new T.ShaderMaterial({name:'Light',uniforms:u,vertexShader:vertex,fragmentShader:'uniform float gain;varying vec3 q;void main(){float g=smoothstep(2.4,.2,length(q.xy-vec2(0.,1.05)));gl_FragColor=vec4(mix(vec3(5.2,5.9,6.8),vec3(9.6,9.4,9.0),g)*gain,1.);}'}),
    skin:new T.MeshBasicMaterial({name:'Bellows, outside',color:new T.Color(.055,.062,.072)})
  }
  for(const [k,m] of Object.entries(mats)){if(k==='skin'&&p.id!==11)continue;const o=new T.Mesh(shapes[k],m);o.name=m.name;root.add(o)}
  // the wall of the car round the opening, seen from outside, where the door is wider or higher than the way on
  const bulk=new T.ShaderMaterial({name:'End wall',uniforms:u,vertexShader:'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:light.replace(/varying vec3 m;|varying float f;|varying vec3 eye;/g,'').replace('varying vec3 q,m;','varying vec3 q;')+`
    void main(){float edge_=abs(max(abs(q.x)-${(w/2).toFixed(3)},q.y-${h.toFixed(3)})-.035),px=fwidth(q.y);float bolt=0.;{vec2 b=vec2(mod(q.x+.1,.2)-.1,q.y-${(h+.085).toFixed(3)});bolt=smoothstep(.011+px,.011-px,length(b));}
      vec3 k=vec3(.17,.20,.19)*(.62+.5*noise(q.xy*7.)+.25*noise(q.xy*41.));k*=mix(.45,1.,smoothstep(.0,.012,edge_));k=mix(k,k*1.7,bolt);gl_FragColor=vec4(k*.34*gain,1.);}`})
  const X=Math.max(w/2+.10,dw+.05),Y=Math.max(h+.10,dh+.05),R=.11,O=new T.Shape(),H=new T.Path();O.moveTo(-X,-.1);O.lineTo(X,-.1);O.lineTo(X,Y);O.lineTo(-X,Y);O.closePath()
  H.moveTo(-w/2,-.05);H.lineTo(-w/2,h-R);H.absarc(-w/2+R,h-R,R,Math.PI,Math.PI/2,true);H.lineTo(w/2-R,h);H.absarc(w/2-R,h-R,R,Math.PI/2,0,true);H.lineTo(w/2,-.05);H.closePath();O.holes.push(H)
  {const g=new T.ShapeGeometry(O,5).translate(0,0,-.003),m=new T.Mesh(g,bulk);m.name='End wall';root.add(m)}
  root.traverse(q=>{q.userData.excludeProbe=true;q.userData.hasGI=true;q.userData.loose=true;q.raycast=()=>{}})
  scene.add(root);root.updateMatrixWorld(true)
  return root
}
// Walking it: where one is after s seconds, from wherever one stood; z the door, way -1 on, 1 back. gone: metres past the door
const PACE=2.45,{smoothstep,lerp,clamp}=T.MathUtils
export function down(s,from,x,sill,z,way,hurry,deep=.115){
  const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches
  const start=(from.z-z)*way,whole=deep+WAY.l+.25-start,got=PACE*(s<.7?s*s/1.4:s-.35)+(start>-.0?0:0),d=Math.min(whole,got),gone=start+d,k=smoothstep(d,0,Math.min(1.1,Math.max(.3,-start+.05)))
  const rush=hurry!=null?clamp((s-hurry)/.5,0,1):0,white=Math.max(rush,still?smoothstep(s,.25,.9):smoothstep(gone,WAY.l*.55,WAY.l+.30))
  return {at:[lerp(from.x,x,k),lerp(from.y,sill+1.52,smoothstep(d,0,1.4))+(still?0:.013*Math.sin(got*5.2)*Math.min(1,d)),z+way*(still?Math.min(gone,-.1):gone)],gone,white,done:white>=1||d>=whole}
}
// In the rooms of stone the opening was built with a back to it, black. It goes, or one could not see through
export function openUp(scene,p){
  const w=p.doorWidth/2+.01,h=p.doorHeight+.02,at=[p.front-.12,p.back+.12],v=new T.Vector3()
  scene.traverse(o=>{
    const g=o.isMesh&&!o.isInstancedMesh&&o.geometry,P=g?.attributes?.position;if(!P)return
    const on=i=>{v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);return Math.abs(v.x)<w&&v.y<h&&v.y>-.02?at.findIndex(z=>Math.abs(v.z-z)<.004):-1}
    const n=g.index?g.index.count:P.count,id=i=>g.index?g.index.getX(i):i;let kept=[],cut=0
    for(let i=0;i<n;i+=3){const a=on(id(i));if(a>=0&&on(id(i+1))===a&&on(id(i+2))===a)cut++;else kept.push(id(i),id(i+1),id(i+2))}
    if(cut)g.setIndex(kept)
  })
}
