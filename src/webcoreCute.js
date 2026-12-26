import * as T from 'three'
import CUTE from './webcoreCute.json'

// Two kinds of picture that are only there as long as one is in her room and all of it is purple (tools/webcore-cute.py): three of
// the old windows on the wall have a small moving picture in them, and at the head of her page there are violets. With the step
// across the three are shut, and what comes up in their place is what hangs there otherwise.
const [WIDE,HIGH]=CUTE.size
export const PLACE=CUTE.at,SHEET=CUTE.size
export const cute={map:null}
export async function openCute(base){
  const x=await new T.TextureLoader().loadAsync(base+'webcore/cute.png')
  return cute.map=Object.assign(x,{colorSpace:T.SRGBColorSpace,flipY:false,minFilter:T.LinearMipmapLinearFilter,magFilter:T.NearestFilter,anisotropy:8,needsUpdate:true})
}
// What stands at the head of her page: violets, for as long as one is in the room with her; and then the two hands
const [VX,VY]=CUTE.at.violets
export const head={bloom:{value:1},torn:{value:9}}
export const HEAD=`uniform sampler2D cute;uniform float bloom,torn;
  vec3 headed(vec3 c,vec2 p,vec2 dx,vec2 dy){vec2 q=p-vec2(104.,764.);if(q.x<0.||q.y<0.||q.x>=256.||q.y>=90.)return c;
    float row=floor(q.y/6.),n=hh(vec2(row,torn)*.137+.31),k=torn>8.?bloom:step(n,bloom>.5?torn/7.:1.-torn/7.);if(torn<8.)q.x=mod(q.x+floor((n-.5)*36.),256.);
    return k>.5?textureGrad(cute,(q+vec2(${VX}.,${VY}.))/vec2(${WIDE}.,${HIGH}.),dx*vec2(1024./${WIDE}.,HIGHDESK/${HIGH}.),dy*vec2(1024./${WIDE}.,HIGHDESK/${HIGH}.)).rgb:c;}
`
export function turning(still){let last=null,at=-9
  return (blue,time,transit)=>{const v=blue?0:1;if(last===null||transit||still){if(v!==last)head.bloom.value=v;last=v;head.torn.value=9;return}
    if(v!==last){last=v;head.bloom.value=v;at=time}
    const s=Math.floor((time-at)/.07);head.torn.value=s<8?s:9}}
