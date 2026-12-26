// Some rooms are modelled finely and lit coarsely: flat panels stand where the real things are, the
// bake works on those, and lit.js looks up for each real triangle the panel it belongs to.
// p.lay holds the panels by group. o is a corner; u and v are the edges, and u x v faces out.
const add=(...q)=>q.reduce((a,b)=>a.map((x,i)=>x+b[i]))
export const panels=p=>{
  p.lay={}
  return (group,mat,o,u,v,nu,nv,trace=true)=>{
    const f=p.quad(mat,[o,add(o,u),add(o,u,v),add(o,v)],{proxy:true,trace})
    f.chart=[0,0,Math.max(2,Math.round(nu)),Math.max(2,Math.round(nv))]
    ;(p.lay[group]??=[]).push(f);return f
  }
}
// Plan.finish keeps one width for every room. Here a narrower sheet leaves far fewer holes.
export function pack(p){
  const rects=p.faces.filter(f=>f.chart).map(f=>f.chart).sort((a,b)=>b[3]-a[3]||b[2]-a[2])
  const lay=(width,place)=>{
    let x=0,y=0,row=0
    for(const r of rects){
      const w=r[2]+4,h=r[3]+4
      if(w>width)return Infinity
      if(x+w>width){x=0;y+=row;row=0}
      if(place){r[0]=x+2;r[1]=y+2}
      row=Math.max(row,h);x+=w
    }
    return Math.ceil((y+row)/4)*4
  }
  let best=[Infinity]
  for(let w=272;w<=1024;w+=8){const h=lay(w);if(w*h<best[0])best=[w*h,w,h]}
  lay(best[1],true);p.atlasWidth=best[1];p.atlasHeight=best[2]
}
