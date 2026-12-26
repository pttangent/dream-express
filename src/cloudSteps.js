import * as T from 'three'
import {FRONT,BACK,DECK} from './cloud.js'
import {wetFloor} from './wet.js'

// Feet on wet stone. Two came in by the door; what becomes of the second pair is up to the visitor.
const {hypot,min,max,exp,sign,random}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
// In centimetres, heel at nought: a bare foot, a shoe. m is 1 for the right one, -1 for the left.
const SOLE=`uniform vec4 foot;
float hash(vec2 p){vec3 s=fract(p.xyx*vec3(.1031,.1030,.0973));s+=dot(s,s.yxz+33.33);return fract((s.x+s.y)*s.z);}
float soft(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float egg(vec2 p,vec2 c,vec2 r){p=(p-c)/r;return (length(p)-1.)*min(r.x,r.y);}
float rod(vec2 p,vec2 a,vec2 b,float r,float s){vec2 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(r,s,h);}
float join(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
void main(){
  vec2 p=q*100.*vec2(foot.x,1.);float d;
  if(foot.y<.5){
    d=join(egg(p,vec2(0.,3.1),vec2(2.55,3.1)),rod(p,vec2(1.15,4.4),vec2(1.85,13.),1.15,1.5),1.4);
    d=join(d,rod(p,vec2(-1.75,15.7),vec2(2.25,14.2),2.15,1.85),1.8);
    d=min(d,min(egg(p,vec2(-2.35,20.3),vec2(1.25,1.6)),min(egg(p,vec2(-.35,21.),vec2(.80,.95)),min(egg(p,vec2(1.0,20.4),vec2(.72,.85)),min(egg(p,vec2(2.15,19.4),vec2(.68,.78)),egg(p,vec2(3.05,17.9),vec2(.62,.70)))))));
  }else d=min(max(egg(p,vec2(0.,3.9),vec2(3.35,3.9)),p.y-6.9),max(egg(p,vec2(-.1,19.2),vec2(4.7,8.6)),11.2-p.y));
  d+=(soft(p*.8+foot.w)-.5)*.46+(soft(p*3.1+foot.w)-.5)*.20;
  float wet=smoothstep(.32,-.30,d)*(.80+.34*soft(p*.8+foot.w*3.));
  // a foot that never came down altogether
  wet*=foot.z<.5?1.:smoothstep(11.2,13.6,p.y+1.4*(soft(p*.9)-.5));
  // what was shaken off beside it
  vec2 c=floor(p/1.7),f=fract(p/1.7)-.5;float g=hash(c+foot.w);if(g>.965)wet=max(wet,.7*smoothstep(.30,.16,length(f)));
  gl_FragColor=vec4(keep*wet,0.,0.);
}`
export const paving=wet=>({uniforms:{uWet:{value:wet.map.texture},uWetBox:wet.box},
  head:'uniform sampler2D uWet;uniform vec4 uWetBox;',
  colour:'vec2 onWet=(vAt.xz-uWetBox.xy)/uWetBox.zw;vec2 pool=texture2D(uWet,onWet).rg;float damp=smoothstep(.04,.62,max(pool.x,pool.y));diffuseColor.rgb*=mix(vec3(1.),vec3(.40,.41,.44),damp);nm.rg=mix(nm.rg,vec2(.5),.75*damp);',
  rough:'roughnessFactor=mix(roughnessFactor,.11,damp);',key:'wet'})

const HE={long:.70,wide:.085,shoe:1},SHE={long:.56,wide:.062,shoe:0}
export function steps(renderer,draw,mobile){
  const wet=wetFloor(renderer,draw,[-DECK,FRONT,2*DECK,BACK-FRONT],mobile?.014:.008),shape=wet.stamp(SOLE,{foot:{value:new T.Vector4()}})
  const print=(who,side,x,z,fx,fz,{part=0,quick=1,slow=0}={})=>{
    shape.u.foot.value.set(side,who.shoe,part,random()*60);const k=who.shoe?1:.92
    shape.put(x-fz*side*who.wide,z+fx*side*who.wide,fx,fz,[-.075*k,-.03,.075*k,.30],quick,slow)
  }
  // How far they came together, and where one of them stood still.
  const walked=(who,x,z0,z1,first)=>{let s=first;const n=Math.round((z0-z1)/who.long);for(let i=0;i<=n;i++){const z=z0-(z0-z1)*i/n;print(who,s,x+.02*(random()-.5),z,.03*(random()-.5),-1,{quick:0,slow:.98-.10*random()});s=-s}return s}
  const WAIT={x:.16,z:-.75}
  walked(HE,-.46,3.55,-3.7,1);const last=walked(SHE,WAIT.x,3.50,WAIT.z,-1);print(SHE,last,WAIT.x,WAIT.z,0,-1,{quick:0,slow:1})

  const spots=Array.from({length:9},()=>new T.Vector4(0,99,.5,0))
  const flow={her:{value:new T.Vector4(0,99,0,0)},herK:{value:0},spots:{value:spots},thick:{value:0}}
  const me={x:0,z:0,d:0,side:1,still:0,fx:0,fz:-1}
  const she={mode:'wait',x:WAIT.x,z:WAIT.z,s:0,v:0,d:0,side:last,fx:0,fz:-1,stood:true,hold:0,one:false,seen:0,t:0,n:0,vx:0,vz:0}
  // the way one has come, which is the way she will come
  let trail=[[WAIT.x,WAIT.z,0]],previous=null,first=true,seat=0
  const end=()=>trail[trail.length-1]
  const along=s=>{let i=trail.length-1;while(i>0&&trail[i][2]>s)i--;const a=trail[i],b=trail[min(i+1,trail.length-1)],k=b[2]>a[2]?clamp((s-a[2])/(b[2]-a[2]),0,1):0;return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]}
  const gear={speaks:true,listen:true,sound:null,hit:()=>null}
  const hear=(name,level,x,z)=>gear.sound?.(name,level,{x,y:0,z})
  const spot=(i,x,z,r,k)=>spots[i].set(x,z,r,k)
  spot(0,-.02,.7,1.45,1.5)   // where they came in it is thin from the beginning
  // turned round altogether, whatever it is one looks at
  const back=cam=>{const e=cam.matrixWorld.elements;return -e[10]/(hypot(e[8],e[10])||1)>.62}
  const looks=cam=>{const e=cam.matrixWorld.elements,dx=she.x-cam.position.x,dz=she.z-cam.position.z,l=hypot(dx,dz)||1,f=hypot(e[8],e[10])||1;return -(e[8]*dx+e[10]*dz)/(l*f)}

  function mine(dt,cam){
    const x=cam.position.x,z=cam.position.z,dx=x-me.x,dz=z-me.z,m=hypot(dx,dz);me.x=x;me.z=z
    if(m>1){me.d=0;return 0}
    if(m>.0008){const k=min(1,m*9);me.fx+=(dx/m-me.fx)*k;me.fz+=(dz/m-me.fz)*k;const l=hypot(me.fx,me.fz)||1;me.fx/=l;me.fz/=l;me.d+=m;me.still=0}else me.still+=dt
    const stop=me.still>.22&&me.d>.2&&me.still<9
    if(me.d>HE.long||stop){
      if(stop){print(HE,me.side,x,z,me.fx,me.fz);print(HE,-me.side,x,z,me.fx,me.fz);me.still=9}else print(HE,me.side,x-me.fx*.10,z-me.fz*.10,me.fx,me.fz)
      hear('his',stop?.55:1,x+me.side*.115*me.fz,z-me.side*.115*me.fx);me.side=-me.side;me.d=0
    }
    // one's own way, and a turning back takes it in again
    const e=end();let j=trail.length-1;while(j>0&&e[2]-trail[j-1][2]<.9&&hypot(trail[j-1][0]-x,trail[j-1][1]-z)<hypot(trail[j][0]-x,trail[j][1]-z))j--
    if(j<trail.length-1)trail.length=j+1
    else if(hypot(e[0]-x,e[1]-z)>.07)trail.push([x,z,e[2]+hypot(e[0]-x,e[1]-z)])
    if(trail.length>900)trail.splice(0,300)
    return m/max(dt,.001)
  }
  // one step of hers, put down at (x,z)
  function tread(x,z,level,cam,o={}){
    print(SHE,she.side,x,z,she.fx,she.fz,o);if(level>0)hear('hers',level,x,z)
    she.side=-she.side;she.d=0;seat=(seat+1)%2;spot(1+seat,x,z,.30,2.0)
  }
  function follow(dt,cam,speed){
    const far=clamp((BACK-me.z)/(BACK-FRONT),0,1),late=clamp((far-.72)/.16,0,1),S=end()[2]
    flow.thick.value+=(clamp((far-.55)/.2,0,1)-flow.thick.value)*(1-exp(-dt*.5))
    const gap=2.5+.3*clamp(far*2,0,1)+2.1*late
    if(she.s>S-1.25)she.s=max(0,S-1.25)
    let want=clamp((S-gap-she.s)*1.7,0,2.45)
    if(speed<.1){she.hold+=dt}else{if(she.hold>.4)she.one=true;she.hold=0}
    // Farther on she does not come at once any more, and then not at all.
    if(late>.12){if(speed<.1)want=she.one&&she.hold>2.5?.75:0;else if(far>.905)want=0}
    she.v+=(want-she.v)*(1-exp(-dt*(want>she.v?2.6:4.2)))
    if(she.v<.10&&want===0)she.v=0
    const from=she.s;she.s=min(max(0,S-1.25),she.s+she.v*dt)
    const [x,z]=along(she.s),dx=x-she.x,dz=z-she.z,m=hypot(dx,dz)
    if(m>.0005&&m<.5){const k=min(1,m*10);she.fx+=(dx/m-she.fx)*k;she.fz+=(dz/m-she.fz)*k;const l=hypot(she.fx,she.fz)||1;she.fx/=l;she.fz/=l}
    she.vx+=((dt>0?dx/dt:0)-she.vx)*.2;she.vz+=((dt>0?dz/dt:0)-she.vz)*.2
    she.x=x;she.z=z;she.d+=she.s-from
    const level=1-.80*late,miss=late>.3&&random()<.30
    if(she.d>SHE.long){
      if(miss){she.d=0;she.side=-she.side}else tread(x,z,level,cam)
      she.stood=false;if(speed<.1&&late>.12)she.one=false
    }else if(!she.stood&&she.v===0&&she.d>.05){tread(x,z,level*.6,cam);she.stood=true}
    flow.her.value.set(x,z,she.vx,she.vz);flow.herK.value=min(.62,she.v*.7)*(1-.35*late)
    // it closes again behind her, but not at once
    for(const [i,d,r,k] of [[4,-.15,.62,2.2],[5,1.1,.62,1.5]]){const q=along(max(0,she.s-d));spot(i,q[0],q[1],r,(she.s>d?k:0)*(1-.55*late))}
    // and so it does behind oneself
    for(const [i,d,k] of [[6,.15,1.5],[7,1.2,1.2]]){const q=along(max(0,S-d));spot(i,q[0],q[1],.55,S>d?k:0)}
    // the last stretch: to look round, and to go on looking
    const near=me.z-FRONT
    if(far>.82&&late>.5){
      she.seen=looks(cam)>.80||back(cam)?she.seen+dt:max(0,she.seen-dt*2)
      if(she.seen>.2)spot(3,she.x,she.z,1.1,2)
      if(she.seen>.75)return part()
      if(near<1.75&&she.seen===0&&speed<.35){she.t+=dt;if(she.t>1.1){she.mode='come';she.t=0;she.n=0}}else she.t=0
    }
  }
  function part(){
    she.mode='go';she.t=0;she.n=0;she.v=0
    // something is put down there. Then away to the side on which everything goes from here
    she.ax=clamp(she.x+.20,-2.4,1.5);she.az=she.z;she.fx=.93;she.fz=.37;she.k=clamp((2.7-she.ax)/.93,1.1,2.3);she.left={x:clamp(she.x,-2.2,2.2),z:she.z}
  }
  // when, how far on its way, how loud, and whether the whole foot
  const LAST=[[.50,.16,.46,0],[1.45,.40,.34,0],[2.75,.66,.22,0],[4.70,.93,.10,1]]
  function go(dt,cam){
    she.t+=dt
    while(she.n<LAST.length&&she.t>LAST[she.n][0]){
      const [,part_,level,part]=LAST[she.n++],d=part_*she.k,x=she.ax+she.fx*d,z=she.az+she.fz*d
      print(SHE,she.side,x,z,she.fx,she.fz,{part,quick:1,slow:.9});hear('hers',level,x,z);she.side=-she.side
      she.x=x;she.z=z
    }
    const open=clamp((13-she.t)/3,0,1);[[3,.0,.95],[1,.36,1.0],[2,.72,1.0],[6,1.12,1.0],[7,1.5,.8]].forEach(([i,d,r])=>spot(i,she.ax+she.fx*d*she.k,she.az+she.fz*d*she.k,r,2.6*open))
    // and what she had parted goes the way everything goes here
    const a=she.t-6.2
    if(a>0){const v=.25+.85*clamp(a/3,0,1);she.x+=v*dt;she.z-=.10*dt;flow.her.value.set(she.x,she.z,v,-.10);flow.herK.value=2.1*clamp(a,0,1)*clamp((13-a)/5,0,1)}else flow.herK.value=.4
    if(a>12){she.mode='gone';flow.herK.value=0}
  }
  // Nobody looked round. The steps come up from behind, and stop.
  function come(dt,cam){
    if(!she.n){const s=me.x>0?-1:1;she.tx=clamp(me.x+s*.52,-2.5,2.5);she.tz=max(me.z,FRONT+.62);she.n=1}
    if(looks(cam)>.80&&hypot(she.tx-she.x,she.tz-she.z)>.5||back(cam)){she.seen+=dt;if(she.seen>.75)return part()}else she.seen=0
    const dx=she.tx-she.x,dz=she.tz-she.z,l=hypot(dx,dz)
    if(l<.03){
      she.fx=0;she.fz=-1;tread(she.tx,she.tz,.45,cam,{quick:1,slow:.95});print(SHE,she.side,she.tx,she.tz,0,-1,{quick:1,slow:.95})
      if(hypot(me.x-she.tx,me.z-she.tz)<1.1){print(HE,1,me.x,max(me.z,FRONT+.62),0,-1,{quick:1,slow:.95});print(HE,-1,me.x,max(me.z,FRONT+.62),0,-1,{quick:1,slow:.95})}
      for(const [i,x,z,r] of [[3,0,.1,1.2],[1,.3,.5,.9],[2,-.3,.5,.9],[6,0,.9,1.1]])spot(i,(me.x+she.tx)/2+x,she.tz+z,r,3.2);she.mode='beside';flow.herK.value=0;return
    }
    const v=1.02*clamp(l/.5,.45,1),m=min(l,v*dt);she.fx=dx/l;she.fz=dz/l;she.x+=she.fx*m;she.z+=she.fz*m;she.d+=m
    flow.her.value.set(she.x,she.z,she.fx*v,she.fz*v);flow.herK.value=1.3
    if(she.d>.50&&l>.2)tread(she.x,she.z,.55+.45*clamp(1-l/5,0,1),cam)
  }
  return {wet,flow,gear,hear,state:{me,she,spots,trail:()=>trail},
    tick(t,cam,transit){
      const dt=previous===null?0:clamp(t-previous,0,.05);previous=t
      wet.tick(dt);for(const [i,k] of [[1,.5],[2,.5]])if(she.mode==='follow'||she.mode==='come')spots[i].w*=exp(-dt*k)
      if(transit||!dt)return
      if(first){first=false;me.x=cam.position.x;me.z=cam.position.z
        // whoever comes in by the far door has this behind them already
        if(me.z<-14)she.mode='gone'}
      const speed=mine(dt,cam);spots[0].w=she.mode==='gone'?0:1.2*clamp((me.z+7)/4,0,1)
      if(she.mode==='wait'){
        if(me.z<WAIT.z-2.0){she.mode='follow';she.s=0;trail=[[WAIT.x,WAIT.z,0]];const l=hypot(me.x-WAIT.x,me.z-WAIT.z);for(let s=.1;s<l;s+=.1)trail.push([WAIT.x+(me.x-WAIT.x)*s/l,WAIT.z+(me.z-WAIT.z)*s/l,s])}
      }else if(she.mode==='follow')follow(dt,cam,speed)
      else if(she.mode==='go')go(dt,cam)
      else if(she.mode==='come')come(dt,cam)
      // beside one, and one turns round after all
      else if(she.mode==='beside'){she.seen=back(cam)?she.seen+dt:0;if(she.seen>.75)part()}
      if(she.mode!=='follow'){spots[4].w*=exp(-dt*.7);spots[5].w*=exp(-dt*.7)}
      if(she.mode!=='follow'&&she.mode!=='wait')flow.thick.value*=exp(-dt*.12)
    },
    dispose(){wet.dispose();shape.dispose()}}
}
