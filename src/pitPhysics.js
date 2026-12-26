import {Triangle,Vector3} from 'three'
import {pad,landing} from './padLayout.js'
import {Gait} from './gait.js'
import {collisionHull} from './chute.js'

// Metres, seconds, Y-up. The generator and browser run this exact same contact
// solver. Only neighbourhoods touched by a body or by a moving ball are awake.
// Cell width > maximum diameter + contact skin. A bounded direct-address grid
// is cheaper than a general-purpose spatial hash for a carriage of fixed size.
export const STEP=1/120, BALL_COUNT=8470
const CELL=.194,INV=1/CELL, NX=30, NY=25, NZ=104, S=NX*NY
const X=2.25,Z0=-14.91,Z1=3.94
const skin=.006,slop=.00055
const offsets=new Int32Array(27)
for(let x=-1,n=0;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)offsets[n++]=x+y*NX+z*S
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
// The shoe racks hang on the left wall, clear of the settled bed: only a ball in the air meets one.
export const RACK={depth:.27,y0:.575,y1:.745,spans:[[.23,1.57],[-14.42,-13.08]]}
// Somebody small: this wide, and this much of them down among the balls.
const GIRTH=.165,CROWN=1.02
const key=(x,y,z)=>2+((x+2.32)*INV|0)+NX*(2+(Math.max(y,0)*INV|0))+S*(2+((z+15)*INV|0))
export function base(){return pad.height}
const fixed=[
  [1.13,-.79,2.32,.682],
  [-1.55,-12.13,-.73,-11.31],[.83,-13.58,1.93,-12.76],
  [-1.81,-9.28,-.79,-8.58],[-1.04,-9.88,-.76,-9.58],
  [-1.82,-6.74,-1.70,-6.62],[-.78,-10.82,-.66,-10.70]
]
// Bin the low-resolution chute in the same grid. Only cells touching its
// surface carry triangle lists, even when a sphere is far inside the tube.
let chute
const point=new Vector3(),nearest=new Vector3()
function spatialHull(){
  const table=[]
  function insert(a,b,c){
    const lo=[],hi=[]
    for(let k=0;k<3;k++){
      const offset=k===0?2.32:k===1?0:15
      lo[k]=2+Math.floor((Math.min(a[k],b[k],c[k])+offset-.086)*INV)
      hi[k]=2+Math.floor((Math.max(a[k],b[k],c[k])+offset+.086)*INV)
    }
    const face=new Triangle(new Vector3(...a),new Vector3(...b),new Vector3(...c))
    for(let x=lo[0];x<=hi[0];x++)for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)
      (table[x+y*NX+z*S]??=[]).push(face)
  }
  collisionHull(([a,b,c,d])=>{insert(a,b,c);insert(a,c,d)})
  return table
}
export class Pit {
  constructor(seed,settling=false){
    const n=this.count=seed.length/4
    this.settling=settling
    this.body=null;this.actor=new Gait();this.guest=null
    chute??=spatialHull()
    const f=()=>new Float32Array(n)
    this.x=f();this.y=f();this.z=f();this.r=f()
    this.u=f();this.v=f();this.w=f()
    this.px=f();this.py=f();this.pz=f()
    this.ox=f();this.oy=f();this.oz=f()
    this.contactY=f();this.ground=f()
    this.head=new Int32Array(NX*NY*NZ).fill(-1)
    this.next=new Int32Array(n).fill(-1)
    this.prev=new Int32Array(n).fill(-1)
    this.cell=new Int32Array(n).fill(-1)
    this.live=new Int32Array(n);this.slot=new Int32Array(n).fill(-1)
    this.rest=new Uint8Array(n)
    this.anchorX=f();this.anchorY=f();this.anchorZ=f()
    this.dirty=new Uint8Array(n);this.changed=new Int32Array(n);this.changes=0
    this.affected=new Int32Array(n);this.affectedCount=0;this.shading=new Uint8Array(n)
    this.contactsA=new Uint16Array(n*22);this.contactsB=new Uint16Array(n*22)
    this.liveCount=0;this.ticks=0
    this.maxRadius=0
    this.maxAwake=0;this.relaxations=0;this.pairs=0;this.tests=0
    for(let i=0;i<n;i++){
      this.x[i]=seed[i*4];this.y[i]=seed[i*4+1];this.z[i]=seed[i*4+2];this.r[i]=seed[i*4+3]
      this.maxRadius=Math.max(this.maxRadius,this.r[i])
      this.updateCell(i)
      if(settling)this.wake(i)
    }
  }
  updateCell(i){
    const k=key(this.x[i],this.y[i],this.z[i]),old=this.cell[i]
    if(k===old)return
    if(old!==-1){
      if(this.prev[i]<0)this.head[old]=this.next[i]
      else this.next[this.prev[i]]=this.next[i]
      if(this.next[i]>=0)this.prev[this.next[i]]=this.prev[i]
    }
    const first=this.head[k]
    if(first>=0)this.prev[first]=i
    this.cell[i]=k;this.prev[i]=-1;this.next[i]=first;this.head[k]=i
  }
  wake(i){
    this.rest[i]=0
    if(this.slot[i]>=0)return
    this.slot[i]=this.liveCount;this.live[this.liveCount++]=i
    this.px[i]=this.x[i];this.py[i]=this.y[i];this.pz[i]=this.z[i]
    this.ox[i]=this.oy[i]=this.oz[i]=0
  }
  sleep(i){
    const k=this.slot[i],last=this.live[--this.liveCount]
    this.live[k]=last;this.slot[last]=k;this.slot[i]=-1
    this.u[i]=0;this.v[i]=0;this.w[i]=0
  }
  touch(i){
    if(!this.dirty[i]){this.changed[this.changes++]=i;this.dirty[i]=1}
  }
  clearChanges(){
    for(let k=0;k<this.changes;k++)this.dirty[this.changed[k]]=0
    for(let k=0;k<this.affectedCount;k++)this.shading[this.affected[k]]=0
    this.affectedCount=0
    this.changes=0
  }
  markAdjacent(i){
    const h=this.cell[i]
    for(let o=0;o<27;o++)for(let j=this.head[h+offsets[o]];j>=0;j=this.next[j]){
      if(!this.shading[j]){
        this.shading[j]=1;this.affected[this.affectedCount++]=j
      }
    }
  }
  neighbours(i,ids,distances){
    const h=this.cell[i],max=ids.length-1
    ids.fill(-1);distances.fill(.193**2)
    for(let o=0;o<27;o++)for(let j=this.head[h+offsets[o]];j>=0;j=this.next[j]){
      if(j===i)continue
      const dx=this.x[i]-this.x[j],dy=this.y[i]-this.y[j],dz=this.z[i]-this.z[j]
      const d=dx*dx+dy*dy+dz*dz
      if(d>=distances[max])continue
      let k=max
      while(k>0&&distances[k-1]>d){
        ids[k]=ids[k-1];distances[k]=distances[k-1];k--
      }
      ids[k]=j;distances[k]=d
    }
  }
  launch(i,[x,y,z],[u,v,w]){
    this.markAdjacent(i)
    this.x[i]=x;this.y[i]=y;this.z[i]=z
    this.u[i]=u;this.v[i]=v;this.w[i]=w
    this.wake(i);this.touch(i);this.updateCell(i)
  }
  // The nearest surface wins. Called on a click or tap, never every frame.
  pick(origin,dir,limit=5.5){
    let winner=-1,dist=limit
    for(let i=0;i<this.count;i++){
      const x=this.x[i]-origin.x,y=this.y[i]-origin.y,z=this.z[i]-origin.z
      const t=x*dir.x+y*dir.y+z*dir.z
      if(t<.02||t>dist+.092)continue
      const h=t*t+this.r[i]*this.r[i]-(x*x+y*y+z*z)
      if(h<0)continue
      const near=t-Math.sqrt(h)
      if(near>0&&near<dist){winner=i;dist=near}
    }
    return {id:winner,distance:dist}
  }
  throwBall(i,dx,dz){
    if(i<0)return false
    const r=1/Math.max(.15,Math.hypot(dx,dz))
    this.wake(i)
    this.u[i]=dx*r*2.7;this.v[i]=4.04;this.w[i]=dz*r*2.7
    return true
  }
  // Project the sphere against either shoe, shin or thigh. k.inv is
  // prepared once per capsule, velocities are interpolated at the hit.
  legs(i,x,y,z,kick){
    const shapes=this.actor.shapes,r=this.r[i]
    let touched=false
    for(let k=y>1.15?6:0;k<(y<.67?6:shapes.length);k++){
      const seg=shapes[k]
      if(y<seg.lo||y>seg.hi)continue
      const dx=x-seg.a.x,dy=y-seg.a.y,dz=z-seg.a.z
      const t=clamp((dx*seg.dx+dy*seg.dy+dz*seg.dz)*seg.inv,0,1)
      const nx=dx-t*seg.dx,ny=dy-t*seg.dy,nz=dz-t*seg.dz
      const d2=nx*nx+ny*ny+nz*nz,reach=r+seg.r
      if(d2>=(reach-(kick?.0007:0))**2||d2<1e-12)continue
      const d=Math.sqrt(d2),push=Math.min(.011,(reach-d)*(kick?.41:.22))/d
      x+=nx*push;y+=ny*push;z+=nz*push
      touched=true
      if(kick){
        this.wake(i)
        const ux=seg.va.x+t*(seg.vb.x-seg.va.x)
        const uy=seg.va.y+t*(seg.vb.y-seg.va.y)
        const uz=seg.va.z+t*(seg.vb.z-seg.va.z)
        const normalSpeed=Math.max(0,(ux*nx+uy*ny+uz*nz)/d)
        this.u[i]=this.u[i]*.29+nx/d*normalSpeed*.51+ux*.104
        this.v[i]=Math.max(this.v[i],(ny/d*.33+.08)*normalSpeed+.116*uy)
        this.w[i]=this.w[i]*.29+nz/d*normalSpeed*.51+uz*.104
        this.touch(i)
      }
    }
    if(touched){this.x[i]=x;this.y[i]=y;this.z[i]=z}
    return touched
  }
  moveBody(x,z,ux,uz){
    const inserted=!this.actor.ready||Math.hypot(this.actor.x-x,this.actor.z-z)>.3
    this.actor.advance(x,z,ux,uz,STEP)
    this.body=this.actor
    if(!inserted&&!this.actor.moving&&!ux&&!uz)return
    const cx=2+((x+2.32)*INV|0),cz=2+((z+15)*INV|0)
    for(let j=-4;j<=4;j++)for(let k=-4;k<=4;k++){
      if(cx+j<1||cx+j>=NX-1||cz+k<1||cz+k>=NZ-1)continue
      for(let y=2;y<=7;y++){
        const h=(cx+j)+y*NX+(cz+k)*S
        for(let i=this.head[h];i!==-1;i=this.next[i]){
          const dx=this.x[i]-x,dz=this.z[i]-z
          if(dx*dx+dz*dz<.68*.68)this.legs(i,this.x[i],this.y[i],this.z[i],true)
        }
      }
    }
  }
  // Someone else is standing in the bed. Nothing of them is ever drawn: there is only the hollow
  // they stand in, and the balls they push ahead of them when they run.
  plough(g){
    const speed=Math.min(4.2,Math.hypot(g.ux,g.uz))
    if(speed<.02&&!g.fresh)return
    g.fresh=false
    const cx=2+((g.x+2.32)*INV|0),cz=2+((g.z+15)*INV|0),reach=GIRTH+this.maxRadius
    for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
      if(cx+j<1||cx+j>=NX-1||cz+k<1||cz+k>=NZ-1)continue
      for(let y=2;y<=6;y++)for(let i=this.head[(cx+j)+y*NX+(cz+k)*S],after;i!==-1;i=after){
        after=this.next[i]
        const dx=this.x[i]-g.x,dz=this.z[i]-g.z,d=Math.sqrt(dx*dx+dz*dz)
        if(d>reach+.15)continue
        const nx=d>1e-4?dx/d:1,nz=d>1e-4?dz/d:0,ahead=speed>.1?(nx*g.ux+nz*g.uz)/speed:0
        if(d<GIRTH+this.r[i]){
          this.wake(i);this.touch(i)
          const push=.55*Math.max(0,ahead)*speed
          this.u[i]=this.u[i]*.4+nx*push+g.ux*.20
          this.w[i]=this.w[i]*.4+nz*push+g.uz*.20
          this.v[i]=Math.max(this.v[i],(.30+.42*Math.max(0,ahead))*speed*(this.y[i]>.24?1:.45))
        }else if(ahead>.35&&speed>.6&&this.y[i]>.27){
          // the heap that travels in front
          this.wake(i);this.touch(i)
          this.v[i]=Math.max(this.v[i],.36*ahead*speed)
        }
      }
    }
  }
  // Balls thrown up around a place: a landing, a jump, two people running into each other
  burst(x,z,radius,strength){
    for(let i=0;i<this.count;i++){
      const dx=this.x[i]-x,dz=this.z[i]-z,d=Math.hypot(dx,dz)
      if(d>radius||this.y[i]<.2||this.y[i]>.75)continue
      const k=1-(d/radius)**2,n=1/Math.max(.05,d)
      this.wake(i);this.touch(i)
      // no two alike, and the same every time
      const own=.62+.38*Math.sin(i*12.9898)
      this.v[i]=Math.max(this.v[i],strength*k*own)
      this.u[i]+=dx*n*strength*.24*own;this.w[i]+=dz*n*strength*.24*own
    }
  }
  // Held up by somebody: it goes where the hand goes
  carry(i,x,y,z){
    if(this.slot[i]>=0)this.sleep(i)
    this.markAdjacent(i)
    this.x[i]=x;this.y[i]=y;this.z[i]=z
    this.touch(i);this.updateCell(i)
  }
  boundary(i,allowLegs=true){
    const r=this.r[i],y=this.y[i]
    let x=clamp(this.x[i],-X+r,X-r),z=clamp(this.z[i],Z0+r,Z1-r)
    if(y<.865&&((x>1&&Math.abs(z)<1.23)||z<-6.48)){
      for(let j=0;j<fixed.length;j++){
        const q=fixed[j]
        if(x+r<q[0]||x-r>q[2]||z+r<q[1]||z-r>q[3])continue
        const dx=x-clamp(x,q[0],q[2]),dz=z-clamp(z,q[1],q[3]),d=dx*dx+dz*dz
        if(d<r*r&&d>0){const s=r/Math.sqrt(d)-1;x+=s*dx;z+=s*dz}
        else if(d===0){
          const a=Math.min(x-q[0],q[2]-x,z-q[1],q[3]-z)
          if(a===x-q[0])x=q[0]-r
          else if(a===q[2]-x)x=q[2]+r
          else if(a===z-q[1])z=q[1]-r
          else z=q[3]+r
        }
      }
    }
    let cy=y
    const lip=landing
    if(z>lip.z0-r&&z<lip.z1+r&&x<lip.x1+r&&cy<lip.top+r){
      const dx=x-Math.min(lip.x1,x),dz=z-clamp(z,lip.z0,lip.z1),dy=Math.max(cy-lip.top,0)
      const d2=dx*dx+dy*dy+dz*dz
      if(d2>1e-12&&d2<r*r){
        const push=r/Math.sqrt(d2)-1
        x+=dx*push;z+=dz*push;cy+=dy*push
      }else if(d2<=1e-12){
        const side=Math.min(lip.x1-x,lip.z1-z,z-lip.z0,lip.top-cy)
        if(side===lip.x1-x)x=lip.x1+r
        else if(side===lip.z1-z)z=lip.z1+r
        else if(side===z-lip.z0)z=lip.z0-r
        else cy=lip.top+r
      }
      if(cy>lip.top&&x<=lip.x1&&z>lip.z0&&z<lip.z1)this.ground[i]=lip.top+r
    }
    if(z>-1.82&&z<1.92&&x>-.5){
      const list=chute[key(x,y,z)]
      if(list){
        point.set(x,y,z)
        for(let j=0;j<list.length;j++){
          list[j].closestPointToPoint(point,nearest)
          const d2=point.distanceToSquared(nearest)
          if(d2>=r*r||d2<1.e-12)continue
          point.sub(nearest).multiplyScalar(r/Math.sqrt(d2)).add(nearest)
        }
        x=point.x;cy=point.y;z=point.z
      }
    }
    const g=this.guest
    if(g&&cy<CROWN){
      const dx=x-g.x,dz=z-g.z,d2=dx*dx+dz*dz,reach=GIRTH+r
      if(d2<reach*reach&&d2>1e-9){const d=Math.sqrt(d2),s=Math.min(.012,reach-d)/d;x+=dx*s;z+=dz*s}
    }
    if(x<RACK.depth-2.32+r&&cy+r>RACK.y0&&cy-r<RACK.y1)
      for(const [a,b] of RACK.spans)if(z>a&&z<b)x=RACK.depth-2.32+r
    const b=this.body
    if(allowLegs&&b&&cy<1.88&&(x-b.x)**2+(z-b.z)**2<.68**2&&this.legs(i,x,cy,z,false)){
      x=this.x[i];z=this.z[i];cy=this.y[i]
    }
    this.x[i]=clamp(x,-X+r,X-r);this.z[i]=clamp(z,Z0+r,Z1-r)
    this.y[i]=clamp(cy,this.ground[i],2.997-r)
  }
  substep(body=null,guest=null){
    this.guest=guest
    if(guest)this.plough(guest)
    if(!body)this.body=null
    else this.moveBody(body.x,body.z,body.ux,body.uz)
    this.ticks++;this.tests=0;this.pairs=0
    const first=this.liveCount
    if(!first)return
    const {x,y,z,r,u,v,w,px,py,pz,ox,oy,oz,live,slot,head,next,cell,contactsA:A,contactsB:B}=this
    for(let k=0;k<first;k++){
      const i=live[k]
      px[i]=x[i];py[i]=y[i];pz[i]=z[i]
      const spin=this.settling?.976:.994
      ox[i]=u[i]*spin;oy[i]=v[i]*spin-9.81*STEP;oz[i]=w[i]*spin
      x[i]+=ox[i]*STEP;y[i]+=oy[i]*STEP;z[i]+=oz[i]*STEP
      this.ground[i]=base(x[i],z[i])+r[i]
      this.boundary(i);this.updateCell(i)
      this.contactY[i]=0
    }
    let pairs=0,tests=0
    for(let k=0;k<first;k++){
      const i=live[k],xi=x[i],yi=y[i],zi=z[i],ri=r[i]
      // Clip the 3x3x3 stencil to the swept contact box. No centre in an
      // excluded cell can be within the sum of the radii plus skin.
      const reach=ri+this.maxRadius+skin+.000001
      const x0=2+Math.floor((xi+2.32-reach)*INV),x1=2+Math.floor((xi+2.32+reach)*INV)
      const y0=(2+Math.floor((yi-reach)*INV))*NX,y1=(2+Math.floor((yi+reach)*INV))*NX
      const z0=(2+Math.floor((zi+15-reach)*INV))*S,z1=(2+Math.floor((zi+15+reach)*INV))*S
      for(let ix=x0;ix<=x1;ix++)for(let iy=y0;iy<=y1;iy+=NX)for(let iz=z0;iz<=z1;iz+=S){
        for(let j=head[ix+iy+iz];j!==-1;j=next[j]){
          const active=slot[j]
          if(j===i||(active>=0&&active<first&&j<i))continue
          tests++
          const dx=xi-x[j],dy=yi-y[j],dz=zi-z[j],rr=ri+r[j]
          const d2=dx*dx+dy*dy+dz*dz
          if(d2>(rr+skin)*(rr+skin))continue
          // A sleeping neighbour still acts as a solid. Wake it on substantial
          // penetration or closing velocity, not on minute resting errors.
          if(active<0){
            const closing=-(dx*ox[i]+dy*oy[i]+dz*oz[i])
            const lostSupport=dy<-.062&&closing<-.034&&d2<(rr+.004)**2
            if(lostSupport||d2<(rr-.007)**2||(d2<(rr-.0004)**2&&closing>.050)){
              this.wake(j);this.ground[j]=base(x[j],z[j])+r[j];this.contactY[j]=0
            }
          }
          A[pairs]=i;B[pairs++]=j
        }
      }
    }
    this.tests=tests;this.pairs=pairs
    this.maxAwake=Math.max(this.maxAwake,this.liveCount)
    // Unilateral position constraints. Alternate the solve direction to
    // avoid biasing stacks toward the first row of the carriage.
    const iterations=this.settling?3:2
    for(let it=0;it<iterations;it++){
      for(let c=0;c<pairs;c++){
        const k=(it+this.ticks)%2?c:pairs-1-c,i=A[k],j=B[k]
        const dx=x[i]-x[j],dy=y[i]-y[j],dz=z[i]-z[j]
        const d2=dx*dx+dy*dy+dz*dz,minimum=r[i]+r[j]-slop
        if(d2>minimum*minimum||d2<1e-13)continue
        const dist=Math.sqrt(d2),both=slot[j]>=0,amount=(minimum/dist-1)*(both?.5:1)
        // Only the first solve pass has a meaningful incoming normal velocity.
        if(!it&&this.contacts&&!this.settling){
          const speed=-(dx*(ox[i]-(both?ox[j]:0))+dy*(oy[i]-(both?oy[j]:0))+dz*(oz[i]-(both?oz[j]:0)))/dist
          if(speed>.29)this.contacts(speed,x[i],y[i],z[i])
        }
        x[i]+=dx*amount;y[i]+=dy*amount;z[i]+=dz*amount
        if(both){x[j]-=dx*amount;y[j]-=dy*amount;z[j]-=dz*amount}
        if(dy>.052)this.contactY[i]=1
        if(dy<-.052&&both)this.contactY[j]=1
      }
      for(let k=0;k<this.liveCount;k++)this.boundary(live[k])
    }
    // A fast shoe can squeeze an active sphere into a sleeping one that
    // lay outside the original narrow phase. Requery only fast or heavily
    // corrected particles, using the existing resident cell lists.
    if(!this.settling){
      for(let round=0;round<2;round++){
        const total=this.liveCount
        for(let k=0;k<total;k++){
          const i=live[round&1?total-k-1:k]
          const a=x[i]-px[i],b=y[i]-py[i],c=z[i]-pz[i]
          if(a*a+b*b+c*c<4e-6)continue
          let pushed=false
          const ri=r[i],xi=x[i],yi=y[i],zi=z[i]
          const reach=ri+this.maxRadius+.003
          const x0=2+Math.floor((xi+2.32-reach)*INV),x1=2+Math.floor((xi+2.32+reach)*INV)
          const y0=(2+Math.floor((yi-reach)*INV))*NX,y1=(2+Math.floor((yi+reach)*INV))*NX
          const z0=(2+Math.floor((zi+15-reach)*INV))*S,z1=(2+Math.floor((zi+15+reach)*INV))*S
          for(let ix=x0;ix<=x1;ix++)for(let iy=y0;iy<=y1;iy+=NX)for(let iz=z0;iz<=z1;iz+=S)
          for(let j=head[ix+iy+iz];j>=0;j=next[j]){
            if(i===j)continue
            this.tests++
            const dx=x[i]-x[j],dy=y[i]-y[j],dz=z[i]-z[j],rr=ri+r[j]
            const d2=dx*dx+dy*dy+dz*dz
            if(d2>(rr-.005)**2||d2<1e-13)continue
            if(slot[j]<0){
              this.wake(j);this.ground[j]=base(x[j],z[j])+r[j];this.contactY[j]=0
            }
            this.relaxations++
            const correction=.5*((rr-.0018)/Math.sqrt(d2)-1)
            x[i]+=dx*correction;y[i]+=dy*correction;z[i]+=dz*correction
            x[j]-=dx*correction;y[j]-=dy*correction;z[j]-=dz*correction
            this.boundary(j,false);pushed=true
          }
          if(pushed)this.boundary(i,false)
        }
      }
    }
    this.maxAwake=Math.max(this.maxAwake,this.liveCount)
    for(let k=this.liveCount-1;k>=0;k--){
      const i=live[k],floor=y[i]<=this.ground[i]+.0005
      const drag=floor?.77:this.contactY[i]?.923:.998
      u[i]=clamp((x[i]-px[i])/STEP*drag,-4.6,4.6)
      // Separate penetration correction from kinetic energy. A trapped
      // lightweight ball may have to move several cm in a single substep.
      // That correction should not fire it at the ceiling. A deliberate
      // throw keeps its own velocity, subject to gravity and air drag.
      const lift=Math.max(oy[i],1.73+.29*(this.body?.speed||0))
      v[i]=clamp((y[i]-py[i])/STEP,-5.6,lift)
      w[i]=clamp((z[i]-pz[i])/STEP*drag,-4.6,4.6)
      if(floor&&oy[i]<-.58)v[i]=Math.max(v[i],-.19*oy[i])
      if(Math.abs(x[i])>X-r[i]-.001&&ox[i]*x[i]>.1)u[i]=-.27*ox[i]
      if((z[i]<Z0+r[i]+.001&&oz[i]<-.2)||(z[i]>Z1-r[i]-.001&&oz[i]>.2))w[i]=-.27*oz[i]
      this.updateCell(i);this.touch(i)
      if(!this.settling){
        // A compressed stack can have a non-zero residual speed as the
        // contacts exchange tiny corrections. Measure net drift over a window.
        if(!this.rest[i]){
          this.anchorX[i]=x[i];this.anchorY[i]=y[i];this.anchorZ[i]=z[i]
        }
        const drift=(this.anchorX[i]-x[i])**2+(this.anchorY[i]-y[i])**2+(this.anchorZ[i]-z[i])**2
        if(drift>.006**2)this.rest[i]=0
        else if(++this.rest[i]>=21)this.sleep(i)
      }
    }
  }
}

export function scatterPit(random){
  const data=new Float32Array(BALL_COUNT*4)
  let k=0
  while(k<BALL_COUNT){
    const x=(random()-.5)*4.24,z=-14.74+18.54*random()
    if(x>-.25&&z>-1.36&&z<1.5)continue
    if(x<landing.x1+.394&&z>landing.z0-.39&&z<landing.z1+.39)continue
    if(fixed.some(q=>x>=q[0]-.02&&x<=q[2]+.02&&z>=q[1]-.02&&z<=q[3]+.02))continue
    data.set([x,.32+random()*1.157,z,.0748+.0089*random()],k*4)
    k++
  }
  return data
}
