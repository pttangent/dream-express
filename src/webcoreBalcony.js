import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {WIDTH} from './webcorePlan.js'
import {page} from './webcorePage.js'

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
export function balcony(scene,goods){
  const cx=-3.75,cz=-9.05,LINE=[-4.56,2.13]
  // Washing in the wind of the train. A shirt on a hanger, jeans by two pegs, and two towels with the weight of water in them.
  // It turns about the line, and what hangs lower follows later.
  const wind=(m,top)=>{const f=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=function(s,r){f.call(this,s,r);s.uniforms.t=page.t;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {float k=max(0.,${top.toFixed(3)}-position.y),w=.20+.10*sin(t*1.15)+.06*sin(t*2.7+1.);transformed.z+=k*w*(.55+.45*k)+k*k*.05*sin(t*4.1-k*5.+position.x*4.);transformed.y+=k*k*w*w*.45;transformed.x+=k*.018*sin(t*2.3+position.y*3.);}`)
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*vec3(.52,.50,.47);\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>key+' wind '+top}
  for(const [n,z,top,k] of [['shirt',-13.35,.783,1.04],['jeans',-10.05,.945,.92]]){const q=goods.take(n);wind(goods.material(n),top);q.scale.setScalar(k);q.rotation.y=-Math.PI/2;q.position.set(LINE[0],LINE[1]-top*k,z);q.traverse(m=>{if(m.isMesh)m.frustumCulled=false});scene.add(q)}
  const terry=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),d=g.createImageData(256,256);let k=9;for(let y=0;y<256;y++)for(let x=0;x<256;x++){k=(k*16807)%2147483647;const v=120+60*Math.sin(x*.785)*Math.sin(y*.785)+((k>>9)%50),i=(y*256+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(7,9);t.anisotropy=8;return t})()
  const towel=(z,w,h,col)=>{const g=new T.PlaneGeometry(w,h,44,30).translate(0,-h/2,0),a=g.attributes.position;for(let i=0;i<a.count;i++){const u=a.getX(i)/w,v=-a.getY(i)/h,sag=.028*(1-(Math.abs(u)*2.15)**2)*(1-v*.5);a.setZ(i,(.018*Math.sin(u*19+1)+.010*Math.sin(u*37+v*3))*(.25+v)+.012*Math.sin(u*6+v*5));a.setY(i,a.getY(i)-Math.max(0,sag));a.setX(i,a.getX(i)*(1-.07*v))}g.computeVertexNormals()
    const m=new T.MeshStandardMaterial({color:col,roughness:.95,side:T.DoubleSide,bumpMap:terry,bumpScale:1.4});wind(m,0);const q=new T.Mesh(g,m);q.name='曬的衣服';q.position.set(LINE[0],LINE[1],z);q.rotation.y=-Math.PI/2;q.castShadow=q.receiveShadow=true;q.frustumCulled=false;scene.add(q)
    for(const s of [-1,1]){const p=new T.Mesh(new T.BoxGeometry(.012,.062,.013),new T.MeshStandardMaterial({color:'#b98a56',roughness:.8}));p.position.set(LINE[0],LINE[1]+.012,z+s*w*.46);p.rotation.z=.06*s;p.name='曬衣夾';p.castShadow=true;scene.add(p)}return m}
  towel(-12.35,.62,.82,'#f2f1ec');towel(-9.15,.46,.66,'#8aa6cc')
  return {pots:[[-4.45,.21,-12.75],[-4.4,.17,-13.15],[-4.5,.19,-10.35],[-3.15,.23,-14.15],[-4.4,.26,-8.6],[cx,.60,cz]]}
}
// out of doors there are no probes: the open sky, roughly
export function lit(m){m.onBeforeCompile=s=>{s.vertexShader='varying float vX;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vX=position.x;
      #ifdef USE_INSTANCING
        vX=instanceMatrix[3][0];
      #endif`);s.fragmentShader='varying float vX;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*mix(.1,.42,step(vX,-2.72));')};m.customProgramCacheKey=()=>'webcore open air'}
