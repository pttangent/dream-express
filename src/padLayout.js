// The foam mat is 22 mm thick, bonded to a 4 mm underlay.
// X and Z pitches fit the two interior dimensions with no thin slivers.
export const pad={height:.026,w:.58,d:.59375,nx:8,nz:32}
export const landing={x0:-2.32,x1:-1.16,z0:4-11*pad.d,z1:4-8*pad.d,top:.536}
export const dyes=[0xe63840,0xffdb13,0xa063c4,0x099ed6,0xfa8b23]
const arrangement=[[3,1,0,2,3,4,0,1],[2,0,3,1,4,2,1,3],[0,4,2,0,3,1,4,0]]
export function tile(i,j){return arrangement[j%3][i]}
export function padPlan(p){
  const {w,d,nx,nz,height}=pad
  const {x0,x1,z0,z1,top}=landing
  dyes.forEach((c,i)=>p.material('eva'+i,c,'paint',.76))
  p.material('riser',0xf8a834,'vinyl',.48)
  p.material('subpad',0x352331,'paint',.98)
  // GI is traced on the actual coloured grid. Sub-centimetre tooling
  // details live on the real-time mesh, not on the diffuse proxy.
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const raised=i<2&&j>=8&&j<11
    const y=raised?top:height
    p.trim('eva'+tile(i,j),[-2.32+(i+.5)*w,y-.01,4-(j+.5)*d],[w,.02,d],{show:'Y',proxy:true})
  }
  p.trim('riser',[(x0+x1)/2,(top-.022)/2,(z0+z1)/2],[x1-x0,top-.022,z1-z0],{proxy:true})
  p.obstacles.push([x0,z0,x1,z1])
}
