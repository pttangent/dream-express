import * as T from 'three'
import {VS} from './heavens.js'
// Where a floor is wet. A picture of it from above: things are pressed into it, and it dries.
// Red is what dries as one watches, green what is still there when one comes back.
const clear=new T.Color()
export function wetFloor(renderer,draw,[x0,z0,w,l],cell,{quick=26,slow=420}={}){
  const map=new T.WebGLRenderTarget(Math.round(w/cell),Math.round(l/cell),{format:T.RGFormat,type:T.UnsignedByteType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:8})
  const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();renderer.getClearColor(clear)
  renderer.setRenderTarget(map);renderer.setClearColor(0,0);renderer.clear(true,false,false);renderer.setClearColor(clear,alpha);renderer.setRenderTarget(old)
  const blend={blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,depthTest:false,depthWrite:false,transparent:true,side:T.DoubleSide}
  const box={value:new T.Vector4(x0,z0,w,l)},dry={by:{value:new T.Vector2()}}
  const drying=new T.ShaderMaterial({...blend,blendEquation:T.ReverseSubtractEquation,uniforms:dry,vertexShader:VS,fragmentShader:'uniform vec2 by;void main(){gl_FragColor=vec4(by,0.,0.);}'})
  let since=0
  return {map,box,
    // shape: a fragment that says how wet it is at q, in metres, x to the right and y the way it faces
    stamp:(shape,uniforms={},{add=false}={})=>{
      const u={box,at:{value:new T.Vector4()},size:{value:new T.Vector4()},keep:{value:new T.Vector2(1,0)},...uniforms}
      const m=new T.ShaderMaterial({...blend,blendEquation:add?T.AddEquation:T.MaxEquation,uniforms:u,
        vertexShader:`uniform vec4 box,at,size;varying vec2 q;void main(){q=mix(size.xy,size.zw,uv);vec2 p=at.xy+vec2(-at.w,at.z)*q.x+at.zw*q.y;gl_Position=vec4((p-box.xy)/box.zw*2.-1.,0.,1.);}`,
        fragmentShader:`varying vec2 q;uniform vec2 keep;${shape}`})
      return {u,put(x,z,fx,fz,[a,b,c,d],quick=1,slow=0){u.at.value.set(x,z,fx,fz);u.size.value.set(a,b,c,d);u.keep.value.set(quick,slow);draw(m,map)},dispose:()=>m.dispose()}
    },
    tick(dt){since+=dt;if(since<.5)return;dry.by.value.set(since/quick,0);const g=since*255/slow;dry.by.value.y=Math.random()<g%1?(Math.floor(g)+1)/255:Math.floor(g)/255;since=0;draw(drying,map)},
    dispose(){map.dispose();drying.dispose()}}
}
