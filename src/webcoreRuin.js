import * as T from 'three'
import {WIDTH,HEIGHT} from './webcorePlan.js'

// The hole in the left wall. The light was baked with a hole made of 0.6 m squares (webcoreLayout.js);
// what is drawn is a little larger and has the shape a wall has when it comes down: brick by brick, in courses,
// with the plaster gone further back than the bricks. One field says where: metres to the edge of the plaster.
const HW=WIDTH/2,W=512,H=200,Z0=-15.2,Z1=-6.4,D=.22
// [along the carriage, up], every corner of the baked hole lies inside
const EDGE=[[-8.28,-.3],[-8.34,.34],[-8.42,.74],[-8.86,.90],[-9.36,1.02],[-9.50,1.46],[-9.44,1.92],[-9.60,2.36],[-10.02,2.57],[-10.7,2.50],[-11.5,2.62],[-12.3,2.55],[-12.92,2.56],[-13.10,2.24],[-13.14,1.98],[-13.62,1.90],[-13.68,1.42],[-14.10,1.34],[-14.24,.9],[-14.18,.42],[-14.30,-.3]]
const fr=v=>v-Math.floor(v),h1=(x,y)=>{x=fr(x*123.34);y=fr(y*456.21);const d=x*(x+45.32)+y*(y+45.32);return fr((x+d)*(y+d))}
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return (h1(i,j)*(1-u)+h1(i+1,j)*u)*(1-v)+(h1(i,j+1)*(1-u)+h1(i+1,j+1)*u)*v}
// metres outside the hole (negative: in it)
export function outside(z,y){let d=1e9,inn=false;for(let i=0,j=EDGE.length-1;i<EDGE.length;j=i++){const [a,b]=EDGE[i],[c,e]=EDGE[j],u=c-a,v=e-b,t=Math.max(0,Math.min(1,((z-a)*u+(y-b)*v)/(u*u+v*v)));d=Math.min(d,Math.hypot(z-a-u*t,y-b-v*t));if((b>y)!==(e>y)&&z<(c-a)*(y-b)/(e-b)+a)inn=!inn}return inn?-d:d}
const bare=(z,y)=>.07+.30*vn(z*1.6+3,y*1.6+1)**1.6+.09*vn(z*6.1,y*6.1)+.03*vn(z*23,y*23)
export function ruin(scene,set,r,mobile){
  const f=new Float32Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const z=Z0+(i+.5)/W*(Z1-Z0),y=(j+.5)/H*HEIGHT;f[j*W+i]=outside(z,y)-bare(z,y)}
  const field=new T.DataTexture(f,W,H,T.RedFormat,T.FloatType);field.minFilter=field.magFilter=T.NearestFilter;field.needsUpdate=true
  const LOOK=`uniform sampler2D ruin7;float gone(vec3 p){if(p.x>${(-HW+.02).toFixed(3)}||p.z>${Z1.toFixed(2)}||p.z<${Z0.toFixed(2)})return 1.;vec2 q=vec2((p.z+${(-Z0).toFixed(2)})/${(Z1-Z0).toFixed(2)},p.y/${HEIGHT.toFixed(2)})*vec2(${W}.,${H}.)-.5,i=floor(q),t=q-i;ivec2 a=ivec2(i),m=ivec2(${W-1},${H-1});
    #define F7(x,y) texelFetch(ruin7,clamp(a+ivec2(x,y),ivec2(0),m),0).r
    return mix(mix(F7(0,0),F7(1,0),t.x),mix(F7(0,1),F7(1,1),t.x),t.y);}\n`
  const at=(z,y)=>{const u=Math.max(0,Math.min(W-1.001,(z-Z0)/(Z1-Z0)*W-.5)),v=Math.max(0,Math.min(H-1.001,y/HEIGHT*H-.5)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;return (f[j*W+i]*(1-a)+f[j*W+i+1]*a)*(1-b)+(f[(j+1)*W+i]*(1-a)+f[(j+1)*W+i+1]*a)*b}
  // ---- plaster: cut where it is gone, in the picture and in the shadow
  const wall=scene.children.find(o=>o.isMesh&&o.name==='plaster'),m=wall.material,old=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.onBeforeCompile=function(s,q){old.call(this,s,q);s.uniforms.ruin7={value:field};s.fragmentShader=LOOK+s.fragmentShader.replace('void main() {','void main() {\n float left7=gone(dWorld);if(left7<0.)discard;')
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      if(dWorld.x<${(-HW+.02).toFixed(3)}){ // broken edge, hairlines running away from it, damp and green low down and round the hole
        vec2 w=dWorld.zy;float h=1.-smoothstep(.006,.016,left7);vec2 g=fract(sin(vec2(dot(floor(w*3.),vec2(12.9,78.2)),dot(floor(w*3.),vec2(39.3,11.1))))*43758.5);
        float a=sin(w.x*5.3+2.*sin(w.y*3.7+1.))+sin(w.y*6.1+1.7*sin(w.x*4.3)),line=(1.-smoothstep(.0,fwidth(a)*1.1+.006,abs(a-.35)))*smoothstep(.62,.05,left7);
        float damp=smoothstep(.55,0.,left7)*.5+smoothstep(.5,.0,w.y)*.5;damp*=.6+.4*sin(w.x*9.+3.*sin(w.y*7.));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.66,.52),clamp(damp,0.,1.)*.8)*(1.-.55*line);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.63,.57),h*.8);}`)}
  m.customProgramCacheKey=()=>key+' ruin'
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});depth.onBeforeCompile=s=>{s.uniforms.ruin7={value:field};s.vertexShader='varying vec3 p7;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\np7=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader='varying vec3 p7;\n'+LOOK+s.fragmentShader.replace('void main() {','void main() {\n if(gone(p7)<0.)discard;')};wall.customDepthMaterial=depth
  // its thickness: the line where the field is nought, pushed into the wall
  {const P=[],N=[],I=[],n=460,q=170,dz=(Z1-Z0)/n,dy=HEIGHT/q,seg=(a,b)=>{for(const [x0,x1] of [[-HW,-HW-.016],[-HW-D,-HW-D+.016]]){const k=P.length/3;for(const [z,y] of [a,b])for(const x of [x0,x1]){P.push(x,y,z);const e=.01,gz=at(z+e,y)-at(z-e,y),gy=at(z,y+e)-at(z,y-e),l=Math.hypot(gz,gy)||1;N.push(0,-gy/l,-gz/l)}I.push(k,k+1,k+2,k+2,k+1,k+3)}}
    for(let i=0;i<n;i++)for(let j=0;j<q;j++){const z=Z0+i*dz,y=j*dy,c=[[z,y],[z+dz,y],[z+dz,y+dy],[z,y+dy]],v=c.map(p=>at(...p)),x=[];for(let k=0;k<4;k++){const a=v[k],b=v[(k+1)%4];if(a<0!==b<0){const t=a/(a-b);x.push([c[k][0]+(c[(k+1)%4][0]-c[k][0])*t,c[k][1]+(c[(k+1)%4][1]-c[k][1])*t])}}for(let k=0;k+1<x.length;k+=2)seg(x[k],x[k+1])}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);const e=new T.Mesh(g,new T.MeshStandardMaterial({color:'#b5aea0',roughness:.95,side:T.DoubleSide}));e.name='灰泥的斷面';e.receiveShadow=true;scene.add(e)}
  // ---- bricks: 215 by 102 by 65 mm, two deep, every other course moved by half
  const L=.215,DEEP=.102,T_=.065,shapes=[0,1,2].map(k=>{const g=new T.BoxGeometry(L,T_,DEEP,10,4,5),a=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i);const ex=Math.max(0,Math.abs(x)-L/2+.011),ey=Math.max(0,Math.abs(y)-T_/2+.011),ez=Math.max(0,Math.abs(z)-DEEP/2+.011),e=[ex,ey,ez].filter(v=>v>.006).length,b=(vn(x*60+k*7+z*31,y*60+z*47)-.5)*.0045,s=e>1?(e>2?.0052:.0030)+.006*Math.max(0,vn(x*24+k*5,y*24+z*24)-.62):0
        uv.setXY(i,(Math.abs(n.getX(i))>.5?z:x)*4+k*.3,(Math.abs(n.getY(i))>.5?z:y)*4+k*.17);a.setXYZ(i,x-Math.sign(x)*s+b,y-Math.sign(y)*s+b*.8,z-Math.sign(z)*s+b)}
      g.computeVertexNormals();
      // one skin over the corners: the same place, the same direction
      const at_=new Map(),v=new T.Vector3(),ks=[];for(let i=0;i<a.count;i++){const k2=[a.getX(i),a.getY(i),a.getZ(i)].map(q=>Math.round(q*4e3)).join();ks.push(k2);if(!at_.has(k2))at_.set(k2,new T.Vector3());at_.get(k2).add(v.fromBufferAttribute(g.attributes.normal,i))}for(let i=0;i<a.count;i++){v.copy(at_.get(ks[i])).normalize();g.attributes.normal.setXYZ(i,v.x,v.y,v.z)}return g})
  const pics=set.make.pics,skin=new T.MeshStandardMaterial({map:pics.wall,normalMap:pics.wall_nr,roughness:.92});skin.normalScale.set(2.2,-2.2)
  skin.onBeforeCompile=s=>{s.vertexShader='varying vec3 b7;varying float o7;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nb7=position;o7=instanceMatrix[3].x*3.1+instanceMatrix[3].y*7.7+instanceMatrix[3].z*5.3;');s.fragmentShader='varying vec3 b7;varying float o7;\nfloat k7(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float n7(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(k7(i),k7(i+vec3(1,0,0)),f.x),mix(k7(i+vec3(0,1,0)),k7(i+vec3(1,1,0)),f.x),f.y),mix(mix(k7(i+vec3(0,0,1)),k7(i+vec3(1,0,1)),f.x),mix(k7(i+vec3(0,1,1)),k7(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+s.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
      {vec3 p=b7+o7;float a=n7(p*38.),b=n7(p*130.),c=n7(p*12.);diffuseColor.rgb*=1.55*(.70+.45*a)*(.86+.28*b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.47,.42),smoothstep(.60,.78,c)*.75);diffuseColor.rgb*=mix(1.,.45,smoothstep(.80,.88,b)*.8);}`)
    .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;','mapN.xy *= normalScale;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));'))};skin.customProgramCacheKey=()=>'webcore brick'
  const rows=[],joints=[],c=new T.Color(),o=new T.Object3D(),PITCH=.225,UP=.075
  for(let j=0;j<HEIGHT/UP;j++)for(let i=0;i<=(Z1-Z0)/PITCH;i++){const y=(j+.5)*UP,z=Z0+(i+(j%2?.5:0))*PITCH,s=outside(z,y),k=h1(i*1.7+.3,j*2.3+.7);if(at(z,y)>.13||s<(k-.5)*.10+.02)continue
    for(const side of [0,1]){if(s<.12&&h1(i+side*9.1,j+.37)<.16)continue;const x=side?-HW-D+.013+DEEP/2:-HW-.013-DEEP/2;rows.push([x+(k-.5)*.008,y,z+(k-.5)*.006,(k-.5)*.02,Math.PI/2+(k-.5)*.03,(k-.5)*.02,1]);joints.push([x+(side?.007:-.007),y,z])}}
  // what came down lies where it fell: two heaps at the foot of the wall, single ones further off
  const lie=(x,z,y,a,b,s=1)=>rows.push([x,y,z,b,a,(r()-.5)*.5,s]),pile=(x,z,n,R)=>{for(let i=0;i<n;i++){const q=Math.sqrt(i/n),a=i*2.4+r(),d=R*q*(.8+.4*r()),h=Math.max(0,1-q*1.25);lie(x+d*Math.cos(a),z+d*Math.sin(a)*1.2,.026+h*R*.62*(.5+.5*r()),r()*6.28,(r()-.5)*(h>.1?1.3:.25))}}
  pile(-HW-.10,-13.92,34,.34);pile(-HW-.06,-8.78,26,.30);pile(-HW-.32,-9.5,9,.20);for(const [x,z] of [[-2.35,-9.25],[-2.16,-9.02],[-2.30,-13.45],[-2.05,-13.75],[-1.72,-12.95],[-3.3,-12.95],[-1.45,-9.55]])lie(x,z,.028,r()*6.28,0)
  const N=shapes.map(()=>[]);rows.forEach((q,i)=>N[i%3].push(q));N.forEach((own,k)=>{const q=new T.InstancedMesh(shapes[k],skin,own.length);q.name='牆磚';q.castShadow=q.receiveShadow=true;q.frustumCulled=false;own.forEach(([x,y,z,rx,ry,rz,s],i)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');o.scale.setScalar(s);o.updateMatrix();q.setMatrixAt(i,o.matrix);const t=r();q.setColorAt(i,t<.12?c.setRGB(.21,.11,.085):t<.24?c.setRGB(.46,.30,.18):c.setRGB(.36+.10*r(),.165+.05*r(),.105+.035*r()))});scene.add(q)})
  {const q=new T.InstancedMesh(new T.BoxGeometry(PITCH,UP,DEEP),set.make.pics&&new T.MeshStandardMaterial({color:'#8f887a',map:pics.wall,roughness:1}),joints.length);q.name='牆磚';q.castShadow=q.receiveShadow=true;q.frustumCulled=false;o.scale.setScalar(1);joints.forEach(([x,y,z],i)=>{o.position.set(x,y,z);o.rotation.set(0,Math.PI/2,0);o.updateMatrix();q.setMatrixAt(i,o.matrix)});scene.add(q)}
  return {outside,at}
}
