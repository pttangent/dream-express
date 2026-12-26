import {traumaPlan} from './traumaPlan.js'
import {kidPropsPlan} from './kidProps.js'
import {padPlan} from './padLayout.js'
import {chutePlan} from './chute.js'
import {loungePlan} from './lounge.js'
import {sittingPlan} from './sittingRoom.js'
import {equipmentPlan} from './broadcast.js'
import {Plan} from './plan.js'
import {strip} from './curves.js'

// The four memory cars deliberately share the same footprint.  The walls are
// assembled around the openings instead of putting a blue polygon over a wall:
// the sky, and the light it carries, can therefore enter the room for real.
const A=2.32,F=-15,B=4

function roomSettings(extra={}){
  return {
    width:4.64,front:F,back:B,nearFloor:0,eyeHeight:1.5,
    camera:{eye:[0,1.5,3.35],target:[0,1.47,-8.15],fov:59},
    ...extra
  }
}

function sideWall(p,s,mat,windows,height=p.height,depth=.22){
  // windows are [z0,z1,y0,y1]. Every interval not listed is masonry, so an
  // opening is never merely a texture pretending to be glass.
  const ws=[...windows].sort((a,b)=>a[0]-b[0])
  let prev=F
  for(const [z0,z1,lo,hi] of ws){
    if(z0>prev+.001)p.side(mat,s,(prev+z0)/2,z0-prev,0,height,depth)
    if(lo>0.001)p.side(mat,s,(z0+z1)/2,z1-z0,0,lo,depth)
    if(hi<height-.001)p.side(mat,s,(z0+z1)/2,z1-z0,hi,height,depth)
    prev=z1
  }
  if(prev<B-.001)p.side(mat,s,(prev+B)/2,B-prev,0,height,depth)
}

function rectFrame(p,s,w,frame,blind=null){
  const [z0,z1,lo,hi]=w, x=s*(A-.035), xo=s*(A+.025), d=z1-z0
  p.trim(frame,[xo,(lo+hi)/2,z0],[.14,hi-lo+.16,.09])
  p.trim(frame,[xo,(lo+hi)/2,z1],[.14,hi-lo+.16,.09])
  p.trim(frame,[xo,lo,z0+d*.5],[.14,.13,d+.14])
  p.trim(frame,[xo,hi,z0+d*.5],[.14,.13,d+.14])
  // A second, recessed reveal makes the empty cut-out legible in silhouette.
  p.trim(frame,[x,(lo+hi)/2,z0],[.045,hi-lo-.02,.035])
  p.trim(frame,[x,(lo+hi)/2,z1],[.045,hi-lo-.02,.035])
  if(blind){
    const n=Math.max(4,Math.floor((hi-lo)*5))
    for(let i=1;i<n;i++){
      const y=lo+(hi-lo)*i/n
      p.trim(blind,[x+s*.025,y,(z0+z1)/2],[.045,.026,d-.12])
    }
  }
}

function kidcore(){
  const p=new Plan(4,roomSettings({
    height:3.72,doorWidth:1.45,doorHeight:2.55,eyeHeight:.855,
    camera:{eye:[-.17,.855,3.48],target:[.12,1.103,-7.95],fov:65},
    sun:[.56,.83,-.75],sunRGB:[1.25,1.42,1.63],sky:[.74,.87,1.05],
    air:[.548,.403,.353],fog:.0091,scatter:.0018,dust:.005,exposure:1.00,grain:.029,bloom:.29,baseline:.07,
    cloudColor:[1.51,1.68,2.03],tint:[1.052,.99,.962],ppm:20,env:1.04
  }))
  // up to the waist in balls nobody walks as fast as on a floor
  p.pace=()=>.78
  p.material('floor',0x622f4a,'paint',.86)
  p.material('recess',0x756556,'steel',.81)
  p.material('ceiling',0xbda485,'steel',.65,.1)
  p.material('iron',0xe3c8a3,'paint',.38,.09)
  p.material('cream',0xf5dfc5,'paint',.54)
  p.material('lip',0x88344d,'paint',.28)
  p.material('frame',0xefe8da,'paint',.34)
  p.material('lamp',0xfffcf6,'opal',.26,0,[12.6,11.28,9.85],{visibleEmission:.38})
  p.material('glow',0xffdfac,'plain',.3,0,[4.55,3.6,2.44])
  p.material('exit',0x4fb8c1,'paint',.29)
  p.material('port',0x112b35,'smoke',.119,.25,[.012,.038,.054])
  const candy=[0xf7b534,0xe97293,0x62b4c8,0xab84ba,0x6eb180,0xe57548]
  candy.forEach((col,i)=>p.material('candy'+i,col,'vinyl',.303))
  p.floor('floor');p.ceiling('recess')
  const width=(B-F)/17
  p.fenestration=[]
  for(let s of [-1,1]){
    const shades=s===-1?[2,1,0,2,3,0,1,4,0,2,1,3,2,0,1,2,3]:[1,3,4,1,2,0,3,2,5,4,1,3,0,2,1,0,2]
    for(let k=0;k<17;k++){
      const first=p.faces.length,z=B-width*(k+.5),mat='candy'+shades[k]
      if((s===-1?[5,11,14]:[8,13]).includes(k)){
        const lo=1.30,hi=2.39
        p.fenestration.push([s,z,candy[shades[k]]])
        p.side(mat,s,z,width,0,lo);p.side(mat,s,z,width,hi,p.height)
        for(let j of [-1,1]){
          p.trim('frame',[s*A,(lo+hi)*.5,z+j*(width*.5-.057)],[.16,hi-lo,.112],{proxy:true})
          p.trim('frame',[s*A,(lo+hi)*.5+j*(hi-lo)*.5,z],[.21,.104,width],{proxy:true})
        }
        p.trim('lip',[s*(A-.096),1.17,z],[.125,.151,width],{proxy:true})
      }else p.side(mat,s,z,width,0,p.height)
      // The crown is modelled at render resolution. The bake retains a
      // planar chart under it so these pressure creases do not blur at 20 ppm.
      for(const f of p.faces.slice(first)){
        if(f.mat===mat&&f.chart&&f.p.every(q=>Math.abs(q[0]-s*A)<.0001&&Math.abs(q[2]-z)<width*.501))f.pad=k
      }
      // Tucked vinyl seams, curved over a foam-filled core.
      const d=z+width/2
      p.trim(mat,[s*(A-.006),1.654,d-.005],[.022,3.307,.010])
      p.trim(mat,[s*(A-.005),1.654,d+.005],[.020,3.307,.010])
      p.trim('ceiling',[s*(A-.037),3.30,z],[.085,.115,width])
    }
  }
  for(let j=-2;j<=2;j++){
    const r=p.width/5
    p.box('candy'+[1,0,4,3,2][j+2],[j*r,p.height/2,B+.06],[r,p.height,.12],{charts:'z'})
  }
  // A suspended open service grid; bright diffusers sit proud of the louvres.
  for(let i=-4;i<=4;i++){
    let x=i*.528
    p.trim('ceiling',[x,3.597,-5.5],[.065,.214,19])
    p.trim('iron',[x,3.347,-5.5],[.032,.046,19])
    if(i%2===0)p.trim('iron',[x+.103,3.47,-5.5],[.029,.03,19])
  }
  for(let j=0;j<33;j++){
    const z=3.99-j*.592
    p.trim(j%4?'iron':'ceiling',[0,3.377,z],[4.646,.052,.03])
    if(j%4===0){
      p.trim('ceiling',[0,3.566,z],[4.64,.15,.095])
      for(let side of [-1,1])p.trim('iron',[side*1.581,3.5,z],[.013,.28,.013])
    }
  }
  const lights=[[0,2.83],[-1.18,.22],[.4,-2.24],[-.26,-5.41],[.76,-8.49],[-.52,-11.41],[0,-14.24]]
  for(let [x,z] of lights){
    p.box('iron',[x,3.308,z],[1.03,.119,1.069],{charts:'xXzZ'})
    p.trim('cream',[x,3.255,z],[.984,.051,1.023])
    p.trim('lamp',[x,3.226,z],[.941,.024,.974],{show:'y'})
    for(let k of [-1,1]){
      p.trim('iron',[x+.479*k,3.216,z],[.023,.038,1.026])
      p.trim('iron',[x,3.216,z+.494*k],[.955,.038,.022])
    }
  }
  p.end('candy1','exit','candy0',{frame:.126})
  for(const s of [-1,1]){
    for(let j=0;j<2;j++)p.box('candy'+(s===1?[0,3]:[4,0])[j],[s*(1.237+j*.714),1.668,F+.027],[.712,3.336,.052],{charts:'Z'})
    p.trim('port',[s*.366,1.66,F+.044],[.38,.5,.046],{door:s})
    p.trim('lip',[s*.366,1.38,F+.044],[.42,.055,.052],{door:s})
  }
  padPlan(p)
  chutePlan(p)
  kidPropsPlan(p)
  return p.finish()
}

function nostalgia(){
  const p=new Plan(5,roomSettings({
    height:3.18,doorWidth:1.5,doorHeight:2.44,eyeHeight:1.39,
    camera:{eye:[-.06,1.39,3.72],target:[.69,1.09,-7.85],fov:57},
    sun:[.935,.519,-.78],sunRGB:[6.31,3.73,1.95],sky:[.362,.337,.396],
    air:[.253,.222,.292],fog:.021,scatter:.016,dust:.034,exposure:1.36,baseline:.094,
    cloudColor:[1.74,1.456,1.137],tint:[1.028,.994,.952],ppm:16,env:.72
  }))
  p.material('woodFloor',0x967256,'wood',.47)
  p.material('plaster',0xdbcdb4,'plaster',.77)
  p.material('sage',0x9d9c7c,'plaster',.71)
  p.material('sash',0xf0e4c7,'paint',.53)
  p.material('wainscot',0xbea681,'wood',.43)
  p.material('trimWood',0x524232,'wood',.37)
  p.material('sunWood',0xa98661,'wood',.44)
  p.material('blind',0x886444,'wood',.41)
  p.material('brass',0xac7746,'steel',.29,.56)
  p.material('oldGlass',0xbfd4c8,'plain',.28,0,[.11,.155,.217])
  p.material('doorWood',0x734c3d,'wood',.44)
  p.floor('woodFloor');p.ceiling('plaster');p.rear('sage')
  for(const s of [-1,1]){
    const win=s>0?[[-13.6,-12.7,1.09,2.72],[-9.95,-8.71,.985,2.69],[-6.82,-4.09,1.027,2.73],[-.93,.06,1.17,2.631]]:
      [[-11.65,-9.79,1.15,2.717],[-7.91,-6.81,1.13,2.56],[-5.41,-4.68,1.15,2.52]]
    sideWall(p,s,s<0?'plaster':'sage',win)
    p.trim('wainscot',[s*(A-.026),.385,-5.5],[.055,.77,19])
    for(let z=-14.8;z<3.96;z+=.43)p.trim('sash',[s*(A-.057),.392,z],[.03,.724,.024])
    for(let [y,w,h] of [[.065,.095,.13],[.781,.086,.06],[3.075,.099,.068],[3.124,.155,.053],[3.157,.194,.025]])
      p.trim('sash',[s*(A-w/2),y,-5.5],[w,h,19])
    for(const winSpec of win){
      const [z1,z2,lo,hi]=winSpec,mid=(z1+z2)*.5
      rectFrame(p,s,winSpec,'sash',s===1&&z1< -1?'blind':null)
      for(let i=0;i<3;i++)p.trim('sash',[s*(A-.028),lo+(i+1)*(hi-lo)/4,mid],[.047,.033,z2-z1])
      p.trim('sash',[s*(A-.022),(lo+hi)/2,mid],[.041,hi-lo,.039])
      p.trim('wainscot',[s*(A-.062),lo,mid],[.265,.062,z2-z1+.21])
    }
    for(let z of [2.18,-3.83,-9.55,-13.71]){
      const xx=s*1.633
      p.trim('sash',[xx,3.16,z],[.435,.031,.509])
      p.trim('trimWood',[xx,3.136,z],[.369,.013,.431])
      for(let j=0;j<9;j++)p.trim('sunWood',[xx,3.128,z-.184+j*.046],[.36,.015,.033])
    }
  }
  p.end('sage','doorWood','sash',{depth:.3,frame:.103,panes:'oldGlass'})
  for(const s of [-1,1]){
    p.trim('trimWood',[s*.381,.523,-14.953],[.55,.656,.032],{door:s})
    p.trim('doorWood',[s*.381,.523,-14.934],[.498,.613,.028],{door:s})
    p.trim('brass',[s*.119,1.022,-14.901],[.042,.196,.106],{door:s})
  }
  sittingPlan(p)
  loungePlan(p)
  return p.finish()
}

function analog(){
  const p=new Plan(8,roomSettings({
    height:3.58,doorWidth:1.5,doorHeight:2.62,
    camera:{eye:[-.08,1.45,3.71],target:[.57,1.29,-8.17],fov:60},eyeHeight:1.45,
    sun:[.79,.56,-.67],sunRGB:[3.5,3.05,2.75],sky:[.62,.73,.86],
    air:[.101,.127,.164],fog:.009,scatter:.006,dust:.022,exposure:1.22,baseline:.079,
    cloudColor:[1.15,1.24,1.4],tint:[.9,.91,.94],ppm:13,env:.62
  }))
  p.material('blackFloor',0x252a2d,'screed',.59)
  p.material('concrete',0x414a4b,'concrete',.83)
  p.material('steel',0x60696b,'steel',.35,.56)
  p.material('blackSteel',0x202629,'steel',.4,.48)
  p.material('rack',0x303638,'plain',.63,.16)
  p.material('amber',0xd29b47,'plain',.32,.15,[.32,.17,.035])
  p.material('red',0xe34238,'plain',.3,0,[4.52,.09,.038])
  p.material('redDark',0x7d2025,'paint',.55)
  p.material('slit',0x8aa0a5,'plain',.26,0,[.015,.025,.03])
  p.material('bunker',0x303738,'steel',.47,.42)
  p.floor('blackFloor');p.ceiling('blackSteel');p.rear('concrete')
  const slits=[[-13.62,-11.8,2.18,2.62],[-9.38,-7.56,2.18,2.62],[-5.14,-3.32,2.18,2.62],[-.53,1.38,2.21,2.48]]
  for(const s of [-1,1]){
    sideWall(p,s,'concrete',slits,p.height,.28)
    for(const w of slits){
      rectFrame(p,s,w,'steel')
      const [z0,z1,lo,hi]=w,x=s*(A-.11)
      // The sight slits are bare openings. Red outer rails and a single dark
      // warning rail makes them read as a bunker observation wall at a glance.
      p.trim('redDark',[s*(A-.025),(lo+hi)/2,z0-.10],[.09,hi-lo+.16,.08])
      p.trim('redDark',[s*(A-.025),(lo+hi)/2,z1+.10],[.09,hi-lo+.16,.08])
      p.trim('red',[x,hi+.055,(z0+z1)/2],[.045,.028,z1-z0-.15])
    }
    // Wall-mounted tape-deck / patch-bay architecture: shallow dark niches,
    // amber display slots and red record lamps, never freestanding furniture.
    for(const z of [-13.95,-9.72,-5.48]){
      const x=s*(A-.075)
      p.box('rack',[x,1.57,z],[.12,1.08,1.22],{show:s>0?'x':'X',charts:s>0?'x':'X'})
      p.trim('steel',[s*(A-.145),1.95,z],[.05,.055,1.0])
      p.trim('amber',[s*(A-.145),1.72,z],[.055,.12,.68])
      p.trim('red',[s*(A-.147),1.34,z-.38],[.06,.05,.06])
      for(const yy of [1.19,1.39,1.59,1.79])
        p.trim('blackSteel',[s*(A-.148),yy,z+.39],[.058,.025,.31])
    }
    p.trim('steel',[s*(A-.07),.27,(F+B)/2],[.09,.09,B-F])
  }
  // Exposed industrial ceiling: paired rails, red service crossbars, and
  // triangular truss members that break the long corridor perspective.
  for(const x of [-1.72,0,1.72])p.trim('steel',[x,p.height-.16,-5.5],[.12,.2,17.9])
  for(const z of [1.5,-2.2,-5.9,-9.6,-13.3]){
    p.trim('blackSteel',[0,p.height-.18,z],[4.28,.22,.14])
    p.trim('blackSteel',[0,p.height-.348,z],[1.19,.10,.33])
    p.trim('red',[0,p.height-.432,z],[1.11,.085,.22])
    for(let i=-4;i<=4;i++)p.trim('steel',[i*.123,p.height-.446,z],[.014,.134,.271])
    strip(p,'steel',[-1.96,p.height-.28,z-.66],[1.96,p.height-.28,z+.66],.055,1,{detail:true})
    strip(p,'blackSteel',[-1.96,p.height-.28,z+.66],[1.96,p.height-.28,z-.66],.055,1,{detail:true})
  }
  p.end('concrete','bunker','steel',{depth:.34,frame:.13,light:'red',panes:'redDark'})
  p.trim('red',[0,3.13,-14.81],[1.92,.085,.07])
  p.trim('amber',[0,3.01,-14.83],[.48,.06,.035])
  p.trim('steel',[.056,1.34,-14.94],[.036,2.25,.08],{door:1})
  equipmentPlan(p)
  return p.finish()
}

export function memoryRoom(id){
  if(id===4)return kidcore()
  if(id===5)return nostalgia()
  if(id===6)return traumaPlan()
  if(id===8)return analog()
  throw new Error(`Unknown memory room ${id}`)
}
