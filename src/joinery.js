import {range,ovolo,cyma} from './mason.js'
// A pair of panelled doors, made the way doors are: stiles and rails, a moulding mitred round
// each opening, the panel sunk behind it with its middle raised again. They are baked like the
// stone, and hung afterwards so that they can still slide.
export function doorPair(p,{z,width,height,rails,hex,bronze,stile=.10,wall,ends=[[p.front,1],[p.back,-1]]}){
  const m=p.mason
  p.hang={leafL:0,leafR:1,gripL:0,gripR:1}
  for(const k of ['leafL','leafR'])p.material(k,hex,'plain',.40)
  for(const k of ['gripL','gripR'])p.material(k,bronze,'plain',.30,.8)
  // the opening in the wall, at both ends: four sides and a dark back
  for(const [e,n] of ends){
    const w=width/2,d=.12,b=e-n*d,go=(o,a,c)=>m.flat(wall,o,a,c,{step:.12})
    go([-n*w,0,b],[2*n*w,0,0],[0,height,0])
    for(const s of [-1,1])m.patch(wall,range(1),range(12),(t,y)=>[s*w,y*height,e-n*d*t],{normal:()=>[-s,0,0]})
    m.patch(wall,range(1),range(8),(t,x)=>[(x*2-1)*w,height,e-n*d*t],{normal:()=>[0,-1,0]})
    m.patch(wall,range(1),range(8),(t,x)=>[(x*2-1)*w,0,e-n*d*t],{normal:()=>[0,1,0]})
  }
  const dw=width/2,f=z-.035,N=[0,0,1]
  for(const s of [-1,1]){
    const mat=s<0?'leafL':'leafR',x0=s<0?-dw+.002:.002,W=dw-.004,H=height-.006
    const at=(a,b,y0,y1,d,step=.12)=>m.flat(mat,[a,y0,f+d],[b-a,0,0],[0,y1-y0,0],{step,uv:[a,y0]})
    at(x0,x0+stile,.004,H,0,.09);at(x0+W-stile,x0+W,.004,H,0,.09)
    for(const [y,h] of rails)at(x0+stile,x0+W-stile,y,Math.min(H,y+h),0,.09)
    // meeting edge and hinge edge, rounded off a little
    for(const [x,n] of [[x0,-1],[x0+W,1]])m.patch(mat,range(3),[.004,H/3,H*2/3,H],(t,y)=>[x-n*.004*(1-Math.sin(t*Math.PI/2)),y,f-.004*(1-Math.cos(t*Math.PI/2))-.0],{normal:t=>[n*Math.sin(t*Math.PI/2),0,Math.cos(t*Math.PI/2)]})
    for(const [x,n] of [[x0,-1],[x0+W,1]])n>0?m.flat(mat,[x,.004,f-.004],[0,0,-.045],[0,H,0],{step:.3}):m.flat(mat,[x,.004,f-.049],[0,0,.045],[0,H,0],{step:.3})
    for(let k=0;k<rails.length-1;k++){
      const a=rails[k][0]+rails[k][1],b=rails[k+1][0],w=W-2*stile,X=x0+stile
      // from the face down to the panel, outside to inside
      const edge=[[0,0],...ovolo([.004,0],[.007,.006],3),[.007,.011],...cyma([.004,.013],[-.016,.032],8),[-.018,.036]]
      m.frame(mat,edge.map(([d,i])=>[d,i]),[X,a,f],[w,0,0],[0,b-a,0],N,{step:.12})
      m.frame(mat,[[-.018,.034],[-.018,.062],[-.017,.064],[-.007,.098],[-.006,.100]],[X,a,f],[w,0,0],[0,b-a,0],N,{step:.12})
      at(X+.099,X+w-.099,a+.099,b-.099,-.006)
    }
    const g=s<0?'gripL':'gripR',c=s*.052
    m.block(g,[c,1.05,f+.004],[.034,.21,.008],{step:.1,skip:'z'})
    // a lever: short neck, then a bar bent to the hand
    const pts=range(12).map(t=>[c+s*(.004+.112*t),1.075-.004*Math.sin(t*Math.PI),f+.052-.010*t*t]),ring=range(10).map(t=>t*2*Math.PI)
    m.patch(g,range(12),ring,(t,a)=>{const i=Math.min(11.999,t*12),j=Math.floor(i),e=i-j,P=pts[j].map((v,k)=>v+(pts[j+1][k]-v)*e),r=.0085*(1+.25*Math.sin(t*Math.PI))*(t>.97?.6:1);return [P[0],P[1]+r*Math.cos(a),P[2]+r*Math.sin(a)*.8]},{normal:(t,a)=>[0,Math.cos(a),Math.sin(a)]})
    m.patch(g,range(4),ring,(t,a)=>[c+.009*Math.cos(a),1.075+.009*Math.sin(a),f+.008+.05*t],{normal:(t,a)=>[Math.cos(a),Math.sin(a),0]})
  }
}
