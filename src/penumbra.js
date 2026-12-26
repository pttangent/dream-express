import * as T from 'three'

// A lamp is not a point. Its shade is as wide as two hands, and so a shadow is sharp where a thing
// stands on the floor and loses itself further away. From where the lamp hangs a picture is taken of
// how far everything is; for each point on screen one looks in it for what is in the way, how far
// away that is, and how wide the edge of its shadow has become.
export function penumbra(light,{size=2048,wide=.13}={}){
  const map=new T.WebGLRenderTarget(size,size,{type:T.FloatType,format:T.RedFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  const far=new T.ShaderMaterial({name:'Distance from the lamp',side:T.DoubleSide,vertexShader:'varying float d;\n#include <common>\nvoid main(){\n#include <begin_vertex>\n#include <project_vertex>\nd=-mvPosition.z;}',fragmentShader:'varying float d;void main(){gl_FragColor=vec4(d,0.,0.,1.);}'})
  const LAYER=9,none=new T.Color(1e4,0,0),was=new T.Color(),uniforms={uFar:{value:map.texture},uWide:{value:wide}}
  return {
    uniforms,
    // everything that throws a shadow, and may be anywhere near
    cast(root){root.traverse(o=>{if(o.isMesh&&o.castShadow)o.layers.enable(LAYER)})},
    take(renderer,scene){
      const cam=light.shadow.camera,old=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate,back=scene.background,over=scene.overrideMaterial,tone=renderer.toneMapping
      light.updateWorldMatrix(true,false);light.target.updateWorldMatrix(true,false);light.shadow.updateMatrices(light)
      cam.layers.set(LAYER);renderer.getClearColor(was);const alpha=renderer.getClearAlpha()
      renderer.shadowMap.autoUpdate=false;scene.background=null;scene.overrideMaterial=far;renderer.toneMapping=T.NoToneMapping;renderer.setClearColor(none,1);renderer.setRenderTarget(map);renderer.clear();renderer.render(scene,cam)
      renderer.setRenderTarget(old);renderer.setClearColor(was,alpha);scene.overrideMaterial=over;scene.background=back;renderer.toneMapping=tone;renderer.shadowMap.autoUpdate=auto
    },
    dispose(){map.dispose();far.dispose()}
  }
}
// For the lit materials: goes where three.js has just coloured the light by its cookie
const mark='directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;'
const bare='getSpotLightInfo( spotLight, geometryPosition, directLight );'
// doorway: GLSL for firelight(p), how much of the other lamp, the one without a cookie, reaches p
export const soften=(shader,mobile,doorway)=>{
  const chunk=T.ShaderChunk.lights_fragment_begin;if(!chunk.includes(mark)||!chunk.includes(bare))throw new Error('three.js lights its spots differently now; see src/penumbra.js')
  shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',`#include <shadowmap_pars_fragment>
    uniform sampler2D uFar;uniform float uWide;
    float lampShade(vec4 at,float facing){
      float d=at.w,span=spotSpan/d,turn=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 q=at.xy/d;
      // how much further away a leaning surface is at the rim of the circle one looks at
      float lean=min(3.,sqrt(max(0.,1.-facing*facing))/max(.05,facing)),near=0.,hits=0.;
      const int LOOK=${mobile?8:16},TAPS=${mobile?14:40};
      // Closest together in the middle: what is only just in front hides the lamp only if it is right on the
      // line to it, like the lip of a tray; what is far in front may be further off the line.
      for(int i=0;i<LOOK;i++){float u=float(i)/float(LOOK-1),k=u*u*uWide*.8,a=float(i)*2.39996+turn;float z=textureLod(uFar,q+vec2(cos(a),sin(a))*k*span,0.).r;if(z<d-.012-k*lean*.5&&k<uWide*(d-z)/z*1.1+.003){near+=z;hits+=1.;}}
      if(hits<.5)return 1.;
      near/=hits;float edge=clamp(uWide*(d-near)/near,.0035,.30);float lit=0.;
      for(int i=0;i<TAPS;i++){float k=sqrt((float(i)+.5)/float(TAPS)),a=float(i)*2.39996+turn;lit+=step(d-.007-k*edge*lean*.55,textureLod(uFar,q+vec2(cos(a),sin(a))*k*edge*span,0.).r);}
      return lit/float(TAPS);
    }`.replace('spotSpan',(.5/Math.tan(.80)).toFixed(5))+doorway)
    .replace('#include <lights_fragment_begin>',chunk.replace(mark,mark+' if(inSpotLightMap&&spotColor.r>.002)directLight.color*=lampShade(vSpotLightCoord[ i ],dot(geometryNormal,directLight.direction));').replace(bare,bare+'\n#if ( UNROLLED_LOOP_INDEX >= NUM_SPOT_LIGHT_MAPS )\ndirectLight.color*=firelight(dWorld);\n#endif\n'))
}
