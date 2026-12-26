import * as T from 'three'
import {journey} from './journey.js'
import {CASTLE,NET_FRONT,JUNCTION,MOUTH} from './kidProps.js'
import {RIDE} from './merry.js'
import {RACK} from './pitPhysics.js'
import {sorter} from './kidSorter.js'
import {nudges} from './nudge.js'

// Somebody else is in here. They are never seen: there is only what they do to things.
// The afternoon runs along the length of the room, and nothing in it has to be got right.
// Whoever does not answer is waited for; whoever runs on is caught up with.
const {hypot,abs,min,max,sin,cos,exp,PI,sign,random}=Math
const clamp=(v,a,b)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t
const ease=(t,a=0,b=1)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)}
const GIRTH=.17
const FACE=CASTLE.z+CASTLE.d/2                         // the front of the castle
const PANE=[-1,1].map(s=>[CASTLE.x+s*.216,CASTLE.y+1.254])
const ARCH=[CASTLE.x,FACE+.24]
const SILL=PANE[0][1]-.147+.079

export function playmate(scene,p,pit,props,reduced=false){
  const solver=pit.solver,{ride,curve,crawl,net,shoes}=props
  let t=0,previous=null,first=true,cam
  const me={x:0,z:9,vx:0,vz:0,speed:0,still:9,dx:0,dz:-1,qx:0,qz:-1,turned:-9}
  const kid={x:0,z:0,vx:0,vz:0,in:false,side:1,far:0,stride:0}
  const act={name:'slide',since:0,step:0,at:0,n:0}
  const again=journey.passed(4)
  const go=name=>{act.name=name;act.since=t;act.step=0;act.at=t;act.n=0}
  const next=()=>{act.step++;act.at=t;act.n=0}
  const age=()=>t-act.since,held=()=>t-act.at

  // What is heard comes from where it happens
  const ear=new T.Vector3()
  const gear={speaks:true,listen:true,sound:null}
  pit.scatter=(level,x,y,z)=>say('scatter',level,x,y,z)
  function say(name,level=1,x,y,z){
    if(!gear.sound||!cam)return
    if(x===undefined)return gear.sound(name,level)
    gear.sound(name,level,{x,y,z})
  }
  const later=[]
  const after=(s,fn)=>later.push({t:t+s,fn})

  // The balls are put away before one goes home
  const tidy=sorter(scene,p,pit,{say,after,busy:()=>act.name==='gone'||act.name==='home'&&act.step>3}),nudge=nudges(scene,{amp:.5})
  const asks={board:nudge.add(tidy.root,{near:3.8,door:true,soft:1.1,when:()=>!tidy.open}),wheel:nudge.add(ride.turn,{near:2.8,soft:.5})}
  gear.lock={get open(){return tidy.open},skip(){tidy.skip()},tried(){nudge.urge();if(cam)tidy.hint(cam.position)}}

  // ---- balls
  // Thrown so that it comes down where it is meant to, however near that is
  function toss(name,[x,y,z],[tx,tz],up=2.6){
    let i=pit.fetch(name);if(i<0)i=pit.fetch();if(i<0)return -1
    const fall=(up+Math.sqrt(up*up+2*9.81*max(.05,y-.45)))/9.81
    let u=(tx-x)/fall,w=(tz-z)/fall;const k=min(1,4.2/max(.01,hypot(u,w)))
    solver.launch(i,[x,y,z],[u*k,up,w*k]);say('ball',.8,x,y,z);return i
  }
  const front=(d,side=0)=>{
    // a little way before one's feet, on the side one is looking at
    cam.getWorldDirection(ear);const k=1/max(.2,hypot(ear.x,ear.z)),x=ear.x*k,z=ear.z*k
    return [clamp(me.x+x*d-z*side,-1.9,1.9),clamp(me.z+z*d+x*side,-14.4,3.5)]
  }
  function slideBall(name){
    const i=pit.send(name,1.6);say('roll',1,1.35,1.2,.1)
    // it was not let go of, it was thrown: out over the lip, towards whoever is there
    after(.46,()=>{if(i<0||solver.slot[i]<0||solver.y[i]<.5)return
      solver.u[i]=clamp((me.x-solver.x[i])*.7,-1.5,.2);solver.v[i]=3.6;solver.w[i]=clamp((me.z-solver.z[i])*.62,-2.2,1.9)})
    after(1.25,()=>say('ball',.8,solver.x[i]??0,.5,solver.z[i]??1))
  }

  // ---- running about in the bed
  function clear(){
    kid.x=clamp(kid.x,-2.1,2.1);kid.z=clamp(kid.z,-14.7,3.75)
    for(const [x0,z0,x1,z1] of p.obstacles){
      const dx=kid.x-clamp(kid.x,x0,x1),dz=kid.z-clamp(kid.z,z0,z1),d=hypot(dx,dz)
      if(d>GIRTH)continue
      if(d>1e-5){kid.x+=dx/d*(GIRTH-d);kid.z+=dz/d*(GIRTH-d);continue}
      const s=[kid.x-x0,x1-kid.x,kid.z-z0,z1-kid.z],k=s.indexOf(min(...s))
      if(k===0)kid.x=x0-GIRTH;else if(k===1)kid.x=x1+GIRTH;else if(k===2)kid.z=z0-GIRTH;else kid.z=z1+GIRTH
    }
  }
  function drive(ux,uz,dt,grip=9){
    const k=1-exp(-grip*dt);kid.vx+=(ux-kid.vx)*k;kid.vz+=(uz-kid.vz)*k
    if(hypot(kid.vx,kid.vz)<.05&&!ux&&!uz)kid.vx=kid.vz=0
    const ox=kid.x,oz=kid.z
    kid.x+=kid.vx*dt;kid.z+=kid.vz*dt;clear()
    const d=hypot(kid.x-ox,kid.z-oz);kid.stride+=d
    const speed=d/max(dt,1e-4)
    if(kid.stride>.36){
      // each step throws a few up
      kid.stride=0;say('rustle',clamp(.25+speed*.26,0,1.1),kid.x,.45,kid.z)
      if(speed>.7)solver.burst(kid.x+kid.vx*.05,kid.z+kid.vz*.05,.27,.42+.36*min(speed,3.6))
    }
  }
  function run(x,z,speed,dt,grip=7){
    const dx=x-kid.x,dz=z-kid.z,d=hypot(dx,dz),v=min(speed,d*6)
    drive(dx/max(d,.01)*v,dz/max(d,.01)*v,dt,grip);return d
  }
  const stand=dt=>drive(0,0,dt,8)
  function enter(x,z,force=2.2,r=.5){
    kid.x=x;kid.z=z;kid.vx=kid.vz=kid.stride=0;kid.in=true
    solver.burst(x,z,r,force);say('splash',min(1.2,force*.4),x,.45,z)
  }
  const leave=()=>{kid.in=false;solver.burst(kid.x,kid.z,.42,1.5)}
  const gap=()=>hypot(kid.x-me.x,kid.z-me.z)
  const hop=(force=1.7)=>{solver.burst(kid.x,kid.z,.36,force);say('rustle',.8,kid.x,.45,kid.z)}
  // Along a list of places, going round whoever is standing in the way
  function follow(way,speed,dt){
    const [x,z]=way[act.n];let tx=x
    const ahead=(z-kid.z)*(me.z-kid.z)
    if(ahead>0&&abs(me.z-kid.z)<1.7&&abs(me.x-tx)<.62)tx=me.x+(me.x>.05?-1:1)*.66
    // keep the pace up through the corners, and only slow down for the last place
    const last=act.n===way.length-1,dx=tx-kid.x,dz=z-kid.z,d=hypot(dx,dz),v=last?min(speed,d*6):speed
    drive(dx/max(d,.01)*v,dz/max(d,.01)*v,dt,6)
    if(d<(last?.16:.42)||abs(z-kid.z)<.2&&abs(dx)<.8&&!last)act.n++
    return act.n>=way.length
  }

  // ---- 1  the slide: something one sends is sent back
  function slide(dt){
    if(!act.step&&age()>1.9){slideBall('red');next()}
    if(act.step&&act.step<4&&held()>11&&me.still>2){slideBall(['red','blue','red'][act.step-1]);next()}
    if(me.z<-.45&&age()>.6){go('out')}
  }
  function reply(name){
    if(act.name==='slide'){if(!act.step)next();act.at=t;after(1.15,()=>{if(act.name==='slide')slideBall(name)})}
    // everywhere else it is answered from wherever they are
    else if(act.name==='pool')after(.75,()=>{if(kid.in)toss(name,[kid.x,.8,kid.z],front(.75,.2),2.9)})
    else if(act.name==='chase'&&act.step>=2)after(.8,()=>drop(name,front(1.1)))
    else if(act.name==='hide'&&act.step>0)after(.7,()=>{const [x,y]=PANE[random()*2|0];toss(name,[x,y,FACE+.16],front(.5),1.2)})
  }
  function out(dt){
    if(act.step===0){say('roll',1.3,1.35,1.2,.1);next()}
    if(act.step===1&&held()>.5){
      enter(-.12,.62,3.0,.62);kid.vx=-1.4;kid.vz=-1.2;kid.side=me.x>.15?-1:1;next()
    }
    if(act.step===2){wave.said=t+3.4;go('pool')}
  }

  // ---- 2  the bed: whatever one does is done again, a little late
  const wave={vx:0,vz:0,over:0,said:0,bump:0,bumped:-9}
  function pool(dt){
    const k=1-exp(-dt/.30)
    wave.vx+=(me.vx-wave.vx)*k;wave.vz+=(me.vz-wave.vz)*k
    // one turns round all of a sudden, and they are still going the old way
    if(!wave.bump&&t-me.turned<.1&&t-wave.bumped>3.5&&gap()<3.2&&age()>1.4){wave.bump=1;act.at=t}
    if(wave.bump){
      const d=gap(),s=held()
      if(wave.bump===1){drive(me.qx*1.9,me.qz*1.9,dt);if(s>.42){wave.bump=2;act.at=t}}
      else if(wave.bump===2){
        run(me.x+me.vx*.18,me.z+me.vz*.18,3.4,dt,9)
        if(d<.62){
          const x=(kid.x+me.x)/2,z=(kid.z+me.z)/2,n=1/max(d,.1)
          solver.burst(x,z,.66,3.3);say('splash',1.2,x,.5,z);say('ball',1,x,.5,z)
          kid.vx=(kid.x-me.x)*n*1.7;kid.vz=(kid.z-me.z)*n*1.7;wave.bump=3;act.at=t
        }else if(s>2.4){wave.bump=0;wave.bumped=t}
      }else{
        stand(dt)
        if(wave.bump===3&&s>.75){hop();wave.bump=4}
        if(wave.bump===4&&s>1.1){hop(2);wave.bump=5}
        if(s>1.5){wave.bump=0;wave.bumped=t;kid.side=sign((kid.x-me.x)*-me.dz+(kid.z-me.z)*me.dx)||1}
      }
      return
    }
    const rx=-me.dz,rz=me.dx                               // to the right of the way one is going
    if(abs(me.x+rx*kid.side*.95)>2.0)kid.side*=-1
    if(me.speed>.25){
      const tx=clamp(me.x+rx*kid.side*.98+me.dx*1.7,-1.95,1.95),tz=max(-7.5,me.z+rz*kid.side*.98+me.dz*1.7)
      let ux=wave.vx+(tx-kid.x)*1.25,uz=wave.vz+(tz-kid.z)*1.25
      // coming past, they keep to their own side
      const side=(kid.x-me.x)*rx*kid.side+(kid.z-me.z)*rz*kid.side
      if(side<.85&&gap()<1.7){const s=(.85-side)*5*kid.side;ux+=rx*s;uz+=rz*s}
      const v=hypot(ux,uz),top=age()<4?3.9:3.0;if(v>top){ux*=top/v;uz*=top/v}
      drive(ux,uz,dt);wave.over=.60;wave.said=t+3.4
    }else if(gap()>2.9)run(me.x+rx*kid.side*.95+me.dx*1.2,max(-7.5,me.z+rz*kid.side*.95+me.dz*1.2),2.4,dt)
    else if(wave.over>0){                                  // two steps too many
      const ox=kid.x,oz=kid.z;drive(me.dx*1.5,me.dz*1.5,dt)
      wave.over-=max(.004,hypot(kid.x-ox,kid.z-oz))
    }else{
      stand(dt)
      if(t>wave.said){wave.said=t+5.5+3*random();toss(null,[kid.x,.8,kid.z],front(.7,-.15),3.1)}
    }
    if(me.z<-5.6&&age()>6.5||me.z<-6.9)go('chase')
  }

  // ---- 3  up the net and through the tube: this time they are the one in front
  const tubeEnd=curve.getPointAt(1),spot=new T.Vector3()
  const rolling=[],DENT=[[-.17,0],[.17,0],[-.13,-.42],[.15,-.42]]
  const grips=DENT.map(()=>({y:0,z:0}))
  let along=0,shake=0,knee=0,billow=0,billowed=-9
  // out of sight in the closed end first, and then out of it
  const coming=[]
  function drop(name,to){
    if(typeof name==='number')return fall(name,to)
    let i=pit.fetch(name);if(i<0)i=pit.fetch();if(i>=0)coming.push({i,s:MOUTH[0]+.025,v:.05,to})
  }
  function rollOut(dt){
    for(const b of coming){b.v=min(.30,b.v+dt*.35);b.s+=dt*b.v;if(b.s>=.995){b.out=true;fall(b.i,b.to);continue}curve.getPointAt(b.s,spot);solver.carry(b.i,spot.x+.02*sin(b.s*60+b.i),spot.y-.235,spot.z)}
    for(let k=coming.length;k--;)if(coming[k].out)coming.splice(k,1)
  }
  function fall(i,to){
    const from=[tubeEnd.x+.12,tubeEnd.y-.20,tubeEnd.z-.12]
    if(to){const f=.62;let u=(to[0]-from[0])/f,w=(to[1]-from[2])/f;const k=min(1,4.3/max(.1,hypot(u,w)));solver.launch(i,from,[u*k,.3,w*k])}
    else solver.launch(i,from,[1.55+.5*random(),-.1,-.25+.7*random()])
    shake=.02;say('roll',.7,...from);after(.5,()=>say('ball',.8,from[0]+.8,.5,from[2]))
  }
  function chase(dt){
    if(act.step===0){
      const d=run(NET_FRONT.x+.05,NET_FRONT.z+NET_FRONT.d/2+.20,3.7,dt,6)
      if(d<.30||held()>5){solver.burst(kid.x,kid.z,.5,2.6);say('splash',.8,kid.x,.5,kid.z);kid.in=false;next();billowed=t}
    }else if(act.step===1){
      const s=held(),q=clamp(s/1.75,0,1)
      if(act.n<floor5(s/.30)){act.n++;say('net',.8,NET_FRONT.x,.5+q*1.3,NET_FRONT.z+.35)}
      if(q>=1){billowed=t;next();along=.44;knee=0
        for(let k=0;k<3;k++){const i=pit.fetch(['red','yellow','blue'][k]);if(i>=0)rolling.push({i,s:JUNCTION[0]+.045+k*.035})}}
    }else if(act.step===2){
      if(held()<.35)return
      along=min(.985,along+dt*.165)
      knee+=dt/.235
      if(knee>1){knee-=1;act.n++;curve.getPointAt(along,spot);say('crawl',1,spot.x,spot.y-.3,spot.z)}
      for(const b of rolling)if(b.i>=0){
        // knocked along in front; the first out is the first to fall
        b.s=max(b.s+dt*.03,min(b.s+dt*.34,min(1,along+.055+.045*rolling.indexOf(b))))
        if(b.s>=.995){drop(b.i);b.i=-1;continue}
        curve.getPointAt(b.s,spot);solver.carry(b.i,spot.x+.05*sin(b.s*31+b.i),spot.y-.235,spot.z)
      }
      if(along>=.985){for(const b of rolling)if(b.i>=0)drop(b.i);rolling.length=0;next();wave.said=t+5.5}
    }else if(act.step===3){
      // They have got there. They wait, not very patiently.
      if(me.z<-8.9&&held()>1.1){next();return}
      if(t>wave.said){
        wave.said=t+6.5+min(12,act.n++*1.5);shake=.03
        say('crawl',1,tubeEnd.x,tubeEnd.y,tubeEnd.z);after(.24,()=>say('crawl',.9,tubeEnd.x,tubeEnd.y,tubeEnd.z))
        after(.7,()=>{if(act.name==='chase')drop(['blue','red','yellow'][act.n%3],front(.9))})
      }
    }else if(held()>.35){
      shake=.045;const x=abs(me.x-.12)<.45&&abs(me.z+11)<.45?.75:.12
      enter(x,-11.0,2.7,.55);go('ride')
    }
  }
  const floor5=v=>Math.floor(v)+1
  function flexing(dt){
    // the net, under two hands and two feet
    const climbing=act.name==='chase'&&act.step===1,q=climbing?clamp(held()/1.75,0,1):0
    DENT.forEach(([dx,dy],k)=>{
      const g=grips[k],step=Math.floor(q*4+(k%2?.5:0)+(k>1?.25:0))/4
      const on=climbing?1:0;g.y+=((NET_FRONT.y+.52+dy*.8+step*1.05)-g.y)*(1-exp(-14*dt))
      g.z+=((on?.15:0)-g.z)*(1-exp(-(on?12:26)*dt))
      net.uDents.value[k].set(NET_FRONT.x+dx,g.y,g.z,.19)
    })
    // and let go of: it comes back too far, and then not far enough
    const s=t-billowed;billow=climbing?mix(billow,.055,1-exp(-7*dt)):s<3?.10*exp(-2.3*s)*cos(s*14.5):0
    net.uBillow.value=billow
    // the tube hangs from three posts, and somebody on hands and knees is in it
    const inside=act.name==='chase'&&act.step===2&&held()>.35,c=crawl.uCrawl.value
    if(inside)curve.getPointAt(along,spot)
    const w=inside?1:0
    c.x=inside?spot.z:c.x;c.y=mix(c.y,w*(.050+.022*abs(sin(knee*PI))),1-exp(-13*dt))
    c.z=mix(c.z,w*.026*sin((act.n+knee)*PI),1-exp(-15*dt))
    if(inside)shake=max(shake,.012)
    shake*=exp(-1.9*dt);crawl.uSwing.value=reduced?0:shake*sin(t*11.5)
  }

  // ---- 4  the merry-go-round: it takes two
  const seat={mine:null,theirs:null,since:0,down:false,pushed:-9,own:-9,over:false,ran:0,off:0}
  function sitDown(q){
    seat.mine=q;seat.since=t;q.load=1;say('spring',.9);pit.away=true;ride.omega*=.2
    if(act.name==='ride'&&!seat.theirs){seat.theirs=ride.seats.find(s=>s!==q);seat.ran=0}
    const at=[0,0,0],up=[0,p.eyeHeight,0],to=[RIDE.x,.97,RIDE.z]
    const here=()=>{const v=ride.place(q,.545,RIDE.seat+.42-q.press);at[0]=v.x;at[1]=v.y;at[2]=v.z
      // one gets off on the open side, wherever the seat has stopped
      up[0]=-.20;up[2]=clamp(v.z,-12.25,-11.2)}
    here();let angle=ride.angle
    return {at,to,up,ride(dt,push,off){
      if(off&&seat.mine){seat.mine=null;q.load=0;say('spring',.7);seat.off=0;pit.away=false}
      if(off)ride.omega*=exp(-3*dt)
      else if(push)shove(push*dt*1.5,true)
      here();const d=ride.angle-angle;angle=ride.angle;return d
    }}
  }
  const LIMIT=reduced?.45:1.55
  function shove(k,mine){
    const before=ride.omega
    ride.push(k);ride.omega=clamp(ride.omega,-LIMIT,LIMIT)
    if(mine){if(t-seat.own>.5||abs(k)>.1)say('push',clamp(abs(k)*2,.3,1),RIDE.x,.75,RIDE.z);seat.own=t}
    else{seat.pushed=t;say('push',.8,RIDE.x,.75,RIDE.z)}
    return before
  }
  let click=0,drag=.10
  function turning(dt){
    ride.step(dt,seat.over||!seat.mine&&!(act.name==='ride'&&seat.down)?.55:.085)
    click+=abs(ride.omega)*dt
    if(click>PI/8){click=0;say('tick',clamp(abs(ride.omega),.2,1),RIDE.x,.5,RIDE.z)}
  }
  // the open floor beside a seat, for somebody getting on or off it
  function beside(q){const v=ride.place(q,1);return v.x<RIDE.x?[-2.0,clamp(v.z,-12.4,-11.1)]:[-.29,clamp(v.z,-12.5,-10.95)]}
  function round(to,speed,dt){
    // never through the middle: by way of whichever end is nearer
    const [x,z]=to
    if((kid.x<RIDE.x)!==(x<RIDE.x)){
      const end=RIDE.z+(kid.z+z>2*RIDE.z?.87:-.87)
      if(abs(kid.z-end)>.14&&abs(kid.x-RIDE.x)>.55)run(kid.x,end,speed,dt,9);else run(x,end,speed,dt,9)
      return 9
    }
    return run(x,z,speed,dt,9)
  }
  function playing(dt){
    if(!seat.theirs){
      // They wait by it. Now and then the empty seat is patted.
      const wait=[-.02,-12.55]
      if(age()<.8)stand(dt);else if(run(...wait,2.0,dt)<.12&&t>wave.said){
        wave.said=t+4.6;const q=ride.seats[1];for(const s of [0,.32])after(s,()=>{if(!seat.mine){q.speed+=1.3;say('spring',.6,RIDE.x+.4,.7,RIDE.z)}})
        hop(1.5)
      }
      if(age()>1&&act.step===0){wave.said=min(wave.said,t+2.2);next()}
      seat.off=me.z<-12.75?seat.off+dt:0
      if(seat.off>3.5||age()>75)go('hide')
      return
    }
    const q=seat.theirs
    if(!seat.down){
      if(!seat.mine){seat.theirs=null;act.since=t;return}
      const d=round(beside(q),2.7,dt)
      if((d<.2||t-seat.since>5.5)&&t-seat.since>1.9){
        leave();seat.down=true;q.load=1;q.speed+=.25;say('spring',1,...ride.place(q,.58,.65));seat.since=t;seat.pushed=t;seat.n=0
      }
      return
    }
    const s=t-seat.since
    if(!seat.over){
      if(seat.n===0&&s>1.25){seat.n=1;shove(.30)}
      else if(seat.n===1&&s>2.2){seat.n=2;shove(.24)}
      else if(seat.n>1&&seat.mine&&t-seat.pushed>1.5){
        // what one gives it is given back; and sometimes they think of it first
        const echo=seat.own>seat.pushed&&t-seat.own>.7&&t-seat.own<3
        if(echo||t-seat.pushed>6.3+sin(seat.n*2.4)*1.6){seat.n++;shove(echo?.24:.34);hopSeat(q)}
      }
      if(seat.mine){seat.off=0;if(s>27&&(t-seat.own>2.6||s>42))seat.over=true}
      else{seat.off+=dt;if(seat.off>(s>9?1.1:7))seat.over=true}
    }else if(abs(ride.omega)<.035||!seat.mine&&t-seat.pushed>5){
      const [x,z]=beside(q)
      q.load=0;q.speed-=.5;say('spring',1,...ride.place(q,.58,.65))
      enter(x,z,1.7,.42);seat.down=false;seat.theirs=null;go('hide')
    }
  }
  const hopSeat=q=>{q.speed+=.35}

  // ---- 5  the castle
  const ball={i:-1,w:0,out:0,seen:false,since:0,rounds:0,d0:9,fell:false},pair=[-1,-1]
  let spoken=0
  const hold=(i,w,k)=>{const [x]=PANE[w],y=mix(1.36,SILL+.035,ease(k,0,.7)),z=mix(FACE-.19,FACE+.020,ease(k,.45,1));solver.carry(i,x+.012*sin(t*2.1),y+.006*sin(t*3.3)*k,z)}
  function hide(dt){
    if(act.step===0){
      if(!kid.in)enter(kid.x,kid.z,1.6)
      const way=act.way??=[...(kid.x<-.5?[[kid.x,-12.72],[-.7,-12.74]]:[]),[.45,-12.45],ARCH]
      if(follow(way,3.4,dt)||held()>7){act.way=null;leave();say('splash',.7,...[ARCH[0],.5,ARCH[1]]);next()}
      return
    }
    if(act.step===1){if(held()>1.3){ball.i=pit.fetch('red');ball.w=0;ball.since=t;ball.seen=false;next();spoken=0}return}
    if(act.step===2){
      const [x]=PANE[ball.w],d=hypot(me.x-x,me.z-FACE),s=t-ball.since
      if(s>0&&!ball.seen){ball.seen=true;ball.d0=d;say('peek',1,x,1.6,FACE)}
      // how close one is let depends on how far off one was
      const side=me.x<CASTLE.x-CASTLE.w/2-.02&&me.z<FACE+.1
      const near=ball.seen&&s>.55&&(d<.95||d<2.4&&d<ball.d0-.32||side||ball.poked)
      const bored=s>(d>3?5:7)
      const want=ball.seen&&!near&&!bored&&ball.i>=0?1:0
      if(want)ball.out=min(1,ball.out+dt/.34)
      else if(ball.seen){
        if(side&&!ball.fell){
          // round the side after it: and it drops out at the front
          ball.fell=true;const i=ball.i,[ox]=PANE[1];ball.i=pit.fetch('red');ball.out=0
          if(i>=0){solver.launch(i,[ox,SILL+.06,FACE+.10],[.12,.5,.95]);say('peek',1,ox,1.6,FACE);after(.55,()=>say('ball',.9,ox,.5,FACE+.6))}
        }
        ball.out=max(0,ball.out-dt/.13)
        if(!ball.out){
          if(!spoken){spoken=1;say('peek',.6,x,1.5,FACE)}
          if(ball.i>=0)solver.carry(ball.i,x,1.34,FACE-.24)
          ball.w=1-ball.w;ball.since=t+(bored?.9:.55);ball.seen=false;ball.poked=false;ball.rounds++;spoken=0
        }
      }
      if(ball.i>=0&&ball.seen)hold(ball.i,ball.w,ball.out)
      if(!ball.seen&&(ball.rounds>=5||held()>44)){next()}
    }else if(act.step===3){
      if(held()<1.1)return
      pair[0]=ball.i>=0?ball.i:pit.fetch('red');pair[1]=pit.fetch('blue');ball.i=-1;next();say('peek',1,PANE[0][0],1.6,FACE);after(.5,()=>say('peek',.9,PANE[1][0],1.6,FACE))
    }else{
      // one each
      const s=held()
      if(pair[0]>=0)hold(pair[0],0,s/.4);if(pair[1]>=0&&s>.5)hold(pair[1],1,(s-.5)/.4)
      if(s>4.6)go('home')
    }
  }

  // ---- 6  a chime somewhere in the building
  const HOME=[[.30,-12.0],[.30,-8.2],[.02,-2.4],[-.42,-.2],[-.62,1.0],[-1.62,1.02]],DOOR=[[-.5,2.6],[-.25,3.5]]
  function home(dt){
    if(act.step===0){say('chime',1);next()}
    else if(act.step===1&&held()>3.4){
      if(pair[0]>=0){solver.launch(pair[0],[PANE[0][0],SILL+.03,FACE+.10],[-.05,.15,.55]);after(.5,()=>say('ball',1,PANE[0][0],.5,FACE+.4))}
      pair[0]=-1;next()
    }else if(act.step===2&&held()>1.25){enter(ARCH[0]-.1,ARCH[1],2.4,.5);next()}
    else if(act.step===3){if(follow(HOME,3.5,dt)||held()>12)next()}
    else if(act.step===4){stand(dt);if(held()>1.0)next()}
    else if(act.step===5&&(follow(DOOR,2.6,dt)||held()>4)){leave();say('door',1,0,1.2,4);go('gone')}
    if(pair[1]>=0)solver.carry(pair[1],PANE[1][0],SILL,FACE-.004)
  }
  // Theirs are only ever missing. Nobody sees them go.
  const frustum=new T.Frustum(),matrix=new T.Matrix4(),box=new T.Sphere(new T.Vector3(-2.17,.79,.76),.16)
  function shoesGone(){
    if(!shoes.red.visible)return
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    if(hypot(me.x+2.1,me.z-.8)>6||!frustum.intersectsSphere(box))shoes.red.visible=false
  }

  const acts={slide,out,pool,chase,ride:playing,hide,home,gone(){}}
  function tick(time,camera,inTransit){
    const dt=previous===null?0:clamp(time-previous,0,.07);previous=time;cam=camera
    if(!dt||inTransit)return
    t+=dt
    const {x,z}=camera.position
    if(first){
      first=false;me.x=x;me.z=z
      // Back in through the far door: the afternoon is over, and has been for a while. And there was only the one:
      // whoever has played it through, and comes again some other day, finds everything there but him.
      if(z<-10||again){go('gone');shoes.red.visible=false}
    }
    const moved=hypot(x-me.x,z-me.z),k=1-exp(-dt/.09)
    if(moved>1.2){me.vx=me.vz=0}else{me.vx+=((x-me.x)/dt-me.vx)*k;me.vz+=((z-me.z)/dt-me.vz)*k}
    me.x=x;me.z=z;me.speed=pit.away?0:hypot(me.vx,me.vz)
    if(me.speed>.45){
      const n=1/me.speed,ux=me.vx*n,uz=me.vz*n
      if(ux*me.dx+uz*me.dz<-.35&&me.still<.6){me.qx=me.dx;me.qz=me.dz;me.turned=t;me.dx=ux;me.dz=uz}
      else{const q=1-exp(-dt/.22);me.dx=mix(me.dx,ux,q);me.dz=mix(me.dz,uz,q);const l=1/max(.05,hypot(me.dx,me.dz));me.dx*=l;me.dz*=l}
      me.still=0
    }else me.still+=dt
    for(let i=later.length;i--;)if(later[i].t<=t)later.splice(i,1)[0].fn()
    acts[act.name](dt)
    turning(dt);flexing(dt);rollOut(dt)
    tidy.sound=gear.lock.sound;tidy.tick(dt);nudge(time,camera)
    if(act.name==='gone'){if(pair[1]>=0)solver.carry(pair[1],PANE[1][0],SILL,FACE-.004);}
    if(act.name==='gone'||act.name==='home'&&act.step>4)shoesGone()
    pit.guest=kid.in?kid:null
  }

  // ---- what one can touch
  const solid=[ride.turn]
  gear.hit=(ray,hover)=>{
    const on=ray.intersectObjects(solid,true)[0],b=hover?null:pit.hit(ray)
    const reach=seat.mine?4:2.7
    if(on&&on.distance<reach&&!(b&&b.distance<on.distance)){
      if(seat.mine){
        if(hover)return true
        shove(.34*(ride.omega<-.02?-1:1),true);return {tone:null}
      }
      let o=on.object;while(o&&!ride.seats.some(q=>q.o===o)&&o!==ride.wheel)o=o.parent
      const q=ride.seats.find(q=>q.o===o)
      if(q&&!q.load){if(hover)return true;asks.wheel.done();return {sit:sitDown(q)}}
      if(o===ride.wheel||!hover&&!q){if(hover)return true;shove(.3,true);return {tone:null}}
    }
    if(hover||!b)return null
    if(b.chute){
      say('knock',1,1.2,1.2,.3);if(act.name==='slide')reply('red')
      return {tone:null}
    }
    if(b.id===ball.i){ball.poked=true;return {tone:'ball'}}
    if(b.id===pair[1]&&act.name==='gone'||b.id===pair[1]&&act.name==='home'&&act.step>2){
      const [tx,tz]=front(.4);pair[1]=-1;solver.carry(b.id,PANE[1][0],SILL+.04,FACE+.10);solver.launch(b.id,[PANE[1][0],SILL+.04,FACE+.10],[(tx-PANE[1][0])*.8,.4,max(.5,(tz-FACE)*.8)])
      return {tone:'ball'}
    }
    if(b.id===pair[0]||b.id===pair[1]||tidy.holds(b.id))return {tone:null}
    if(tidy.near(me)&&tidy.put(b.id))return {tone:null}
    const d=ray.ray.direction;solver.throwBall(b.id,d.x,d.z);reply(pit.hue[b.id])
    return {tone:'ball'}
  }
  tick.gear=gear
  tick.dispose=()=>nudge.dispose()
  tick.state={tidy,act,kid,me,seat,ball,pair,wave,ride,go,shoes}
  return tick
}
