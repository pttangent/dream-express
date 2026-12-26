import * as T from 'three'

export const violets={map:null},hers={map:null}
export async function openViolets(base){
  const load=async(file,magFilter)=>Object.assign(await new T.TextureLoader().loadAsync(base+'webcore/'+file),{colorSpace:T.SRGBColorSpace,flipY:false,minFilter:T.LinearMipmapLinearFilter,magFilter,anisotropy:8,needsUpdate:true});
  [violets.map,hers.map]=await Promise.all([load('violets.png',T.NearestFilter),load('hers.png',T.LinearFilter)])
}
// What stands at the head of her page: violets
export const HEAD=`uniform sampler2D violets;
  vec3 headed(vec3 c,vec2 p,vec2 dx,vec2 dy){vec2 q=p-vec2(104.,764.);if(q.x<0.||q.y<0.||q.x>=256.||q.y>=90.)return c;
    return textureGrad(violets,q/vec2(256.,90.),dx*vec2(WIDEDESK/256.,HIGHDESK/90.),dy*vec2(WIDEDESK/256.,HIGHDESK/90.)).rgb;}
`
