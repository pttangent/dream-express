import * as T from 'three'
import {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {box,rod,bare,rounded,outline} from './railcar.js'
import {WIDE,HIGH,WALL,SLOPE,FRONT,BACK,at,DOORS,DOOR,SILL,LINTEL,PANES,SEATS,BENCHES,AISLE,DEEP,TUBES,BILL,BILLS,BLINDS,EXIT,GLASS,PORT} from './foyerPlan.js'

// Everything screwed down inside the first car of a 115: the box seats and the short benches by the
// doors, poles, racks with a net, straps, sash windows. Built once for the right-hand side (+x) and
// turned over for the left. put(material, geometry, light group) collects it.
const PI=Math.PI,V=q=>new T.Vector3(...q)
const flip=(g,x,y,z)=>{g=bare(g);g.scale(x,y,z);if(x*y*z<0)for(const q of [g.attributes.position,g.attributes.normal,g.attributes.uv,g.attributes.rub])if(q)for(let i=0;i<q.count;i+=3){const n=q.itemSize,a=q.array,o=i*n;for(let c=0;c<n;c++){const t=a[o+c];a[o+c]=a[o+n+c];a[o+n+c]=t}}return g}
export const pipe=(pts,r,n=24,m=9,closed=false,k=.35)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V),closed,'catmullrom',k),n,r,m,closed)
// a flat outline in (z,y) set against the right wall, front towards the aisle; c is its lift
const onWall=(g,x=WIDE)=>g.rotateY(-PI/2).translate(x,0,0)
const slab=(s,c,d,bevel=0,n=6)=>new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:n}).translate(0,0,c)
const rect=(a0,a1,y0,y1)=>outline([[a0,y0],[a1,y0],[a1,y1],[a0,y1]])
const ring=(x,y,w,h,r,n)=>{const s=rounded(x,y,w,h,r);s.holes.push(rounded(x,y+n,w-2*n,h-2*n,Math.max(.012,r-n*.7),T.Path));return s}

// A cushion: a block of foam in a cover that is a little too tight. w across, h thick, d deep, its face up.
// It has gone down where people sit (sit: how far from the middle), and stands up in between. rub is what the
// cloth needs to know: how much it has been sat on, and how near it is to a seam.
function cushion(w,h,d,r,{sit=[],at:[v0,wide]=[0,.15],down=.016,up=.012,seed=0,fine=true}={}){
  const cut=(l,n)=>{const q=[];for(let i=0;i<=3;i++)q.push(-l/2+r*(1-Math.cos(i/3*PI/2)));for(let i=1;i<n;i++)q.push(-l/2+r+(l-2*r)*i/n);return [...q,...[3,2,1,0].map(i=>-q[i])]}
  const X=cut(w,fine?Math.max(6,Math.round(w/.045)):Math.max(3,Math.round(w/.11))),Y=cut(h,1),Z=cut(d,fine?Math.max(4,Math.round(d/.045)):3)
  let g=new T.BoxGeometry(1,1,1,X.length-1,Y.length-1,Z.length-1);g.deleteAttribute('normal');g.deleteAttribute('uv');g.clearGroups();g=mergeVertices(g,1e-4)
  const P=g.attributes.position,pick=(l,t)=>l[Math.round((t+.5)*(l.length-1))],c=T.MathUtils.clamp,p=new T.Vector3(),o=new T.Vector3(),R=new Float32Array(P.count*4),bell=(a,b)=>Math.exp(-a*a/(b*b))
  for(let i=0;i<P.count;i++){
    p.set(pick(X,P.getX(i)),pick(Y,P.getY(i)),pick(Z,P.getZ(i)));o.set(c(p.x,r-w/2,w/2-r),c(p.y,r-h/2,h/2-r),c(p.z,r-d/2,d/2-r));p.sub(o);if(p.lengthSq()>1e-12)p.setLength(r);p.add(o)
    const u=2*p.x/w,v=2*p.z/d,top=T.MathUtils.smoothstep(p.y,0,h/2-r*.5),flat=(1-u**6)*(1-v**4),sat=c(sit.reduce((s,q)=>s+bell(p.x-q,wide)*bell(p.z-v0,wide*1.05),0),0,1)
    const lump=.0024*Math.sin(p.x*17+seed*2.3)*Math.sin(p.z*15+seed)+.0016*Math.sin(p.x*41-seed)*Math.sin(p.z*33+p.x*9)
    p.y+=top*flat*(up-down*sat+lump);if(p.y<h/2-r*.3)p[Math.abs(u)>Math.abs(v)?'x':'z']*=1+.012*(1-top)*Math.sin(p.x*23+p.z*31+seed)
    const e=Math.min(w/2-Math.abs(p.x),d/2-Math.abs(p.z));P.setXYZ(i,p.x,p.y,p.z);R.set([sat*top,Math.max(1-T.MathUtils.smoothstep(e,.002,.045),.75*(1-top)),0,0],i*4)
  }
  g.setAttribute('rub',new T.BufferAttribute(R,4));g.computeVertexNormals();g.setAttribute('uv',new T.BufferAttribute(new Float32Array(P.count*2),2));return g
}
// and the cord of imitation leather sewn into its edge
function piping(w,h,d,r,fine=true){
  const k=r*.27,a=w/2-k,b=d/2-k,q=r*.9,y=h/2-k,pts=[];for(const [x,z,t] of [[a-q,b-q,0],[-a+q,b-q,1],[-a+q,-b+q,2],[a-q,-b+q,3]])for(const i of [0,.5,1]){const s=(t+i)*PI/2;pts.push([x+q*Math.cos(s),y,z+q*Math.sin(s)])}
  return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V),true,'centripetal'),fine?64:28,.0044,fine?6:4,true)
}

// to: only as far as this many metres from the front. open: the first door on the right stands open.
export function interior(put,{to=19.40,open=false,thick=.075,fine=true}={}){
  const whole=to>19,tail=whole?FRONT:at(to),within=s=>s<to
  // ---- things that stand on both sides ----
  const both=(m,g,group)=>{const q=bare(g);put(m,q.clone(),typeof group==='function'?group(1):group);put(m,flip(q,-1,1,1),typeof group==='function'?group(-1):group)}

  // walls, in the lengths between the doors, with the windows cut out
  const ends=[2.02,...DOORS.flatMap(s=>{const w=DOOR.w/2+(open?.014:0);return [s-w,s+w]}),19.40],runs=[0,1,2,3].map(i=>[ends[2*i],Math.min(to,ends[2*i+1])]).filter(([a,b])=>b>a)
  for(const [a,b] of runs){
    const s=rect(at(b),at(a),0,WALL)
    for(const q of PANES.filter(q=>q.s>a&&q.s<b))s.holes.push(rounded(at(q.s),SILL,q.w,LINTEL-SILL,q.slim?.09:.035,T.Path))
    both('mint',onWall(slab(s,-thick,thick)),'side')
    // kick plate, and a ledge under the windows
    both('alu',box(WIDE-.012,WIDE,0,.09,at(b),at(a)),'side')
    if(b-a>1)both('alu',box(WIDE-.026,WIDE,SILL-.050,SILL-.030,at(b)+.02,at(a)-.02,.005),'side')
  }
  for(const q of PANES.filter(q=>within(q.s))){
    const z=at(q.s),w=q.w,h=LINTEL-SILL,r=q.slim?.09:.035
    both(q.slim?'rubber':'alu',onWall(slab(ring(z,SILL-.014,w+.028,h+.028,r+.012,.030),-.004,.014,.003)),'side')
    if(!q.slim){
      // two sashes; the lower one slides up behind the other
      const m=SILL+h*.50
      both('alu',box(WIDE+.022,WIDE+.046,m-.018,m+.018,z-w/2+.01,z+w/2-.01,.004),'side')
      both('alu',onWall(slab(ring(z,SILL+.008,w-.016,h*.5,.02,.022),-.046,.020)),'side')
      both('alu',onWall(slab(ring(z,m,w-.016,h*.5-.008,.02,.022),-.070,.020)),'side')
      for(const d of [-.24,.24])both('steel',box(WIDE+.006,WIDE+.024,SILL+.030,SILL+.052,z+d-.035,z+d+.035,.006),'side')
    }
    both('pane',onWall(new T.ShapeGeometry(rounded(z,SILL,w,h,r),6).translate(0,0,-.060)))
  }
  // the frames are held by screws, and no two of their slots are in line
  const screw=(turn,place,r=.0052)=>[place(new T.CylinderGeometry(r*.86,r,.0022,fine?12:7).rotateX(PI/2).translate(0,0,.0011)),place(new T.BoxGeometry(r*1.5,r*.24,.0004).translate(0,0,.0023).rotateZ(turn))]
  PANES.filter(q=>within(q.s)&&!q.slim).forEach((q,i)=>{for(const [d,y,k] of [[-1,.10,1],[1,.10,2],[-1,.70,3],[1,.70,4],[-.5,-.001,5],[.5,-.001,6]]){const z=at(q.s)+(Math.abs(d)<1?d*q.w/2:d*q.w/2),[head,slot]=screw(i*2.1+k*1.3,g=>onWall(g.translate(z,SILL+y,.0165)));both('steel',head,'side');both('dark',slot,'side')}})
  // coat hooks and seat numbers on the piers
  for(const s of [4.72,6.55,8.38,11.12,12.95,14.78].filter(within)){
    both('chrome',pipe([[WIDE,1.50,at(s)],[WIDE-.045,1.485,at(s)],[WIDE-.060,1.51,at(s)],[WIDE-.058,1.535,at(s)]],.0055,12,6),'side')
    both('chrome',pipe([[WIDE,1.44,at(s)],[WIDE-.030,1.43,at(s)],[WIDE-.036,1.455,at(s)]],.0055,10,6),'side')
    both('alu',box(WIDE-.006,WIDE,1.42,1.545,at(s)-.012,at(s)+.012,.003),'side')
  }

  // doors: two painted leaves each, let into the wall, and above them the slanting lid of the engine
  DOORS.filter(within).forEach(c=>{
    const z=at(c),x=WIDE+.045,w=DOOR.w/2,gone=open&&c===DOORS[0],leaf=(m,g,group)=>gone?put(m,flip(g,-1,1,1),group):both(m,g,group)
    for(const d of [-1,1]){
      const s=rect(Math.min(0,d*w)+(d>0?.003:0),Math.max(0,d*w)-(d<0?.003:0),0,DOOR.h+.02);s.holes.push(rounded(d*.325,.935,.40,.80,.09,T.Path))
      const move=g=>onWall(g,x).translate(0,0,z)
      leaf('steel',move(slab(s,-.030,.030)),'door')
      leaf('rubber',move(slab(ring(d*.325,.915,.44,.84,.11,.024),0,.010,.003)),'door')
      leaf('pane',move(new T.ShapeGeometry(rounded(d*.325,.935,.40,.80,.09),7).translate(0,0,-.016)))
      // the recess for the fingers
      leaf('chrome',move(slab(ring(d*.068,.80,.036,.17,.012,.007),0,.004)),'door');leaf('dark',move(new T.ShapeGeometry(rounded(d*.068,.807,.022,.156,.008)).translate(0,0,.0015)),'door')
      // jamb with its rubber, and an upright to hold on to
      leaf('steel',box(WIDE-.022,WIDE+.05,0,DOOR.h+.03,d>0?z+w:z-w-.045,d>0?z+w+.045:z-w,.006),'door')
      both('chrome',pipe([[WIDE-.004,.78,z+d*(w+.085)],[WIDE-.055,.80,z+d*(w+.085)],[WIDE-.060,.86,z+d*(w+.085)],[WIDE-.060,1.42,z+d*(w+.085)],[WIDE-.055,1.48,z+d*(w+.085)],[WIDE-.004,1.50,z+d*(w+.085)]],.011,30,9),'side')
    }
    leaf('rubber',box(x-.006,x+.004,0,DOOR.h,z-.007,z+.007),'door')
    // engine cover
    const lid=new T.Shape([[WIDE+.02,1.862],[WIDE-.052,1.862],[1.075,2.098],[1.105,2.150],[1.190,2.150]].map(q=>new T.Vector2(...q)))
    both('mint',new T.ExtrudeGeometry(lid,{depth:1.52,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:1}).translate(0,0,z-.76),'cove')
    for(const d of [-.60,.60])both('alu',new T.CylinderGeometry(.012,.012,.012,14).rotateZ(.79).translate(1.205,1.972,z+d),'cove')
    // threshold: ribbed steel
    both('alu',box(WIDE-.13,WIDE+.05,-.01,.006,z-w,z+w),'floor');for(let i=0;i<6;i++)both('dark',box(WIDE-.115+i*.022,WIDE-.108+i*.022,.006,.0085,z-w+.03,z+w-.03),'floor')
  })

  // roof: a quarter round from the wall to the flat of the ceiling, and the trough of the tubes
  {
    const n=12,Q=[];for(let i=0;i<=n;i++){const a=i/n*PI/2;Q.push([SLOPE+(WIDE-SLOPE)*Math.cos(a)*1.0,WALL+(HIGH-.02-WALL)*Math.sin(a)])}
    const P=[],I=[],Z=[BACK,-3.05,-6.4,-9.75,-12.8,FRONT].filter(z=>z>tail+.1).concat(tail)
    Z.forEach(z=>Q.forEach(([x,y])=>P.push(x,y,z)))
    for(let j=0;j<Z.length-1;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;I.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(I);g.computeVertexNormals()
    if(g.attributes.normal.getY(3)>0){const i=g.index.array;for(let k=0;k<i.length;k+=3){const t=i[k];i[k]=i[k+1];i[k+1]=t}g.computeVertexNormals()}
    both('ceiling',g,'cove')
    both('alu',box(WIDE-.014,WIDE,WALL-.012,WALL+.006,tail,BACK),'side')
    both('white',box(SLOPE-.012,SLOPE+.010,HIGH-.030,HIGH+.02,tail,BACK,.004),'ceiling')
    for(let j=0;j<Z.length-1;j++){const [a,b]=[Z[j+1],Z[j]];put('ceiling',new T.PlaneGeometry(2*SLOPE,b-a).rotateX(PI/2).translate(0,HIGH,(a+b)/2),'ceiling')}
    for(let i=0;i<TUBES.n;i++){
      const z=at(TUBES.from+i*TUBES.step),{x,y,l}=TUBES;if(z-l/2<tail)break
      both('white',box(x-.055,x+.055,y+.020,HIGH+.01,z-l/2-.055,z+l/2+.055,.008),'ceiling')
      both('tube',new T.CylinderGeometry(.0155,.0155,l,14).rotateX(PI/2).translate(x,y,z),null)
      for(const d of [-1,1])both('white',box(x-.018,x+.018,y-.022,y+.03,z+d*(l/2+.012)-.012,z+d*(l/2+.012)+.012,.004),null)
    }
    // where the cool air comes out, and the covers in between
    for(let i=0;i<10;i++){const z=at(3.1+i*1.70);if(z<tail+.5)break
      put('alu',slab(ring(0,-.105,.66,.21,.02,.014),0,.008).rotateX(PI/2).translate(0,HIGH,z),'ceiling')
      for(let k=0;k<5;k++)for(const s of [-.155,.155])put('dark',box(s-.135,s+.135,HIGH-.004,HIGH-.001,z-.075+k*.034,z-.058+k*.034),'ceiling')}
    for(let s=3.95;s<Math.min(to,19);s+=1.70)put('dark',box(-.62,.62,HIGH-.0015,HIGH-.0005,at(s)-.003,at(s)+.003),'ceiling')
  }

  // floor, with the seams of the sheets and two hatches down to the motors
  put('lino',new T.PlaneGeometry(2*WIDE+.1,BACK-tail).rotateX(-PI/2).translate(0,0,(BACK+tail)/2),'floor')
  for(const s of [6.2,13.3].filter(within)){put('alu',slab(ring(0,-.42,.56,.84,.012,.016),0,.004).rotateX(-PI/2).translate(0,.0005,at(s)),'floor');for(const d of [-.3,.3])put('chrome',box(-.03,.03,0,.006,at(s)+d-.012,at(s)+d+.012,.003),'floor')}

  // ---- seats ----
  SEATS.forEach(({s,dir,board},i)=>{
    if(!within(s))return
    const z=at(s),to=(m,g)=>both(m,flip(g,1,1,-dir).translate(0,0,z),k=>'seat'+k+i)   // built facing +z, with the back at z=0
    const x0=AISLE+.035,x1=WIDE-.012,xc=(x0+x1)/2,w=x1-x0,tilt=g=>g.translate(0,-.43,0).rotateX(-.118).translate(0,.43,board?.118:.082)
    // two to a seat; the lower half of the back takes the small of the back, the upper one the shoulders
    const two=[-w/4,w/4],pad=(a,b,c,r,opt,place)=>{to('seat',place(cushion(a,b,c,r,{sit:two,fine,...opt})));to('piping',place(piping(a,b,c,r,fine)))},upright=g=>g.rotateX(PI/2)
    pad(w,.125,.44,.045,{at:[-.02,.150],down:.022,up:.014,seed:i*1.7},g=>g.rotateX(-.055).translate(xc,.385,.325))
    pad(w,.078,.335,.034,{at:[.02,.135],down:.012,up:.012,seed:i*2.9+1},g=>tilt(upright(g).translate(xc,.605,0)));pad(w,.090,.350,.040,{at:[-.02,.125],down:.010,up:.013,seed:i*3.7+2},g=>tilt(upright(g).translate(xc,.955,.004)))
    to('steel',box(x0+.02,x1,.18,.325,.09,.50,.01))
    // the plate under the seat, with slots for the heat
    to('grille',new T.PlaneGeometry(w-.03,.235).translate(xc,.118,.262));to('frame',box(x0+.03,x1,.0,.236,.0,.258))
    to('frame',new T.PlaneGeometry(.262,.236).rotateY(-PI/2).translate(x0+.0295,.118,.131))
    // the end towards the aisle, one piece: post, elbow, foot
    const e=outline([[-.006,1.150],[.036,1.158],[.056,1.120],[.140,.660],[.170,.605],[.478,.594],[.482,.560],[.270,.532],[.236,.480],[.262,.408],[.500,.366],[.524,.300],[.500,.262],[.100,.226],[-.006,.226]])
    to('frame',slab(e,0,.028,.004).rotateY(-PI/2).translate(AISLE+.034,0,0))
    to('cream',box(AISLE-.012,AISLE+.052,.594,.632,.155,.492,.017))
    // board, or the shared cap of two backs
    if(board){
      const f=rect(AISLE+.004,WIDE-.004,.236,1.165)
      to('board',new T.ExtrudeGeometry(f,{depth:.018,bevelEnabled:false}).translate(0,0,-.020))
      to('alu',box(AISLE-.004,WIDE-.002,1.150,1.178,-.026,.040,.006));to('alu',box(AISLE-.006,AISLE+.010,.236,1.17,-.026,.004,.003));to('alu',box(AISLE,WIDE-.004,.236,.256,-.026,-.016))
      for(const [a,b] of [[.50,.36],[.86,.36],[1.22,.36],[.50,1.08],[.86,1.08],[1.22,1.08],[.50,.72],[1.22,.72]]){const [head,slot]=screw(a*31+b*17+i,g=>g.rotateY(PI).translate(a,b,-.020),.0072);to('steel',head);to('dark',slot)}
      to('grille',new T.PlaneGeometry(w-.02,.232).rotateY(PI).translate(xc,.118,-.012))
    }else to('frame',box(AISLE+.004,WIDE-.004,1.128,1.158,-.001,.052,.008))
    // something to hold on to: a loop on the corner of the back
    const h=x=>[[x,1.035,.000],[x,1.060,-.045],[x,1.235,-.042],[x-.004,1.262,-.020],[x-.004,1.262,.045],[x,1.235,.066],[x,1.070,.085],[x,1.035,.050]]
    if(board||dir>0)to('chrome',pipe(h(AISLE+.016).map(([a,b,c])=>[a,b,c-(board?0:.020)]),.0095,54,8,true,.45))
  })
  // a shelf under the window for a drink, with the thing that opens bottles under it
  for(const s of [5.71,7.39,12.11,13.79].filter(within)){
    both('cream',box(WIDE-.150,WIDE-.004,.800,.822,at(s)-.165,at(s)+.165,.010),'side');both('alu',box(WIDE-.12,WIDE-.004,.775,.800,at(s)-.02,at(s)+.02,.004),'side')
    both('alu',box(WIDE-.060,WIDE-.020,.705,.775,at(s)-.020,at(s)+.020,.006),'side');both('dark',box(WIDE-.062,WIDE-.050,.722,.748,at(s)-.011,at(s)+.011,.004),'side')
  }

  // ---- benches by the doors ----
  BENCHES.forEach(([a,b],i)=>{
    if(!within(b))return
    const group=k=>'bench'+k+i,cuts=b-a>1?[a,a+(b-a)*.4,b]:[a,b],to=(m,g)=>both(m,g,group)
    for(let j=0;j<cuts.length-1;j++){
      const c=(at(cuts[j])+at(cuts[j+1]))/2,l=cuts[j+1]-cuts[j]-.008
      const n=Math.max(1,Math.round(l/.46)),sit=Array.from({length:n},(_,k)=>((k+.5)/n-.5)*l),along=g=>g.rotateY(-PI/2)
      const pad=(b,c,r,opt,place)=>{to('seat',place(cushion(l,b,c,r,{sit,fine,...opt})));to('piping',place(piping(l,b,c,r,fine)))}
      pad(.125,.43,.045,{at:[-.02,.150],down:.022,up:.014,seed:i*1.3+j},g=>along(g).rotateZ(-.05).translate(WIDE-.262,.385,c));pad(.084,.41,.036,{at:[-.02,.14],down:.012,up:.012,seed:i*2.1+j+3},g=>along(g.rotateX(PI/2)).rotateZ(-.14).translate(WIDE-.072,.655,c))
    }
    to('steel',box(WIDE-.42,WIDE-.01,.26,.325,at(b)+.01,at(a)-.01,.01))
    const foot=new T.Shape([[WIDE-.40,.262],[WIDE-.25,0],[WIDE,0],[WIDE,.262]].map(q=>new T.Vector2(...q)));to('frame',new T.ExtrudeGeometry(foot,{depth:b-a-.05,bevelEnabled:false}).translate(0,0,at(b)+.025))
  })
  // poles at the open end of every bench: up from the seat, over at the top, and into the ceiling
  const X=WIDE-.50,edge=[[4.06,1],[9.04,-1],[10.46,1],[15.44,-1],[16.87,1]]
  for(const [s,d] of edge.filter(q=>within(q[0]))){
    const z=at(s)+d*.012
    both('chrome',pipe([[WIDE-.02,.318,z],[X+.06,.318,z],[X+.012,.330,z],[X,.375,z],[X,.60,z],[X,1.20,z],[X,1.72,z],[X-.012,1.86,z],[X-.060,1.99,z],[X-.105,2.10,z],[X-.115,HIGH,z]],.0165,70,12,false,.3),null)
    both('chrome',rod(.0135,[WIDE-.02,.690,z],[X,.690,z],10),null);both('chrome',new T.CylinderGeometry(.030,.034,.012,18).translate(X-.115,HIGH-.006,z),null)
    both('chrome',rod(.0135,[WIDE-.045,.318,z],[WIDE-.045,.690,z],10),null)
  }

  // ---- racks: four pipes and a net ----
  for(const [a,b] of [[4.10,9.00],[10.50,15.40],[16.92,19.34]].filter(q=>within(q[1]))){
    const y=1.755,z0=at(b),z1=at(a)
    for(const [x,h,r] of [[WIDE-.375,.012,.0125],[WIDE-.27,0,.0085],[WIDE-.16,0,.0085],[WIDE-.05,0,.0085]])both('chrome',rod(r,[x,y+h,z0],[x,y+h,z1],10),null)
    both('chrome',rod(.0085,[WIDE-.372,y+.075,z0],[WIDE-.372,y+.075,z1],8),null)
    both('net',new T.PlaneGeometry(.33,z1-z0,1,1).rotateX(-PI/2).translate(WIDE-.21,y-.004,(z0+z1)/2))
    const n=Math.round((b-a)/.84);for(let i=0;i<=n;i++){const z=z0+(z1-z0)*i/n
      const s=new T.Shape([[WIDE,y-.075],[WIDE,y+.030],[WIDE-.385,y+.090],[WIDE-.392,y+.004],[WIDE-.375,y-.006]].map(q=>new T.Vector2(...q)));s.holes.push(new T.Path([[WIDE-.03,y-.045],[WIDE-.03,y-.012],[WIDE-.21,y-.004]].map(q=>new T.Vector2(...q))))
      both('frame',new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false}).translate(0,0,z-.006),'cove')}
  }
  // ---- straps, on a rail over the benches and the doors ----
  const straps=[]
  for(const [a,b] of [[2.25,4.75],[8.35,11.15],[14.75,19.20]].filter(q=>within(q[1]))){
    const x=X-.02,y=1.862;both('chrome',rod(.0125,[x,y,at(b)],[x,y,at(a)],10),null)
    for(let s=a+.02;s<=b;s+=(b-a-.04)/Math.round((b-a)/.95)){both('chrome',pipe([[x,y,at(s)],[x+.02,y+.14,at(s)],[x+.09,y+.36,at(s)]],.009,12,8),null);both('chrome',new T.CylinderGeometry(.022,.026,.010,16).translate(x+.088,2.205,at(s)),null)}
    const n=Math.floor((b-a-.2)/.275);for(let i=0;i<=n;i++){const s=a+.1+i*(b-a-.2)/n;straps.push([x,y,at(s)],[-x,y,at(s)])}
  }

  // ---- blinds, a little way down ----
  for(const {k,s,w,y} of BLINDS.filter(q=>within(q.s))){
    const z=at(s),g=new T.PlaneGeometry(w-.02,LINTEL-y,40,1),P=g.attributes.position;for(let i=0;i<P.count;i++)P.setZ(i,.0035*Math.sin(P.getX(i)*190));g.computeVertexNormals()
    const one=(m,g,group)=>put(m,k>0?bare(g):flip(g,-1,1,1),group)
    one('blind',onWall(g.translate(0,(y+LINTEL)/2,-.016)).translate(0,0,z),'side');one('alu',box(WIDE+.004,WIDE+.024,y-.018,y+.004,z-w/2+.008,z+w/2-.008,.004),'side')
    one('alu',box(WIDE-.010,WIDE+.034,LINTEL-.030,LINTEL+.004,z-w/2,z+w/2,.006),'side')
  }

  // ---- the two ends ----
  const profile=()=>{const q=[[-WIDE,0],[WIDE,0],[WIDE,WALL]];for(let i=1;i<=8;i++){const a=i/8*PI/2;q.push([SLOPE+(WIDE-SLOPE)*Math.cos(a),WALL+(HIGH-.02-WALL)*Math.sin(a)])}return outline([...q,[SLOPE,HIGH+.01],[-SLOPE,HIGH+.01],...q.slice(2).reverse().map(([x,y])=>[-x,y])])}
  if(whole){
    const e=EXIT.w/2,s=profile();s.holes.push(new T.Path([[-e,.001],[-e,EXIT.h],[e,EXIT.h],[e,.001]].map(q=>new T.Vector2(...q))))
    for(const k of [-1,1])s.holes.push(rounded(k*PORT.x,PORT.y-PORT.h/2,PORT.w,PORT.h,PORT.h/2-.001,T.Path))
    put('mint',slab(s,-.07,.07).translate(0,0,FRONT),'end')
    for(const k of [-1,1]){
      put('rubber',slab(ring(k*PORT.x,PORT.y-PORT.h/2-.012,PORT.w+.024,PORT.h+.024,PORT.h/2+.011,.026),-.004,.014,.003,10).translate(0,0,FRONT),'end');put('pane',new T.ShapeGeometry(rounded(k*PORT.x,PORT.y-PORT.h/2,PORT.w,PORT.h,PORT.h/2-.001),10).translate(0,0,FRONT-.03))
      put('alu',box(k>0?e-.004:-e-.040,k>0?e+.040:-e+.004,0,EXIT.h+.04,FRONT-.07,FRONT+.012,.004),'end')
      put('chrome',pipe([[k*.88,1.10,FRONT],[k*.88,1.10,FRONT+.045],[k*.93,1.10,FRONT+.052],[k*1.23,1.10,FRONT+.052],[k*1.28,1.10,FRONT+.045],[k*1.28,1.10,FRONT]],.0095,30,8),'end')
    }
    put('alu',box(-e-.04,e+.04,EXIT.h,EXIT.h+.045,FRONT-.07,FRONT+.012,.004),'end')
    // its door is apart, for it slides
  }
  {
    // the bulkhead: a door that is shut, two windows with their curtains drawn
    const b=profile(),turn=g=>g.rotateY(PI).translate(0,0,BACK)
    put('mint',turn(slab(b,-.05,.05)),'end')
    put('rubber',turn(slab(ring(0,.03,.62,1.76,.03,.010),0,.003)),'end');put('chrome',turn(box(.20,.24,.90,1.02,0,.035,.008)),'end')
    for(const [x,w,y,h] of [[0,.36,1.14,.52],[-.86,.52,1.02,.66],[.86,.52,1.02,.66]]){put('rubber',turn(slab(ring(x,y-.016,w+.032,h+.032,.06,.028),0,.010,.003)),'end');const g=new T.PlaneGeometry(w,h,120,1),P=g.attributes.position;for(let i=0;i<P.count;i++){const a=P.getX(i)*95;P.setZ(i,.0062*Math.sin(a+.9*Math.sin(a*.31+x*5))+.0014*Math.sin(a*2.3))}g.computeVertexNormals();put('curtain',turn(g.translate(x,y+h/2,.0085)),'end')}
  }
  // rails the bills hang from
  for(const s of BILLS.filter(within)){put('alu',box(-BILL.w/2-.02,BILL.w/2+.02,BILL.y+BILL.h-.012,BILL.y+BILL.h+.010,at(s)-.006,at(s)+.006,.003),null);for(const x of [-.42,.42])put('chrome',rod(.0035,[x,BILL.y+BILL.h,at(s)],[x,HIGH,at(s)],6),null)}
  return {straps}
}
// The door to the next carriage: z=0 is the plane of the wall
export function exitDoor(){
  const e=EXIT.w/2,s=rect(-e-.01,e+.02,.004,EXIT.h+.02),{w,y0,y1}=GLASS;s.holes.push(rounded(0,y0,w,y1-y0,.05,T.Path))
  return {leaf:[slab(s,-.055,.030)],rubber:[slab(ring(0,y0-.018,w+.036,y1-y0+.036,.065,.028),-.026,.010,.003)],pane:[new T.ShapeGeometry(rounded(0,y0,w,y1-y0,.05),6).translate(0,0,-.04)],
    chrome:[pipe([[.265,.98,-.026],[.265,.985,.006],[.265,1.02,.012],[.265,1.18,.012],[.265,1.215,.006],[.265,1.22,-.026]],.0085,24,8),slab(rounded(.208,.985,.046,.128,.011),-.026,.0042,.0014),pipe([[.208,1.072,-.021],[.208,1.072,-.004]],.0068,2,16),slab(rounded(.208,1.0520,.0125,.040,.0058),-.0060,.0060,.0016),new T.TorusGeometry(.0074,.0016,8,22).translate(.208,1.014,-.0205),...[1.000,1.098].map(y=>new T.SphereGeometry(.0034,12,6).scale(1,1,.5).translate(.208,y,-.0214))],alu:[box(-e+.04,e-.04,.05,.20,-.026,-.022,.002)]}
}
// One strap, hanging from its rail at the origin
export function strap(){
  return {band:[box(-.0015,.0015,-.155,.016,-.0125,.0125),box(-.0125,.0125,-.012,.018,-.015,.015,.006)],ring:[new T.TorusGeometry(.052,.0085,9,28).rotateY(PI/2).translate(0,-.205,0),box(-.007,.007,-.166,-.146,-.017,.017,.004)]}
}
export const merged=l=>mergeGeometries(l.map(g=>bare(g)))
