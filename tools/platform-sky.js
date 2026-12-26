import * as T from 'three'
import {sky} from '/sky.js'
import {planFor} from '/src/rooms.js'
// Runs in the page. Looks at the clouds of a room along the six axes and lays what it sees out by
// latitude and longitude. The disc of the sun is left out: the bake has its own sun.
export async function capture(renderer,id=0,W=64,H=32,N=96){
  const p=planFor(id),scene=new T.Scene();await sky(scene,p,false)
  const cam=new T.PerspectiveCamera(90,1,.1,150),rt=new T.WebGLRenderTarget(N,N,{type:T.FloatType}),px=new Float32Array(N*N*4)
  const sum=new Float64Array(W*H*3),weight=new Float64Array(W*H),d=new T.Vector3(),sun=new T.Vector3(...p.sun)
  cam.position.set(0,p.eyeHeight,0)
  for(const q of [[1,0,0],[-1,0,0],[0,1,.0001],[0,-1,.0001],[0,0,1],[0,0,-1]]){
    cam.lookAt(q[0],q[1]+p.eyeHeight,q[2]);cam.updateMatrixWorld()
    renderer.setRenderTarget(rt);renderer.render(scene,cam);renderer.setRenderTarget(null)
    await renderer.readRenderTargetPixelsAsync(rt,0,0,N,N,px)
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const u=(i+.5)/N*2-1,v=(j+.5)/N*2-1
      d.set(u,v,-1);const w=1/Math.pow(d.lengthSq(),1.5);d.normalize().applyQuaternion(cam.quaternion)
      if(d.dot(sun)>.9985)continue
      const k=Math.min(H-1,Math.floor(Math.acos(d.y)/Math.PI*H))*W+Math.min(W-1,Math.floor((Math.atan2(d.z,d.x)/(2*Math.PI)+.5)*W))
      for(let c=0;c<3;c++)sum[k*3+c]+=w*Math.min(6,px[(j*N+i)*4+c]);weight[k]+=w
    }
  }
  rt.dispose()
  const out=Array.from({length:W*H*3},(_,i)=>weight[i/3|0]?sum[i]/weight[i/3|0]:-1)
  // near the poles a cell can fall between two samples
  for(let k=0;k<W*H;k++)if(out[k*3]<0)for(let s=1;s<W;s++){const r=k-k%W+(k%W+s)%W;if(weight[r]){for(let c=0;c<3;c++)out[k*3+c]=out[r*3+c];break}}
  return {W,H,out}
}
