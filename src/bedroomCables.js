import * as T from 'three'
import {objects} from './objects.js'
import {tvUnit,local,gamePos,pads,mousePos} from './bedroomPlan.js'

const jacket=0x332f2b,cream=0xb9ac96,ivory=0xe2d3b6,black=0x211e1e
const U=p=>local(tvUnit,...p)

// Use a bounded centreline over the level sections so Catmull-Rom tangents
// can't make a thin lead dip into the tabletop or the carpet pile. Coordinates
// are metres. Both ends of a signal interconnect come from the GLB transforms.
function loom(parent,name){
  const b=objects(parent,name)
  const paths=[]
  function line(key,points,r=.0024,color=jacket,ground=.022){
    const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
    const get=curve.getPoint.bind(curve)
    curve.getPoint=(t,v)=>{
      const p=get(t,v)
      p.y=Math.max(ground+r+.00015,p.y)
      return p
    }
    const resolution=Math.max(32,Math.min(192,Math.ceil(curve.getLength()/.008)))
    const g=new T.TubeGeometry(curve,resolution,r,8)
    if(parent.userData.inspectLoom)paths.push({key,r,points,ground,vertices:Array.from({length:resolution+1},(_,i)=>curve.getPointAt(i/resolution))})
    b.solid(g,color,[0,0,0],[0,0,0],'rubber')
  }
  function finish(){
    b.finish()
    if(!paths.length)return
    parent.userData.cablePaths??=[]
    parent.userData.cablePaths.push(...paths)
  }
  return {b,line,finish}
}

// Duplex plate with the two blade slots, earth, slotted fixing and
// overmoulded boots. A cord always starts on the outer face of its boot.
function mains(b,z,connections,y=.343){
  const exit=[]
  b.box(ivory,2.732,y,z,.0155,.119,.078,.004,'paint')
  b.cyl(0x94795d,2.723,y,z,.0033,.0033,.0035,'steel',[0,0,Math.PI/2])
  for(let i=0;i<2;i++){
    const h=y+.0215-i*.043,c=connections[i]
    b.box(0xb8ab97,2.723,h,z,.005,.038,.035,.0024,'paint')
    b.box(0xe8d8b8,2.721,h,z,.005,.035,.033,.0024,'paint')
    if(c!=null){
      b.box(c,2.705,h,z,.033,.027,.029,.005,'rubber')
      for(let j=0;j<6;j++)b.cyl(c,2.687-j*.003,h,z,.0086-j*.00073,.0086-j*.00073,.0035,'rubber',[0,0,Math.PI/2])
      exit.push([2.671,h,z])
    }else{
      for(const s of [-1,1])b.box(0x403830,2.718,h+.005,z+s*.0063,.001,.007,.0016,0,'rubber')
      b.cyl(0x403830,2.718,h-.007,z,.0027,.0027,.001,'rubber',[0,0,Math.PI/2])
    }
  }
  return exit
}

function consoleTable(parent,{Stereo:tv,RecordDeck:vcr,Console:game}){
  const {b,line,finish}=loom(parent,'Television cabinet · AV loom')
  const rear=(key,start,path,end,r,color)=>line(key,[start,...path.map(U),end],r,color)
  // The VCR is in an open-backed bay. All three conductors fall past
  // the rear overhang before turning through the bay to the actual plugs.
  for(let i=0;i<3;i++){
    const u=i*.022
    rear('VHS RCA '+i,tv['in'+i],[
      [-.139+u,.883,-.432+u*.2],[-.143+u,.846,-.465+u*.13],
      [-.207+u,.659,-.463+u*.23],[-.29+u,.475,-.447+u*.16],
      [-.361+u,.411,-.379+u*.3],[-.369+u,.398,-.287],
      [-.359+u,.427,-.122],[-.354+u,.444,-.082]
    ],vcr['out'+i],.00205,[0x413833,0x373130,0x45403b][i])
  }
  // A screwed-on strip at the back of the cabinet, with a separate bulky
  // transformer for the console and a single flexible lead to the wall.
  b.at(tvUnit.slice(0,3),tvUnit[3],1,()=>{
    b.box(0xc8b9a1,.126,.233,-.352,.455,.063,.045,.006,'paint')
    b.box(0x61564c,.126,.233,-.333,.47,.037,.015,.004,'steel')
    for(const x of [-.102,.353])b.cyl(0x8a785d,x,.233,-.343,.004,.004,.012,'steel',[Math.PI/2,0,0])
    for(const x of [-.032,.103,.252]){
      b.box(ivory,x,.233,-.375,.041,.043,.006,.002,'paint')
      if(x===.252){
        b.box(black,x,.228,-.418,.078,.104,.082,.005,'rubber')
        b.box(0x534b42,x,.228,-.433,.0784,.1046,.002,.0008,'rubber')
        for(let i=0;i<6;i++)b.box(0x111111,x,.226+i*.004,-.459,.041,.0012,.001,0,'rubber')
        b.cyl(black,x,.169,-.436,.005,.005,.022,'rubber')
      }else{
        b.box(jacket,x,.233,-.393,.03,.027,.036,.004,'rubber')
        b.cyl(jacket,x,.233,-.417,.006,.005,.018,'rubber',[Math.PI/2,0,0])
      }
    }
    b.box(0x682e22,.321,.233,-.376,.025,.036,.009,.004)
    b.box(0xff7030,.321,.239,-.381,.012,.003,.002,0,'lit')
  })
  rear('TV AC',tv.mains,[[.174,.864,-.366],[.175,.791,-.399],[.154,.619,-.418],
    [.106,.336,-.481],[.096,.251,-.461],[.103,.234,-.438]],U([.103,.233,-.426]),.0033)
  rear('VCR AC',vcr.mains,[[-.092,.438,-.092],[-.088,.399,-.221],[-.084,.396,-.331],
    [-.081,.387,-.374],[-.064,.311,-.42],[-.037,.241,-.453]],U([-.032,.233,-.426]),.00286)
  const [outlet]=mains(b,.739,[cream])
  rear('Cabinet AC',U([.35,.233,-.352]),[[.394,.221,-.368],[.459,.182,-.419],[.592,.142,-.463],[.685,.205,-.499]],outlet,.004,cream)
  // The low voltage supply follows the carpet around the end cheek and
  // then rises vertically into the strain relief on the AC adapter.
  rear('Console DC',game.dc,[[-.089,.047,.701],[-.036,.029,.651],[.102,.025,.611],
    [.315,.025,.659],[.526,.025,.58],[.745,.025,.487],[.831,.025,.361],
    [.827,.025,.039],[.819,.025,-.241],[.784,.025,-.365],[.667,.025,-.414],
    [.385,.028,-.41],[.287,.052,-.422],[.252,.126,-.435]],U([.252,.158,-.436]),.00228)
  // A single moulded composite cable runs from the console to the
  // front inputs. Gravity pulls its free section nearly vertical.
  const join=U([.292,.548,.501])
  rear('Multi-out',game.video,[[-.219,.051,.656],[-.199,.034,.618],[-.162,.027,.59],
    [.006,.026,.541],[.130,.026,.489],[.239,.033,.48],[.284,.09,.497],
    [.296,.197,.5],[.292,.423,.501]],join,.00344)
  b.cyl(black,...join,.0065,.006,.029,'rubber')
  for(let i=0;i<3;i++){
    const x=.254+i*.0305,v=.464+i*.005
    rear('Game RCA '+i,tv['front'+i],[[x-.003,.754,v+.017],[x-.004,.741,v+.036],
      [x-.003,.71,v+.044],[x*.62+.108,.631,.501+(i-1)*.004]],U([.292+(i-1)*.0036,.559,.501]),.00187)
  }
  for(let i=0;i<2;i++){
    const a=local(gamePos,(i-.5)*.112,.032,.143),end=local(pads[i],0,.011,-.037)
    const knots=i===0?[[.97,.046,1.47],[.941,.03,1.528],[.932,.025,1.598],[.893,.025,1.62],[.838,.025,1.568],[.879,.025,1.443],[.848,.025,1.352],[.79,.026,1.331],[.761,.032,1.367]]:[[1.044,.043,1.553],[1.038,.028,1.592],[1.133,.025,1.722],[1.109,.025,1.802],[1.04,.025,1.798],[1.058,.025,1.658],[1,.026,1.602],[.969,.031,1.64]]
    line('Controller '+i,[a,...knots,end],.00239)
  }
  finish()
}
function workstation(parent,{Desktop:pc,Speaker:sp,Keyboard:keys}){
  const {b,line,finish}=loom(parent,'Desk · peripherals')
  const surface=(key,path,r=.00231,c=cream)=>line(key,path,r,c,.765)
  // The monitor and computer are separate appliances. Leave a hanging
  // service loop for the monitor tilt, terminating at a D-sub with screws.
  surface('Monitor VGA',[pc.video,[2.435,1.102,-2.58],[2.493,1.064,-2.588],[2.51,.966,-2.622],
    [2.506,.859,-2.625],[2.48,.841,-2.60],pc.vga],.00395,0xa69d84)
  surface('Keyboard DIN',[keys.keyboard,[1.949,.779,-2.356],[1.948,.776,-2.297],[1.97,.77,-2.254],
    [2.068,.768,-2.234],[2.283,.768,-2.218],[2.432,.77,-2.267],[2.554,.788,-2.435],[2.544,.866,-2.539],
    [2.49,.889,-2.552],pc.keyboard])
  const mouseStart=local(mousePos,0,.019,-.046)
  surface('Mouse',[mouseStart,[1.95,.779,-2.033],[1.981,.771,-2.019],[2.046,.768,-2.006],
    [2.157,.768,-2.004],[2.31,.768,-2.051],[2.375,.768,-2.145],[2.404,.775,-2.18],[2.442,.773,-2.221],[2.476,.773,-2.268],
    [2.505,.777,-2.352],[2.523,.787,-2.472],[2.5,.821,-2.504],pc.mouse],.00205,0xa3947d)
  const fork=[2.462,.79,-2.649]
  surface('Audio jack',[pc.audio,[2.438,.803,-2.65],fork],.00226,black)
  b.box(black,...fork,.021,.011,.014,.003,'rubber')
  surface('Left audio',[sp[0].audio,[2.252,.785,-2.937],[2.337,.77,-2.893],[2.427,.767,-2.838],
    [2.487,.769,-2.706],fork],.00178,jacket)
  surface('Right audio',[sp[1].audio,[2.272,.779,-2.093],[2.322,.768,-2.117],
    [2.437,.768,-2.213],[2.55,.768,-2.396],[2.567,.768,-2.609],[2.495,.773,-2.652],fork],.00178,jacket)
  const [displayOutlet,pcOutlet]=mains(b,-2.349,[jacket,black])
  line('Monitor IEC',[pc.displayPower,[2.497,1.098,-2.47],[2.556,1.019,-2.444],
    [2.6,.848,-2.433],[2.603,.711,-2.419],[2.604,.537,-2.387],[2.626,.399,-2.363],[2.653,.365,-2.35],displayOutlet],.00338)
  line('Desktop IEC',[pc.mains,[2.497,.823,-2.36],[2.545,.792,-2.329],[2.573,.779,-2.32],
    [2.592,.771,-2.314],[2.602,.747,-2.311],[2.613,.62,-2.306],[2.618,.409,-2.31],[2.642,.331,-2.337],pcOutlet],.00355,black)
  finish()
}
function portable(parent,port){
  // Discreet surface-mounted power rail screwed beneath the lowest shelf.
  const {b,line,finish}=loom(parent,'Comet · shelf power')
  b.box(0x5e4630,-2.355,.776,.815,.032,.105,.136,.005,'paint')
  b.box(ivory,-2.338,.776,.815,.01,.083,.112,.004,'paint')
  b.box(jacket,-2.317,.771,.821,.036,.027,.024,.004,'rubber')
  b.cyl(jacket,-2.291,.771,.821,.0053,.0053,.023,'rubber',[0,0,Math.PI/2])
  line('Comet TV',[port,[-2.19,.793,.854],[-2.231,.752,.819],[-2.262,.762,.819],[-2.281,.771,.821]],.00273)
  finish()
}
function westwood(parent,port){
  const {b,line,finish}=loom(parent,'Westwood · power')
  b.box(0xe3d1ac,-2.732,.379,-5.115,.015,.117,.075,.004)
  b.box(jacket,-2.71,.358,-5.115,.037,.025,.03,.005,'rubber')
  for(const s of [-1,1])b.box(0x312627,-2.724,.402,-5.115+s*.0065,.001,.008,.002,0,'rubber')
  b.cyl(black,-2.684,.358,-5.115,.0053,.0053,.023,'rubber',[0,0,Math.PI/2])
  line('Westwood TV',[port,[-2.533,.991,-5.024],[-2.585,.934,-5.07],
    [-2.621,.919,-5.086],[-2.641,.9,-5.096],[-2.656,.643,-5.112],
    [-2.651,.387,-5.117],[-2.673,.358,-5.115]],.00295)
  finish()
}

export function cables(parent,ports){
  consoleTable(parent,ports)
  workstation(parent,ports)
  portable(parent,ports.Portable.mains)
  westwood(parent,ports.Loft.mains)
}
