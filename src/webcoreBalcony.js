import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {WIDTH} from './webcorePlan.js'
import {page} from './webcorePage.js'
import {cloth,terry,knit} from './webcoreCloth.js'
import {planter} from './webcorePlanter.js'

// Beyond the broken wall: a balcony that belongs to the carriage, above the clouds.
// The train runs towards -z, so everything outside drifts towards +z.
const HW=WIDTH/2,SPEED=8,way={value:0}
const paint=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const a=new Float32Array(g.attributes.position.count*3),q=new T.Color(c);for(let i=0;i<a.length;i+=3)q.toArray(a,i);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
// The sea of clouds is the one every carriage has (sky.js). A window hides how fast it goes;
// an open balcony should not: rags of cloud blow past close to the railing.
export function wisps(scene,mobile,r){
  const n=mobile?9:16,LOOP=170,g=new T.PlaneGeometry(1,1),m=new T.InstancedMesh(g,new T.ShaderMaterial({uniforms:{way},transparent:true,depthWrite:false,
    vertexShader:`uniform float way;varying vec2 q;varying float seed,fade;void main(){q=uv;vec3 root=instanceMatrix[3].xyz;float z=mod(root.z+way+${LOOP/2}.,${LOOP}.)-${LOOP/2}.-10.;seed=root.x*7.31+root.y;
      fade=smoothstep(${LOOP/2}.,${LOOP/2-30}.,abs(z+10.));vec4 v=viewMatrix*vec4(root.x,root.y,z,1.);v.xy+=position.xy*vec2(instanceMatrix[0][0],instanceMatrix[1][1]);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 q;varying float seed,fade;float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=q*vec2(5.,2.4)+seed;float f=.5*n(p)+.27*n(p*2.1+3.)+.15*n(p*4.3)+.08*n(p*8.9);vec2 e=q*2.-1.;float a=smoothstep(.3,.75,f)*smoothstep(1.,.15,length(e*vec2(1.,1.05)))*fade*.4;gl_FragColor=vec4(mix(vec3(.95,1.02,1.2),vec3(1.5,1.4,1.3),smoothstep(.2,.8,q.y+.3*(f-.5))),a);}`}),n),o=new T.Object3D()
  for(let i=0;i<n;i++){const x=-7.5-r()*20;o.position.set(x,-2.6+r()*(x<-14?5:2.2),r()*LOOP);const w=(5+r()*9)*(x<-14?1.5:.8);o.scale.set(w,w*(.26+r()*.14),1);o.updateMatrix();m.setMatrixAt(i,o.matrix)}
  m.name='掠過的雲絮';m.frustumCulled=false;m.renderOrder=901;scene.add(m)
  // a few birds keep the train company
  const bird=new T.BufferGeometry();bird.setAttribute('position',new T.Float32BufferAttribute([0,0,-.16,0,0,.14,-.55,0,.02, 0,0,-.16,.55,0,.02,0,0,.14],3));const flock=new T.InstancedMesh(bird,new T.ShaderMaterial({uniforms:{t:page.t},side:T.DoubleSide,vertexShader:`uniform float t;varying float k;void main(){vec3 r=instanceMatrix[3].xyz;float f=r.x*3.7+r.z,w=abs(position.x)*2.;vec3 p=position;p.y+=w*(.32*sin(t*5.2+f)*(.55+.45*sin(t*.6+f))+.08);p*=instanceMatrix[1][1];k=w;vec3 c=r+vec3(.9*sin(t*.31+f),.5*sin(t*.43+f*2.),1.8*sin(t*.23+f));gl_Position=projectionMatrix*viewMatrix*vec4(c+p,1.);}`,fragmentShader:'varying float k;void main(){gl_FragColor=vec4(mix(vec3(1.15,1.12,1.1),vec3(.35,.4,.55),smoothstep(.6,1.,k)),1.);}'}),7)
  for(let i=0;i<7;i++){o.position.set(-11-i*1.5,3.4+(i%3)*.75-(i>4?.8:0),-16+i*2.1+(i%2));o.scale.setScalar(.62);o.updateMatrix();flock.setMatrixAt(i,o.matrix)}flock.name='跟著飛的鳥';flock.frustumCulled=false;scene.add(flock)
  return (time,still)=>{way.value=(time*SPEED*(still?.12:1))%(LOOP*20)}
}
export function balcony(scene,goods,{still,mobile,set}){
  const LINE=[-4.56,2.13],hung=[]
  // Seen against the sky, some of the light comes through: more where it is one layer, none where it turns away
  const thin=(m,k)=>{const f=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=function(s,r){f.call(this,s,r);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*vec3(1.,.97,.93)*${k.toFixed(2)}*(.35+.65*abs(dot(normal,normalize(vViewPosition))));\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>key+' thin '+k;return m}
  const show=(g,m,name)=>{const q=new T.Mesh(g,m);q.name=name;q.castShadow=q.receiveShadow=true;q.frustumCulled=false;scene.add(q);return q}
  // A shirt on its hanger: the shoulders go with the wood, the rest after them. Jeans: held at the waist, each leg on its own
  {const k=1.04,top=.783*k,z=-13.35,W=.74*k,H=.80*k,n=14,m=16,net=cloth({at:[LINE[0],LINE[1]+.017*k,z],w:W,h:H,n,m,held:(i,j)=>j<3||j===3&&Math.abs(i-n/2)<5,weight:1.45,stiff:.55}),g=goods.geometry('shirt').clone()
    hung.push({net,lay:net.dress(g,q=>[q.x*k/W+.5,(.80*k-q.y*k)/H,q.z*k]),swing:.05});show(g,thin(goods.material('shirt'),.34),'曬的衣服')}
  {const k=.92,z=-10.05,W=1.06*k,H=1.0*k,n=15,m=16,net=cloth({at:[LINE[0],LINE[1]+.055*k,z],w:W,h:H,n,m,held:(i,j)=>j<2,weight:2.1,stiff:.8,cut:6}),g=goods.geometry('jeans').clone()
    hung.push({net,lay:net.dress(g,q=>[q.x*k/W+.5,(1-q.y)*k/H,q.z*k]),swing:.012});show(g,thin(goods.material('jeans'),.22),'曬的衣服')}
  const pegs=[],peg=(z,tilt)=>{for(const s of [-1,1]){const g=new T.BoxGeometry(.0062,.072,.0105,1,6,1),a=g.attributes.position;for(let i=0;i<a.count;i++){const y=a.getY(i);a.setX(i,a.getX(i)*(y<-.02?.72:1)+s*(.0046+.0050*Math.max(0,(y-.004)/.03)+(Math.abs(y+.012)<.007?.0012:0)))}pegs.push(paint(g.rotateX(tilt).translate(LINE[0],LINE[1]+.004,z),s>0?'#c49a66':'#b58a57'))}
    pegs.push(paint(new T.TorusGeometry(.0052,.0011,6,14).scale(1,1,2.6).rotateX(tilt).translate(LINE[0],LINE[1]+.008,z),'#a9adb0'),paint(new T.CylinderGeometry(.0009,.0009,.016,5).rotateZ(Math.PI/2).translate(LINE[0],LINE[1]+.0165,z+.004),'#a9adb0'))}
  const towel=(z,w,h,ground,band,seed)=>{const n=mobile?12:18,m=mobile?16:24,e=Math.round(n*.06),net=cloth({at:[LINE[0],LINE[1]+.004,z],w,h,n,m,held:(i,j)=>!j&&(i===e||i===n-e),weight:1.5,stiff:.45,slack:1.0}),g=new T.PlaneGeometry(w,h,n*2,m*2),{map,bump}=terry(ground,band,seed)
    hung.push({net,lay:net.dress(g,q=>[q.x/w+.5,.5-q.y/h,0]),swing:0});show(g,thin(new T.MeshStandardMaterial({map,bumpMap:bump,bumpScale:2.6,roughness:1,side:T.DoubleSide}),.30),'曬的衣服');for(const s of [-1,1])peg(z+s*w*(.5-e/n),.05*s)}
  towel(-12.35,.62,.82,'#e9e6dc','#7f8fb8',3);towel(-9.15,.46,.66,'#8ea4c4','#eeeae0',8)
  // Her scarf, over the back of her chair: it lies on the top bar and leans on the two under it. The model has one of a fixed shape, that goes
  set.all.get('balcony').traverse(o=>{if(o.isMesh&&/^balcony.* wool~?$/.test(o.name))o.visible=false})
  {const bars=[0,1,2].map(i=>[.62+i*.085,-10.70+i*.016]),W=.30,LONG=.92,FRONT=.31,n=mobile?10:16,m=mobile?32:46,top=Math.round(FRONT/LONG*m),R=.0125,[cy,cz]=[bars[2][0]+.018,bars[2][1]+.003]
    const start=(i,j)=>{const u=i/n-.5,l=(j-top)*LONG/m,a=Math.abs(l),bend=R*Math.PI/2,e=l<0?-1:1,x=-4.03+u*.205,fold=.0085*(1+Math.sin(u*21+.6))
      return a<bend?[x,cy+(R+fold)*Math.cos(a/R),cz+e*(R+fold)*Math.sin(a/R)]:[x,cy-(a-bend),cz+e*(R+.004+fold)-(e<0?.17*(a-bend):0)]}
    // a bar is a flat piece of wood with round edges, leaning back
    const solid=(P,Q,q)=>{for(const [y,z] of bars){const dy=P[q+1]-y,dz=P[q+2]-z,t=Math.max(-.018,Math.min(.018,dy*.987+dz*.159)),ny=dy-t*.987,nz=dz-t*.159,d=Math.hypot(ny,nz);if(d<R&&d>1e-6){const k=(R-d)/d;P[q+1]+=ny*k;P[q+2]+=nz*k;for(const a of [0,1,2])Q[q+a]+=(P[q+a]-Q[q+a])*.6}}}
    const net=cloth({at:[0,0,0],w:W,h:LONG,n,m,held:(i,j)=>j===top,weight:3.4,stiff:.30,start,solid}),{map,bump}=knit('#8a82a2','#4c4566'),THICK=.0062
    const body=new T.BoxGeometry(W,LONG,THICK,n*2,m*2,1),ends=[];for(let i=0;i<22;i++)for(const e of [-1,1]){const x=(i+.5)/22*W-W/2,l=.046+.012*Math.sin(i*7.3+e),lean=.004*Math.sin(i*3.1+e*2);ends.push(new T.CylinderGeometry(.0030,.0017,l,6,3).rotateZ(lean*9).translate(x+lean,e*(LONG/2+l/2-.003),0),new T.SphereGeometry(.0042,7,5).translate(x,e*(LONG/2+.004),0))}
    for(const g of ends){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,.1+uv.getX(i)*.05,.5+uv.getY(i)*.03)}
    const g=mergeGeometries([body,...ends]);hung.push({net,lay:net.dress(g,q=>[q.x/W+.5,.5-q.y/LONG,q.z]),swing:0});show(g,thin(new T.MeshStandardMaterial({map,bumpMap:bump,bumpScale:3.2,roughness:1}),.10),'椅背上的圍巾')}
  show(mergeGeometries(pegs),new T.MeshStandardMaterial({vertexColors:true,roughness:.72}),'曬衣夾')
  // it has been hanging for a while before anybody comes
  const rounds=mobile?5:9;for(const q of hung){for(let i=0;i<(still?150:70);i++)q.net.step(i/60,rounds,still?.5:1);q.lay()}
  let last=null,owed=0
  const {roots}=planter(scene,goods,set)
  return {pots:[[-4.45,.21,-12.75],[-4.4,.17,-13.15],[-4.5,.19,-10.35],[-3.15,.23,-14.15],[-4.4,.26,-8.6]],roots,
    tick(time,cam){if(still||!cam)return;if(cam.position.z>-4.5){last=null;return}
      owed=last===null?0:Math.min(.05,owed+Math.max(0,time-last));last=time;let moved=false
      while(owed>=1/60){owed-=1/60;moved=true;for(const q of hung){if(q.swing)q.net.swing(q.swing*(.6*Math.sin(time*1.9)+.4*Math.sin(time*3.1+1)),q.swing*(1+.8*Math.sin(time*.9)));q.net.step(time,rounds)}}
      if(moved)for(const q of hung)q.lay()}}
}
// out of doors there are no probes: the open sky, roughly
export function lit(m){m.onBeforeCompile=s=>{s.vertexShader='varying float vX;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vX=position.x;
      #ifdef USE_INSTANCING
        vX=instanceMatrix[3][0];
      #endif`);s.fragmentShader='varying float vX;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*mix(.1,.42,step(vX,-2.72));')};m.customProgramCacheKey=()=>'webcore open air'}
