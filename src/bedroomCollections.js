import {dieCast,detail} from './toys.js'
import * as T from 'three'
import {canvasMap,objects} from './objects.js'
import {random} from './plan.js'
import {bookcases,local,tvUnit} from './bedroomPlan.js'
import {json} from './download.js'
const ivory=0xf8ead1,navy=0x25334a,wine=0xb73420,chrome=0xb5ad9d,brass=0xc59853,ebony=0x2b2521
const colors=[0xd34826,0x1579a5,0x31537d,0xefaa35,0xf3e3be,0x559786,0x9d4c36]
function globe(scene,b,where,land){
  const map=canvasMap(1024,512,(g,w,h)=>{
    const r=random(114)
    g.fillStyle='#517d91';g.fillRect(0,0,w,h)
    g.strokeStyle='#976839';g.lineWidth=1
    for(const loop of land){
      g.beginPath()
      for(const [x,y] of loop)g.lineTo(w*(.5+x/360),h*(.5-y/180))
      g.closePath();g.fillStyle=['#b89a60','#d1aa71','#c9a872','#bd934e'][Math.floor(r()*4)]
      g.fill();g.stroke()
    }
    for(let i=0;i<=36;i++){
      g.fillStyle=i%3?'#ead9ae44':'#fee7ad77'
      g.fillRect(i*w/36,0,1,h);g.fillRect(0,i*h/18,w,1)
    }
    g.fillStyle='#944431';g.fillRect(0,h/2,w,2)
    g.textAlign='center';g.font='bold 11px Georgia'
    for(const [x,y,t] of [[-106,52,'N. AMERICA'],[-61,-12,'BRAZIL'],[20,14,'AFRICA'],[92,55,'ASIA'],[138,-26,'AUSTRALIA'],[17,53,'EUROPE']]){
      g.fillStyle='#533621';g.fillText(t,w*(.5+x/360),h*(.5-y/180))
    }
    for(let j=0;j<58000;j++){g.fillStyle=r()>.5?'#ffffc71a':'#16293118';g.fillRect(w*r(),h*r(),1+r()*2,1)}
  })
  const [x,y,z]=where
  const axis=new T.Group();axis.position.set(x,y+.168,z);axis.rotation.set(-.394,1.08,-.163)
  const ball=new T.Mesh(new T.SphereGeometry(.121,40,28),new T.MeshPhysicalMaterial({map,roughness:.312,clearcoat:.313,clearcoatRoughness:.26}))
  ball.rotation.y=1.368;ball.name='Terrestrial globe · vintage school atlas'
  ball.castShadow=ball.receiveShadow=true;scene.add(axis);axis.add(ball)
  b.cyl(0x543021,x,y+.008,z,.072,.082,.016,'wood')
  b.cyl(brass,x,y+.021,z,.045,.065,.009,'steel')
  b.cyl(0x673a22,x,y+.031,z,.028,.044,.019,'wood')
  b.at([x,y+.168,z],[-.394,1.08,-.163],1,()=>{
    b.solid(new T.TorusGeometry(.133,.0047,7,40,Math.PI),brass,[0,0,0],[0,0,Math.PI/2],'steel')
    b.cyl(brass,0,0,0,.0047,.0047,.276,'steel')
    b.bulb(brass,[0,.139,0],.007,'steel')
  })
  b.wire(brass,[[x,y+.023,z],[x-.021,y+.044,z-.007],[x-.038,y+.059,z+.01]],.008,'steel',9)
  return ball
}
export function rocket(b,pt,s=1,paint=wine,angle=0){
  b.at(pt,angle,s,()=>{
    b.cyl(ebony,0,.005,0,.051,.053,.01,'paint')
    b.cyl(brass,0,.016,0,.016,.026,.024,'steel')
    b.cyl(ebony,0,.036,0,.021,.029,.035,'steel')
    b.cyl(ivory,0,.126,0,.032,.031,.173,'polish',undefined,24)
    b.cyl(paint,0,.228,0,.022,.032,.038,'polish',undefined,24)
    b.cyl(paint,0,.275,0,.002,.022,.058,'polish',undefined,24)
    for(const j of [.058,.183,.195])b.cyl(paint,0,j,0,.0323,.0323,.006,'polish')
    for(let j=0;j<12;j++)b.at([0,.105,0],j*Math.PI/6,1,()=>{
      b.box(paint,0,.008*(j%2),.031,.0155,.008,.002,0,'paint')
    })
    for(let i=0;i<3;i++)b.at([0,0,0],2.095*i+.28,1,()=>{
      const fin=new T.Shape()
      fin.moveTo(.021,.031);fin.lineTo(.068,.018);fin.lineTo(.06,.057);fin.lineTo(.026,.099)
      fin.closePath()
      b.solid(new T.ExtrudeGeometry(fin,{depth:.004,bevelEnabled:false}),paint,[0,0,0],[0,0,0],'polish')
    })
    b.cyl(0x2f4052,0,.154,.031,.01,.01,.004,'steel',[Math.PI/2,0,0],12)
  })
}
let made=0
export function race(b,pos,col,scale=1,angle=0){detail(scale<1?.42:.62,()=>dieCast(b,pos,col,scale,angle,made++))}
function cube(b,pos,angle,sz=.089){
  const c=[ivory,wine,0xea8925,0x2866b0,0xe7db27,0x39806b]
  b.at(pos,angle,sz/.091,()=>{
    b.box(0x232222,0,.045,0,.09,.09,.09,.003,'paint')
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const k=Math.abs(4*i+j*3)
      b.box(c[k%6],i*.03,.045+j*.03,.0451,.026,.026,.001,0,'vinyl')
      b.box(c[(2+k)%6],i*.03,.0901,j*.03,.026,.001,.026,0,'vinyl')
      for(const s of [-1,1])b.box(c[(3+s+k)%6],s*.0451,.045+j*.03,i*.03,.001,.026,.026,0,'vinyl')
    }
  })
}
export function carton(b,center,size,col,rim=ivory){
  const [x,y,z]=center,[w,h,d]=size
  b.box(col,x,y+h*.49,z,w,h*.97,d,0,'fabric')
  b.box(rim,x,y+h*.88,z,w+.006,h*.213,d+.006,0,'fabric')
  b.box(0x48342c,x,y+h*.435,z+d*.5,w*.39,h*.26,.004,0,'paint')
  b.box(0xdac399,x,y+h*.434,z+d*.5+.0026,w*.357,h*.21,.003,0,'fabric')
  for(let j=0;j<3;j++)b.box(0x8b6751,x,y+h*(.39+j*.053),z+d*.5+.0046,w*(.216-j*.03),h*.018,.0008,0,'fabric')
}
function radioClock(b,p){
  b.at(p,-.14,1,()=>{
    b.box(0x9f6441,0,.062,0,.256,.118,.14,.019,'wood')
    b.box(ebony,0,.072,.071,.226,.078,.01,.009,'polish')
    for(const [x,active] of [[-.073,'adfcbe'],[-.032,'fgbc'],[.023,'fgbc'],[.068,'abdeg']]){
      for(const [i,k] of ['a','g','d'].entries())if(active.includes(k))b.box(0xe76d41,x,.093-.021*i,.0765,.025,.003,.002,0,'lit')
      for(const [i,k] of ['f','b','e','c'].entries())if(active.includes(k))b.box(0xe76d41,x+(i%2?.014:-.014),.083-.021*Math.floor(i/2),.0765,.004,.0175,.002,0,'lit')
    }
    for(const y of [.064,.08])b.box(0xe76d41,-.003,y,.077,.004,.004,.002,0,'lit')
    for(let j=0;j<4;j++)b.box(brass,-.044+j*.033,.123,.011,.025,.008,.042,0,'steel')
  })
}
export async function collections(scene,tex){
  const land=await json('bedroom/globe.json')
  const shelf=bookcases[0],b=objects(scene,'Boyhood objects · display shelves')
  const slot=(j,x,z=.034)=>[x,.716+j*(2.763-.702)/6,z]
  const globeBall=globe(scene,b,local(shelf,...slot(2,1.224,.017)),land)
  b.at(shelf.slice(0,3),shelf[3],1,()=>{
    rocket(b,slot(2,.923,.05),.986,wine,-.38)
    cube(b,slot(2,.776,.061),.265)
    race(b,slot(2,1.171,.131),wine,.706,.043)
    race(b,slot(2,.519,.119),0xe8a823,.723,-.09)
    race(b,slot(2,.367,.119),ivory,.736,.07)
    radioClock(b,slot(1,-.952,.052))
    rocket(b,slot(1,-.525,.028),.78,navy,.2)
    cube(b,slot(1,-.701,.095),-.198)
    carton(b,slot(1,.843,.038),[.391,.18,.228],navy,0x945242)
    race(b,slot(1,.851,.012).map((x,i)=>i===1?x+.178:x),0xe1b55d,1.16,.21)
    for(const [k,u,n] of [[2,-.931,2],[3,-1.17,3],[3,-.838,2],[4,-.46,1],[4,-.185,1],[5,-.319,2],[5,1.29,3]]){
      const [x,y,z]=slot(k,u,.01)
      for(let j=0;j<n;j++)b.at([x,y+.077*j,z],(j-1)*.073,1,()=>{
        carton(b,[0,0,0],[.25,.076,.207],colors[(j+k)%7],colors[(j+k+2)%7])
      })
    }
    for(let i=0;i<3;i++){
      race(b,slot(3,.402+.129*i,.097),[ivory,wine,navy][i],.68,.056)
      race(b,slot(0,-.465+i*.155,.101),[navy,wine,0xeeaa34][i],.746,-.109)
    }
    // A freestanding brass orbital model, the planets on individual arms.
    b.at(slot(3,1.234,.005),0,1,()=>{
      b.cyl(0x6b3925,0,.008,0,.093,.103,.015,'wood')
      b.cyl(brass,0,.099,0,.008,.016,.173,'steel')
      b.bulb(0xedab3b,[0,.186,0],.046,'polish')
      for(let j=0;j<6;j++){
        const theta=j*2.26,z=.067+j*.017,h=.045+j*.019
        b.at([0,h,0],theta,1,()=>{
          b.wire(brass,[[0,0,0],[z*.8,0,0],[z,0,0],[z,.043,0]],.0028,'steel',9)
          b.bulb(colors[(j+1)%colors.length],[z,.046,0],.012+j*.0026,'polish')
        })
      }
    })
  })
  race(b,[-1.933,.705,1.846],0xf8e3bf,1.13,1.011)
  race(b,[-2.262,.703,2.365],wine,1.185,.477)
  rocket(b,[-2.247,.703,2.155],1.12,0x284b62,1.1)
  // A little jar of mixed glass marbles by the tin robot.
  const jar=local(tvUnit,.574,.633,.14)
  b.at(jar,0,1,()=>{
    const lathe=new T.LatheGeometry([[0,.003],[.045,.004],[.05,.013],[.05,.123],[.04,.134],[.039,.158],[.044,.159],[.045,.166],[.036,.166],[.036,.153],[.037,.135],[.047,.122],[.047,.012],[0,.009]].map(p=>new T.Vector2(...p)),32)
    const glass=new T.MeshPhysicalMaterial({transparent:true,opacity:.177,roughness:.059,clearcoat:.56,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.27})
    const v=b.add(lathe,glass);v.name='Canning jar';v.renderOrder=2
    for(let j=0;j<4;j++)b.solid(new T.TorusGeometry(.041,.0015,5,26),0xddd2b4,[0,.139+j*.0056,0],[Math.PI*.5,0,0],'steel')
    for(let j=0;j<4;j++)for(let i=0;i<8;i++){
      const t=i*Math.PI/4+j*.391,R=.032
      b.cyl(colors[(i+2*j)%7],R*Math.cos(t),.023+.023*j,R*Math.sin(t),.007,.005,.016,'polish',undefined,8)
      b.solid(new T.SphereGeometry(.012,10,7),colors[(i+2*j)%7],[R*Math.cos(t),.022+.023*j,R*Math.sin(t)],[0,0,0],'polish')
    }
  })
  // Cardboard archive and rolled sky charts occupy the gap to the entry wall.
  b.at([-2.263,.022,3.768],1.235,1,()=>{
    carton(b,[0,0,0],[.627,.311,.552],0x906448,0xb98758)
    carton(b,[-.064,.312,-.021],[.482,.224,.411],0x5e4439,0x845639)
    carton(b,[-.039,.536,-.017],[.51,.103,.427],navy,0xba4328)
    b.at([.002,.641,-.069],.283,1,()=>{
      for(let j=0;j<3;j++){
        b.cyl([ivory,navy,0xcaa16d][j],.018*j,.03,.062*j,.029,.029,.583,'fabric',[0,0,Math.PI/2],20)
        for(const x of [-.139,.153])b.cyl(0xb6763b,x,.03,.062*j,.0307,.0307,.009,'paint',[0,0,Math.PI/2],16)
      }
    })
    b.at([-.036,-.002,.393],[-.27,0,0],1,()=>{
      b.box(0xc2a478,0,.368,0,.498,.72,.032,.011,'wood')
      b.box(0x1d3852,0,.368,.018,.458,.692,.006)
      for(let i=0;i<9;i++){
        b.solid(new T.TorusGeometry(.038+.022*i,.0016,4,44),0x9e9977,[0,.39,.024],[0,0,0],'paint')
        b.bulb(colors[i%7],[Math.cos(i*2)*(.038+i*.022),.39+Math.sin(i*2)*(.038+i*.022),.026],.006+i*.0014,'polish')
      }
      b.bulb(0xe1a14f,[0,.39,.024],.027,'polish')
    })
  })
  b.finish()
  return globeBall
}
