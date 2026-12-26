import * as T from 'three'

// Pile. A soft surface drawn many times, each time a little further out: a layer keeps only the threads
// that are long enough to reach it. Seen together the layers are threads, dark at the root, light at the tip.
//  flat: threads stand on a grid over x,z (a rug); otherwise in a block of space round the thing (plush)
export function fur(surface,material,{layers=20,length=.02,cell=.0045,flat=false,lean=.4,root=.38,tint=''}={}){
  const g=new T.InstancedBufferGeometry();for(const n of ['position','normal','uv','color'])if(surface.attributes[n])g.setAttribute(n,surface.attributes[n]);g.setIndex(surface.index);g.instanceCount=layers
  // every second layer first: from afar the first half will do
  const order=[...Array(layers).keys()].sort((a,b)=>a%2-b%2||a-b)
  g.setAttribute('layer',new T.InstancedBufferAttribute(new Float32Array(order.map(i=>(i+.5)/layers)),1))
  const dress=(material,first)=>{const old=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.onBeforeCompile=function(s,r){old?.call(this,s,r)
    s.vertexShader='invariant gl_Position;\nattribute float layer;varying float vL;varying vec3 vRoot,vUp;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vL=layer;vRoot=position;vUp=normal;transformed+=normal*layer*${length.toFixed(4)};transformed.y-=${flat?'0.':`layer*layer*${(length*.35).toFixed(5)}`};`)
    s.fragmentShader=`varying float vL;varying vec3 vRoot,vUp;vec3 side7;
      vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
      float sm(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h3(vec3(i,1.)).x,h3(vec3(i+vec2(1,0),1.)).x,f.x),mix(h3(vec3(i+vec2(0,1),1.)).x,h3(vec3(i+vec2(1,1),1.)).x,f.x),f.y);}
      `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {side7=vec3(0.);float far=smoothstep(.75,1.9,length(fwidth(vRoot))/${cell.toFixed(5)}),keep;
       ${flat?`vec2 p=vRoot.xz;float tuft=sm(p*38.)*.6+sm(p*90.+7.)*.4;vec2 way=(vec2(sm(p*17.),sm(p*17.+31.))-.5)*${(lean*2).toFixed(2)};
       vec2 q=(p-way*vL*vL*${length.toFixed(4)}*2.)/${cell.toFixed(5)};float best=9.,tall=0.,shade=0.;vec2 d0=vec2(0.),i=floor(q);
       for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 c=i+vec2(a,b);vec3 h=h3(vec3(c,3.));vec2 d=q-c-.5-(h.xy-.5)*.9;float l=dot(d,d);if(l<best&&(.62+.38*h.z)*(.72+.5*tuft)>vL){best=l;tall=(.62+.38*h.z)*(.72+.5*tuft);shade=h.x;d0=d;}}
       float thick=.62*sqrt(max(0.,1.-vL/max(tall,.01)))+.10;keep=best<9.?thick-sqrt(best):-1.;keep=mix(keep,.42+.62*tuft-vL,far);side7=vec3(d0.x,0.,d0.y)*1.1*(1.-far);`
       :`vec3 q=vRoot/${cell.toFixed(5)},c=floor(q),d=fract(q)-.5;vec3 h=h3(c+99.);float shade=h.y;keep=mix(h.x*1.05+.02-vL-.35*dot(d,d)*vL,.62-vL,far);side7=(h-.5)*.8*(1.-far);`}
       ${first?`if(keep<0.&&vL>${(1.01/layers).toFixed(4)})discard;${tint.replace('diffuseColor.rgb=v;','')}`:tint.replace('discard;',';')}
       diffuseColor.rgb*=mix(${root.toFixed(2)},1.12,pow(vL,.8))*(.80+.40*mix(shade,.5,far))${flat?'*(.72+.5*tuft)':''};}`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(normal+(viewMatrix*vec4(side7,0.)).xyz*.75);')
  }
  material.customProgramCacheKey=()=>key+' fur '+[first,layers,length,cell,flat,lean,root,tint]}
  // first pass: which thread is in front, without a word about light. Second: light, once for every pixel
  const plain=new T.MeshBasicMaterial({map:material.map,side:material.side,colorWrite:false});dress(plain,true);dress(material,false);material.depthFunc=T.EqualDepth
  const m=new T.Mesh(g,material),pre=new T.Mesh(g,plain);pre.renderOrder=-1;pre.name='毛';m.add(pre);m.receiveShadow=true;surface.computeBoundingSphere();g.boundingSphere=surface.boundingSphere.clone();g.boundingSphere.radius+=length
  // near: how many metres away it still needs every layer; past far there is no telling it from felt
  m.userData.thin=(cam,near,far)=>{m.updateWorldMatrix(true,false);const e=m.matrixWorld.elements,d=Math.hypot(e[12]-cam.position.x,e[14]-cam.position.z);g.instanceCount=d<near?layers:d<far?Math.ceil(layers/2):1};return m
}
