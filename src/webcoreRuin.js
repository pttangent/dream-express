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
  // The baked light has a pale patch on this wall where a picture hung when it was worked out. The light beside it goes there instead
  const uv=wall.geometry.attributes.uv,pos=wall.geometry.attributes.position,ix=wall.geometry.index,along=[0,0];if(uv)for(let i=0;i<ix.count;i+=3){const [a,b,c]=[0,1,2].map(k=>ix.getX(i+k));if([a,b,c].some(k=>Math.abs(pos.getX(k)+HW)>.004||uv.getX(k)<0||pos.getZ(k)>-4.9||pos.getY(k)<.5||pos.getY(k)>2.5))continue;const e=[[a,b],[b,c],[c,a]].find(([p,q])=>Math.abs(pos.getY(p)-pos.getY(q))<.001&&Math.abs(pos.getZ(p)-pos.getZ(q))>.3);if(!e)continue;const d=pos.getZ(e[1])-pos.getZ(e[0]);along[0]=(uv.getX(e[1])-uv.getX(e[0]))/d;along[1]=(uv.getY(e[1])-uv.getY(e[0]))/d;break}
  const before=m.onBeforeCompile;m.onBeforeCompile=function(s,q){before.call(this,s,q);s.fragmentShader=s.fragmentShader.replaceAll('LM,dAtlas)','LM,lit7)').replace('void main() {',`void main() {
    vec2 lit7=dAtlas;if(dWorld.x<${(-HW+.02).toFixed(3)}&&dWorld.z<-6.22&&dWorld.z>-7.62&&dWorld.y>.7&&dWorld.y<2.6)lit7+=vec2(${along.map(v=>v.toFixed(7)).join()})*(-7.62-dWorld.z);`)}
  m.customProgramCacheKey=()=>key+' ruin'
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});depth.onBeforeCompile=s=>{s.uniforms.ruin7={value:field};s.vertexShader='varying vec3 p7;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\np7=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader='varying vec3 p7;\n'+LOOK+s.fragmentShader.replace('void main() {','void main() {\n if(gone(p7)<0.)discard;')};wall.customDepthMaterial=depth
  // its thickness: the line where the field is nought, pushed into the wall
  {const P=[],N=[],I=[],n=460,q=170,dz=(Z1-Z0)/n,dy=HEIGHT/q,seg=(a,b)=>{for(const [x0,x1] of [[-HW,-HW-.016],[-HW-D,-HW-D+.016]]){const k=P.length/3;for(const [z,y] of [a,b])for(const x of [x0,x1]){P.push(x,y,z);const e=.01,gz=at(z+e,y)-at(z-e,y),gy=at(z,y+e)-at(z,y-e),l=Math.hypot(gz,gy)||1;N.push(0,-gy/l,-gz/l)}I.push(k,k+1,k+2,k+2,k+1,k+3)}}
    for(let i=0;i<n;i++)for(let j=0;j<q;j++){const z=Z0+i*dz,y=j*dy,c=[[z,y],[z+dz,y],[z+dz,y+dy],[z,y+dy]],v=c.map(p=>at(...p)),x=[];for(let k=0;k<4;k++){const a=v[k],b=v[(k+1)%4];if(a<0!==b<0){const t=a/(a-b);x.push([c[k][0]+(c[(k+1)%4][0]-c[k][0])*t,c[k][1]+(c[(k+1)%4][1]-c[k][1])*t])}}for(let k=0;k+1<x.length;k+=2)seg(x[k],x[k+1])}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);const e=new T.Mesh(g,new T.MeshStandardMaterial({color:'#b5aea0',roughness:.95,side:T.DoubleSide}));e.name='灰泥的斷面';e.receiveShadow=true;scene.add(e)}
  // ---- bricks: 215 by 102 by 65 mm, two deep, every other course moved by half
  // Pressed in a mould and fired: the faces are flat and the edges are edges. What is missing has broken off in flakes, along a plane,
  // and two of the five have gone through the middle. Every small plane keeps its own direction; nothing is smoothed over
  const L=.215,DEEP=.102,T_=.065,shapes=[0,1,2,3,4].map(k=>{
    const cuts=[],q=(i,j)=>h1(k*13.7+i*1.31,j*2.17+k),S=[L/2,T_/2,DEEP/2];for(let i=0;i<13;i++){const e=i<8,sx=q(i,1)<.5?-1:1,sy=q(i,2)<.5?-1:1,sz=q(i,3)<.5?-1:1,axis=Math.floor(q(i,4)*3),n=[sx*(.5+q(i,5)),sy*(.6+q(i,6)),sz*(.5+q(i,7))];if(!e)n[axis]=0;const l=Math.hypot(...n);n.forEach((v,d)=>n[d]=v/l);cuts.push([n,n.reduce((v,x,d)=>v+Math.abs(x)*S[d],0)-(e?.004+.013*q(i,8)**2:.0012+.0022*q(i,8))])}
    const half=k>2?(k===3?.012:-.038):9,g0=new T.BoxGeometry(L,T_,DEEP,26,9,13),a=g0.attributes.position;
    for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i);
      if(half<9){const e=half+.030*(vn(y*34+k*3,z*30)-.5)+.012*(vn(y*110+k,z*105)-.5)+.10*z*(k===3?1:-.6);if(x>e)x=e}
      for(const [n,d] of cuts){const h=n[0]*x+n[1]*y+n[2]*z-d-.0016*(vn(x*190+z*150,y*200)-.5);if(h>0){x-=n[0]*h;y-=n[1]*h;z-=n[2]*h}}
      a.setXYZ(i,x,y,z)}
    const g=g0.toNonIndexed();g.computeVertexNormals();return g})
  const skin=new T.MeshStandardMaterial({roughness:.96})
  skin.onBeforeCompile=s=>{s.vertexShader='varying vec3 b7,m7;varying float o7;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nb7=position;m7=normal;o7=fract(sin(dot(instanceMatrix[3].xyz,vec3(127.1,311.7,74.7)))*43758.5)*91.;')
    s.fragmentShader='varying vec3 b7,m7;varying float o7;\nfloat k7(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float n7(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(k7(i),k7(i+vec3(1,0,0)),f.x),mix(k7(i+vec3(0,1,0)),k7(i+vec3(1,1,0)),f.x),f.y),mix(mix(k7(i+vec3(0,0,1)),k7(i+vec3(1,0,1)),f.x),mix(k7(i+vec3(0,1,1)),k7(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+`
      // sand, the creases the mould leaves, holes where something burnt out, and here and there a crust of lime
      float crust7(vec3 p){return smoothstep(.56,.70,.62*n7(p*17.+4.)+.26*n7(p*58.)+.12*n7(p*190.)+.10*n7(vec3(o7)));}
      float pit7(vec3 p){return smoothstep(.76,.90,n7(p*105.+9.))+.8*smoothstep(.80,.92,n7(p*230.));}
      float high7(vec3 p){vec3 q=p+o7;float sand=n7(p*520.+o7)*.5+n7(p*1050.+o7)*.35,fold=1.-abs(n7(vec3(q.x*26.,q.y*95.,q.z*30.))*2.-1.);return .00042*sand-.00065*pow(max(fold,0.),7.)-.0016*pit7(q)+.0019*crust7(q)*(.6+.6*n7(p*300.));}\n`+s.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
      float lime7,raw7;{vec3 q=b7+o7;vec3 n=abs(m7);raw7=1.-smoothstep(.965,.992,max(n.x,max(n.y,n.z)));lime7=crust7(q)*(1.-.75*raw7);
        float cloud=n7(q*21.),fire=n7(q*vec3(9.,30.,14.)+3.),grit=n7(b7*430.+o7),far=1.-smoothstep(.0004,.0030,length(fwidth(b7)));
        diffuseColor.rgb*=.80+.42*cloud;diffuseColor.rgb*=mix(1.,.80+.42*grit,far);
        // darker where the flame was, brighter and redder where it has broken open
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.34,.30,.36),smoothstep(.60,.86,fire)*.85*(1.-raw7));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.205,.115)*(.72+.5*grit),raw7*.80);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.60,.50)*.85,step(.90,n7(q*150.))*.55);
        diffuseColor.rgb*=1.-.60*min(1.,pit7(q));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.535,.48)*(.70+.5*n7(b7*240.)),lime7*.90);
        // a bloom of salt, and green low on the ones that lie in the grass
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.58,.54),.26*smoothstep(.58,.78,n7(q*13.+7.)));}`)
    .replace('#include <normal_fragment_maps>',`{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1),h=high7(b7),keep=1.-smoothstep(.0004,.0026,length(fwidth(b7)));vec3 gr=sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*keep;normal=normalize(abs(det)*normal-gr);}`)};skin.customProgramCacheKey=()=>'webcore brick 2'
  const rows=[],joints=[],c=new T.Color(),o=new T.Object3D(),PITCH=.225,UP=.075
  for(let j=0;j<HEIGHT/UP;j++)for(let i=0;i<=(Z1-Z0)/PITCH;i++){const y=(j+.5)*UP,z=Z0+(i+(j%2?.5:0))*PITCH,s=outside(z,y),k=h1(i*1.7+.3,j*2.3+.7);if(at(z,y)>.13||s<(k-.5)*.10+.02)continue
    for(const side of [0,1]){if(s<.12&&h1(i+side*9.1,j+.37)<.16)continue;const x=side?-HW-D+.013+DEEP/2:-HW-.013-DEEP/2;rows.push([x+(k-.5)*.008,y,z+(k-.5)*.006,(k-.5)*.02,Math.PI/2+(k-.5)*.03,(k-.5)*.02,1]);joints.push([x+(side?.007:-.007),y,z])}}
  // what came down lies where it fell: two heaps at the foot of the wall, single ones further off
  const lie=(x,z,y,a,b,s=1)=>rows.push([x,y,z,b,a,(r()-.5)*.5,s,true]),pile=(x,z,n,R)=>{for(let i=0;i<n;i++){const q=Math.sqrt(i/n),a=i*2.4+r(),d=R*q*(.8+.4*r()),h=Math.max(0,1-q*1.25);lie(x+d*Math.cos(a),z+d*Math.sin(a)*1.2,.026+h*R*.62*(.5+.5*r()),r()*6.28,(r()-.5)*(h>.1?1.3:.25))}}
  pile(-HW-.10,-13.92,34,.34);pile(-HW-.06,-8.78,26,.30);pile(-HW-.32,-9.5,9,.20);for(const [x,z] of [[-2.35,-9.25],[-2.16,-9.02],[-2.30,-13.45],[-2.05,-13.75],[-1.72,-12.95],[-3.3,-12.95],[-1.45,-9.55]])lie(x,z,.028,r()*6.28,0)
  const N=shapes.map(()=>[]);rows.forEach((q,i)=>N[q[7]&&h1(i*1.9,3.3)<.52?3+i%2:i%3].push(q));N.forEach((own,k)=>{const q=new T.InstancedMesh(shapes[k],skin,own.length);q.name='牆磚';q.castShadow=q.receiveShadow=true;q.frustumCulled=false;own.forEach(([x,y,z,rx,ry,rz,s],i)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');o.scale.setScalar(s);o.updateMatrix();q.setMatrixAt(i,o.matrix);const t=r();q.setColorAt(i,t<.14?c.setRGB(.20,.095,.080):t<.24?c.setRGB(.44,.27,.17):c.setRGB(.36+.12*r(),.120+.045*r(),.070+.030*r()))});scene.add(q)})
  {const q=new T.InstancedMesh(new T.BoxGeometry(PITCH,UP,DEEP),set.make.pics&&new T.MeshStandardMaterial({color:'#8f887a',map:set.make.pics.wall,roughness:1}),joints.length);q.name='牆磚';q.castShadow=q.receiveShadow=true;q.frustumCulled=false;o.scale.setScalar(1);joints.forEach(([x,y,z],i)=>{o.position.set(x,y,z);o.rotation.set(0,Math.PI/2,0);o.updateMatrix();q.setMatrixAt(i,o.matrix)});scene.add(q)}
  return {outside,at}
}
