import * as T from 'three'
import {orbit} from './orbit.js'
import {picture} from './download.js'
import {pencilMoon} from './moon.js'
const {clamp,lerp}=T.MathUtils,ease=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}

// Nothing in this room goes anywhere. What changes is the light, the wind, the weight of
// things, and what is outside: one clock runs all of it, and everything else asks it.
//   home  ->  count  ->  lift  ->  space  ->  (cockpit bell)  return  ->  evening
export const SCOPE=new T.Vector3(.88,.475,0).normalize()     // where the telescope points
const EAST=new T.Vector3(.942,0,-.336).normalize(),IGNITE=4.7
const polar=(az,el)=>{const s=Math.sin(az),c=Math.cos(az),h=new T.Vector3(EAST.x*c-EAST.z*s,0,EAST.x*s+EAST.z*c);return h.multiplyScalar(Math.cos(el)).add(new T.Vector3(0,Math.sin(el),0))}

export async function voyage(scene,p,air){
  const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  const img=await picture('bedroom/as17-148-22727.jpg'),earth=new T.Texture(img);earth.colorSpace=T.SRGBColorSpace;earth.generateMipmaps=true;earth.minFilter=T.LinearMipmapLinearFilter;earth.anisotropy=8;earth.needsUpdate=true
  const moon=pencilMoon()
  const orb=await orbit(scene,polar)
  // what the weather outside is told; sky.js reads these for this room
  const u=p.flight={sun:{value:new T.Vector3(...p.sun).normalize()},lift:{value:0},scroll:{value:0},veil:{value:0},space:{value:0},dusk:{value:0},moonK:{value:0},wisp:{value:0},uHour:{value:1},earthTex:{value:earth},moonTex:{value:moon},moonAt:{value:SCOPE.clone()},...orb.u}
  const s={phase:'home',t:0,flown:false,mains:1,sunlight:1,gust:0,shake:0,roar:0,hush:0,weight:1,glow:0,night:0,earthlight:0,dash:0,evening:0,moonlit:0,raw:0,phase0:0,uniforms:u}
  const base={sunRGB:[...p.sunRGB],air:[...p.air],tint:[...p.tint],exposure:p.exposure,sun:new T.Vector3(...p.sun).normalize(),grain:p.grain,fog:p.fog}
  const events=new Set(),tell=(...a)=>{for(const f of events)f(...a)}
  let sun,hemi,gi,lamps=[],day=[],drawn=new T.Vector3(),span,pips=0,previous=null,axis=null
  function attach(uniforms){gi=uniforms}
  function lights(light){
    sun=light;hemi=scene.children.find(o=>o.isHemisphereLight);s.hemi=hemi?.intensity;drawn.copy(base.sun)
    const seen=new Set();scene.traverse(o=>{if(!o.isMesh||/^Phosphor /.test(o.name)||o.userData.own)return;for(const m of [o.material].flat()){if(seen.has(m)||m.isShaderMaterial)continue;seen.add(m)
      if(m.isMeshBasicMaterial&&(/ lit$/.test(o.name)||/parchment/.test(o.name)))lamps.push([m,'color',m.color.clone()])
      else if(m.emissive&&m.emissive.r+m.emissive.g+m.emissive.b>0&&m.emissiveIntensity>0&&!/tungsten|CRT|Phosphor/.test(m.name))(o.name==='hush'?day:lamps).push([m,'emissiveIntensity',m.emissiveIntensity])}})
  }
  // the bell: he has been called in
  function home(){if((s.phase==='lift'&&s.t>12||s.phase==='space')&&!s.called){s.called=true;return true}return false}
  function start(){if(s.phase!=='home'||s.flown)return false;s.phase='count';s.t=0;s.flown=true;pips=0;tell('count');return true}
  // the hour, for whoever stands at z: morning at the bed, and it is late by the door
  const hour=z=>z>-9?lerp(.49,.412,ease(-z,-3.5,9)):lerp(.412,.265,ease(-z,9,14))
  const aim=new T.Vector3()
  function tick(t,cam){
    const dt=previous===null?0:clamp(t-previous,0,.08);previous=t;s.t+=dt
    const z=cam?cam.position.z:3.7,a=s.phase==='lift'||s.phase==='space'?s.t:0
    if(s.phase==='count'){
      while(pips<5&&s.t>.25+.9*pips){pips++;tell('pip',pips)}
      s.mains=1-.13*clamp((s.t-.2)/.9,0,5)-(s.t>.25?.16*Math.exp(-((s.t-.25)%.9)*7):0)
      s.gust=.25*ease(s.t,2,IGNITE);if(s.t>=IGNITE){s.phase='lift';s.t=0;tell('ignite')}
    }else if(s.phase==='lift'||s.phase==='space'){
      s.mains=.35*(1-ease(a,.2,2.2))+(a<2.4?.10*Math.sin(a*41)*Math.sin(a*17)*(1-a/2.4):0);s.mains=Math.max(0,s.mains)
      const push=ease(a,.15,1.1)*(1-ease(a,9.5,12.6));s.shake=still?0:push*(1-.45*ease(a,3,9));s.roar=push;s.gust=1.15*ease(a,.3,1.8)*(1-ease(a,9,13))
      u.lift.value=5.2*Math.pow(clamp(a/9,0,1),2.1);u.scroll.value+=dt*(1.35*ease(a,.2,4.5));u.veil.value=ease(a,.9,2.6)*(1-ease(a,5.4,8.6))
      u.space.value=ease(a,5.2,13);s.sunlight=1-ease(a,6.2,11.8);s.hush=ease(a,11.5,13.6)
      s.weight=1-ease(a,12.4,17);s.glow=ease(a,11.6,17.5);s.night=ease(a,7.8,15);u.starK.value=ease(a,9,15)
      // once round is a day. It goes by itself, and faster for whoever walks
      s.turn=-.62+.036*(a-14)+.045*(z+8.9);const rise=orb.set(s.turn,ease(a,5.5,17),cam,s.H),sol=u.sol.value,day=ease(sol.dot(VIEW),-.02,.42);s.rise=rise
      u.dark.value=1-.94*day*ease(a,8,14);s.earthlight=day*ease(a,10,16);s.raw=ease(rise,-.004,.014)*ease(sol.x,.10,.24)*ease(a,11.5,15);s.warm=1-ease(rise,.0,.075)
      s.dash=ease(a,.0,14);s.sunEl=lerp(hour(z),1.0,ease(a,.4,10.5))
      if(s.phase==='lift'&&a>12.4){s.phase='space';tell('space')}
      if(s.phase==='space'&&s.called&&a>17.3){s.phase='return';s.from={e:s.earthlight,raw:s.raw,n:s.night,turn:s.turn,dark:u.dark.value};s.t=0;tell('return')}
    }else if(s.phase==='return'){
      const b=s.t;s.weight=ease(b,.3,5.2);s.earthlight=s.from.e*(1-ease(b,0,4.1));s.night=s.from.n*(1-ease(b,3.4,9.6));u.starK.value=1-ease(b,1.5,5.5);s.glow=1-ease(b,4.5,10)
      s.raw=s.from.raw*(1-ease(b,0,3.2));u.dark.value=s.from.dark;orb.set(s.from.turn+.036*b,1-ease(b,0,7.5),cam,s.H);u.space.value=1-ease(b,2,8.6);u.lift.value=5.2*(1-ease(b,3,9.5));
      s.sunlight=ease(b,4.2,10.2);s.evening=1;u.dusk.value=ease(b,3,10);s.hush=1-ease(b,4,10);s.mains=ease(b,8.2,9.1)*(1-.25*Math.exp(-Math.max(0,b-8.6)*9)*Math.abs(Math.sin(b*50)));s.dash=1-ease(b,2,9);s.gust=0;s.shake=still?0:.62*ease(b,.5,2.4)*(1-ease(b,5.2,8.6));s.roar=.55*ease(b,.4,2.4)*(1-ease(b,5.6,9));u.veil.value=.85*ease(b,4.4,6)*(1-ease(b,7.2,9.6));u.scroll.value-=dt*1.1*ease(b,3.6,5)*(1-ease(b,7.5,10))
      if(b>11.5){s.phase='evening';s.t=0;s.mains=1;tell('evening')}
    }
    u.moonK.value=s.moonlit;if(!u.starK.value)orb.points.visible=false
    // the sun, or later the earth: one lamp does for both, never at the same time
    if(!sun)return
    const el=s.evening?.235:s.phase==='lift'||s.phase==='space'?s.sunEl:hour(z)
    const below=s.raw>.0005&&s.sunlight<.001
    if(below)aim.copy(u.sol.value);else aim.set(1,el,lerp(-.407,-.30,s.evening)).normalize()
    if(aim.distanceTo(drawn)>(s.phase==='lift'?.010:.006)&&(s.sunlight>.001||below)){
      drawn.copy(aim);u.sun.value.copy(aim);gi?.uSun.value.copy(aim);axis?.copy(aim);for(let i=0;i<3;i++)p.sun[i]=aim.getComponent(i)
      sun.position.copy(aim).multiplyScalar(32).add(sun.target.position);sun.shadow.needsUpdate=true;s.redrawn=(s.redrawn||0)+1
    }
    const k=below?s.earthlight:s.sunlight,late=s.evening,c=below?[1.12,lerp(1.05,.50,s.warm),lerp(.98,.17,s.warm)].map(v=>v*base.sunRGB[0]*1.05):[base.sunRGB[0]*lerp(1,.80,late),base.sunRGB[1]*lerp(1,.62,late),base.sunRGB[2]*lerp(1,.46,late)]
    sun.color.setRGB(...c.map(v=>v*k));for(let i=0;i<3;i++)p.sunRGB[i]=c[i]*k
    const pass=u.veil.value>.01?1-.42*u.veil.value*(.5+.5*Math.sin(u.scroll.value*21))*(.6+.4*Math.sin(u.scroll.value*47+1)):1
    const d=Math.max(.0,s.sunlight)*pass,out=1-s.night
    if(gi?.uDay){const lampPart=.14*s.mains+.085*s.raw,w=lerp(1,.80,late);gi.uDay.value.set((.86*d+lampPart)*1,(.86*d+lampPart)*lerp(1,.86,late),(.86*d+lampPart)*lerp(1,.74,late)).multiplyScalar(w)
      gi.uNight.value.set(.118,.140,.196).multiplyScalar(s.night).add(aim2.set(.135,.185,.290).multiplyScalar(s.earthlight*s.night));gi.uGreen.value=s.glow*s.night;u.uHour.value=gi.uHour.value=(1-late)*Math.max(0,1-ease(a,0,6))*(s.phase==='return'?0:1)}
    if(hemi)hemi.intensity=s.hemi*(.10+.90*d*out)
    scene.environmentIntensity=p.env*(.07+.11*s.night+.93*(d*.85+.15*s.mains))
    for(let i=0;i<3;i++){p.air[i]=base.air[i]*(.02+.98*d*out)+[.006,.010,.020][i]*s.night;p.tint[i]=lerp(lerp(base.tint[i]*lerp(1,[.955,1.0,1.075][i],(s.phase==='home'?1:0)*ease(z,-6.5,2.5)),[1.03,.985,.945][i],late),[.95,1.0,1.075][i],s.night)}
    p.fog=base.fog*(1-.6*s.night);p.exposure=base.exposure*lerp(1,1.22+.55*u.dark.value,s.night)
    for(const [m,key,v] of lamps)key==='color'?m.color.copy(v).multiplyScalar(s.mains):m[key]=v*s.mains
    for(const [m,key,v] of day)m[key]=v*(.004+.996*d*out)
    air.state.thrust=s.gust;air.sunny.value=d*out+.0;air.state.boost=s.phase==='count'?ease(s.t,0,IGNITE)*.35:s.roar*.9
  }
  const aim2=new T.Vector3(),VIEW=polar(.05,.09).multiplyScalar(1).addScaledVector(polar(.05,-.465),-1.2).normalize()
  return {s,u,tick,start,home,attach,lights,on:f=>events.add(f),bind:v=>axis=v,dispose(){orb.dispose();earth.dispose();moon.dispose()}}
}
