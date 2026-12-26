import * as T from 'three'
import {objects} from './objects.js'
import {spun,rod,milky,polishedParts} from './bedroomMetal.js'
import {jambs} from './bedroomPlan.js'

const brass=0xd3a463,brown=0x795437,butter=0xf7ddad,black=0x261f1d
const warm=[1.94,.83,.231],opal=[1.411,1.12,.831]

// Orange eclipse night-light: the smaller nested sphere can turn across
// the aperture. An adult's old reading light became a child's little moon.
function eclipse(b){
  b.at([-2.477,1.8465,-2.902],1.116,1,()=>{
    const orange=0xd25a28
    spun(b,0x2d2726,[0,0,0],[[0,0],[.061,0],[.061,.006],[0,.006]],'ebonite')
    spun(b,orange,[0,0,0],[[.061,.004],[.062,.006],[.061,.019],[.056,.034],[.041,.055],[.022,.062],[0,.063]],'enamel')
    b.cyl(brass,0,.064,0,.016,.011,.025,'brass')
    function shell(r,opening,rotation,c){
      const outside=new T.SphereGeometry(r,44,27,0,2*Math.PI,opening,Math.PI-opening)
      const inside=new T.SphereGeometry(r-.0019,44,27,0,2*Math.PI,opening,Math.PI-opening)
      const idx=inside.index.array
      for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]]
      inside.computeVertexNormals()
      const pivot=[Math.PI/2,rotation,0,'YXZ']
      for(const [g,k] of [[outside,c],[inside,0xf1cf91]])b.solid(g,k,[0,.144,0],pivot,'enamel')
      const a=r*Math.sin(opening),d=r*Math.cos(opening)
      b.solid(new T.TorusGeometry(a-.0007,.0013,8,48),c,[d*Math.sin(rotation),.144,d*Math.cos(rotation)],[0,rotation,0],'enamel')
    }
    shell(.078,1.253,0,orange)
    shell(.073,Math.PI/2,-.73,0xe3dbbe)
    for(const s of [-1,1])b.cyl(black,0,.144+s*.075,0,.007,.007,.01,'ebonite')
    b.bulb(0xffdb89,[0,.144,.002],.044,'lit')
    b.wire(black,[[0,.012,-.056],[-.017,.004,-.092],[-.044,.003,-.12],[-.11,.003,-.145],[-.163,.003,-.149],[-.184,.003,-.148]],.0022,'rubber',31)
  })
  b.wire(black,[[-2.691,1.8495,-2.802],[-2.683,1.85,-2.746],[-2.683,1.865,-2.718],[-2.694,1.881,-2.706]],.0022,'rubber',19)
  leftSocket(b,1.882,-2.706)
}
function leftSocket(b,y,z){
  b.box(0xe3d1ac,-2.732,y+.021,z,.015,.117,.075,.004,'paint')
  b.box(black,-2.711,y,z,.033,.024,.03,.004,'rubber')
  for(const s of [-1,1])b.box(0x312627,-2.724,y+.044,z+s*.0065,.001,.008,.002,0,'rubber')
}
// The green outer glass is a cut cylinder with separate ivory liner and
// end caps, held by a U-shaped yoke. A beaded switch hangs on one side.
function banker(b){
  b.at([-2.235,.914,-4.528],1.272,1,()=>{
    const foot=[[0,0],[.097,0],[.102,.012],[.097,.021],[.071,.026],[.048,.031],[.038,.041],[.023,.066],[.018,.073],[.018,.079],[.011,.085],[.011,.207],[.018,.211],[.019,.225],[.011,.237],[.011,.254],[0,.256]]
    spun(b,brass,[0,0,0],foot,'brass')
    for(const s of [-1,1]){
      b.wire(brass,[[0,.227,0],[s*.104,.232,0],[s*.147,.25,0],[s*.153,.281,.006],[s*.153,.318,.011]],.006,'brass',24)
      rod(b,brown,[s*.112,.319,.01],[s*.164,.319,.01],.009,'brass',20)
      b.bulb(brass,[s*.164,.319,.01],[.005,.011,.011],'brass')
    }
    const form=[[0,-.135],[.044,-.135],[.066,-.126],[.074,-.112],[.076,-.099],[.076,.099],[.074,.112],[.066,.126],[.044,.135],[0,.135]]
    milky(b,[0,.31,.016],form,0x135548,[.016,.207,.07],'Emerald over white glass',[0,0,Math.PI*.5],Math.PI*1.135,-.05)
    b.bulb(0xffeac6,[0,.313,.018],[.087,.031,.028],'lit')
    rod(b,brass,[.101,.318,.007],[.101,.179,.007],.0009)
    for(let i=0;i<17;i++)b.bulb(brass,[.101,.181+.007*i,.007],.0024,'brass')
    b.bulb(brass,[.101,.171,.007],[.006,.01,.006],'brass')
    b.wire(black,[[0,.014,-.087],[.039,.003,-.164],[.018,.003,-.278],[.012,.003,-.364]],.0023,'rubber',23)
  })
  b.wire(black,[[-2.5793,.917,-4.647],[-2.606,.917,-4.645],[-2.62,.917,-4.63],
    [-2.636,.915,-4.612],[-2.646,.895,-4.603],[-2.645,.72,-4.55],[-2.657,.355,-4.49],
    [-2.68,.302,-4.53],[-2.696,.306,-4.571]],.00227,'rubber',70)
  leftSocket(b,.306,-4.571)
}
// Opaline acrylic mushroom. A single graceful trumpet stem replaces the
// brass foot and pleats on the last window ledge.
function mushroom(b){
  b.at([2.097,.82,-13.025],-1.39,1,()=>{
    spun(b,0xe7dac3,[0,0,0],[[0,0],[.091,0],[.095,.006],[.092,.01],[.068,.018],[.047,.031],[.031,.05],[.022,.071],[.016,.109],[.012,.174],[.016,.21],[.024,.231],[.04,.25],[.038,.261],[0,.262]],'enamel')
    const outer=[[.151,.187],[.151,.192]]
    for(let j=1;j<=24;j++)outer.push([.151*Math.cos(j*Math.PI/48),.192+.128*Math.sin(j*Math.PI/48)])
    milky(b,[0,0,0],outer,0xefdfcf,opal,'Opal acrylic mushroom')
    b.bulb(brass,[0,.32,0],.0078,'nickel')
    b.wire(0xe0d8c1,[[0,.007,-.079],[.006,.004,-.16],[.129,.004,-.287],[.134,.004,-.48],[.127,.003,-.529]],.0023,'rubber',43)
  })
  b.wire(0xe0d8c1,[[2.6403,.823,-12.995], [2.661,.823,-12.991],[2.669,.821,-12.99],
    [2.678,.809,-12.988],[2.679,.763,-12.987],[2.68,.488,-12.958],[2.683,.358,-12.929],
    [2.697,.35,-12.916]],.0023,'rubber',63)
  b.box(0xe3d1ac,2.732,.37,-12.916,.015,.117,.075,.004,'paint')
  b.box(0xe0d8c1,2.711,.35,-12.916,.033,.024,.03,.004,'rubber')
}
function ovalShade(b){
  // Asymmetric folded shade in the spirit of the 1950s reading sconce.
  rod(b,brown,[0,0,0],[0,0,.034],.076,'brass',40)
  rod(b,brass,[0,0,.03],[0,0,.044],.067,'brass',40)
  b.wire(brass,[[0,-.021,.04],[0,-.02,.104],[0,.053,.161],[0,.077,.176]],.008,'brass',20)
  b.bulb(black,[0,.077,.176],.017,'ebonite')
  const pts=[],ids=[],n=44
  for(let k=0;k<=n;k++){
    const a=k*Math.PI*2/n
    for(const [r,y,z,skew] of [[.086,-.097,.262,.064],[.085,-.09,.261,.061],[.046,.069,.213,.01],[.033,.1,.199,0],[.025,.104,.199,0],[0,.104,.199,0]])
      pts.push(r*Math.cos(a),y-skew*Math.sin(a),z+r*Math.sin(a))
    for(let j=0;j<5&&k<n;j++){
      const i=k*6+j;ids.push(i,i+1,i+6,i+6,i+1,i+7)
    }
  }
  const form=new T.BufferGeometry()
  form.setAttribute('position',new T.Float32BufferAttribute(pts,3));form.setIndex(ids);form.computeVertexNormals()
  b.solid(form,0x24423f,[0,0,0],[0,0,0],'enamel')
  b.bulb(0xffe49f,[0,-.039,.239],[.035,.047,.034],'lit')
  b.cyl(0xffe491,0,-.083,.257,.078,.078,.003,'lit',[.625,0,0],36)
  b.bulb(black,[0,-.043,.049],.009,'ebonite')
}
function tulip(b){
  rod(b,0x8e6039,[0,0,.001],[0,0,.018],.091,'brass',40)
  rod(b,brass,[0,0,.018],[0,0,.036],.073,'brass',40,.06)
  b.wire(brass,[[0,0,.036],[0,-.066,.124],[0,-.09,.172],[0,-.069,.217],[0,-.05,.217]],.013,'brass')
  spun(b,brass,[0,-.072,.217],[[0,0],[.041,0],[.044,.012],[.039,.024],[.042,.067],[.05,.074],[0,.074]],'brass')
  milky(b,[0,.001,.217],[[.039,0],[.046,.02],[.067,.061],[.072,.089],[.078,.118],[.091,.147],[.102,.155],[.102,.158],[.097,.158]],0xffeed7,warm,'Frosted bell · etched milk glass')
  b.bulb(0xffcb91,[0,.068,.217],.039,'lit')
}
function coach(b){
  b.box(brown,0,0,.018,.136,.223,.032,.013,'brass')
  for(const y of [-.084,.084])b.bulb(brass,[0,y,.037],.006,'brass')
  b.wire(brass,[[0,.041,.029],[0,.105,.081],[0,.133,.169],[0,.091,.169]],.012,'brass')
  for(const y of [-.107,.091])b.cyl(brass,0,y,.169,.076,.076,.022,'brass',undefined,32)
  milky(b,[0,0,.169],[[0,-.1],[.057,-.098],[.059,-.088],[.064,0],[.06,.089],[.058,.091],[0,.093]],butter,warm,'Ribbed carriage glass')
  for(let i=0;i<5;i++){
    const a=i*1.257
    b.cyl(brass,.071*Math.cos(a),0,.169+.071*Math.sin(a),.0035,.0035,.195,'brass',undefined,9)
  }
  b.bulb(brass,[0,-.126,.169],.016,'brass')
}
export function heirlooms(scene){
  const group=new T.Group()
  group.name='Inherited lighting'
  scene.add(group)
  const b=objects(group,'Lamps from home')
  eclipse(b);banker(b);mushroom(b)
  for(const s of [-1,1]){
    for(const [j,z] of jambs.entries()){
      const design=[ovalShade,tulip,coach][j]
      b.at([s*1.847,1.926,z],-s*Math.PI/2,1,()=>design(b))
    }
    b.at([s*1.146,1.83,-15.001],0,.91,()=>coach(b))
  }
  b.finish();polishedParts(group)
}
