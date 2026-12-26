import * as T from 'three'
import {WIDTH,HEIGHT,BACK,ROOM,DOOR,G} from './webcorePlan.js'
import {WINDOWS} from './webcoreLayout.js'
import {page,HERS} from './webcorePage.js'
const WOVEN=HERS.split('\n').find(l=>l.startsWith('float woven'))+'\n'

// Her walls. The paper repeats every 0.6 m, and that is the grid the pages use when they come.
const HW=WIDTH/2
const board=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
export function walls(scene){
  {const map=board(1024,1024,(g,w)=>{w/=2;g.scale(2,2);g.fillStyle='#f8eef3';g.fillRect(0,0,w,w);for(let i=0;i<8;i+=2){g.fillStyle='#f1e1ee';g.fillRect(i*64,0,64,w)}g.fillStyle='#e3cbe3';for(let i=0;i<8;i++)g.fillRect(i*64-1,0,2,w)
      const sprig=(x,y,s,a)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);g.strokeStyle='#8fb08a';g.lineWidth=4;g.beginPath();g.moveTo(0,8);g.quadraticCurveTo(10,50,-4,86);g.stroke();g.fillStyle='#9cc096';for(const [u,v,t] of [[-20,66,-.8],[18,54,.7]]){g.save();g.translate(u,v);g.rotate(t);g.beginPath();g.ellipse(0,0,10,19,0,0,7);g.fill();g.restore()}for(const [t,l,c] of [[-2,34,'#9c7fe0'],[-1.14,34,'#9c7fe0'],[.15,30,'#b79df0'],[2.99,30,'#b79df0'],[1.57,38,'#a98ce8']]){g.save();g.rotate(t);g.fillStyle=c;g.beginPath();g.ellipse(l*.55,0,l*.58,l*.4,0,0,7);g.fill();g.restore()}g.fillStyle='#fff6d8';g.beginPath();g.arc(0,2,6,0,7);g.fill();g.restore()}
      sprig(128,110,.95,-.12);sprig(384,350,.95,.14)});map.wrapS=map.wrapT=T.RepeatWrapping
    // printed on embossed paper: the stripes stand a hair above the ground
    const bump=board(512,512,(g,w)=>{const d=g.createImageData(w,w);let k=11;for(let y=0;y<w;y++)for(let x=0;x<w;x++){k=(k*16807)%2147483647;const s=Math.floor(x/64)%2?18:0,v=112+s+((k>>8)%26)+9*Math.sin(y*.9+Math.sin(x*.21)*3),i=(y*w+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0)});bump.colorSpace=T.NoColorSpace;bump.wrapS=bump.wrapT=T.RepeatWrapping
    const m=new T.MeshStandardMaterial({map,bumpMap:bump,bumpScale:.6,roughness:.78})
    // on the side where the net is hers the pattern goes over into pixels before the wall ends, square by square
    m.onBeforeCompile=s=>{s.uniforms.saved=page.paper;s.vertexShader='varying vec3 vWall;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vWall=(modelMatrix*vec4(transformed,1.)).xyz;')
      s.fragmentShader='varying vec3 vWall;uniform sampler2D saved;\nfloat h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n'+WOVEN+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec3 web=vec3(0.);if(vWall.x<-2.6){vec2 w=vec2(8.8-vWall.z,vWall.y)/.6,h=floor(w*2.);vec3 c=textureGrad(saved,w,dFdx(w),dFdy(w)).rgb;
        if(woven(h)>.5){diffuseColor.rgb=c*.3;web=c*vec3(.60,.58,1.)*.27;
          if(h1(h*.21+7.7)<.60*smoothstep(4.4,8.4,w.x)){vec2 f=abs(fract(w*2.)-.5),l=smoothstep(.5-.02-fwidth(w)*3.,vec2(.5),f);diffuseColor.rgb=vec3(.004,.008,.05);web=vec3(.004,.012,.17)+vec3(.03,.14,1.)*max(l.x,l.y)*.7;}}
        else if(h1(h*.35+2.2)<smoothstep(3.8,7.,w.x))diffuseColor.rgb=c;}`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=web;')}
    const hang=(w,h,at,yaw,holes=[])=>{const f=new T.Shape([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(q=>new T.Vector2(...q)));for(const [a,b,c,d] of holes)f.holes.push(new T.Path([[a,b],[a,d],[c,d],[c,b]].map(q=>new T.Vector2(...q))));const g=new T.ShapeGeometry(f),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(u.getX(i)+w/2)/.6,(u.getY(i)+h/2)/.6);const q=new T.Mesh(g,m);q.position.set(...at);q.rotation.y=yaw;q.receiveShadow=true;q.name='壁紙';scene.add(q)}
    const L=ROOM.z1-ROOM.z0,mid=(ROOM.z0+ROOM.z1)/2,side=HW-DOOR[0]/2-.08,over=HEIGHT-DOOR[1]-.08
    const cut=(wall,s)=>WINDOWS.filter(w=>w[0]===wall&&BACK-w[1]*G>ROOM.z0+.01).map(([,c,r,n,k])=>{const a=s*(BACK-c*G-mid),b=s*(BACK-(c+n)*G-mid);return [Math.min(a,b),r*G-HEIGHT/2,Math.max(a,b),(r+k)*G-HEIGHT/2]})
    hang(L,HEIGHT,[-HW+.006,HEIGHT/2,mid],Math.PI/2,cut('L',-1));hang(L,HEIGHT,[HW-.006,HEIGHT/2,mid],-Math.PI/2,cut('R',1))
    for(const s of [-1,1])hang(side,HEIGHT,[s*(HW-side/2),HEIGHT/2,BACK-.006],Math.PI);hang(DOOR[0]+.16,over,[0,HEIGHT-over/2,BACK-.006],Math.PI)}
}
