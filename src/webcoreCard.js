import * as T from 'three'
import {WIDTH,COURT_Z} from './webcorePlan.js'
import {AIR,windowShadow} from './webcoreStacks.js'

// One card, in a window that is exactly as large as the card needs
const CW=.84,CH=1.14,X=1000,E=11,BAR=54,W=CW+2*E/X,H=CH+(BAR+2*E)/X,D=.012
function framed(face){
  const c=document.createElement('canvas'),w=c.width=Math.round(W*X),h=c.height=Math.round(H*X),g=c.getContext('2d'),box=(x,y,w,h,a,b,f)=>{g.fillStyle=a;g.fillRect(x,y,w,h);g.fillStyle=b;g.fillRect(x+3,y+3,w-3,h-3);g.fillStyle=f;g.fillRect(x+3,y+3,w-6,h-6)}
  box(0,0,w,h,'#ffffff','#7d7d7d','#c0c0c0');const t=g.createLinearGradient(E,0,w-E,0);t.addColorStop(0,'#10128c');t.addColorStop(1,'#4a5ad8');g.fillStyle=t;g.fillRect(E-3,E-3,w-2*E+6,BAR-4)
  g.fillStyle='#fff';g.font='bold 30px Tahoma,Verdana,sans-serif';g.textBaseline='middle';g.fillText('heart.bmp',E+12,E+BAR/2-4)
  for(let i=0;i<3;i++){const x=w-E-42-i*42-(i?4:0),y=E+5;box(x,y,38,34,'#ffffff','#6a6a6a','#c0c0c0');g.strokeStyle=g.fillStyle='#000';g.lineWidth=4;g.beginPath();if(!i){g.moveTo(x+11,y+9);g.lineTo(x+27,y+25);g.moveTo(x+27,y+9);g.lineTo(x+11,y+25);g.stroke()}else if(i===1){g.strokeRect(x+10,y+9,18,16)}else g.fillRect(x+9,y+22,14,4)}
  g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(E,E+BAR,CW*X,CH*X);g.drawImage(face,E,E+BAR,CW*X,CH*X)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map}
export async function courtCard(scene,still){
  const loader=new T.ImageLoader()
  const faces=await Promise.all(['queen','king'].map(async name=>{
    return framed(await loader.loadAsync(import.meta.env.BASE_URL+'webcore/'+name+'.webp'))
  }))
  const mount=new T.Group()
  mount.name='紅心';mount.position.set(-WIDTH/2+AIR,1.68,COURT_Z);mount.rotation.y=Math.PI/2;scene.add(mount)
  const edge=new T.Mesh(new T.BoxGeometry(W,H,D),new T.MeshStandardMaterial({color:'#8f92b4',roughness:.45}));edge.castShadow=true
  mount.add(edge)
  const shadow=windowShadow(W,H)
  shadow.position.set(.022,-.030,-.034);mount.add(shadow)

  const front=new T.PlaneGeometry(W,H)
  const ink=new T.MeshStandardMaterial({map:faces[0],emissiveMap:faces[0],color:'#4c4c4c',emissive:'#7f7d90',roughness:.6}),tear={value:7}
  ink.userData.tinted=true
  ink.addEventListener('dispose',()=>faces[ink.map===faces[0]?1:0].dispose())
  // Offset the original texels only during the change. Keep mipmaps at rest.
  ink.onBeforeCompile=s=>{
    s.uniforms.tear=tear
    s.fragmentShader='uniform float tear;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      if(tear>=7.){
        #include <map_fragment>
      }else{
        vec2 p=vMapUv;
        float row=floor(p.y*32.);
        float n=fract(sin(row*31.7+tear*13.1)*1543.6);
        float dx=(7.-tear)*.005;
        if(n>.65)p.x+=(n-.825)*dx*15.;
        vec2 delta=vec2(dx,0.);
        diffuseColor.rgb*=vec3(texture2D(map,p-delta).r,texture2D(map,p).g,texture2D(map,p+delta).b);
      }`)
  }
  const print=new T.Mesh(front,ink)
  print.receiveShadow=true
  print.position.z=D/2+.0003;mount.add(print)
  let face,changed=-Infinity
  return (blue,time,transit)=>{
    if(face!==blue){
      changed=still||transit||face===undefined?-Infinity:time
      face=blue;ink.map=ink.emissiveMap=faces[+blue]
    }
    tear.value=Math.min(7,Math.floor((time-changed)*22))
  }
}
