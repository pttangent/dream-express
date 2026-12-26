// Geometry is specified once, in metres. Node and WebGL both call this builder.
// Coordinates are Y-up, the exit is in the -Z direction. Upper case means +axis.
export const unit = a => { const n = Math.hypot(...a); return a.map(x=>x/n) }
export const linear = hex => [16,8,0].map(n=>{
  const x=((hex>>n)&255)/255
  return x<=.04045 ? x/12.92 : Math.pow((x+.055)/1.055,2.4)
})
export function random(seed=123){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
function dist(p,q){return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])}
export function surfaceNormal([p,u,,v]){
  const a=u.map((x,i)=>x-p[i]),b=v.map((x,i)=>x-p[i])
  return unit([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]])
}
export class Plan{
  constructor(id,settings={}){
    Object.assign(this,{
      id,materials:{},faces:[],obstacles:[],extras:[],width:4.64,height:3.4,front:-15,back:4,
      threshold:0,doorWidth:1.44,doorHeight:2.5,eyeHeight:1.55,nearFloor:0,
      camera:{eye:[0,1.55,3.25],target:[0,1.23,-8],fov:59},
      sun:[1,.69,-.71],sunRGB:[5.1,4.2,3.15],sky:[.92,1.18,1.56],
      fog:.016,air:[.48,.59,.72],dust:.012,scatter:.014,exposure:1,baseline:.034,
      tint:[1,1,1],cloudColor:[1.8,1.8,1.85],altitude:0,ppm:14,travel:1,
      env:1,grain:.015
    },settings)
    this.sun=unit(this.sun)
  }
  material(name,hex,kind='lime',rough=.69,metal=0,emission=[0,0,0],extra={}){
    this.materials[name]={albedo:linear(hex),kind,rough,metal,emission,...extra}
    return name
  }
  quad(mat,p,options={}){
    if(!this.materials[mat])throw new Error('Unspecified surface '+mat)
    const {detail=false,trace=true,door=0,scale=1}=options
    const [a,b,c,d]=p
    const w=Math.max(dist(a,b),dist(c,d)),h=Math.max(dist(a,d),dist(b,c))
    if(w<.0001||h<.0001)return
    const f={mat,p,trace,door}
    if(options.proxy)f.proxy=true
    if(!detail && !door && Math.min(w,h)>.045 && w*h>.045){
      f.chart=[0,0,Math.max(2,Math.ceil(w*this.ppm*scale)),Math.max(2,Math.ceil(h*this.ppm*scale))]
    }
    this.faces.push(f)
    return f
  }
  // 'show' may omit faces buried in another solid. The triangles for the whole
  // exterior remain in the bake when a closed block is used.
  box(mat,center,size,options={}){
    const {show='XxYyZz',solid=false,charts=show}=options
    const [x,y,z]=center,[w,h,d]=size
    if(solid)this.obstacles.push([x-w/2,z-d/2,x+w/2,z+d/2])
    for(let k=0;k<6;k++){
      const face='XxYyZz'[k]
      if(!show.includes(face))continue
      const axis=k>>1, s=k%2===0?1:-1, u=(axis+1)%3,v=(axis+2)%3
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
        let p=[...center]
        p[axis]+=s*size[axis]/2;p[u]+=a*s*size[u]/2;p[v]+=b*size[v]/2
        return p
      })
      this.quad(mat,corners,{...options,detail:options.detail||!charts.includes(face)})
    }
  }
  // Axis-aligned corner coordinates, useful for window voids.
  block(mat,x0,x1,y0,y1,z0,z1,opt){
    this.box(mat,[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],[x1-x0,y1-y0,z1-z0],opt)
  }
  trim(mat,center,size,options={}){this.box(mat,center,size,{detail:true,...options})}
  side(mat,s,z,len,lo,hi,depth=.22,opt={}){
    this.box(mat,[s*(this.width*.5+depth*.5),(lo+hi)*.5,z],[depth,hi-lo,len],{charts:(s>0?'x':'X')+'zZYy',...opt})
  }
  // Closed end with an opening through the wall and independently movable doors.
  end(mat,door,trim,{depth=.25,frame=.075,inset=.02,light,panes=false}={}){
    const a=this.width/2,h=this.height,z=this.front,w=this.doorWidth/2,b=this.threshold,t=b+this.doorHeight
    this.exit={door,trim,frame,light}   // gate.js hangs the same door behind the visitor
    for(let s of [-1,1]){
      this.box(mat,[s*(a+w)/2,(h+this.nearFloor)/2,z-depth/2],[a-w+.005,h-this.nearFloor,depth],{charts:'ZxX'})
      this.trim(trim,[s*(w+.5*frame),.5*(t+b),z+.016],[frame,t-b,.11])
      const x=s*(w*.5+.004), dz=z-inset
      const opt={door:s}
      this.trim(door,[x,(t+b)/2,dz],[w-.008,t-b,.075],opt)
      this.trim(trim,[s*.014,(b+t)/2,dz+.04],[.018,t-b,.012],opt)
      if(panes){
        const pw=w*.56,ph=(t-b)*.37,y=b+(t-b)*.635
        this.trim(trim,[x,y,dz+.044],[pw+.065,ph+.065,.036],opt)
        this.trim(panes,[x,y,dz+.064],[pw,ph,.022],opt)
      }
      if(light)this.trim(light,[s*.006,(b+t)/2,dz-.025],[.011,t-b,.035],opt)
    }
    this.block(mat,-a,a,t,h,z-depth,z,{charts:'Zy'})
    this.trim(trim,[0,t+frame*.5,z+.015],[w*2+2*frame,frame,.112])
    this.trim(trim,[0,b+.012,z+.04],[w*2,.024,.22])
    if(b>this.nearFloor+.01)this.block(mat,-w,w,this.nearFloor,b,z-depth,z)
    if(light)this.trim(light,[0,t-.012,z+.045],[2*w,.022,.025])
  }
  floor(mat,y=this.nearFloor){
    this.block(mat,-this.width/2,this.width/2,y-.14,y,this.front,this.back,{show:'Y'})
  }
  ceiling(mat){this.block(mat,-this.width/2,this.width/2,this.height,this.height+.15,this.front,this.back,{show:'y'})}
  rear(mat){this.block(mat,-this.width/2,this.width/2,this.nearFloor,this.height,this.back,this.back+.16,{show:'z'})}
  finish(){
    const rects=this.faces.filter(f=>f.chart).map(f=>f.chart)
    // Stable packing. One two-texel apron per side, no atlas mip filtering.
    rects.sort((a,b)=>b[3]-a[3]||b[2]-a[2])
    let x=0,y=0,row=0
    this.atlasWidth=1024
    for(const r of rects){
      const w=r[2]+4,h=r[3]+4
      if(w>this.atlasWidth)throw new Error('Oversized chart')
      if(x+w>this.atlasWidth){x=0;y+=row;row=0}
      r[0]=x+2;r[1]=y+2
      row=Math.max(row,h);x+=w
    }
    this.atlasHeight=Math.max(4,Math.ceil((y+row)/4)*4)
    this.probeMin=[-this.width/2,this.nearFloor,this.front]
    this.probeSize=[this.width,this.height-this.nearFloor,this.back-this.front]
    this.grid=this.probeSize.map(v=>Math.ceil(v*2.5))
    return this
  }
}
