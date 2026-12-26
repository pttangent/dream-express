import * as T from 'three'
import {receiver} from './receivers.js'
import {objects,canvasMap,print} from './objects.js'
import {random} from './plan.js'

export function equipmentPlan(p){
  p.material('finish',0x39464a,'paint',.36,.16)
  p.material('slate',0x182126,'steel',.43,.12)
  p.material('pcb',0x20262b,'paint',.49)
  p.material('lcd',0xacffe7,'plain',.29,0,[.22,1.65,1.26])
  p.material('workLamp',0xdae9e5,'plain',.34,0,[3.1,6.45,7.89])
  const desk=(x,z,w,d,h=.72)=>{
    p.box('slate',[x,h*.5,z],[w-.085,h,d-.09],{solid:true,charts:'XxZz'})
    p.box('finish',[x,h-.03,z],[w,.06,d])
    for(let j=0;j<5;j++){
      const s=Math.sign(x)
      p.trim('pcb',[x-s*(w*.5-.034),.087+j*.113,z],[.033,.095,d-.147])
      p.trim('steel',[x-s*(w*.5-.007),.118+j*.113,z],[.044,.014,.203])
    }
  }
  // The closest receiver is set a little askew on a two-deck edit console.
  desk(1.412,.105,1.64,1.18,.675)
  receiver(p,1.421,.676,.009,-.418,1.25,'warning')
  desk(-1.525,-1.564,1.414,2.55,.56)
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    if(i===0&&j===2)continue
    receiver(p,-1.52,.561+j*.678,-.733-i*.827,Math.PI/2,.819,
      ['bars','portrait','blue','snow','off','clock','off','snow','warning'][j*3+i])
  }
  // Two forward-looking stacks interrupted by blank monitors.
  desk(1.456,-4.16,1.546,1.29,.62)
  for(let i=0;i<2;i++)for(let j=0;j<3;j++){
    receiver(p,1.092+i*.739,.623+j*.605,-4.121,-.065,.73,
      ['off','clock','snow','bars','portrait','snow'][2*j+i])
  }
  desk(-1.589,-7.51,1.32,1.82,.851)
  receiver(p,-1.536,.854,-7.78,.44,1.115,'snow')
  receiver(p,-1.536,1.773,-7.78,.44,1.115,'off')
  desk(1.609,-11.2,1.287,2.66,.75)
  receiver(p,1.495,.753,-10.91,-.63,1.08,'blue')
  desk(-1.653,-12.78,1.18,1.85,.66)
  receiver(p,-1.638,.661,-12.7,.35,.914,'warning')
  for(const [x,z] of [[-1.975,2.18],[1.982,-6.77],[-1.91,-10.12],[1.985,-13.35]]){
    const side=Math.sign(x)
    p.box('slate',[x,1.044,z],[.552,2.088,.823],{solid:true,charts:'XxZzY'})
    for(let j=0;j<11;j++){
      const y=.144+j*.172
      p.trim('finish',[x-side*.285,y,z],[.038,.152,.805])
      p.trim('pcb',[x-side*.308,y,z+.123],[.017,.077,.334])
      for(let k=0;k<3;k++)p.trim((j+k)%3===0?'lcd':j%4?'amber':'red',[x-side*.309,y+.018,z-.296+k*.059],[.014,.02,.021])
    }
  }
  for(const [x,z] of [[-.956,.669],[1.011,-2.26],[-.94,-7.51],[1.261,-11.24]]){
    p.trim('blackSteel',[x,3.067,z],[.394,.118,1.63])
    for(let s of [-1,1])p.trim('workLamp',[x+s*.082,2.993,z],[.085,.049,1.531])
    for(let s of [-1,1])p.trim('steel',[x,3.313,z+s*.68],[.025,.413,.025])
  }
}

function deck(b,x,y,z,a,w){
  const {at,box,cyl}=b
  at([x,y,z],a,w,()=>{
    box(0x1b2426,0,.086,0,1,.17,.692,.009)
    box(0x3e4c50,0,.083,.348,.992,.142,.034,.008,'steel')
    box(0x090d0e,-.142,.108,.368,.514,.06,.017,.005)
    box(0x0a1516,.203,.099,.364,.199,.07,.019)
    for(let i=0;i<6;i++)box(0x63e5cd,.135+i*.026,.093,.375,.013,.024,.003,0,'lit')
    for(let i=0;i<7;i++)box(i===4?0xa1382e:0x878d88,-.375+i*.07,.047,.376,.058,.022,.023)
    for(let i=0;i<2;i++)cyl(0x949797,.376+i*.062,.091,.383,.025,.025,.035,'steel',[Math.PI/2,0,0])
  })
}

export function controlRoom(scene,p){
  const b=objects(scene,'Intercom'),{box,wire,cyl,at}=b,rnd=random(1112)
  for(const [x,z,a] of [[1.43,.11,0],[-1.52,-1.57,Math.PI/2],[1.46,-4.16,0],[-1.59,-7.51,Math.PI/2],[1.61,-11.2,-Math.PI/2]]){
    for(let i=0;i<3;i++)deck(b,x,.054+i*.148,z,a,.85)
  }
  // A disused vision mixer, its rows of faders at different stops.
  at([-1.53,.845,-6.921],1.386,.87,()=>{
    box(0x30393c,0,.087,0,.787,.148,.663,.015)
    for(let j=0;j<9;j++){
      const x=(j-4)*.081
      box(0x08090b,x,.165,.094,.015,.012,.253)
      box(0xf0e1c2,x,.177,.18-rnd()*.194,.055,.034,.046,.008)
      for(let k=0;k<3;k++)cyl(k===2?0x863b32:0x526366,x,.185,-.11-.077*k,.022,.026,.05,'steel')
      box(j%3===2?0xe33418:0xf0c870,x,.171,.269,.05,.017,.038,0,'lit')
    }
  })
  for(let i=0;i<9;i++){
    const z=-i*1.488+1.45,sign=i%2===0?1:-1
    for(let k=0;k<2;k++){
      const color=k===0?0x181214:0x232525
      const a=z-k*.082
      wire(color,[[sign*2.174,.34,a-.41],[sign*1.89,.02,a],[sign*1.018,.017,a+.138],
        [sign*(.47+rnd()*.5),.019,a-.06],[sign*.362,.017,a-.63],[-sign*.216,.022,a-.94],
        [-sign*.937,.018,a-.747],[-sign*1.385,.018,a-.906],[-sign*1.98,.131,a-1.392]],.012+k*.004,'vinyl',47)
    }
  }
  for(let j=0;j<6;j++){
    const x=(j<3?1:-1)*(1.32+j%3*.074)
    wire(0x111517,[[x,3.442,3.82],[x,3.395,1.74],[x,2.947+j*.039,.03],[x,3.355,-2.26],
      [x,2.795+j*.047,-4.16],[x,3.345,-5.9],[x,3.016,-8.46],[x,3.337,-9.634],[x,3.012,-11.93],[x,3.319,-14.17]],.016,'vinyl',95)
  }
  const plate=canvasMap(768,136,(c,w,h)=>{
    c.fillStyle='#141b1e';c.fillRect(0,0,w,h);c.fillStyle='#ff7860'
    c.textAlign='center';c.font='bold 77px monospace';c.fillText('●  ON   AIR',w/2,94)
  })
  print(scene,plate,0,2.91,p.front+.124,1.4,.25,0,true)
  b.finish()
  const light=new T.PointLight(0x81c5ff,.66,3.9,2)
  light.position.set(-.933,1.47,-1.4);scene.add(light)
  return t=>{light.intensity=.65+.048*Math.sin(20*t)+.031*Math.sin(17.61*t)}
}
