import * as T from 'three'
import {objects,canvasMap} from './objects.js'
import {rod,spun,axis,polishedParts} from './bedroomMetal.js'
// A 60 mm refractor in a yoke, the kind that came in a long box at Christmas (measured against a
// Tasco 9TE-5: 60 mm, f = 700 mm, about 800 mm long). X runs along the tube, Z is the altitude axis.
export const PIVOT=[1.925,1.292,-10.414],PITCH=Math.atan2(.475,.88)
const Q=Math.PI/2,white=0xe6e3da,black=0x1a1a1c,soft=0x232326,silver=0xc4c5c6,F=[0,0,-Q],S=[Q,0,0]
const turned=(b,c,p,k,n=48,rot=F)=>spun(b,c,[0,0,0],p,k,rot,n)       // profile: [radius, x]
const bolt=(b,p,s,r=.0055,h=.0045)=>b.at(p,s>0?S:[-Q,0,0],1,()=>{b.cyl(silver,0,h/2,0,r*.94,r,h,'chrome',[0,0,0],20);b.box(0x2a2a2c,0,h,0,r*1.5,.0006,r*.24,0,'ebonite',[0,.5,0])})
const thumb=(b,p,rot,s=1)=>b.at(p,rot,s,()=>{b.cyl(silver,0,.006,0,.0026,.0026,.012,'chrome',[0,0,0],10);b.cyl(silver,0,.0125,0,.0044,.0044,.006,'chrome',[0,0,0],14);for(const k of [-1,1])b.solid(new T.SphereGeometry(1,12,8),silver,[k*.0072,.0165,0],[0,0,k*-.5],'chrome',[.0055,.0042,.0013])})
function tube(root){
  const g=new T.Group();g.rotation.z=PITCH;root.add(g);g.name='Refractor tube';const b=objects(g,'Refractor')
  // the tube itself, rolled and painted, and a black ring where it has been cut
  turned(b,white,[[.0333,-.268],[.0336,-.266],[.0336,.358],[.0333,.360]],'enamel',64)
  turned(b,black,[[.0336,.350],[.0366,.351],[.0372,.354],[.0372,.366],[.0395,.369],[.0450,.3715],[.0462,.374],[.0462,.4860],[.0470,.4866],[.0470,.4920],[.0462,.4930],[.0438,.4930],[.0434,.4920],[.0434,.3800],[.0318,.3795],[.0316,.3740],[0,.3738]],'ebonite',72)
  for(const x of [.378,.482])b.solid(new T.TorusGeometry(.0463,.0008,6,64),0x2b2b2e,[x,0,0],[0,Q,0],'ebonite')
  const lens=b.add(new T.SphereGeometry(1,40,20).scale(.0042,.0312,.0312).translate(.3765,0,0),new T.MeshPhysicalMaterial({name:'Coated objective',color:0x101827,roughness:.05,metalness:.2,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.7,iridescence:.5,iridescenceIOR:1.38,iridescenceThicknessMinimum:120,iridescenceThicknessMaximum:180}));lens.name='Objective'
  turned(b,silver,[[.0318,.3795],[.0332,.3805],[.0332,.3822],[.0312,.3826]],'chrome',56)
  // Blackened inner bore and baffles close the seams between the stepped tubes.
  turned(b,black,[[.031,.374],[.031,-.266],[.014,-.303],[.014,-.390],[.006,-.425],[0,-.426]],'ebonite',48)
  for(const x of [-.25,.12,.345])turned(b,black,[[0,x],[.0335,x],[.0335,x+.002],[0,x+.002]],'ebonite',48)
  // the casting that carries the focuser: three screws into the tube, a housing for the pinion below
  turned(b,black,[[.0336,-.258],[.0362,-.2585],[.0366,-.261],[.0366,-.274],[.0350,-.279],[.0262,-.300],[.0235,-.306],[.0228,-.312],[.0228,-.343],[.0218,-.3455],[.0168,-.3458],[.0166,-.345]],'enamel',56)
  for(let i=0;i<3;i++)b.at([-.267,0,0],[i*2.094+.35,0,0],1,()=>{b.cyl(silver,0,.0372,0,.0034,.0034,.0026,'chrome',[0,0,0],14);b.box(0x2a2a2c,0,.0386,0,.0050,.0005,.0008,0,'ebonite')})
  b.box(black,-.322,-.0215,0,.034,.021,.031,.004,'enamel');b.box(black,-.322,-.0325,0,.024,.005,.025,.002,'enamel');for(const x of [-.331,-.313])b.at([x,-.035,0],[Math.PI,0,0],1,()=>b.cyl(silver,0,.0006,0,.0024,.0024,.0016,'chrome',[0,0,0],12))
  // the drawtube, with a rack let into it, run out as far as he had it
  turned(b,silver,[[.0155,-.335],[.0155,-.392],[.0150,-.393]],'chrome',44);b.box(0x8c7a4a,-.367,-.0150,0,.050,.0030,.0052,.0004,'brass');for(let i=0;i<30;i++)b.box(0x6d5e38,-.343-.0016*i,-.0167,0,.0007,.0010,.0050,0,'brass')
  rod(b,silver,[-.322,-.0215,-.036],[-.322,-.0215,.036],.0030,'chrome',14)
  for(const s of [-1,1])b.at([-.322,-.0215,s*.0365],s>0?S:[-Q,0,0],1,()=>{spun(b,black,[0,0,0],[[.0030,0],[.0132,.0005],[.0138,.0014],[.0138,.0098],[.0130,.0108],[.0115,.0110]],'ebonite',[0,0,0],40);spun(b,silver,[0,0,0],[[.0116,.0108],[.0116,.0114],[.0108,.0119],[.0025,.0123],[0,.0123]],'chrome',[0,0,0],40);for(let i=0;i<36;i++)b.box(0x101011,.0139*Math.cos(i*.1745),.0056,.0139*Math.sin(i*.1745),.0008,.0080,.0011,0,'ebonite',[0,-i*.1745,0])})
  // the eyepiece, and the screw that keeps it in
  turned(b,black,[[.0156,-.386],[.0174,-.3865],[.0176,-.388],[.0176,-.402],[.0168,-.404],[.0128,-.4042]],'ebonite',40);thumb(b,[-.395,.0165,0],[0,0,0],.8)
  turned(b,silver,[[.0124,-.402],[.0124,-.410]],'chrome',36);turned(b,black,[[.0124,-.409],[.0150,-.4095],[.0156,-.411],[.0156,-.424],[.0146,-.427],[.0128,-.436],[.0112,-.4385],[.0070,-.4388],[.0066,-.4365],[0,-.4362]],'ebonite',44);for(let i=0;i<40;i++)b.box(0x0f0f10,-.4175,.0157*Math.cos(i*.157),.0157*Math.sin(i*.157),.0105,.0008,.0011,0,'ebonite',[-i*.157,0,0])
  // Recessed coated glass, with a retaining ring facing the observer.
  const ocular=b.add(new T.SphereGeometry(1,48,24).scale(.00145,.00655,.00655).translate(-.43635,0,0),
    new T.MeshPhysicalMaterial({name:'Eyepiece glass',color:0x234564,emissive:0x102339,roughness:.14,metalness:.22,clearcoat:1,envMapIntensity:1.3}))
  ocular.name='Eyepiece glass'
  b.solid(new T.TorusGeometry(.00682,.00035,8,48),0xa29880,[-.43828,0,0],[0,Q,0],'nickel')
  b.solid(new T.TorusGeometry(.01242,.00036,8,48),0x84827d,[-.43665,0,0],[0,Q,0],'nickel')
  // the finder: a small one of the same, held by three screws in each of two rings
  const y=.0665,at=x=>b.at([x,y,0],0,1,()=>{b.solid(new T.TorusGeometry(.0182,.0026,8,40).scale(1,1,2.1),black,[0,0,0],[0,Q,0],'enamel');for(let i=0;i<3;i++)b.at([0,0,0],[i*2.094,0,0],1,()=>{b.cyl(silver,0,.0205,0,.0015,.0015,.016,'chrome',[0,0,0],10);b.cyl(silver,0,.0290,0,.0040,.0040,.0050,'chrome',[0,0,0],18);for(let k=0;k<12;k++)b.box(0x8d8e90,.0040*Math.cos(k*.5236),.0290,.0040*Math.sin(k*.5236),.0005,.0046,.0006,0,'chrome',[0,-k*.5236,0])})})
  at(-.224);at(-.160);b.box(black,-.192,.0415,0,.080,.0165,.0085,.002,'enamel');for(const x of [-.224,-.160])b.box(black,x,.0455,0,.0110,.0120,.0098,.002,'enamel');b.box(black,-.192,.0352,0,.092,.0042,.0200,.0016,'enamel');for(const x of [-.231,-.153])b.cyl(silver,x,.0375,0,.0030,.0030,.0022,'chrome',[0,0,0],12)
  b.at([0,y,0],0,1,()=>{turned(b,white,[[.0115,-.262],[.0117,-.261],[.0117,-.112],[.0115,-.111]],'enamel',40);turned(b,black,[[.0117,-.118],[.0128,-.117],[.0146,-.107],[.0150,-.104],[.0150,-.078],[.0142,-.077],[.0132,-.078],[.0130,-.100],[0,-.101]],'ebonite',40);turned(b,black,[[.0117,-.255],[.0126,-.256],[.0126,-.276],[.0106,-.279],[.0098,-.292],[.0060,-.293],[.0055,-.290],[0,-.290]],'ebonite',36);turned(b,0x1b2a44,[[.0128,-.0995],[.006,-.0975],[0,-.0970]],'polish',30)})
  const finder=b.add(new T.SphereGeometry(1,32,16).scale(.001,.0056,.0056).translate(-.2906,y,0),ocular.material)
  finder.name='Finder glass'
  // saddle plates where the yoke takes hold
  for(const s of [-1,1]){b.solid(new T.SphereGeometry(1,28,14),black,[0,0,s*.0318],[0,0,0],'enamel',[.030,.0175,.0062]);b.cyl(black,0,0,s*.0385,.0120,.0135,.0060,'ebonite',S,28);for(const x of [-.021,.021])b.at([x,0,s*.0365],s>0?S:[-Q,0,0],1,()=>b.cyl(silver,0,.0006,0,.0026,.0026,.0018,'chrome',[0,0,0],12))}
  b.finish()
  const plate=(w,h,r,x,a,draw)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,w,20,1,true,-h/r/2,h/r).rotateZ(Q).rotateX(a),new T.MeshStandardMaterial({name:'Foil plate',map:draw,roughness:.36,metalness:.55}));m.position.x=x;m.name='Maker’s plate';g.add(m)}
  plate(.030,.017,.02295,-.3275,0,canvasMap(512,290,(c,w,h)=>{c.fillStyle='#0e0f12';c.fillRect(0,0,w,h);c.strokeStyle='#cfd0cf';c.lineWidth=7;c.strokeRect(14,14,w-28,h-28);c.fillStyle='#d8d9d8';c.textAlign='center';c.font='italic bold 86px Georgia';c.fillText('Polaris',w/2,112);c.font='bold 42px Arial';c.fillText('D = 60 mm   F = 700 mm',w/2,178);c.fillText('COATED LENS   No. 71846',w/2,238)}))
  return g
}
function stand(root){
  const b=objects(root,'Refractor stand'),z0=.0520,drop=-.118
  // the yoke: two bent arms cast in one with the block they stand on
  const spine=[[0,0],[-.004,-.030],[-.018,-.062],[-.026,-.088],[-.018,-.110],[0,-.122]],c=new T.CatmullRomCurve3(spine.map(([x,y])=>new T.Vector3(x,y,0))),L=[],R=[];for(let i=0;i<=24;i++){const p=c.getPointAt(i/24),t=c.getTangentAt(i/24),w=.0145+.0030*(i/24)**2;L.push([p.x-t.y*w,p.y+t.x*w]);R.push([p.x+t.y*w,p.y-t.x*w])}
  // round over the top, from the one edge to the other
  const a0=Math.atan2(L[0][1],L[0][0]),cap=Array.from({length:11},(_,i)=>{const a=a0-(i+1)/12*Math.PI*Math.sign(L[0][0]);return [.0145*Math.cos(a),.0145*Math.sin(a)]}),arm=new T.Shape([...L.slice().reverse(),...cap,...R].map(p=>new T.Vector2(...p)))
  for(const s of [-1,1]){b.solid(new T.ExtrudeGeometry(arm,{depth:.0085,bevelEnabled:true,bevelThickness:.0016,bevelSize:.0016,bevelSegments:3,curveSegments:8}).translate(0,0,-.00425),black,[0,0,s*z0],[0,0,0],'enamel')
    b.cyl(black,0,0,s*(z0+.0066),.0125,.0135,.0022,'ebonite',S,30);bolt(b,[0,0,s*(z0+.0076)],s,.0088,.0060);b.cyl(silver,0,0,s*(z0-.0075),.0052,.0052,.0060,'chrome',S,16)}
  b.box(black,-.004,drop-.006,0,.040,.026,z0*2+.012,.006,'enamel');spun(b,black,[0,0,0],[[0,drop-.018],[.0215,drop-.018],[.0215,drop-.022],[.0180,drop-.026],[.0165,drop-.034],[.0165,drop-.040],[0,drop-.040]],'enamel',[0,0,0],40)
  // the rod that moves it by hairs: from the tube, through a clamp on the yoke
  const cs=Math.cos(PITCH),sn=Math.sin(PITCH),P=(x,y)=>[x*cs-y*sn,x*sn+y*cs],[ax,ay]=P(-.196,-.040),cl=[-.030,-.080];b.at([ax,ay,.0],[0,0,PITCH],1,()=>{b.box(black,0,.003,0,.016,.012,.018,.002,'enamel');b.cyl(silver,0,-.005,0,.0036,.0036,.030,'chrome',S,14)})
  const g=[ax,ay-.004,.0245],h=[cl[0],cl[1],.0670],dir=[h[0]-g[0],h[1]-g[1],h[2]-g[2]].map(v=>v*1.26),end=g.map((v,i)=>v+dir[i]);b.cyl(silver,g[0],g[1],.0205,.0052,.0052,.0090,'chrome',S,16);rod(b,silver,g,end,.0024,'chrome',14);b.bulb(silver,end,.0036,'chrome')
  b.cyl(black,h[0],h[1],h[2],.0075,.0075,.0120,'enamel',axis(g,end),20);b.cyl(silver,h[0]+.004,h[1]-.006,h[2]-.007,.0045,.0045,.0100,'chrome',S,16);thumb(b,[h[0],h[1]+.005,h[2]],[.2,0,-.35],.85)
  // neck, and the ring one turns it by
  const hub=drop-.092;spun(b,silver,[0,0,0],[[.0165,drop-.040],[.0186,drop-.041],[.0186,drop-.046],[.0165,drop-.047]],'chrome',[0,0,0],40);spun(b,black,[0,0,0],[[0,drop-.046],[.0200,drop-.046],[.0208,drop-.049],[.0208,hub-.050],[.0190,hub-.056],[0,hub-.056]],'enamel',[0,0,0],40);thumb(b,[.0195,drop-.062,0],[0,.4,-Q],1.25)
  // three legs, let out by the same amount, each on its own bolt
  const foot=.0222-PIVOT[1],reach=.405,top=.044,H=hub-.024-foot,D=Math.hypot(reach-top,H),lean=Math.atan2(reach-top,H),mid=.575,leg=[]
  for(let i=0;i<3;i++)b.at([0,0,0],i*2.0944+.52,1,()=>{
    for(const s of [-1,1]){b.box(black,.031,hub-.018,s*.0150,.036,.036,.0062,.0024,'enamel');b.solid(new T.SphereGeometry(1,18,10),black,[top,hub-.024,s*.0150],[0,0,0],'enamel',[.0150,.0150,.0036]);bolt(b,[top,hub-.024,s*.0181],s,.0062,.0042)}
    b.at([top,hub-.024,0],[0,0,lean],1,()=>{
      spun(b,black,[0,0,0],[[0,.012],[.0085,.0115],[.0115,.006],[.0118,-.004],[.0118,-D*.60],[.0112,-D*.60-.002]],'enamel',[0,0,0],28)
      spun(b,black,[0,0,0],[[.0118,-D*.575],[.0142,-D*.577],[.0146,-D*.581],[.0146,-D*.612],[.0138,-D*.617],[.0095,-D*.618]],'ebonite',[0,0,0],28);thumb(b,[.0140,-D*.597,0],[0,0,-Q],1.05)
      spun(b,0xb9a98a,[0,0,0],[[.0094,-D*.61],[.0094,-D+.030]],'nickel',[0,0,0],28);spun(b,black,[0,0,0],[[.0094,-D+.036],[.0122,-D+.034],[.0130,-D+.006],[.0118,-D+.001],[0,-D]],'rubber',[0,0,0],24)
      b.solid(new T.TorusGeometry(.0126,.0016,6,28).scale(1,1,2.6),black,[0,-D*.40,0],[Q,0,0],'enamel');b.box(black,-.0150,-D*.40,0,.0080,.0110,.0140,.0016,'enamel');b.cyl(silver,-.0165,-D*.40,0,.0026,.0026,.0250,'chrome',S,12)})
    // link to the tray
    const lx=top+Math.sin(lean)*D*.40-.0165*Math.cos(lean),ly=hub-.024-Math.cos(lean)*D*.40-.0165*Math.sin(lean),ty=ly-.030;leg.push([lx,ly,ty]);for(const s of [-1,1])rod(b,black,[lx,ly,s*.0095],[.086,ty,s*.0095],.0030,'enamel',10);b.cyl(silver,.086,ty,0,.0026,.0026,.026,'chrome',S,12)
  })
  const ty=leg[0][2]
  // a tray with places for four; one is in use, and one was lost behind a cupboard
  const T3=new T.Shape();for(let i=0;i<=72;i++){const a=i/72*Math.PI*2,k=.062+.030*Math.pow(Math.max(0,Math.cos(3*(a-0)/1)),1.4);i?T3.lineTo(k*Math.cos(a),k*Math.sin(a)):T3.moveTo(k,0)}
  const hole=(x,y,r)=>{const p=new T.Path();p.absarc(x,y,r,0,6.2832,true);T3.holes.push(p)},at=[0,1,2,3].map(i=>{const a=i*Q+.26;return [.036*Math.cos(a),.036*Math.sin(a)]});at.forEach(([x,z])=>hole(x,z,.0128))
  b.at([0,0,0],.52,1,()=>{b.solid(new T.ExtrudeGeometry(T3,{depth:.0032,bevelEnabled:true,bevelThickness:.0006,bevelSize:.0006,bevelSegments:2,curveSegments:20}).rotateX(-Q),black,[0,ty-.0016,0],[0,0,0],'enamel');b.cyl(silver,0,ty+.003,0,.0050,.0050,.0030,'chrome',[0,0,0],6)
    for(const [i,r,h] of [[0,.0136,.020],[2,.0148,.026]]){const [x,z]=at[i],y=ty+.0022;b.at([x,y,-z],0,1,()=>{spun(b,silver,[0,0,0],[[.0118,-.022],[.0122,-.0215],[.0122,.001]],'chrome',[0,0,0],30);spun(b,black,[0,0,0],[[.0122,0],[r,.0005],[r,.012],[r-.0014,.0135],[r-.0030,h],[r-.0060,h+.001],[r-.0068,h-.001],[0,h-.0012]],'ebonite',[0,0,0],36);b.solid(new T.TorusGeometry(r+.0001,.0006,5,34),0xd8d2be,[0,.0100,0],[Q,0,0],'paint')})}})
  b.finish()
}
export function refractingScope(own){
  const root=new T.Group();root.name='Telescope · Christmas 1994';root.position.set(...PIVOT);own.add(root)
  stand(root);const g=tube(root);polishedParts(root);root.traverse(o=>{if(!o.isMesh)return
    o.castShadow=o.receiveShadow=true
    // Several short lathe profiles run from the eyepiece towards the body.
    for(const m of [o.material].flat())m.side=T.DoubleSide})
  // the paint on castings is dull and a little rough; on the tube it is not
  root.traverse(o=>{if(o.name==='Refractor stand enamel'){o.material.roughness=.46;o.material.clearcoat=.08}})
  return {root,tube:g}
}
