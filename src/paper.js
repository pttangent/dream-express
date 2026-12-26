import * as T from 'three'
import {aged} from './patina.js'

// A sheet of paper on a wall is not a flat thing. It hangs from what holds it, stands off a little in
// between, and where nothing holds it any more the corner rolls up. How its surface wears is in patina.js.

// Facing +z, its back towards z=0. curl: [side, up, how far in, how tight] of a corner that has come loose.
export function sheet(w,h,{curls=[],bow=.005,off=.0025,n=30,seed=1}={}){
  const g=new T.PlaneGeometry(w,h,n,Math.round(n*h/w)),P=g.attributes.position
  for(let i=0;i<P.count;i++){
    let x=P.getX(i),y=P.getY(i);const u=2*x/w,v=2*y/h
    // held at the corners: the edges stand off between them, the middle lies in slow waves
    let z=off+bow*(.55*(1-v*v)*u*u+.40*(1-u*u)*v*v+.35*(1-u*u)*(1-v*v)*(.6+Math.sin(x*11+seed)*Math.sin(y*7+seed*2.1)))
    for(const [sx,sy,far,R] of curls){
      const s=((x-sx*w/2)*sx+(y-sy*h/2)*sy)*Math.SQRT1_2+far;if(s<=0)continue
      const a=Math.min(s/R,2.5),to=R*Math.sin(a)-s;x+=sx*Math.SQRT1_2*to;y+=sy*Math.SQRT1_2*to;z+=R*(1-Math.cos(a))
    }
    P.setXYZ(i,x,y,z)
  }
  g.computeVertexNormals();return g
}
// What little light does not get in behind it
export function contact(w,h,spread=.016,deep=.62){
  const o=new T.Mesh(new T.PlaneGeometry(w+4*spread,h+4*spread).translate(0,-spread*.35,.0012),new T.ShaderMaterial({name:'Behind the paper',transparent:true,depthWrite:false,uniforms:{size:{value:new T.Vector4(w/2,h/2,spread,deep)}},
    vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 p;uniform vec4 size;void main(){vec2 d=abs(p)-size.xy+size.z*.5;float e=length(max(d,0.))+min(max(d.x,d.y),0.);gl_FragColor=vec4(0.,0.,0.,size.w*smoothstep(size.z*1.5,-size.z*.4,e));}'}))
  o.name='contact';o.userData.excludeProbe=true;return o
}
// Drawing pins, and strips of tape that have gone the colour of tea
export function pin(){const dome=new T.SphereGeometry(.0062,14,6,0,Math.PI*2,0,Math.PI/2).scale(1,.52,1).rotateX(Math.PI/2);return dome}
export const tape=(wear,seed=0)=>wear(aged(new T.MeshStandardMaterial({name:'tape',color:0xb98f4c,roughness:.34,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),'resin',{much:1.2,seed,dust:0}))
