import * as T from 'three'

export const violets={map:null},hers={map:null}
export async function openViolets(base){
  const load=async(file,magFilter)=>Object.assign(await new T.TextureLoader().loadAsync(base+'webcore/'+file),{colorSpace:T.SRGBColorSpace,flipY:false,minFilter:T.LinearMipmapLinearFilter,magFilter,anisotropy:8,needsUpdate:true});
  [violets.map,hers.map]=await Promise.all([load('violets.png',T.NearestFilter),load('hers.webp',T.LinearFilter)])
}
// What stands at the head of her page: violets, for as long as one is in the room with her; and then the two hands
export const head={bloom:{value:1},torn:{value:9}}
export const HEAD=`uniform sampler2D violets;uniform float bloom,torn;
  vec3 headed(vec3 c,vec2 p,vec2 dx,vec2 dy){vec2 q=p-vec2(104.,764.);if(q.x<0.||q.y<0.||q.x>=256.||q.y>=90.)return c;
    float row=floor(q.y/6.),n=hh(vec2(row,torn)*.137+.31),k=torn>8.?bloom:step(n,bloom>.5?torn/7.:1.-torn/7.);if(torn<8.)q.x=mod(q.x+floor((n-.5)*36.),256.);
    return k>.5?textureGrad(violets,q/vec2(256.,90.),dx*vec2(WIDEDESK/256.,HIGHDESK/90.),dy*vec2(WIDEDESK/256.,HIGHDESK/90.)).rgb:c;}
`
export function turning(still){let last=null,at=-9
  return (blue,time,transit)=>{const v=blue?0:1;if(last===null||transit||still){if(v!==last)head.bloom.value=v;last=v;head.torn.value=9;return}
    if(v!==last){last=v;head.bloom.value=v;at=time}
    const s=Math.floor((time-at)/.07);head.torn.value=s<8?s:9}}
