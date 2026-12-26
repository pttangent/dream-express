import * as T from 'three'
import {objects,canvasMap} from './objects.js'
import {axis,rod,spun} from './bedroomMetal.js'
import {drafting} from './kitPlaces.js'

const brass=0xd6aa68,dark=0x312e26,steel=0xa7a398,cream=0xf5eaca,red=0xb34724,green=0x3e6358
const walnut=0x864527
const upright=[Math.PI*.5,0,0],hor=[0,0,Math.PI/2]
const frame=(b,base,fn)=>b.at(base.slice(0,3),base[3],1,fn)

function taskLighting(scene,b){
  // One enamel drafting lamp clamped to the cabinet. Its companion is a
  // wall-mounted adjustable reading spot on the back of the return.
  const lights=[]
  for(const [j,{head,target,watt,colour}] of drafting.entries()){
    const tint=j===2?0x283e50:j?red:green,turn=axis(target,head)
    const toRoom=(x,y,z)=>new T.Vector3(x,y,z).applyEuler(turn).add(new T.Vector3(...head)).toArray()
    b.at(head,turn.toArray(),1,()=>{
      spun(b,tint,[0,0,0],[[.094,-.039],[.096,-.038],[.096,-.034],[.092,-.031],[.059,.036],
        [.053,.047],[.037,.053],[.033,.061],[.032,.104],[.03,.109],[.004,.111]],'enamel')
      spun(b,cream,[0,0,0],[[.003,.05],[.05,.038],[.09,-.033],[.092,-.039],[.094,-.039]],'paint')
      b.cyl(brass,0,.062,0,.034,.034,.007,'brass')
      b.cyl(dark,0,.115,0,.014,.015,.019,'bakelite')
      for(let i=0;i<12;i++)b.at([0,.082,0],i*Math.PI/6,1,()=>{
        b.box(0x211e17,0,0,.0326,.005,.021,.001,0,'rubber')
      })
      b.cyl(dark,0,.081,0,.015,.015,.087,'bakelite',upright,18)
      for(const s of [-1,1])b.cyl(brass,0,.081,s*.045,.013,.013,.008,'brass',upright)
      b.bulb(cream,[0,.003,0],[.038,.047,.038],'lit')
    })
    const arm=toRoom(0,.081,-.047),cord=toRoom(0,.121,0)
    if(j===0){
      const foot=[-2.574,.776,-9.613],pin=[-2.501,1.356,-9.573]
      b.box(green,-2.56,.75,-9.61,.118,.028,.088,.007,'enamel')
      b.box(green,-2.58,.704,-9.61,.026,.071,.067,.007,'enamel')
      b.box(green,-2.555,.66,-9.61,.079,.019,.059,.007,'enamel')
      b.cyl(steel,-2.535,.662,-9.61,.007,.007,.069,'steel')
      b.cyl(dark,-2.535,.692,-9.61,.022,.022,.013,'rubber')
      rod(b,steel,[-2.535,.633,-9.648],[-2.535,.633,-9.572],.0042,'chrome')
      b.cyl(green,...foot,.027,.029,.041,'enamel')
      for(const q of [arm,foot,pin]){
        b.bulb(dark,q,.022,'bakelite')
        b.cyl(brass,...q,.013,.013,.052,'brass',upright)
      }
      rod(b,green,foot,pin,.014,'enamel')
      rod(b,brass,pin,arm,.0094,'brass')
      rod(b,green,pin,pin.map((v,k)=>.47*v+.53*arm[k]),.015,'enamel')
      b.wire(dark,[cord,[arm[0]-.08,arm[1]-.079,arm[2]],[-2.44,1.316,-9.578],
        [-2.532,1.373,-9.567],[-2.522,1.308,-9.599],[-2.585,.829,-9.641],
        [-2.627,.737,-9.656],[-2.659,.241,-9.752],[-2.631,.124,-9.739],
        [-2.637,.304,-9.58],[-2.668,.352,-9.572]],.0035,'rubber',72)
      b.box(cream,-2.73,.366,-9.572,.019,.121,.077,.004)
      b.box(dark,-2.695,.351,-9.572,.056,.027,.034,.006,'rubber')
    }else if(j===2){
      // A navy clip lamp fixed to the last bookcase's side. Match the
      // removable shades as the same family's collection of task lights.
      const clip=[-2.224,1.978,-13.046],joint=[-1.974,2.134,-13.187]
      b.box(dark,-2.228,1.973,-13.044,.126,.114,.043,.008,'bakelite')
      b.box(tint,-2.181,1.974,-13.016,.026,.114,.087,.006,'enamel')
      b.box(tint,-2.207,1.974,-12.979,.067,.114,.017,.006,'enamel')
      rod(b,steel,clip,joint,.014,'chrome')
      rod(b,tint,joint,arm,.014,'enamel')
      for(const pt of [clip,joint,arm])b.bulb(brass,pt,.023,'brass')
      b.wire(dark,[cord,[-1.818,2.204,-13.198],joint,[-2.232,1.937,-13.082],[-2.379,1.631,-13.075],
        [-2.633,.992,-13.087],[-2.625,.563,-13.198],[-2.67,.352,-13.214]],.0034,'rubber',56)
      b.box(cream,-2.73,.366,-13.214,.019,.121,.077,.004)
      b.box(dark,-2.695,.351,-13.214,.056,.027,.034,.006,'rubber')
    }else{
      const root=[2.063,1.792,-11.595],pin=[1.853,1.774,-11.579]
      b.cyl(dark,2.063,1.791,-11.543,.084,.084,.027,'bakelite',upright)
      b.cyl(brass,2.063,1.791,-11.572,.043,.061,.036,'brass',upright)
      rod(b,brass,root,pin,.014,'brass')
      rod(b,red,pin,arm,.013,'enamel')
      for(const v of [root,pin,arm])b.bulb(brass,v,.025,'brass')
      b.wire(dark,[cord,[1.887,1.773,-11.786],[1.796,1.779,-11.595],
        [1.828,1.799,-11.579],[2.03,1.814,-11.57],[2.063,1.791,-11.55]],.0032,'rubber')
    }
    const light=new T.SpotLight(colour,watt,1.92,.951,.69,2)
    light.position.set(...toRoom(0,-.037,0))
    light.target.position.set(...target)
    light.name=['Enamel swing arm','Cinnabar reading lamp','Model bench clip light'][j]
    light.castShadow=false
    light.shadow.mapSize.set(512,512)
    light.shadow.camera.near=.073;light.shadow.camera.far=1.934
    light.shadow.normalBias=.0017;light.shadow.bias=-.00018;light.shadow.radius=2.37
    lights.push(light);scene.add(light,light.target)
  }
  return lights
}

export function workshop(scene,tex){
  const b=objects(scene,'Saturday projects')
  const lights=taskLighting(scene,b),full=lights.map(l=>l.intensity)
  b.finish()
  return {lights,set level(k){lights.forEach((l,i)=>l.intensity=full[i]*k)}}
}
