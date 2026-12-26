import * as T from 'three'
import {objects} from './objects.js'

// A merry-go-round for two. One person alone can turn it, but it is built so that there is
// always a seat across from one's own. The drum under it stays as it was baked; what turns,
// what gives and what is turned by hand are four separate things.
export const RIDE={x:-1.14,z:-11.72,reach:.58,seat:.712,travel:.080,start:-.62}
const RED=0xd9434c,BLUE=0x3f7fc4,CREAM=0xfff0d6,GOLD=0xffcc62,ROSE=0xe99aab

// The seat, blown in one piece like a tractor's: a pan that dips, a back that wraps round, and a rolled rim.
// along: 0 at the front edge, 1 at the top of the back; u: -1 to 1 across; lift: how far off the shell
const LINE=new T.CatmullRomCurve3([[-.150,.034],[-.128,.050],[-.070,.048],[0,.044],[.062,.050],[.108,.076],[.134,.128],[.150,.186],[.160,.236]].map(([x,y])=>new T.Vector3(x,y,0)),false,'centripetal')
function shell(along,u,lift=0){
  const p=LINE.getPoint(along),t=LINE.getTangent(along),back=T.MathUtils.smoothstep(along,.52,.80),end=Math.min(1,Math.min(along/.16,(1-along)/.20)),round=Math.sqrt(Math.max(0,1-(1-end)**2))
  const w=(.146-.018*back)*(.70+.30*round),curl=(.020+.012*back)*u**4+lift
  return [p.x-t.y*curl,p.y+t.x*curl,u*w]
}
function sheet([a0,a1],k,lift,flip=false,n=34,m=16){
  const P=[],I=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)P.push(...shell(a0+(a1-a0)*i/n,(j/m*2-1)*k,lift))
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const q=i*(m+1)+j,r=q+m+1;flip?I.push(q,r,q+1,q+1,r,r+1):I.push(q,q+1,r,q+1,r+1,r)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g
}
function rim(){
  const l=[];for(let i=0;i<=16;i++)l.push(shell(i/16,1));for(let j=1;j<8;j++)l.push(shell(1,1-j/4));for(let i=16;i>=0;i--)l.push(shell(i/16,-1));for(let j=1;j<8;j++)l.push(shell(0,-1+j/4))
  return new T.TubeGeometry(new T.CatmullRomCurve3(l.map(q=>new T.Vector3(...q)),true,'centripetal'),120,.0088,8,true)
}
export function merry(root,batch){
  const {x,z,reach}=RIDE
  batch.cyl(0xee8e77,x,.193,z,.39,.401,.333,'polish')
  batch.cyl(0xf0a667,x,.42,z,.36,.385,.125,'polish')
  batch.solid(new T.TorusGeometry(.372,.013,8,36),0xc87973,[x,.362,z],[Math.PI/2,0,0],'polish')

  const turn=new T.Group();turn.name='merry-go-round';turn.position.set(x,0,z);root.add(turn)
  const deck=objects(turn,'Merry deck')
  deck.cyl(0xd9869d,0,.497,0,.372,.36,.026,'polish',[0,0,0],36)
  // painted like the top of a drum
  for(let i=0;i<12;i++)deck.solid(new T.CylinderGeometry(.352,.352,.010,5,1,false,i*Math.PI/6,Math.PI/6),i%2?CREAM:ROSE,[0,.514,0],[0,0,0],'polish')
  deck.solid(new T.TorusGeometry(.362,.013,8,40),GOLD,[0,.513,0],[Math.PI/2,0,0],'polish')
  for(const s of [-1,1]){
    deck.box(GOLD,s*(reach*.5+.12),.527,0,reach-.18,.040,.115,.017,'polish')
    deck.cyl(0xe68e9d,s*reach,.539,0,.092,.098,.036,'polish')
    // two barley-sugar poles carry the roof; they stand where they never come between the seats
    const twist=[]
    for(let k=0;k<=48;k++){const q=k/48,a=q*Math.PI*9;twist.push([.013*Math.cos(a),.52+q*1.33,s*.315+.013*Math.sin(a)])}
    deck.wire(GOLD,twist,.0145,'polish',150,8)
    deck.wire(CREAM,twist.map(([a,b,c])=>[-a,b,2*s*.315-c]),.0135,'polish',150,8)
    deck.bulb(GOLD,[0,.535,s*.315],[.034,.024,.034],'polish')
    deck.bulb(GOLD,[0,1.842,s*.315],[.032,.022,.032],'polish')
  }
  // The roof, in twelve gores, with a scalloped edge
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    deck.solid(new T.ConeGeometry(.64,.225,6,1,true,a,Math.PI/6),i%2?CREAM:ROSE,[0,1.973,0],[0,0,0],'polish')
    for(const k of [.25,.75]){
      const b=a+k*Math.PI/6
      deck.solid(new T.SphereGeometry(1,14,8),i%2?CREAM:ROSE,[Math.sin(b)*.628,1.852,Math.cos(b)*.628],[0,b,0],'polish',[.084,.062,.013])
    }
  }
  deck.solid(new T.CircleGeometry(.622,40),0xd9869d,[0,1.861,0],[Math.PI/2,0,0],'polish')
  deck.solid(new T.TorusGeometry(.635,.017,8,48),GOLD,[0,1.866,0],[Math.PI/2,0,0],'polish')
  deck.bulb(0xffd276,[0,2.112,0],[.058,.058,.058],'polish')
  // the post the wheel sits on
  deck.cyl(0xe68e9d,0,.560,0,.052,.072,.085,'polish')
  deck.cyl(GOLD,0,.660,0,.024,.028,.150,'polish')
  deck.finish()

  const wheel=new T.Group();wheel.name='merry wheel';wheel.position.y=.745;turn.add(wheel)
  const w=objects(wheel,'Merry wheel')
  w.solid(new T.TorusGeometry(.135,.0165,10,40),0x7cc4b4,[0,0,0],[Math.PI/2,0,0],'polish')
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;w.wire(CREAM,[[0,-.012,0],[.07*Math.cos(a),-.010,.07*Math.sin(a)],[.135*Math.cos(a),0,.135*Math.sin(a)]],.0085,'polish',8,8)}
  w.bulb(GOLD,[0,-.004,0],[.036,.024,.036],'polish')
  w.finish()

  const seats=[-1,1].map((s,k)=>{
    const colour=k?BLUE:RED,dark=k?0x2f639c:0xa93039
    const coil=new T.Group();coil.position.set(s*reach,.556,0);turn.add(coil)
    const c=objects(coil,'Merry spring'),helix=[]
    for(let i=0;i<=96;i++){const q=i/96,a=q*Math.PI*8.4;helix.push([.060*Math.cos(a),q*.100,.060*Math.sin(a)])}
    c.wire(0xb9c2c6,helix,.0075,'steel',190,8);c.finish()
    const seat=new T.Group();seat.name='merry seat';seat.position.set(s*reach,.656,0);seat.rotation.y=s<0?Math.PI:0;turn.add(seat)
    // here +x is away from the middle: the back is on that side, the rail on the other
    const b=objects(seat,'Merry seat')
    b.cyl(0xe8dfd0,0,.004,0,.082,.070,.012,'polish')
    b.cyl(0xe8dfd0,0,.021,0,.050,.074,.026,'polish')
    b.solid(sheet([0,1],1,.0035),colour,[0,0,0],[0,0,0],'polish');b.solid(sheet([0,1],1,-.0075,true),dark,[0,0,0],[0,0,0],'polish')
    b.solid(rim(),colour,[0,0,0],[0,0,0],'polish')
    // a pad let into the pan and one into the back, and the four bolts it hangs on
    b.solid(sheet([.13,.50],.66,.0062),dark,[0,0,0],[0,0,0],'polish');b.solid(sheet([.66,.90],.62,.0062),dark,[0,0,0],[0,0,0],'polish')
    for(const p of [.20,.44])for(const u of [-.80,.80]){const [X,Y,Z]=shell(p,u,.0045);b.bulb(0xd8dcd8,[X,Y,Z],[.0062,.0034,.0062],'polish')}
    b.wire(CREAM,[[-.118,.045,-.088],[-.148,.118,-.084],[-.152,.141,-.058],[-.152,.141,.058],[-.148,.118,.084],[-.118,.045,.088]],.0098,'polish',36,8)
    b.finish()
    return {o:seat,coil,side:s,rest:seat.position.y,press:0,speed:0,load:0}
  })
  turn.rotation.y=RIDE.start
  const v=new T.Vector3()
  const ride={turn,wheel,seats,angle:RIDE.start,omega:0,spin:0,
    // where a seat is now, in the room
    place(seat,out=reach,y=0){const a=ride.angle;return v.set(x+seat.side*out*Math.cos(a),y,z-seat.side*out*Math.sin(a))},
    push(k){ride.omega+=k;ride.spin+=k*7},
    // A spring with somebody on it, or with nobody on it any more
    step(dt,drag){
      ride.omega*=Math.exp(-drag*dt);ride.omega-=Math.sign(ride.omega)*Math.min(Math.abs(ride.omega),.016*dt)
      ride.angle+=ride.omega*dt;turn.rotation.y=ride.angle
      ride.spin*=Math.exp(-3.2*dt);wheel.rotation.y+=(ride.spin-ride.omega*.9)*dt
      for(const q of seats){
        for(let left=dt;left>0;left-=.008){
          const h=Math.min(left,.008)
          q.speed+=(210*(q.load*RIDE.travel-q.press)-5.2*q.speed)*h;q.press+=q.speed*h
        }
        q.press=Math.max(-.03,Math.min(.092,q.press))
        q.o.position.y=q.rest-q.press
        q.o.rotation.z=-q.speed*.09
        q.coil.scale.y=Math.max(.08,1-q.press/.100)
      }
    }}
  return ride
}
