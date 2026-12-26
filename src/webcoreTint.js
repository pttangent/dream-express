import * as T from 'three'
// The net has not always been blue. One place keeps the colour of all of it: how far the blue has come, measured from where
// somebody stepped over the line. Every material asks here, so the light on a thing and the picture on a wall turn in the same
// instant, square by square like everything that came over the wire.
export const tint={from:{value:new T.Vector3()},front:{value:99},edge:{value:1}}
const HUE=`varying vec3 vTint;uniform vec3 tintFrom;uniform float tintFront,tintEdge;
  float tintBit(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
  // what is blue becomes purple, as bright as it was; wood, paper and skin stay what they are
  vec3 violet(vec3 c){float k=smoothstep(.04,.42,(c.b-max(c.r,c.g*.70))/max(c.b,1e-5));return mix(c,vec3(c.b*.40+c.r*.30,c.g*.42+c.b*.09,c.b*1.10),k);}
  vec3 tinted(vec3 c){
    if(tintFront>60.)return c;
    // at the far end the real world has already grown in: that was never any other colour
    if(vTint.z<-7.6+.6*tintBit(floor(vTint/.3))||vTint.x<-2.86)return c;
    vec3 q=floor(vTint/.15);float edge=tintFront<=0.?1.:distance((q+.5)*.15,tintFrom)+(tintBit(q)-.5)*1.7-tintFront;
    if(edge>0.)return violet(c);
    return c+vec3(.20,.38,.95)*step(tintBit(q+7.),smoothstep(-1.5,0.,edge)*.8)*step(.01,tintFront)*tintEdge;}
`
export function colour(m){
  if(!m||m.userData.tinted||m.isShaderMaterial||!(m.isMeshStandardMaterial||m.isMeshBasicMaterial))return;m.userData.tinted=true
  const old=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.onBeforeCompile=function(s,r){
    old.call(this,s,r);s.uniforms.tintFrom=tint.from;s.uniforms.tintFront=tint.front;s.uniforms.tintEdge=tint.edge
    s.vertexShader='varying vec3 vTint;\n'+s.vertexShader.replace('#include <project_vertex>',`{vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vTint=(modelMatrix*q).xyz;}
      #include <project_vertex>`)
    s.fragmentShader=HUE+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=tinted(outgoingLight);\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey=()=>key+' tint'
}
