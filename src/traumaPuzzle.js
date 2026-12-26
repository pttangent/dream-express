import * as T from 'three'
import {random} from './plan.js'
import {TABLE,LEFT} from './traumaPlan.js'

// A jigsaw on her table, twelve by sixteen, with five pieces gone. One lies beside it, the others on desks one has
// come past (traumaPlan.js). Picking one up puts it back, and when it is whole the door can be opened.
const COLS=12,ROWS=16,W=.445,H=.576,CROP=[.16,.13,.84,.79]
// which holes: pieces that are told from the floor at a glance
export {LEFT}
export const GAPS=[[9,12],[3,10],[1,1],[6,5],[10,9]]

export async function jigsaw(scene,picture){
  const r=random(17),tab=new Map()
  const edge=(kind,c,w)=>{const key=kind+c+','+w;if(!tab.has(key))tab.set(key,{s:r()<.5?-1:1,o:.42+r()*.16,k:.17+r()*.05});return tab.get(key)}
  // outline of one piece in units of a cell, y down
  function outline(path,c,w,X=x=>x,Y=y=>y){
    const side=(ax,ay,bx,by,e,flip)=>{
      if(!e){path.lineTo(X(bx),Y(by));return}
      const dx=bx-ax,dy=by-ay,nx=-dy*e.s*flip,ny=dx*e.s*flip,o=flip>0?e.o:1-e.o,k=e.k
      const at=(t,h)=>[X(ax+dx*t+nx*h),Y(ay+dy*t+ny*h)]
      path.lineTo(...at(o-.09,.015));path.bezierCurveTo(...at(o-.05,.02),...at(o-.05,k*.45),...at(o-.115,k*.68));path.bezierCurveTo(...at(o-.17,k*1.25),...at(o+.17,k*1.25),...at(o+.115,k*.68));path.bezierCurveTo(...at(o+.05,k*.45),...at(o+.05,.02),...at(o+.09,.015));path.lineTo(X(bx),Y(by))
    }
    path.moveTo(X(c),Y(w))
    side(c,w,c+1,w,w>0?edge('h',c,w):null,1);side(c+1,w,c+1,w+1,c<COLS-1?edge('v',c+1,w):null,1)
    side(c+1,w+1,c,w+1,w<ROWS-1?edge('h',c,w+1):null,-1);side(c,w+1,c,w,c>0?edge('v',c,w):null,-1)
  }
  const cell=82,canvas=document.createElement('canvas');canvas.width=COLS*cell;canvas.height=ROWS*cell
  const ctx=canvas.getContext('2d'),img=picture.image,[u0,v0,u1,v1]=CROP
  const holes=GAPS,found=new Set()
  function paint(){
    const {width:w,height:h}=canvas;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,w,h)
    ctx.drawImage(img,u0*img.width,v0*img.height,(u1-u0)*img.width,(v1-v0)*img.height,0,0,w,h)
    for(const [o,c] of [[1.6,'rgba(255,248,232,.40)'],[0,'rgba(46,30,22,.70)']]){
      ctx.strokeStyle=c;ctx.lineWidth=1.8
      for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){ctx.beginPath();outline(ctx,i,j,x=>x*cell+o,y=>y*cell+o);ctx.stroke()}
    }
    ctx.globalCompositeOperation='destination-out'
    holes.forEach(([c,w],k)=>{if(found.has(k))return;ctx.beginPath();outline(ctx,c,w,x=>x*cell,y=>y*cell);ctx.fill()})
    ctx.globalCompositeOperation='source-over'
  }
  paint()
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const y=TABLE.h+.0165,cx=TABLE.x+.012,cz=TABLE.z+.215,turn=-.035
  const board=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.42}))
  board.rotation.set(-Math.PI/2,0,Math.PI/2+turn,'XYZ');board.position.set(cx,y,cz);board.receiveShadow=true;board.name='jigsaw';scene.add(board)
  picture.wrapS=picture.wrapT=T.ClampToEdgeWrapping
  const face=new T.MeshStandardMaterial({map:picture,roughness:.42}),back=new T.MeshStandardMaterial({color:0xd8cbbd,roughness:.9})
  const size=W/COLS
  function piece(k){
    const [c,w]=holes[k],s=new T.Shape();outline(s,c,w,x=>x-c-.5,v=>-(v-w-.5))
    const g=new T.ExtrudeGeometry(s,{depth:.055,bevelEnabled:false,curveSegments:9}),uv=g.attributes.uv,q=g.attributes.position
    for(let i=0;i<uv.count;i++)uv.setXY(i,u0+(u1-u0)*(q.getX(i)+.5+c)/COLS,1-(v0+(v1-v0)*(.5-q.getY(i)+w)/ROWS))
    // the first half of the caps is the underside: plain card
    const caps=g.groups[0].count;g.clearGroups();g.addGroup(0,caps/2,1);g.addGroup(caps/2,caps/2,0);g.addGroup(caps,g.attributes.position.count-caps,1)
    const m=new T.Mesh(g,[face,back]);m.scale.setScalar(size);m.receiveShadow=true;m.name='jigsaw piece';return m
  }
  const loose=LEFT.map((s,k)=>{
    const m=piece(k);m.position.set(s[0],s[1]+.0004,s[2]);m.rotation.set(-Math.PI/2,0,s[3]+.4);m.userData={k,home:m.position.clone(),q:m.quaternion.clone()};scene.add(m);return m
  })
  const target=k=>{const [c,w]=holes[k],a=((c+.5)/COLS-.5)*W,b=(.5-(w+.5)/ROWS)*H,v=new T.Vector3(a,b,0).applyEuler(board.rotation);return v.add(board.position)}
  let moving=[],now=0,hovered=null
  const sphere=new T.Sphere()
  return {
    hit(ray,hover){
      let best=null,dist=2.5
      for(const m of loose){
        if(!m.visible||m.userData.from!==undefined)continue
        sphere.set(m.position,.062);const p=ray.ray.intersectSphere(sphere,new T.Vector3());if(!p)continue
        const d=p.distanceTo(ray.ray.origin);if(d<dist){dist=d;best=m}
      }
      if(hover||!best)return best?{tone:'piece'}:null
      best.userData.from=now;best.userData.to=target(best.userData.k);moving.push(best)
      return {tone:'piece'}
    },
    tick(t){
      now=t
      if(!moving.length)return
      moving=moving.filter(m=>{
        const {from,to,home,q,k}=m.userData,u=Math.min(1,(t-from)/1.5),e=u*u*(3-2*u)
        m.position.lerpVectors(home,to,e);m.position.y+=Math.sin(u*Math.PI)*.34
        m.quaternion.slerpQuaternions(q,board.quaternion,e)
        if(u<1)return true
        m.visible=false;found.add(k);paint();map.needsUpdate=true;return false
      })
    },
    get found(){return found.size},get whole(){return found.size===holes.length},loose,board,
    skip(){holes.forEach((_,k)=>{found.add(k);loose[k].visible=false});moving=[];paint();map.needsUpdate=true},
    dispose(){map.dispose()}
  }
}
