import * as T from 'three'
import {objects} from './objects.js'
import {rod,spun,helix,polishedParts} from './bedroomMetal.js'

const N=0xe9e1d5,black=0x201d1a,washer=0x8a8275
// A small spring-balanced steel lamp, following the user's silver FORSÅ.
// Basis in metres. 150 mm base, 120 mm bowl, 350 mm nominal working height.
export const lampBase=[2.119,.7654,-3.156]
export function nickelLamp(scene){
  const root=new T.Group()
  root.name='Nickel work lamp · homework'
  root.position.set(...lampBase)
  root.rotation.y=.854;scene.add(root)
  const b=objects(root,'Nickel balanced arm')
  const disk=(p,R,l,c=N,key='nickel')=>b.cyl(c,...p,R,R,l,key,[Math.PI/2,0,0],28)
  const stud=(x,y)=>{
    disk([x,y,0],.009,.047)
    for(const s of [-1,1]){
      disk([x,y,s*.024],.0083,.0022,black,'rubber')
      disk([x,y,s*.026],.0065,.0034)
      b.box(washer,x,y,s*.02776,.0075,.0012,.0003,0,'steel',[0,0,.33])
    }
  }
  spun(b,black,[0,0,0],[[0,0],[.067,0],[.071,.002],[.071,.005],[0,.005]],'rubber')
  spun(b,N,[0,0,0],[[.065,.003],[.074,.0035],[.075,.0046],[.0749,.009],[.0726,.0202],
    [.0712,.022],[.069,.023],[.045,.024],[.022,.0246],[.012,.0248],[0,.0249]],'nickel',undefined,68)
  spun(b,N,[0,0,0],[[.011,.0246],[.011,.028],[.007,.0293],[.006,.047],[.011,.049],[.009,.055],[0,.055]],'nickel')
  const a=[0,.055],e=[.137,.201],h=[-.018,.327]
  const pair=(start,end,offset)=>{
    const n=Math.hypot(end[0]-start[0],end[1]-start[1])
    for(const s of [-1,1]){
      const z=.0165*s
      rod(b,N,[...start,z],[...end,z],.0034)
      const dx=(end[1]-start[1])/n*offset,dy=(start[0]-end[0])/n*offset
      rod(b,N,[start[0]+dx,start[1]+dy,z],[end[0]+dx,end[1]+dy,z],.00235)
      for(const p of [start,end])rod(b,washer,[...p,z],[p[0]+dx,p[1]+dy,z],.0041)
    }
    rod(b,N,[...start,0],[...end,0],.004)
  }
  pair(a,e,.011);pair(e,h,-.0092)
  for(const p of [a,e,h])stud(...p)
  for(const s of [-1,1]){
    // Paired springs and their crimped eyelets, on opposite sides of the lever.
    for(const [x,y,u,v] of [[-.01,.067,.078,.17],[.087,.207,-.006,.311]]){
      const z=.011*s
      helix(b,0xaba9a4,[x,y,z],[u,v,z],.00415,.00091,22,'tin')
      for(const [a,c] of [[x,y],[u,v]]){
        b.solid(new T.TorusGeometry(.004,.001,6,14),N,[a,c,z],[0,0,0],'nickel')
        disk([a,c,0],.0027,.034)
      }
    }
    rod(b,N,[-.01,.067,s*.016],[0,.055,s*.016],.0045)
    rod(b,N,[.078,.17,s*.016],[.099,.16,s*.016],.0035)
    rod(b,N,[.087,.207,s*.016],[.137,.201,s*.016],.0035)
    rod(b,N,[-.006,.311,s*.016],[-.018,.327,s*.016],.0035)
  }
  // The head pivots separately from the parallel arms.
  let bulb
  b.at([0,-.042,0],0,1,()=>{
  rod(b,N,[-.018,.369,0],[-.077,.357,0],.0061)
  rod(b,black,[-.056,.361,0],[-.074,.357,0],.0127,'ebonite',28)
  disk([-.065,.359,0],.006,.028)
  rod(b,N,[-.072,.358,0],[-.121,.349,0],.0124,'nickel',28)
  rod(b,N,[-.082,.348,.013],[-.074,.281,.013],.00163)
  b.bulb(N,[-.074,.28,.013],.00365,'nickel')
  b.at([-.149,.335,0],[.26,0,-.16],1,()=>{
    const outer=[],inner=[]
    for(let i=0;i<=19;i++){
      const a=i*Math.PI/38
      outer.push([.06*Math.cos(a),.056*Math.sin(a)])
      inner.unshift([.0589*Math.cos(a),.0549*Math.sin(a)])
    }
    spun(b,N,[0,0,0],[[.058,-.0026],[.06,-.0017],...outer],'nickel',undefined,68)
    spun(b,0xf2ead9,[0,0,0],[...inner,[.05897,-.0028]],'enamel',undefined,68)
    b.solid(new T.TorusGeometry(.0593,.00117,8,60),N,[0,-.0026,0],[Math.PI/2,0,0],'nickel')
    b.cyl(0xc7b494,0,.032,0,.013,.0133,.019,'ebonite')
    const filament=new T.MeshPhysicalMaterial({name:'Pearl tungsten bulb',color:0xfaf0d6,emissive:new T.Color(4.88,3.85,2.19),roughness:.344})
    bulb=b.add(new T.SphereGeometry(.0205,28,22),filament)
    bulb.position.add(new T.Vector3(0,.01,0));bulb.name='Pearl bulb'
  })
  })
  b.wire(black,[[-.061,.327,-.006],[-.052,.344,-.006],[-.033,.348,-.01],
    [-.017,.339,-.006],[.089,.244,-.01],[.132,.222,-.01],[.147,.227,-.01],
    [.163,.216,-.009],[.159,.197,-.01],[.137,.183,-.008],[.092,.142,-.005],
    [.011,.057,-.014],[.02,.037,-.025],[.047,.02,-.052],[.081,.005,-.063]],.00245,'rubber',92,8)
  b.finish();polishedParts(root)
  const spot=new T.SpotLight(0xffe3b4,.256,1.31,.89,.66,2)
  spot.position.set(-.149,.286,0)
  spot.target.position.set(.013,0,.277)
  spot.castShadow=true;spot.shadow.autoUpdate=false;spot.shadow.needsUpdate=true
  spot.shadow.mapSize.set(384,384);spot.shadow.camera.near=.062;spot.shadow.camera.far=1.432
  spot.shadow.normalBias=.002;spot.shadow.bias=-.0006;spot.shadow.radius=2.6
  root.add(spot,spot.target)
  const cord=objects(scene,'Desk supply')
  root.updateMatrixWorld(true)
  const out=new T.Vector3(.081,.005,-.063).applyMatrix4(root.matrixWorld).toArray()
  cord.wire(black,[out,[2.124,.7685,-3.29],[2.137,.7685,-3.318],[2.148,.7685,-3.327],
    [2.153,.7651,-3.335],[2.155,.752,-3.34],[2.156,.727,-3.341],[2.165,.653,-3.348],
    [2.216,.358,-3.388],[2.313,.185,-3.412],[2.427,.16,-3.421],[2.592,.302,-3.378],[2.632,.325,-3.373]],.00265,'rubber',72)
  cord.box(0xe5d4ab,2.732,.346,-3.373,.015,.116,.076,.005,'paint')
  cord.box(black,2.692,.325,-3.373,.071,.025,.031,.005,'rubber')
  rod(cord,black,[2.632,.325,-3.373],[2.668,.325,-3.373],.0052,'rubber')
  cord.finish()
  let active=true,value=1,previous=0
  const press=()=>{
    active=!active
    return {tone:'switch',message:active?'打開工作燈':'關上工作燈'}
  }
  function tick(t){
    const dt=Math.min(.08,Math.max(0,t-previous));previous=t
    value=T.MathUtils.damp(value,active?1:0,active?34:12,dt)
    spot.intensity=.256*value;bulb.material.emissiveIntensity=value
  }
  return {root,press,tick,dispose(){spot.shadow.dispose()},get on(){return active}}
}
