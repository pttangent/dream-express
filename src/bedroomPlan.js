// Dimensions in metres. The glazing, blinds, cabinet parts and simplified
// electronic cases participate in the same five-bounce bake as the room.
import {Plan} from './plan.js'
import {bedPlan} from './bedQuilt.js'

export const tvUnit=[1.762,0,.805,-.596]
export const tvPos=[1.707,.630,.793,-.795]
export const radioPos=[-2.006,.702,.046,1.421]
export const redPos=[-2.006,.702,1.059,1.283]
export const desk=[2.148,0,-2.354,-Math.PI/2]
export const pcPos=[2.186,.7652,-2.502,-1.475]
export const keysPos=[1.811,.765,-2.531,-1.495]
export const speakerPos=[[2.129,.765,-2.872,-1.109],[2.111,.765,-2.135,-1.805]]
export const mousePos=[1.875,.765,-2.046,-1.432]
export const gamePos=[1.131,.022,1.391,-.811]
export const pads=[[.733,.022,1.413,-.531],[.936,.022,1.691,-.583]]
export const glowPos=[-2.08,1.316,.511]
export const jambs=[-3.98,-7.53,-11.31]
export const bays=[4.287,...jambs,-15]
// One flush mount at the centre of each short bay. The double-length
// entry bay has four stations. The trim projects 219 mm on either side.
export const lamps=bays.slice(0,-1).flatMap((from,i)=>{
  const a=from-(i?.219:0),b=bays[i+1]+(i<jambs.length?.219:0),n=i?1:4
  return Array.from({length:n},(_,k)=>[0,a+(b-a)*(k+.5)/n,(i?i-1:k)%2===0])
})
export const windows=[[-1.051,1.399,.912,2.849],[-3.531,-1.674,1.106,2.851],[-6.98,-5.33,1.086,2.552],[-10.892,-9.742,.954,2.615],[-14.64,-12.691,1.072,2.66]]
export const lowUnits=[[-2.26,0,-4.989,Math.PI/2,1.380,.914,.704],[2.287,0,-5.745,-Math.PI/2,1.88,.825,.61],[-2.227,0,-10.16,Math.PI/2,1.73,.736,.64],[2.296,0,-13.626,-Math.PI/2,1.71,.82,.71]]
export const bookcases=[[-2.537,0,1.774,Math.PI/2,2.957,2.763,.341,.702],[-2.477,0,-3.130,Math.PI/2,1.088,1.825,.36,.083],[-2.478,0,-6.447,Math.PI/2,1.263,2.219,.36,.083],[2.449,0,-8.626,-Math.PI/2,1.526,2.02,.395,.089],[-2.416,0,-12.378,Math.PI/2,1.29,2.413,.436,.088],[1.836,0,4.047,Math.PI,1.56,2.003,.38,.063]]
export const cornerTV=[-2.254,.914,-4.994,1.129]
export function local(p,x,y,z){
  const [X,Y,Z,a]=p,c=Math.cos(a),s=Math.sin(a)
  return [X+x*c+z*s,Y+y,Z+z*c-x*s]
}
function proxy(p,mat,base,x,y,z,w,h,d,extra={}){
  const i=p.faces.length
  p.trim(mat,[x,y,z],[w,h,d],{proxy:true,...extra})
  for(let j=i;j<p.faces.length;j++)p.faces[j].p=p.faces[j].p.map(a=>local(base,...a))
}
function obstacle(p,base,w,d){
  const pieces=(Math.abs(Math.sin(2*base[3]))>.02?6:1)
  for(let i=0;i<pieces;i++){
    const points=[-1,1].flatMap(s=>[i,i+1].map(j=>local(base,(j/pieces-.5)*w,0,s*d/2)))
    const xs=points.map(c=>c[0]),zs=points.map(c=>c[2])
    p.obstacles.push([Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)])
  }
}
// Boards have six independent irradiance charts. The WebGL model uses
// separate edge radii and oriented veneer UVs, retaining these same charts.
function furniture(p){
  p.boards=[]
  function board(origin,x,y,z,w,h,d,shade=0,r=.005,vertical=false){
    const start=p.faces.length,mat=['walnut','cherry','stain','oak'][shade]
    p.box(mat,[x,y,z],[w,h,d],{proxy:true,scale:1.18})
    const charts=[]
    for(let j=start;j<p.faces.length;j++){
      const f=p.faces[j]
      f.p=f.p.map(pt=>local(origin,...pt))
      charts.push(f.chart)
    }
    p.boards.push({pos:local(origin,x,y,z),a:origin[3],size:[w,h,d],shade,r,vertical,charts})
  }
  function cabinet(base,w,h,d,count=3,open=0){
    const b=(...args)=>board(base,...args)
    obstacle(p,base,w,d)
    b(0,h-.019,0,w+.037,.038,d+.026,1,.007)
    b(0,.048,-.021,w-.084,.068,d-.073,2,.004)
    b(0,.102,0,w-.014,.048,d,0)
    if(open){
      // The recorder shelf is open at the back, with two bracing rails and
      // a cut-down rear panel below the signal leads.
      b(0,.239,-d/2+.019,w-.04,.267,.027,2,.003,true)
      for(const side of [-1,1])b(side*(w/2-.087),.484,-d/2+.019,.109,.211,.027,2,.003,true)
    }else b(0,(h+.075)*.5,-d/2+.019,w-.04,h-.143,.027,2,.003,true)
    for(const s of [-1,1])b(s*(w-.032)*.5,(h+.065)*.5,0,.032,h-.111,d,0,.004,true)
    if(open){
      b(0,h-.051-open,.007,w-.067,.025,d-.01,1)
      for(const x of [-.534,.032,.51])b(x,h-.037-open*.5,0,.023,open,d-.034,0)
    }
    const ww=(w-.081)/count,H=h-.177-open
    for(let i=0;i<count;i++)b((i-(count-1)*.5)*ww,.13+H/2,d/2-.005,ww-.005,H,.034,i%3===1?1:0,.004,true)
  }
  cabinet(tvUnit,1.567,.63,.66,4,.208)
  cabinet([-2.165,0,.844,Math.PI/2],2.258,.702,.746,4)
  // The bookcase bears on a continuous low base. A shallow return fills
  // the stretch left of the deeper TV buffet, with its own plinth & rail.
  cabinet([-2.367,0,2.651,Math.PI/2],1.276,.702,.585,2)
  board([-2.627,0,1.118,Math.PI/2],0,.36,0,1.693,.664,.036,2,.006,true)
  for(const b of lowUnits)cabinet(b,...b.slice(4,7))
  for(const b of bookcases){
    const [,,,,w,h,d,base]=b
    obstacle(p,b,w,d)
    board(b,0,(base+h)*.5,-d/2+.012,w-.068,h-base,.022,2,.002,true)
    if(base<.5)board(b,0,(base+.0085)/2,-.009,w-.077,base-.0355,d-.074,2)
    board(b,0,h,0,w+.042,.043,d+.034,1)
    for(const s of [-1,1])board(b,s*(w/2-.017),(h+base)/2,0,.034,h-base,d,0,.005,true)
    const n=Math.round((h-base)/.354)
    for(let j=0;j<n;j++){
      const y=base+(h-base)*j/n
      if(w>1.8){
        for(const side of [-1,1])board(b,side*(w-.037)/4,y,.01,(w-.101)*.5,.027,d-.019,j%2,.004)
      }else board(b,0,y,.01,w-.068,.027,d-.019,j%2,.004)
    }
    if(w>1.8)board(b,0,(base+h)*.5,0,.031,h-base,d,0,.003,true)
  }
  const b=(...args)=>board(desk,...args)
  b(0,.74,0,1.952,.05,.873,1,.009)
  b(0,.517,-.35,1.812,.341,.048,2)
  for(const side of [-1,1]){
    b(side*.704,.365,0,.453,.686,.761,0,.009,true)
    b(side*.704,.063,0,.40,.08,.65,2)
    for(let j=0;j<4;j++){
      const gap=side>0&&j===2?.247:side<0&&j===3?.085:0
      b(side*.704,.18+.146*j,.381+gap,.43,.139,.036,1)
      if(gap){
        b(side*.704,.118+.146*j,.376+gap/2,.404,.016,gap,0)
        for(const s of [-1,1])b(side*.704+s*.196,.173+.146*j,.376+gap/2,.014,.114,gap,0)
        b(side*.704,.173+.146*j,.386,.385,.109,.008,2)
      }
    }
  }
  obstacle(p,desk,1.95,.856)
  p.obstacles.push([-2.74,3.27,-1.927,4.287])
  // Allow people to approach the cloth, but keep the eye plane outside
  // its full dynamic sweep even when walking sideways along the sill.
  for(const [i,[a,b]] of windows.entries()){
    p.obstacles.push([i===0?2.08:2.293,a-.08,2.74,b+.08])
  }
  p.obstacles.push([1.04,-2.398,1.561,-1.796],[1.42,-.862,1.979,-.293],[1.56,-10.84,2.25,-10.08])
}
function exterior(p){
  p.floor('carpet');p.ceiling('plaster');p.rear('skyPaper')
  const a=p.width/2
  const wall=(from,to,lo=0,hi=p.height)=>p.side('skyPaper',1,(from+to)/2,to-from,lo,hi,.188)
  let from=p.front
  for(const [lo,hi,b,t] of [...windows].reverse()){
    wall(from,lo);wall(lo,hi,0,b);wall(lo,hi,t,p.height)
    const mid=(lo+hi)/2,d=hi-lo,cy=(b+t)/2
    p.trim('sill',[a-.022,b,mid],[.292,.076,d+.204])
    p.trim('sill',[a-.031,t,mid],[.148,.085,d+.217])
    for(const z of [lo,hi])p.trim('sill',[a-.02,cy,z],[.115,t-b+.102,.076])
    for(let j=1;j<4;j++)p.trim('frame',[a+.029,cy,lo+j*d/4],[.053,t-b,.031])
    for(let j=1;j<3;j++)p.trim('frame',[a+.04,b+(t-b)*j/3,mid],[.051,.029,d])
    const count=lo< -5?14:lo< -1.6?13:17
    for(let j=0;j<count;j++)p.trim('blind',[a-.11,t-.064-.052*j,mid],[.049,.008,d-.068])
    from=hi
  }
  wall(from,p.back)
  p.side('skyPaper',-1,(p.front+p.back)/2,p.back-p.front,0,p.height,.188)
  for(const s of [-1,1]){
    for(const [y,w,h] of [[.11,.053,.176],[.204,.073,.027],[3.029,.097,.105],[2.96,.06,.035],[3.065,.148,.035]]){
      p.trim(y<1?'stain':'cornice',[s*(a-w/2),y,-5.375],[w,h,19.32])
    }
    for(const z of jambs){
      p.box('skyPaper',[s*2.30,1.543,z],[.902,3.086,.433],{solid:true})
      for(const [y,w,h] of [[2.678,.986,.067],[2.733,1.034,.056],[.144,.966,.236]])p.trim(y<1?'walnut':'cornice',[s*2.28,y,z],[w,h,.527])
    }
  }
  for(const z of jambs){
    p.box('plaster',[0,2.92,z],[3.725,.329,.40],{charts:'yZz'})
    p.trim('cornice',[0,2.756,z],[3.748,.041,.438])
  }
  p.end('skyPaper','oak','stain',{panes:'hush',frame:.108})
}
function sources(p){
  const light=(mat,c,size)=>p.trim(mat,c,size,{proxy:true})
  for(const [x,z,on] of lamps)if(on)light('milk',[x,2.96,z],[.276,.086,.276])
  light('shade',glowPos,[.271,.273,.271])

  light('shade',[-2.477,1.991,-2.901],[.102,.123,.106])
  // The small switchable work light contributes direct light at runtime.
  light('shade',[-2.235,1.207,-4.528],[.12,.051,.234])
  light('milk',[2.097,1.066,-13.025],[.186,.102,.186])
  for(const s of [-1,1]){
    for(const [j,z] of jambs.entries()){
      const h=[1.813,2.003,1.919][j]
      light('shade',[s*[1.568,1.63,1.68][j],h,z],[.117,j===0?.05:.171,.12])
    }
    light('shade',[s*1.146,1.83,-14.839],[.106,.174,.106])
  }
  // The TV face is recessed within its moulding. Only the front rectangle
  // is an emitter, so no light leaks through the back of the casting.
  proxy(p,'gameLight',tvPos,0,.396,.356,.588,.448,.012,{show:'Z'})
}
export function bedroomPlan(){
  const p=new Plan(5,{
    front:-15,back:4.287,width:5.48,height:3.08,nearFloor:.022,
    doorWidth:1.561,doorHeight:2.27,threshold:.022,eyeHeight:1.088,
    camera:{eye:[.781,1.088,3.716],target:[-2.035,1.585,-4.539],fov:52.8},
    sun:[1,.412,-.407],sunRGB:[12.08,7.72,4.372],sky:[1.331,1.487,1.727],
    fog:.009,air:[.168,.115,.086],dust:.021,scatter:.0071,exposure:1.084,
    baseline:.078,tint:[1.021,1.006,.99],grain:.021,bloom:.212,ppm:24,env:.83
  })
  p.material('skyPaper',0x9b99a6,'lime',.86)
  p.material('carpet',0x976c58,'plain',.956)
  p.material('plaster',0xc4b299,'plaster',.797)
  p.material('cornice',0xc6b397,'paint',.502)
  p.material('sill',0xc7af92,'paint',.451)
  p.material('frame',0xb99268,'paint',.429)
  p.material('blind',0xb7895f,'paint',.513)
  p.material('walnut',0x84482e,'wood',.443)
  p.material('cherry',0xa76238,'wood',.343)
  p.material('stain',0x542c1a,'wood',.463)
  p.material('oak',0x96593a,'wood',.366)
  p.material('bakelite',0x853726,'paint')
  p.material('gear',0xa49880,'paint')
  p.material('tvcase',0x87735e,'paint')
  p.material('milk',0xfff1db,'plain',.3,0,[6.312,5.213,4.113])
  p.material('shade',0xffcf76,'plain',.63,0,[15.93,7.08,2.636])
  p.material('gameLight',0x5f6ba7,'plain',.1,0,[.294,.563,1.212])
  p.material('hush',0xa4a7b7,'smoke',.334,0,[.481,.539,.684])
  exterior(p);furniture(p);bedPlan(p)
  for(const [base,w,h,d,mat] of [[tvPos,1.005,.685,.602,'tvcase'],[redPos,.448,.337,.311,'bakelite'],[gamePos,.262,.079,.201,'gear'],[radioPos,.597,.254,.184,'gear'],[cornerTV,.505,.37,.389,'walnut']])
    proxy(p,mat,base,0,h*.5+.005,0,w,h,d)
  proxy(p,'gear',pcPos,0,.079,0,.428,.157,.436)
  proxy(p,'gear',pcPos,0,.364,0,.367,.311,.376)
  sources(p)
  const plan=p.finish()
  plan.grid=plan.probeSize.map(v=>Math.ceil(v*4.15))
  return plan
}
