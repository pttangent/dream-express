import {Plan,random} from './plan.js'
import {CELL,COLUMNS,LEFT,RIGHT,FRONT_PAGES,BACK_PAGES,WINDOWS} from './webcoreLayout.js'
import {PAGES} from './webcoreAtlas.js'
import {GLOW,LIT} from './webcoreGlow.js'

// 網核. The room is a page: everything sits on one 0.6 m grid. What is on the
// page is a mess, the grid is not. Node bakes this file and the browser builds it.
export const G=.6,WIDTH=5.4,HEIGHT=3.6,BACK=8.8,FRONT=-15.2,DOOR=[1.8,2.4],FRAME=.08
const HW=WIDTH/2
// what a picture gives off, and what it looks like as paint (see webcorePage.js)
export const PICTURES={
  void:[1,[.030,.050,.36],[.010,.014,.09]],lamp:[10,[1.5,1.9,3.1],[.3,.36,.6]],floor:[11,[.004,.008,.06],[.020,.026,.11]]
}
// a head of liquid metal whose face will not hold (webcoreBust.js)
export const BUST={x:-1.72,z:-3.9,yaw:1.12,r:.42,h:1.42}
// the reclining chrome, a step to the left so that one can walk straight on: centre, and the strip of floor it drips on
export const CHROME={x:-.62,z:-.6,w:.72,l:3.5,h:0}
// the wall is open from z -14 to -8.6; the balcony is a little longer than that
export const BALCONY={x:-4.75,z0:-14.5,z1:-8.2}
// what stands about on the floor: [x, z, half width, height], at the size it has in life.
// Built by blender/webcore_things.py, brought to life by webcoreToys.js
export const TOYS={at:[-1.0,-5.15,.2,.97],mail:[2.25,8.22,.15,1.03],modemR:[2.22,4.28,.19,.47],buddy:[2.24,6.14,.22,.68],works:[-1.95,3.0,.3,.85],stand:[1.24,4.86,.22,1.75],folder:[-2.05,1.15,.26,.36],stick:[-1.95,-4.95,.27,.5],blocks:[2.12,-1.5,.31,1.6],bell:[1.95,-2.75,.2,1.1],egg:[-2.1,-2.75,.2,.96],discs:[1.05,-4.1,.07,.16],glass:[-.55,-5.2,.12,.52]}
// what lies about loose: anybody can knock it over (webcoreBody.js)
export const LOOSE={bin:[2.1,-3.85],smile:[-1.75,.15],boxes:[-2.2,8.2],cones:[[-1.35,3.45],[-1.5,2.35],[-2.35,2.15]]}
// a bar that never quite fills, and a meter as long as a sofa: [x, z, half depth, half length, height]
export const LONG={bar:[2.34,.02,.17,.92,.4],meter:[2.42,-7.1,.1,1.85,.4]}
// her room, at the near end: [x, z, half width, half depth, height]. Built by webcoreBedroom.js
export const FURNITURE={bed:[-2.04,5.55,.62,1.02,.62],night:[-2.36,6.95,.23,.25,.5],air:[2.2,1.42,.4,.4,.6],desk:[2.36,3.12,.31,.68,.74],chairs:[[1.66,3.42,1.45],[1.72,2.72,1.65]],dresser:[2.46,7.2,.22,.5,.84],
  // what else is real: a suitcase, an older table, a table for two, a stand by the way out. See webcoreLife.js
  case:[-2.14,4.0,.3,.36,.4],old:[-2.24,-1.72,.2,.56,.5],table:[-1.98,-6.5,.4,.68,.76],last:[1.28,-14.4,.2,.2,1.7]}
// where her room ends and the pages begin, and the mirror that stands in it
export const NET_END=BACK-27*G,COURT_Z=NET_END+.46
export const ROOM={z0:4,z1:8.8},MIRROR={x:2.0,z:5.2,yaw:-1.309,w:.72,h:1.6,y:.12}
// Daylight comes in through square holes in the ceiling, cut on the page's grid: [x0, x1, z0, z1].
// The other lamps are the last of the blank windows left open up there: [x, z]
export const SKY=[[-2.1,-.9,5.7,6.9],[-2.4,-1.2,1.2,2.4],[-2.4,-1.2,-2.4,0],[-1.8,-.6,-6.6,-5.4]],LAMPS=[[1.2,7.6],[.9,4.3],[1.2,-3.6],[.6,-8.4],[0,-13]]

export function webcorePlan(){
  const p=new Plan(7,{
    width:WIDTH,front:FRONT,back:BACK,height:HEIGHT,doorWidth:DOOR[0],doorHeight:DOOR[1],
    camera:{eye:[.34,1.5,8.05],target:[.12,1.42,-4],fov:64},eyeHeight:1.5,
    // daylight: through the squares in the ceiling and the hole in the left wall
    sun:[-.8,1,-.3],sunRGB:[6.9,6.4,5.9],sky:[.84,1.0,1.42],
    air:[.05,.08,.30],fog:.012,scatter:.012,dust:0,exposure:1.3,baseline:0,
    tint:[.96,1,1.06],ppm:20,env:.8,grain:.006,bloom:.5,tone:'neutral',share:.6
  })
  p.material('base',0x141a44,'paint',.5)
  p.material('plastic',0x2a3a8c,'steel',.3,.4)
  p.material('cobalt',0x1f2be0,'paint',.38)
  p.material('rose',0xff5cb4,'paint',.38)
  p.material('chalk',0xdfe3ea,'paint',.6);p.material('night',0x10163c,'paint',.5)
  p.material('leaf',0x5a6a9c,'steel',.30,.5)
  p.material('trim',0xc9d2e4,'paint',.34)
  p.material('pane',0xc9d8ee,'paint',.3,0,[.62,.78,1.10])
  for(const [name,[id,emit,paint]] of Object.entries(PICTURES)){p.material('pic-'+name,0xffffff,'plain',.5,0,id===10?emit:emit.map(v=>v*.45));p.materials['pic-'+name].albedo=paint}
  // a page gives off light in its own average colour; pages of the one who left are switched off
  const paper=(page,dead)=>{const n='page-'+page;if(!p.materials[n]){const c=PAGES[page].slice(4);p.material(n,0xffffff,'plain',.5,0,c.map(v=>v*(dead?.01:.15)));p.materials[n].albedo=c.map(v=>v*.55)}return n}
  p.material('plaster',0xd9d2c4,'paint',.95);p.material('earth',0x6b5a3c,'plain',.95)
  // each 0.3 m of a page shines, or does not, in its own colour, so the light on the floor is the picture's
  const tiles=(f,pic,web)=>{
    const [nx,ny,...v]=GLOW[pic],[a,b,,d]=f.p,flip=Math.abs(b[1]-a[1])>.01,U=flip?d:b,V=flip?b:d,n=p.faces.length
    const away=web.wall==='L'?1-Math.min(1,Math.max(0,(-1-(f.p[0][2]+f.p[2][2])/2)/6)):1,k=web.dead?0:LIT.has(pic)?away:0
    const o=web.wall==='L'||web.wall==='F'?1:1,at=(i,j)=>a.map((q,m)=>q+(U[m]-q)*i/nx+(V[m]-q)*j/ny)
    // u of the picture runs to the viewer's right, whichever way the face was wound
    const right={L:[0,0,-1],R:[0,0,1],F:[1,0,0],B:[-1,0,0]}[web.wall],same=right.reduce((s,q,m)=>s+q*(U[m]-a[m]),0)>0,up=V[1]>a[1]
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const c=((up?j:ny-1-j)*nx+(same?i:nx-1-i))*6,name='tile-'+pic+(k?'':'-off')+c;if(!p.materials[name]){p.material(name,0xffffff,'plain',.5,0,v.slice(c+3,c+6).map(q=>q*k*2.4));p.materials[name].albedo=v.slice(c,c+3).map(q=>q*.55)}
      const P=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)];p.quad(name,flip?[P[0],P[3],P[2],P[1]]:P,{detail:true,proxy:true})}
  }
  const front=(axis,pic,center,size,web)=>{
    p.box(PICTURES[pic]?'pic-'+pic:paper(pic,web.dead),center,size,{show:axis});const f=p.faces.at(-1)
    if(GLOW[pic]){f.trace=false;tiles(f,pic,web)}
    f.proxy=true;f.web={id:PICTURES[pic]?.[0]??12,page:PICTURES[pic]?null:pic,...web};return f
  }
  p.windows=[]
  // the four walls, each with its own way round: u runs to the viewer's right
  const walls={
    L:{at:(u,v,d)=>[-HW+d,v,BACK-u],axis:'X',len:BACK-FRONT},R:{at:(u,v,d)=>[HW-d,v,FRONT+u],axis:'x',len:BACK-FRONT},
    F:{at:(u,v,d)=>[-HW+u,v,FRONT+d],axis:'Z',len:WIDTH},B:{at:(u,v,d)=>[HW-u,v,BACK-d],axis:'z',len:WIDTH}
  }
  // the ceiling, in strips round the squares
  const roof=()=>{
    const zs=[...new Set([FRONT,BACK,ROOM.z0,...SKY.flatMap(q=>[q[2],q[3]]),-8])].sort((a,b)=>a-b)
    for(let i=0;i<zs.length-1;i++){const [z0,z1]=[zs[i],zs[i+1]],top=z0>ROOM.z0-.01?'chalk':z1<-7.9?'plaster':'night';let x=-HW;for(const q of SKY.filter(q=>q[2]<z1-.01&&q[3]>z0+.01).sort((a,b)=>a[0]-b[0])){p.block(top,x,q[0],HEIGHT,HEIGHT+.3,z0,z1,{show:'yY',charts:'y'});x=q[1]}p.block(top,x,HW,HEIGHT,HEIGHT+.3,z0,z1,{show:'yY',charts:'y'})}
    // the frames in them follow a curve: webcoreSky.js
  }
  p.floor('base');roof();p.rear('base')
  p.faces=p.faces.filter(f=>f.mat!=='base')           // floor and rear are laid below
  p.material('paper',0xd8e2f2,'paint',.9)
  // both side walls, row by row, without what has fallen out and without the windows
  for(const [side,W] of [[-1,LEFT],[1,RIGHT]])for(let r=0;r<6;r++)for(let c=0;c<COLUMNS;c++){
    const gone=c=>W.open(c,r)||W.glass(c,r)||W.gone(c,r),mat=c=>side<0||BACK-c*G<=ROOM.z0+.01?'plaster':'paper';if(gone(c))continue
    const c0=c;while(c<COLUMNS-1&&!gone(c+1)&&mat(c+1)===mat(c0))c++
    p.box(mat(c0),[side*(HW+.11),(r+.5)*G,BACK-(c0+c+1)/2*G],[.22,G,(c-c0+1)*G],{charts:side<0?'X':'x'})
  }
  // window frames: the modelled ones are drawn (blender/webcore_things.py), these only stand in the light
  for(const [w,c,r,n,m] of WINDOWS){const x=(w==='L'?-1:1)*(HW+.06),z=BACK-(c+n/2)*G,y=(r+m/2)*G,o={proxy:true}
    for(const s of [-1,0,1]){p.trim('trim',[x,y,z+s*(n*G/2-.03)],[.06,m*G,s?.06:.035],o);p.trim('trim',[x,y+s*(m*G/2-.03)+(s?0:.18),z],[.06,s?.06:.035,n*G],o)}}
  p.quad('earth',[[-HW-.24,-.012,-15],[-HW-.24,-.012,-6],[-HW+.02,-.012,-6],[-HW+.02,-.012,-15]])
  // outside: a balcony, and under it the clouds
  p.material('deck',0x9a7a58,'plain',.8)
  p.quad('deck',[[BALCONY.x,-.02,BALCONY.z0],[BALCONY.x,-.02,BALCONY.z1],[-HW-.2,-.02,BALCONY.z1],[-HW-.2,-.02,BALCONY.z0]],{proxy:true,scale:.5})
  p.box('paper',[0,HEIGHT/2,BACK+.08],[WIDTH,HEIGHT,.16],{show:'z'})
  front('Y','floor',[0,-.07,(FRONT+BACK)/2],[WIDTH,.14,BACK-FRONT],{wall:'floor',w:WIDTH,h:BACK-FRONT,u:-HW,v:FRONT,seed:0})
  const rnd=random(7)
  function put(wall,u,v,w,h,name){
    const depth=.07,g=.011,c=walls[wall].at(u+w/2,v+h/2,depth/2),x=walls[wall].axis.toLowerCase()==='x'
    const size=x?[depth,h-2*g,w-2*g]:[w-2*g,h-2*g,depth],seed=Math.round(rnd()*997)/997
    front(walls[wall].axis,name,c,size,{wall,u:u+g,v:v+g,w:w-2*g,h:h-2*g,seed})
    const back={L:'x',R:'X',F:'z',B:'Z'}[wall],show='XxYyZz'.replace(back,'').replace(walls[wall].axis,'')
    p.trim('plastic',c,size,{show})
    p.windows.push({wall,u,v,w,h,depth,pic:name,page:name,seed,center:walls[wall].at(u+w/2,v+h/2,depth)})
  }
  for(const q of LEFT.panels)put('L',q.col*G,q.row*G,q.w*G,q.h*G,q.page)
  for(const q of RIGHT.panels)put('R',(COLUMNS-q.col-q.w)*G,q.row*G,q.w*G,q.h*G,q.page)
  // no wall at all: the grid of the floor runs on
  const hollow=(wall,u,v,w,h)=>{const c=walls[wall].at(u+w/2,v+h/2,-.01),x=walls[wall].axis.toLowerCase()==='x';front(walls[wall].axis,'void',c,x?[.02,h,w]:[w,h,.02],{wall,u,v,w,h,seed:0})}
  for(const [c,r,n] of LEFT.voids)hollow('L',c*G,r*G,n*G,G)
  for(const [c,r,n] of RIGHT.voids)hollow('R',(COLUMNS-c-n)*G,r*G,n*G,G)
  // the end wall: plaster on her side, nothing on the other, and one dial
  for(const [m,c,q] of [['plaster',[-HW+(1.8-FRAME)/2,HEIGHT/2,FRONT-.05],[1.8-FRAME,HEIGHT,.1]],['plaster',[0,(HEIGHT+2.4+FRAME)/2,FRONT-.05],[1.8+2*FRAME,1.2-FRAME,.1]]])p.box(m,c,q,{show:'Z',charts:'Z'})
  hollow('F',3.6+FRAME,0,1.8-FRAME,HEIGHT);put('F',3.6+FRAME,1.2,1.8-FRAME,1.2,FRONT_PAGES[0])
  p.end('plaster','leaf','trim',{frame:FRAME,panes:'pane'})
  // light: blank windows left open on the ceiling
  for(const [x,z] of LAMPS){
    front('y','lamp',[x,HEIGHT-.05,z],[1.5,.1,1.5],{wall:'top',u:x-.75,v:z-.75,w:1.5,h:1.5,seed:0})
    p.trim('trim',[x,HEIGHT-.05,z],[1.5,.1,1.5],{show:'XxZz'})
  }
  // what the two neon signs give (webcoreNeon.js draws them)
  p.material('neon-exit',0xffffff,'plain',.5,0,[2.1,.34,.20]);p.material('neon-open',0xffffff,'plain',.5,0,[.7,1.3,2.2])
  p.trim('neon-exit',[0,2.86,FRONT+.10],[.62,.16,.02],{proxy:true});p.trim('neon-open',[HW-.08,3.30,.62],[.02,.18,.76],{proxy:true})
  // things that stand in the room: drawn by webcore.js, here only to stop the visitor. The light meets them as blocks (tools/webcore-bake.mjs)
  const solid=(c,s,hit)=>{if(hit)p.obstacles.push([c[0]-s[0]/2,c[2]-s[2]/2,c[0]+s[0]/2,c[2]+s[2]/2])}
  for(const [x,z,a,b,h] of [FURNITURE.bed,FURNITURE.night,FURNITURE.air,FURNITURE.desk,FURNITURE.dresser,LONG.bar,LONG.meter,FURNITURE.case,FURNITURE.old,FURNITURE.table,...[-1,1].map(s=>[FURNITURE.table[0],FURNITURE.table[1]+s*.88,.2,.2,.46]),FURNITURE.last,...FURNITURE.chairs.map(([x,z])=>[x,z,.2,.2,.46])]){solid([x,h*.18,z],[a*1.6,h*.3,b*1.7]);p.obstacles.push([x-a,z-b,x+a,z+b])}
  for(const [x,z,r,h] of Object.values(TOYS)){solid([x,h*.15,z],[r*1.1,h*.28,r*1.1]);p.obstacles.push([x-r*.8,z-r*.8,x+r*.8,z+r*.8])}
  p.obstacles.push([MIRROR.x-.22,MIRROR.z-.44,MIRROR.x+.22,MIRROR.z+.44])
  solid([BUST.x,.6,BUST.z],[.62,1.1,.62],true)
  p.obstacles.push([CHROME.x-CHROME.w/2,CHROME.z-CHROME.l/2,CHROME.x+CHROME.w/2,CHROME.z+CHROME.l/2])
  // one can step out: through the high part of the hole, then along the railing
  p.annex={gate:[-3.15,-HW+.4,-12.7,-9.95],yard:[BALCONY.x+.5,-3.1,BALCONY.z0+.35,BALCONY.z1-.35]}
  p.obstacles.push([-4.3,-12.35,-3.8,-10.65],[-4.0,-9.3,-3.5,-8.8])
  return p.finish()
}
