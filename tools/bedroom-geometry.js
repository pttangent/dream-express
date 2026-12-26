// Runs against the actual, post-assembly Three scene (including imported
// Blender parts) in the local inspection page. Does not ship with the room.
// Triangle/triangle crossings complement the enclosed-volume OBB tests.
// A deeply crossing edge is reported even when hidden from every camera.
const axes=[0,1,2],epsilon=.00031
const range=()=>[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
function intersect(a,b){
  return a[0]<=b[3]&&a[3]>=b[0]&&a[1]<=b[4]&&a[4]>=b[1]&&a[2]<=b[5]&&a[5]>=b[2]
}
function insert(box,x,y,z){
  box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.min(box[2],z)
  box[3]=Math.max(box[3],x);box[4]=Math.max(box[4],y);box[5]=Math.max(box[5],z)
}
function accel(P,order,start,end){
  const box=range(),c=range()
  for(let j=start;j<end;j++){
    const i=order[j]
    for(let k=i;k<i+9;k+=3)insert(box,P[k],P[k+1],P[k+2])
    insert(c,P[i]+P[i+3]+P[i+6],P[i+1]+P[i+4]+P[i+7],P[i+2]+P[i+5]+P[i+8])
  }
  const entry={box}
  if(end-start<=7){
    entry.ix=order.slice(start,end)
    return entry
  }
  const dim=axes.reduce((a,b)=>c[a+3]-c[a]>c[b+3]-c[b]?a:b)
  const cut=(c[3+dim]+c[dim])*.5
  let k=start
  for(let j=start;j<end;j++){
    const i=order[j]+dim
    if(P[i]+P[i+3]+P[i+6]<cut){
      const tmp=order[k];order[k++]=order[j];order[j]=tmp
    }
  }
  const mid=(k-start<2||end-k<2)?((start+end)>>1):k
  entry.lo=accel(P,order,start,mid);entry.hi=accel(P,order,mid,end)
  return entry
}
function collect(node){
  const pos=node.geometry.attributes.position,idx=node.geometry.index?.array
  const p=node.matrixWorld.elements,count=idx?idx.length:pos.count,points=new Float32Array(count*3)
  for(let i=0;i<count;i++){
    const k=idx?idx[i]:i,x=pos.getX(k),y=pos.getY(k),z=pos.getZ(k)
    points[3*i]=p[0]*x+p[4]*y+p[8]*z+p[12]
    points[3*i+1]=p[1]*x+p[5]*y+p[9]*z+p[13]
    points[3*i+2]=p[2]*x+p[6]*y+p[10]*z+p[14]
  }
  const n=count/3,index=new Uint32Array(n)
  for(let j=0;j<n;j++)index[j]=j*9
  return {points,tree:accel(points,index,0,n)}
}
function pierce(A,a,B,b,hit){
  const ax=A[a],ay=A[a+1],az=A[a+2],bx=A[a+3]-ax,by=A[a+4]-ay,bz=A[a+5]-az
  const cx=A[a+6]-ax,cy=A[a+7]-ay,cz=A[a+8]-az
  const nx=by*cz-bz*cy,ny=bz*cx-bx*cz,nz=bx*cy-by*cx
  const norm=nx*nx+ny*ny+nz*nz
  if(norm<1.e-19)return
  const u=nx*(B[b]-ax)+ny*(B[b+1]-ay)+nz*(B[b+2]-az)
  const v=nx*(B[b+3]-ax)+ny*(B[b+4]-ay)+nz*(B[b+5]-az)
  const w=nx*(B[b+6]-ax)+ny*(B[b+7]-ay)+nz*(B[b+8]-az)
  if((u>=0&&v>=0&&w>=0)||(u<=0&&v<=0&&w<=0))return
  for(let i=0;i<3;i++){
    const p=i===0?u:i===1?v:w,q=i===0?v:i===1?w:u
    if(p*q>=0||Math.min(p*p,q*q)<epsilon*epsilon*norm)continue
    const d=b+i*3,e=i===2?b:d+3,t=p/(p-q)
    const x=B[d]+(B[e]-B[d])*t-ax,y=B[d+1]+(B[e+1]-B[d+1])*t-ay,z=B[d+2]+(B[e+2]-B[d+2])*t-az
    const r=nx*(y*cz-z*cy)+ny*(z*cx-x*cz)+nz*(x*cy-y*cx)
    if(r<0||r>norm)continue
    const s=nx*(by*z-bz*y)+ny*(bz*x-bx*z)+nz*(bx*y-by*x)
    if(s<0||r+s>norm)continue
    hit.count++
    insert(hit.box,x+ax,y+ay,z+az)
    const depth=Math.min(Math.abs(p),Math.abs(q))/Math.sqrt(norm)
    if(depth>hit.longest){
      hit.longest=depth
      hit.p=[x+ax,y+ay,z+az]
    }
  }
}
function walk(A,a,B,b,hit){
  if(!intersect(a.box,b.box))return
  if(a.ix&&b.ix){
    for(const i of a.ix)for(const j of b.ix){
      pierce(A,i,B,j,hit);pierce(B,j,A,i,hit)
    }
  }else if(a.ix){
    walk(A,a,B,b.lo,hit);walk(A,a,B,b.hi,hit)
  }else if(b.ix){
    walk(A,a.lo,B,b,hit);walk(A,a.hi,B,b,hit)
  }else{
    walk(A,a.lo,B,b.lo,hit);walk(A,a.hi,B,b.lo,hit)
    walk(A,a.lo,B,b.hi,hit);walk(A,a.hi,B,b.hi,hit)
  }
}
export function detect(scene){
  const meshes=[]
  scene.updateMatrixWorld(true)
  scene.traverseVisible(node=>{
    if(!node.isMesh||node.name==='Cloud sea'||node.name==='Bear · nap'||node.userData.analytical) return
    let group=node.parent,owner=node.name||node.material.name||'fixture'
    if(group!==scene&&group.name)owner=group.name
    else owner=owner.replace(/ (wood|paint|steel|chrome|fabric|lit|polish|vinyl|nickel|brass|tin|glass|metal|rubber|canvas|ABS)$/,'')
    meshes.push({...collect(node),owner,item:node.name||owner})
  })
  let checks=0,triangles=0
  const results=[]
  for(const [i,a] of meshes.entries()){
    triangles+=a.points.length/9
    for(let j=0;j<i;j++){
      const b=meshes[j]
      if(a.owner===b.owner||!intersect(a.tree.box,b.tree.box))continue
      const hit={count:0,longest:0,box:range(),a:a.item,b:b.item}
      checks++
      walk(a.points,a.tree,b.points,b.tree,hit)
      if(hit.count)results.push(hit)
    }
  }
  results.sort((a,b)=>b.longest-a.longest)
  return {triangles,checks,results}
}
