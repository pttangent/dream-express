// Tensioned vinyl over foam: the centre swells towards the camera, while the
// two edges pinch back into piping. Keep the undeformed lightmap coordinates.
export function upholstered(part,f,p,n){
  const [a,d,,b]=f.p
  const w=b[2]-a[2],h=d[1]-a[1]
  const cols=[0,.006,.014,.023,.037,.055,.079,.11,.155,.23,.34,.50,.66,.77,.845,.89,.921,.945,.963,.977,.986,.994,1]
  const rows=Math.max(6,Math.ceil(Math.abs(h)*8))
  const first=part.vertices.length/3,base=f.pad
  const sign=Math.sign(f.p[0][0])
  for(let j=0;j<=rows;j++)for(let i=0;i<cols.length;i++){
    const u=cols[i],v=j/rows,y=a[1]+v*h,z=a[2]+u*w
    const crown=Math.sin(u*Math.PI),pinch=(1-Math.exp(-Math.min(u,1-u)*64))
    const puff=(.019+.006*Math.sin(y*2.46+base*4.2))*pinch+.009*crown
    const fold=Math.sin(16*y+base+4*u)+.42*Math.sin(30*y-u*5)
    const bulge=puff+.00192*fold*Math.pow(1-crown,3)*pinch
    const x=a[0]-sign*bulge
    const tilt=Math.PI*.009*Math.cos(u*Math.PI)+(.019+.006*Math.sin(y*2.46+base*4.2))*(1-pinch)*64*Math.sign(.5-u)
    const angleY=.01476*Math.cos(y*2.46+base*4.2)*pinch
    const len=Math.hypot(1,tilt/w,angleY)
    part.vertices.push(x,y,z);part.normals.push(n[0]/len,-angleY/len,-tilt/w/len)
    if(f.chart){
      const [s,t,sx,sy]=f.chart
      part.uv.push((s+sx*v)/p.atlasWidth,(t+sy*u)/p.atlasHeight)
    }else part.uv.push(-1,-1)
    if(i&&j){
      const k=first+j*cols.length+i,r=cols.length
      part.indices.push(k-r-1,k,k-r,k-r-1,k-1,k)
    }
  }
}
