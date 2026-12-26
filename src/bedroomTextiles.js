import * as T from 'three'
import {canvasMap} from './objects.js'
import {random} from './plan.js'

// UV0 is the sewn pattern. Keep the scan in a second, metric coordinate
// system so the weave does not change scale with the printed motif.
export function clothUV(g,fabric,w,h){
  const map=g.attributes.uv.clone()
  for(let i=0;i<map.count;i++)map.setXY(i,map.getX(i)*w/fabric.w,map.getY(i)*h/fabric.h)
  g.setAttribute('uv1',map)
  return g
}
export function textile(name,swatch,tint=0xffffff,map=null,amount=.82){
  return new T.MeshPhysicalMaterial({
    name,color:tint,map,roughness:swatch.rough?1:.89,metalness:0,side:T.DoubleSide,
    normalMap:swatch.n,normalScale:new T.Vector2(amount,amount),roughnessMap:swatch.rough||null,
    aoMap:swatch.ao||null,aoMapIntensity:.8,shadowSide:T.DoubleSide,sheen:.59,
    sheenColor:0xe2d1be,sheenRoughness:.85
  })
}

function stitch(g,x,y,w,h,size){
  g.strokeStyle='rgba(40,26,13,.39)';g.lineWidth=2.55;g.strokeRect(x,y,w,h)
  g.save();g.setLineDash([3.5,2.8]);g.strokeStyle='rgba(255,232,202,.73)';g.lineWidth=.95
  g.strokeRect(x+size,y+size,w-2*size,h-2*size);g.restore()
}
function star(g,x,y,r,turn,color){
  g.save();g.translate(x,y);g.rotate(turn);g.fillStyle=color;g.beginPath()
  for(let n=0;n<10;n++){
    const a=n*Math.PI/5-Math.PI/2,R=n%2?.444*r:r
    g.lineTo(R*Math.cos(a),R*Math.sin(a))
  }
  g.closePath();g.fill()
  g.strokeStyle='#572e1c64';g.lineWidth=2;g.stroke()
  g.setLineDash([2.4,1.6]);g.strokeStyle='#ffedbaa2';g.lineWidth=1.02;g.stroke()
  g.restore()
}
export function quiltPrint(){
  const r=random(184)
  return canvasMap(2048,2048,(g,w,h)=>{
    const a=w/10,b=h/10
    const pieces=['1030042103','0023120130','4201000311','0110242100','1321100320','0012301040','3200110310','0013020102','2301013200','1020430131']
    const colors=['#334970','#586984','#d59542','#a24a3d','#d5b88a']
    for(let j=0;j<10;j++)for(let i=0;i<10;i++){
      const code=Number(pieces[j][i])
      g.save();g.translate(i*a,j*b);g.beginPath();g.rect(0,0,a+1,b+1);g.clip()
      g.fillStyle=colors[code];g.fillRect(0,0,a+1,b+1)
      if(code<2){
        if(code===0&&r()>.209||code===1&&r()>.86){
          star(g,a*.5,b*.5,(.355+.076*r())*a,(r()-.5)*.58,r()<.8?'#edb757':'#eecfa6')
        }else{
          for(let k=0;k<39;k++){
            g.fillStyle='#f1cf8a';g.beginPath();g.arc(r()*a,r()*b,1+r()*1.74,0,2*Math.PI);g.fill()
          }
        }
      }else if(code===4||code===3&&r()<.58){
        for(let k=0;k<4;k++){
          g.fillStyle='#37182231';g.fillRect(0,52*k+3,a,15);g.fillRect(52*k,0,15,b)
          g.fillStyle='#ffcea668';g.fillRect(0,52*k+27,a,2);g.fillRect(52*k+24,0,2,b)
        }
      }else if(r()<.5){
        for(let k=-1;k<12;k++){
          g.fillStyle='#5524081f';g.fillRect(k*19,0,5,b)
          g.fillStyle='#ffe19842';g.fillRect(k*19+7,0,1.1,b)
        }
      }else{
        star(g,a*.5,b*.5,a*.316,-.2,code===3?'#eabe6e':'#36476b')
      }
      const shade=g.createRadialGradient(a*.445,b*.452,1,a*.5,b*.5,a*.682)
      shade.addColorStop(0,'#fff8df13');shade.addColorStop(.62,'#45201a03');shade.addColorStop(1,'#45201a41')
      g.fillStyle=shade;g.fillRect(0,0,a,b)
      stitch(g,0,0,a,b,4.4)
      g.restore()
    }
    g.strokeStyle='#915437';g.lineWidth=26;g.strokeRect(0,0,w,h)
    stitch(g,4,4,w-8,h-8,4)
    const pixels=g.getImageData(0,0,w,h),buf=pixels.data
    for(let i=0;i<buf.length;i+=4){
      const n=(r()-.5)*19
      buf[i]+=n;buf[i+1]+=n;buf[i+2]+=n
    }
    g.putImageData(pixels,0,0)
  })
}
export function plaid(){
  const map=canvasMap(512,512,(g,w,h)=>{
    g.fillStyle='#87372c';g.fillRect(0,0,w,h)
    for(let j=0;j<2;j++){
      for(let k=0;k<4;k++){
        for(const [x,sz,c] of [[0,44,'#142944a7'],[28,12,'#152632cc'],[38,2,'#f7c981ac'],[59,7,'#f7c69267'],[70,4,'#fece94ac'],[80,23,'#bf5827a8'],[93,3,'#f6e2c5bf'],[106,13,'#1c2b4987']]){
          g.fillStyle=c;g.fillRect(128*k+x,0,sz,h)
        }
      }
      g.translate(512,0);g.rotate(Math.PI*.5)
    }
    for(let x=0;x<w;x+=3){g.fillStyle='#eecca934';g.fillRect(x,0,1,h);g.fillRect(0,x,w,1)}
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}
