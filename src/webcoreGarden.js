import * as T from 'three'
import {breath} from './webcoreTurns.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {random} from './plan.js'
import {WIDTH,HEIGHT,BACK,FRONT,LAMPS,G,BALCONY} from './webcorePlan.js'
import {ruin} from './webcoreRuin.js'
import {wisps,balcony,lit} from './webcoreBalcony.js'

// Where the left wall has fallen out, the outside comes in. Everything in this file is
// smooth and unhurried: nothing here runs at twelve frames a second.
const HW=WIDTH/2,up=new T.Vector3(0,1,0)
const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const a=new Float32Array(g.attributes.position.count*3),q=new T.Color(c);for(let i=0;i<a.length;i+=3)q.toArray(a,i);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
const fan=(pts)=>{const p=[];for(let i=1;i<pts.length-1;i++)p.push(...pts[0],...pts[i],...pts[i+1]);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g}
export async function garden(scene,p,mobile,still,set){
  const shape=(n,k=1)=>{const q=set.take(n),m=q.isMesh?q:q.children[0],g=m.geometry.clone();if(k!==1)g.scale(k,k,k);return g},stuff=n=>{const q=set.take(n);return (q.isMesh?q:q.children[0]).material}
  const r=random(2001),span=(a,b)=>a+(b-a)*r(),o=new T.Object3D(),c=new T.Color(),time={value:0}
  const ground=()=>0
  // how far in the grass has come: 0 at the hole. The floor's shader uses the same shape
  const reach=(x,z)=>Math.hypot(Math.max(Math.abs(x+3.4)-.6,0),Math.max(Math.abs(z+11.5)-2,0)*.8)
  const clouds=wisps(scene,mobile,random(77)),out=balcony(scene,set.goods,{still,mobile,set}),{pots,roots}=out
  const fr=v=>v-Math.floor(v),h1=(x,y)=>{x=fr(x*123.34);y=fr(y*456.21);const d=x*(x+45.32)+y*(y+45.32);return fr((x+d)*(y+d))}
  const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return (h1(i,j)*(1-u)+h1(i+1,j)*u)*(1-v)+(h1(i,j+1)*(1-u)+h1(i+1,j+1)*u)*v}
  const soil=(x,z)=>{const t=(reach(x,z)-.95*(vn(x*1.5,z*1.5)*.72+vn(x*7,z*7)*.28)-.62+.12)/.28;return 1-Math.max(0,Math.min(1,t))}
  // The tiles of the floor, the same as in SOIL (webcorePage.js): 15 cm, eight sides, a small square between
  const S=.15,hash=(x,z)=>h1(Math.floor(x*37+.5),Math.floor(z*37+.5)),piece=(x,z)=>{const u=x/S,v=z/S,i=Math.floor(u),j=Math.floor(v),f=u-i-.5,g=v-j-.5,a=Math.abs(f),b=Math.abs(g);if(Math.max(a-.486,b-.486,(a+b-.757)*.7071)<0)return [1,(i+.5)*S,(j+.5)*S];if((.78-a-b)*.7071<0)return [2,(i+(f>=0?1:0))*S,(j+(g>=0?1:0))*S];return [0,x,z]}
  const missing=(x,z)=>{const [k,a,b]=piece(x,z);return k?soil(a,b)+(hash(a,b)-.5)*.35>=.5:soil(x,z)>=.62},joint=(x,z)=>piece(x,z)[0]===0
  // ---- grass. First a lawn: short blades, thick as a carpet, and all of them take the light from above, so it reads
  // as one soft thing and not as ten thousand needles. Then a few tufts nobody has cut
  const half=mobile?.42:1,time7=time,blade=(seg,fold)=>{const g=new T.BufferGeometry(),P=[],N=[],I=[];for(let i=0;i<seg;i++){const y=i/seg,w=.5*(1-.55*y*y);for(const x of [-1,1]){P.push(x*w,y,0);N.push(x*.35,1,.45)}}P.push(0,1,0);N.push(0,1,.45);for(let i=0;i<seg-1;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}const a=(seg-1)*2;I.push(a,a+1,a+2);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);return g}
  const sway=m=>{m.onBeforeCompile=s=>{s.uniforms.wt=time;s.vertexShader='uniform float wt;varying float vH,vOut;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(normal);').replace('#include <defaultnormal_vertex>','vec3 transformedNormal=normalize(mat3(viewMatrix)*normalize(vec3(0.,1.,0.)+.45*normalize(instanceMatrix[2].xyz)*normal.z+.4*normalize(instanceMatrix[0].xyz)*normal.x));').replace('#include <begin_vertex>',`#include <begin_vertex>
      vH=position.y;vec3 root=vec3(instanceMatrix[3][0],0.,instanceMatrix[3][2]);vOut=smoothstep(-2.1,-3.2,root.x);float one=fract(sin(dot(root.xz,vec2(12.9,78.2)))*43758.5),hh=length(instanceMatrix[1].xyz);
      float wind=(sin(wt*1.1+root.x*1.3+root.z*.9)*.5+.5*sin(wt*2.3+root.z*2.7+one*5.))*mix(.2,1.,vOut);vec3 dir=normalize(vec3(instanceMatrix[2][0],0.,instanceMatrix[2][2]));
      vec3 push=(dir*(.25+.85*one)+vec3(wind*.18,0.,wind*.12))*hh*position.y*position.y;`).replace('#include <project_vertex>',`vec4 mvPosition=instanceMatrix*vec4(transformed,1.);mvPosition.xyz+=push;mvPosition.y-=dot(push,push)*.75/max(hh,.03);mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`)
    s.fragmentShader='varying float vH,vOut;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=mix(vec3(.30,.36,.26),vec3(1.22,1.16,.86),smoothstep(0.,.85,vH));')
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;')
      .replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*(reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.02))*.45+vec3(.10,.12,.10)*vH);\n#include <opaque_fragment>')}
    m.customProgramCacheKey=()=>'webcore grass 3'}
  const sows=[],sow=(g,rows,name,shade)=>{for(let i=rows.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]]}const m=new T.MeshStandardMaterial({roughness:.8,side:T.DoubleSide});sway(m);const q=new T.InstancedMesh(g,m,rows.length);q.name=name;q.receiveShadow=true;q.castShadow=shade;q.frustumCulled=false
    rows.forEach(([x,z,h,y,tone,a,w],i)=>{o.position.set(x,y,z);o.rotation.set(0,a,0);o.scale.set(w,h,1);o.updateMatrix();q.setMatrixAt(i,o.matrix);q.setColorAt(i,r()<.05?c.setHSL(span(.13,.17),span(.30,.42),span(.30,.42)):c.setHSL(.245+.045*tone+span(-.008,.008),span(.38,.52),span(.115,.19)+.04*tone))});sows.push([q,rows.length]);scene.add(q)}
  {const rows=[],most=Math.round(64000*half),step=Math.sqrt(9.2/most);for(let z=FRONT+.2;z<-7.6;z+=step)for(let x=-HW-.30;x<.6&&rows.length<most*1.5;x+=step){const X=x+(r()-.5)*step*1.6,Z=z+(r()-.5)*step*1.6;if(!missing(X,Z))continue;const s=soil(X,Z),t=vn(X*3.1+5,Z*3.1),u=vn(X*1.1+20,Z*1.1);if(r()>.35+s*.9)continue;rows.push([X,Z,(.030+.050*t+.030*r())*(.45+.55*s)*(X<-HW?.8:1),-.010,u,r()*6.283,span(.0045,.0082)])}
    sow(blade(mobile?2:3),rows,'短草',false)}
  await breath()
  const list=[],tuft=(x,z,n,h,spread,y=0,ok=()=>true)=>{const tone=r(),lean=r()*6.283;for(let i=0;i<n;i++){const a=r()*6.283,q=spread*Math.sqrt(r()),X=x+q*Math.cos(a),Z=z+q*Math.sin(a);if(ok(X,Z))list.push([X,Z,h*span(.45,1.1),y,tone,a+(lean-a)*.25,span(.004,.0066)])}}
  // left standing where no foot goes: along the wall, round the bricks, at the edge of the hole
  for(let i=0,n=0;i<9e4&&n<150*half;i++){const x=span(-HW-.2,-.8),z=span(-15,-8),e=Math.min(Math.abs(z+13.9),Math.abs(z+8.8))+Math.max(0,x+HW-.3)*.9;if(z<FRONT+.2||!missing(x,z)||r()>Math.exp(-e*2.6))continue;tuft(x,z,10+Math.floor(r()*12),span(.12,.26),.05,-.008,missing);n++}
  // a thread of green between the tiles next to the lawn, and no further
  for(let i=0,n=0;i<2e5&&n<420*half;i++){const x=span(-HW+.05,1.2),z=span(-15,-7.4);if(missing(x,z)||!joint(x,z)||r()>soil(x,z)*2+.02+.5*Math.exp(-Math.max(0,reach(x,z)-1)*3.2))continue;tuft(x,z,3+Math.floor(r()*4),span(.018,.050),.006);n++}
  // the balcony: from the wall outwards, and in the pots
  for(let i=0,n=0;i<2e5&&n<230*half;i++){const x=span(BALCONY.x+.06,-HW-.25),z=span(BALCONY.z0+.06,BALCONY.z1-.06),d=(-HW-.25-x)/2;if(r()>vn(x*2.1+9,z*1.7)*Math.exp(-d*3.2)*1.6||Math.hypot(x+4.05,z+11.5)<.3)continue;tuft(x,z,7+Math.floor(r()*8),span(.05,.15),.045);n++}
  await breath()
  for(const [x,y,z] of pots)tuft(x,z,Math.round(60*half),.20,.10,y)
  for(const [x,y,z,n,h,R] of roots)tuft(x,z,Math.round(n*half),h,R,y)
  sow(blade(mobile?3:4),list,'草',!mobile)
  await breath()
  // ---- violets, growing at last: whole plants, each turned its own way
  {const spots=[],far=(x,z,d)=>spots.every(q=>Math.hypot(q[0]-x,q[1]-z)>d);for(let i=0;i<9000&&spots.length<(mobile?26:52);i++){const inside=i%3,x=inside?span(-HW+.1,1.0):span(BALCONY.x+.2,-HW-.25),z=inside?span(-14.6,-7.2):span(BALCONY.z0+.2,BALCONY.z1-.2),cl=Math.sin(x*4.3+1)*Math.sin(z*3.7);if(cl<.34||inside&&!missing(x,z)||Math.hypot(x+4.05,z+11.5)<.42||!far(x,z,.09))continue;spots.push([x,z])}
    const m=new T.InstancedMesh(set.goods.geometry('violet'),set.goods.material('violet'),spots.length);m.name='紫羅蘭';m.castShadow=m.receiveShadow=true;m.frustumCulled=false;spots.forEach(([x,z],i)=>{o.position.set(x,-.012,z);o.rotation.set(span(-.12,.12),r()*6.28,span(-.12,.12));o.scale.setScalar(span(.75,1.2));o.updateMatrix();m.setMatrixAt(i,o.matrix)});scene.add(m)}
  // ---- the wall itself, and what it was made of
  await breath()
  ruin(scene,set,r,mobile)
  await breath()
  // ---- ivy. It came over the top, hangs into the opening, and has begun on the plaster on both sides
  {const G=set.goods,up=(n,rows)=>{const m=new T.InstancedMesh(G.geometry(n),G.material(n),rows.length);m.name='常春藤';m.castShadow=m.receiveShadow=true;m.frustumCulled=false;rows.forEach(([x,y,z,yaw,roll,s,sx=1],i)=>{o.position.set(x,y,z);o.rotation.set(0,yaw,roll,'YXZ');o.scale.set(s*sx,s,s);o.updateMatrix();m.setMatrixAt(i,o.matrix)});scene.add(m)}
    const E=Math.PI/2
    // stands on its lowest leaf: y is where the longest strand ends
    up('ivy-hang',[[-HW-.13,1.66,-10.12,E,0,.86],[-HW-.11,1.44,-11.42,E,0,1.0,-1],[-HW-.14,1.72,-12.55,E,0,.80]])
    up('ivy-wall',[[-HW+.02,2.30,-10.5,E,0,.86],[-HW+.02,2.42,-11.6,E,.5,.80,-1],[-HW+.02,2.34,-12.7,E,-.3,.84],[-HW+.02,1.92,-13.55,E,.2,.74,-1],[-HW+.02,2.20,-9.42,E,-.2,.72],[-HW+.02,2.66,-13.8,E,.9,.62],[-HW+.02,1.30,-14.32,E,.1,.62,-1],[-HW+.02,.62,-14.62,E,-.5,.50],[-HW+.02,1.70,-9.22,E,.6,.52,-1]])}
  // tiles that roots have lifted, and some that lie where they were kicked
  const put=(g,m,name,rows)=>{const q=new T.InstancedMesh(g,m,rows.length);q.name=name;q.castShadow=q.receiveShadow=true;q.frustumCulled=false;rows.forEach(([x,y,z,rx,ry,rz,s],i)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.setScalar(s);o.updateMatrix();q.setMatrixAt(i,o.matrix)});scene.add(q);return q}
  {const e=.5*S-.002,q=.207*S,oct=new T.Shape([[e,-q],[e,q],[q,e],[-q,e],[-e,q],[-e,-q],[-q,-e],[q,-e]].map(v=>new T.Vector2(...v))),g=new T.ExtrudeGeometry(oct,{depth:.009,bevelEnabled:true,bevelThickness:.0008,bevelSize:.0008,bevelSegments:1}).rotateX(-Math.PI/2),rows=[];
    for(let i=0;i<9000&&rows.length<14;i++){const x=span(-HW+.05,1.5),z=span(-14.8,-7),[k,a,b]=piece(x,z);if(k!==1||!missing(x,z)||reach(x,z)<.35||soil(a,b)>.98&&r()>.12)continue;const flat=r()<.55;rows.push([a+span(-.03,.03),flat?.002:.012,b+span(-.03,.03),flat?span(-.09,.09):span(-.35,.35),r()*.5,flat?span(-.05,.05):span(-.35,.35),1])}
    put(g,new T.MeshStandardMaterial({color:'#76746b',roughness:.5}),'掀起的磚',rows)}
  // a mouse, left in the grass; its cable has struck root
  mouse(scene)
  // from the other end of the carriage a third of the blades is as green as all of them
  return (t,cam)=>{if(cam){const d=Math.max(0,cam.position.z+7),k=d<2?1:Math.max(.22,1-(d-2)/7);for(const [q,n] of sows)q.count=Math.round(n*k)}time.value=still?0:t;clouds(t,still);out.tick(t,cam)}
}
function mouse(scene){
  const g=[paint(new T.SphereGeometry(.052,14,8,0,6.3,0,1.6).scale(.8,.75,1.25),'#d9d3c2'),paint(new T.BoxGeometry(.004,.003,.05).translate(0,.0385,-.035),'#8a857a'),paint(new T.BoxGeometry(.075,.003,.003).translate(0,.0395,-.01),'#8a857a')]
  const path=new T.CatmullRomCurve3([[0,.02,-.06],[.02,.05,-.16],[-.08,.03,-.3],[-.22,.05,-.38],[-.36,.02,-.52],[-.55,.03,-.6]].map(a=>new T.Vector3(...a)));g.push(paint(new T.TubeGeometry(path,40,.005,5),'#b9b3a2'))
  const m=new T.Mesh(mergeGeometries(g.map(v=>v.index?v.toNonIndexed():v)),new T.MeshStandardMaterial({vertexColors:true,roughness:.5}));m.name='滑鼠';m.position.set(-1.75,.015,-9.75);m.rotation.y=.5;m.scale.setScalar(1.25);m.castShadow=m.receiveShadow=true;scene.add(m)
}
