import * as T from 'three'
// The train goes into a cloud: for as long as that lasts there is nothing in the windows but white, streaming past, and
// when it comes out on the other side it is another hour. Two sheets hang close outside the car, in the car's own measure,
// front towards -z. In at the front windows first, and out of them first as well.
export function cloudbank(parent,{light=[1,1,1],wide=1.98,seed=0}={}){
  const u={into:{value:0},left:{value:0},run:{value:seed},light:{value:new T.Color(...light)}}
  const g=new T.PlaneGeometry(26,5,1,1).rotateY(Math.PI/2),m=new T.ShaderMaterial({name:'Cloud outside',transparent:true,side:T.DoubleSide,uniforms:u,
    vertexShader:'varying vec3 q;void main(){q=(modelMatrix*vec4(position,1.)).xyz;q=vec3(position.x,position.y,position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float into,left,run;uniform vec3 light;varying vec3 q;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){
        // drawn out along the way it goes by
        vec2 p=vec2(q.z*.42-run,q.y*1.15);float a=n(p)*.55+n(p*vec2(2.1,2.3)+7.)*.30+n(p*vec2(4.7,4.9)+3.)*.15,fray=3.4*(a-.5);
        float full=smoothstep(-1.5,1.5,mix(-15.,15.,into)-q.z+fray)*smoothstep(-1.5,1.5,q.z-mix(-15.,15.,left)+fray);
        if(full<.004)discard;
        // thinner here and there while it closes and opens; lit from above
        vec3 c=light*(.50+.78*smoothstep(.22,.78,a)+.07*q.y);gl_FragColor=vec4(c,full);
        #ifdef GL_FRAG_DEPTH_EXT
        #endif
        gl_FragDepth=full>.6?gl_FragCoord.z:1.;}`.replace(/        #ifdef GL_FRAG_DEPTH_EXT\n        #endif\n/,'')})
  const root=new T.Group();root.name='Cloud outside';root.visible=false
  for(const s of [-1,1]){const o=new T.Mesh(g,m);o.position.set(s*wide,1.4,0);o.frustumCulled=false;o.renderOrder=-20;o.raycast=()=>{};o.userData.excludeProbe=o.userData.hasGI=o.userData.loose=true;o.castShadow=o.receiveShadow=false;root.add(o)}
  parent.add(root)
  // into, out: 0 to 1, how far the front and the back of the cloud have come along the car
  return {root,set(into,out,dt){root.visible=into>0&&out<1;u.into.value=into;u.left.value=out;u.run.value+=dt*3.1}}
}
