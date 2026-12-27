import {digital} from './clock.js'
import {tubeMaterial} from './bedroomRaster.js'
import * as T from 'three'
import {canvasMap} from './objects.js'
import {random} from './plan.js'
import {skyShow} from './skyShow.js'

// An original 4:3 cartridge demo. Tap the pad or cabinet to bank the model
// biplane up through the stars. Leaving the game alone restores attract mode.
const W=288,H=216
function sky(g,t){
  const grad=g.createLinearGradient(0,0,0,187)
  grad.addColorStop(0,'#183d9a');grad.addColorStop(.48,'#317ded');grad.addColorStop(1,'#89e5fd')
  g.fillStyle=grad;g.fillRect(0,0,W,H)
  const r=random(16)
  for(let i=0;i<14;i++){
    const y=22+Math.floor(r()*129)
    const x=Math.floor(((r()*437+437)-(t*(9+y*.082)%437))%437)-65
    const s=4+r()*8
    for(let j=-4;j<5;j++){
      const h=Math.round((s*(1-Math.abs(j/5))*(.7+r()*.85)))
      g.fillStyle='#85c4fa';g.fillRect(x+j*6,y-h,7,h+3)
      g.fillStyle='#e4ffff';g.fillRect(x+j*6,y-h-2,6,h)
      g.fillStyle='#aed8ff';g.fillRect(x+j*6,y-1,7,2)
    }
  }
  for(let k=0;k<5;k++){
    const a=['#506fc4','#2249a8','#175573','#217467','#288757'][k]
    const b=['#879efe','#476ae0','#2093a7','#63b84e','#84c344'][k]
    const o=Math.floor(t*[4,6,11,21,37][k])
    for(let x=0;x<W;x++){
      const v=x+o,u=v*.061+k*13
      const y=Math.round(151+k*13.3+10*Math.sin(u*.56)+4*Math.sin(u)+3*Math.sin(u*1.6)+1.4*Math.cos(u*4))
      g.fillStyle=a;g.fillRect(x,y,1,72)
      g.fillStyle=b;g.fillRect(x,y,1,1+Math.floor(6+5*Math.cos(u*.56)+2*Math.sin(v*.4)))
      if(k===4&&v%33<=3){g.fillStyle='#eeaf46';g.fillRect(x,y-3,1,4)}
    }
  }
}
const sprite=[
 '..................rrrrrr............',
 '..............rrryyyyyyyyyr.........',
 '...........rrryyyyyyyoor............',
 '..rr...........d....d..d......h.....',
 '..oyr..........d....d.dd....h.h.....',
 '..oyyr.........d..ww.bb...ooo.h.....',
 '...oyyrr....doooobbbbbooooyyr.h.....',
 '..rrrryyyyyyyyyyyyyyyyyyyyyyr.hw....',
 '....rrroooooooooooooooooyyoor.h.....',
 '...........dddoyyyyyyyyyyyyyh.h.....',
 '............ryyyyyyyyyyyr.....h.....',
 '.........rrryyyyyyrrrd........h.....',
 '........rrrrrrr.....d.d.............',
 '..................bb..bb............',
 '..................bw..bw............',
 '..................bb..bb............'
]
function plane(g,x,y,t,pitch){
  g.save();g.translate(Math.round(x),Math.round(y));g.rotate(pitch);g.scale(1.65,1.65)
  const ink={r:'#b83223',y:'#ffe05b',o:'#e88320',b:'#17204d',h:'#e4f2ff',d:'#6b3732',w:'#ffffff'}
  for(let j=0;j<sprite.length;j++)for(let i=0;i<sprite[j].length;i++){
    const c=sprite[j][i]
    if(c==='.'||(c==='h'&&Math.sin(t*48)>.13))continue
    g.fillStyle=ink[c];g.fillRect(i-18,j-8,1.08,1.08)
  }
  g.restore()
}
function star(g,x,y,t){
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(.85+.15*Math.sin(5*t),1)
  g.fillStyle='#ffe050';g.strokeStyle='#bd5c20';g.lineWidth=2
  g.beginPath()
  for(let i=0;i<10;i++){
    const a=i*.6283185-1.57,s=i%2?5.25:10
    g.lineTo(Math.cos(a)*s,Math.sin(a)*s)
  }
  g.closePath();g.stroke();g.fill();g.fillStyle='#fffdd1';g.fillRect(-3,-4,3,3);g.restore()
}
function show(g,t,channel){
  g.fillStyle='#182b4a';g.fillRect(0,0,W,H)
  if(channel===1){
    const a=['#dfdfde','#f2db47','#57c6c3','#69cc60','#d252b6','#cf4431','#3531bc']
    for(let i=0;i<7;i++){g.fillStyle=a[i];g.fillRect(i*42,0,42,156);g.fillStyle=a[6-i];g.fillRect(i*42,156,42,15)}
    g.fillStyle='#f4f1e4';g.fillRect(38,171,53,45);return
  }
  if(channel===2){
    const r=random(Math.floor(t*18))
    const p=g.getImageData(0,0,W,H)
    for(let i=0;i<p.data.length;i+=4){
      const v=12+r()*153
      p.data[i]=v*.91;p.data[i+1]=v;p.data[i+2]=v*1.13
    }
    g.putImageData(p,0,0)
    g.fillStyle='#bcfcba';g.font='bold 24px monospace';g.fillText('03',216,37);return
  }
  skyShow(g,t)
}
function computer(g,t,page){
  g.fillStyle='#051e20';g.fillRect(0,0,W,H)
  if(page===1){
    g.fillStyle='#2e8888';g.fillRect(0,0,W,H)
    for(let j=0;j<4;j++){
      g.fillStyle='#edd171';g.fillRect(24,20+j*38,17,14);g.fillStyle='#f6efdb';g.fillRect(26,18+j*38,7,4)
    }
    g.fillStyle='#cac9bd';g.fillRect(73,31,176,134);g.fillRect(0,191,W,25)
    g.fillStyle='#102986';g.fillRect(76,34,170,16)
    g.fillStyle='#f4f4f1';g.font='bold 10px monospace';g.fillText('AUGUST  1996',84,45);g.fillRect(79,54,163,104)
    g.fillStyle='#111c29';g.font='10px monospace'
    for(let i=0;i<31;i++)g.fillText(i+1,84+((i+4)%7)*22,70+Math.floor((i+4)/7)*16)
    g.strokeStyle='#b0331d';g.beginPath();g.arc(220,134,8,0,Math.PI*2);g.stroke()
    return
  }
  g.fillStyle='#84ffc8';g.font='bold 12px monospace'
  const lines=['HOME PC 486DX2   66MHz','8192K RAM   OK','','A:  1.44M   3.5"','D:  CD-ROM        READY','','08-31-96          '+digital(),'', 'C:> CD FLIGHT','C:> DIR','  SKY      EXE   46352','  PILOT    DAT    1280','', 'C:> SKY'+(Math.sin(t*5.4)>0?'_':'')]
  for(let i=0;i<lines.length;i++)g.fillText(lines[i],17,21+13.5*i)
}
function convex(w,h,r,bulge){
  const geo=new T.PlaneGeometry(w,h,80,64),pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),excess=Math.max(0,Math.abs(y)-(h*.5-r))
    const x=pos.getX(i)*(1-2*(r-Math.sqrt(Math.max(r*r-excess*excess,0)))/w)
    const u=x/(w*.5),v=y/(h*.5)
    pos.setXYZ(i,x,y,bulge*(1.38-.84*u*u-.769*v*v+.215*u*u*v*v))
    geo.attributes.uv.setXY(i,.5+x/w,.5+y/h)
  }
  geo.computeVertexNormals()
  return geo
}

export function setDisplay(root,glass,kind){
  const [x,y,z,w,h,r,bulge]=glass
  const tex=canvasMap(W,H,()=>{})
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.anisotropy=4
  const g=tex.image.getContext('2d')
  g.imageSmoothingEnabled=false
  const game=kind==='Stereo',pc=kind==='Desktop'
  const rate={value:0}
  const screen=tubeMaterial(tex,rate,kind)
  const obj=new T.Mesh(convex(w,h,r,bulge),screen)
  obj.position.set(x,y,z);obj.name='Phosphor '+kind
  obj.receiveShadow=true;root.add(obj)
  const state={channel:game||pc?0:kind==='Portable'?-1:0,taps:0,score:0,alt:105,vy:0}
  let last=-1,then=0,lastTap=-50,time=0,level=0,stars=[]
  function tick(t){
    time=t
    rate.value=t
    const step=Math.floor(t*(game?24:pc?(state.draw?20:5):17))
    if(last===step||state.channel===-1&&last!==-1)return
    const dt=T.MathUtils.clamp(t-then,0,.09)
    last=step;then=t
    screen.emissiveIntensity=state.channel<0?0:game?1.259:pc?.924:1.14
    if(state.channel<0)return
    if(game){
      sky(g,t)
      const live=t-lastTap<6
      if(live){
        state.vy+=101*dt;state.alt+=state.vy*dt
        if(state.alt>169){state.alt=169;state.vy=-23}
        if(state.alt<26){state.alt=26;state.vy=4}
        const period=Math.floor((t-level)/2.5)
        if(stars.length===0||stars.at(-1).i<period)stars.push({x:297,y:95+52*Math.sin(period*4.48),i:period})
        for(const a of stars){
          a.x-=65*dt
          if(!a.got&&Math.hypot(a.x-139,a.y-state.alt)<24){state.score++;a.got=true}
          if(!a.got)star(g,a.x,a.y,t)
        }
        stars=stars.filter(a=>a.x>-12)
        g.fillStyle='#fff6dd';g.font='bold 13px monospace';g.fillText('1P  '+String(state.score*100).padStart(6,'0'),21,24)
      }else{
        state.alt=98+14*Math.sin(t*1.52);state.vy=32*Math.cos(t*1.52)
      }
      plane(g,139,state.alt,t,state.vy*.003)
    }else if(state.draw)state.draw(g,t)
    else if(pc)computer(g,t,state.channel)
    else show(g,t+(state.shift||0),state.channel)
    tex.needsUpdate=true
  }
  function press(){
    last=-1
    if(game){
      const start=time-lastTap>=6
      if(start){level=time;state.score=0;stars=[]}
      lastTap=time;state.taps++;state.vy=-64;tick(time)
      return {tone:'play',message:''}
    }
    state.channel=pc?1-state.channel:(state.channel+2)%4-1
    tick(time)
    return {tone:pc?'key':'tune',message:pc?'':state.channel===-1?'關機':''}
  }
  tick(0)
  // another source: a recorder, say. Its picture is drawn elsewhere
  function feed(map){screen.emissiveMap=map||tex;state.fed=!!map;last=-1;if(state.channel<0&&map)state.channel=0}
  return {tick,press,state,feed,screen,obj}
}
