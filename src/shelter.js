import {printed, words as label, t as translateScene, language as locale} from './sceneText.js'
import * as T from 'three'
import {box,rod,bare} from './railcar.js'
import {HUT,ROOF,LIGHTS,LAMP,FLUE,pitch} from './stationPlan.js'

import {chimneySmoke,motes} from './fire.js'
import {penumbra} from './penumbra.js'
import {aged} from './patina.js'
import {sheet as paper,contact,pin,tape} from './paper.js'

// The waiting hut on the platform: boards nailed to a frame, a tin roof, frosted windows. It is dark
// in there, even in the morning, and one lamp puts a square of light on the floor.
const H=HUT,t=H.wall,PI=Math.PI,V2=q=>new T.Vector2(...q)
const serif='"Noto Serif TC","Songti TC","PMingLiU",serif',sans='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'

// What hangs on the walls: this train, and when it goes
const bill=(draw,w=364,h=515)=>printed(w*2,h*2,g=>{g.scale(2,2);draw(g,w,h)})
const word=(g,s,x,y,size,color,{face=serif,weight=600,align='center'}={})=>{g.font=weight+' '+size+'px '+face;g.fillStyle=color;g.textAlign=align;g.fillText(translateScene(s),x,y,y===171||y===217||y===216?150:330)}
const red=()=>bill((g,w,h)=>{
  g.fillStyle='#a33a2b';g.fillRect(0,0,w,h);g.fillStyle='#e9d9b8';g.beginPath();g.arc(w*.5,h*.40,w*.30,0,7);g.fill()
  // the train from in front, in three colours
  g.fillStyle='#1f4a3c';g.beginPath();g.roundRect(w*.5-62,h*.40-52,124,150,[34,34,6,6]);g.fill();g.fillStyle='#cc6a2c';g.fillRect(w*.5-62,h*.40-12,124,46);g.fillRect(w*.5-17,h*.40-30,34,128)
  g.fillStyle='#e9d9b8';for(const x of [-52,18])g.fillRect(w*.5+x,h*.40-14,34,26);g.fillRect(w*.5-11,h*.40-20,22,26);for(const x of [-44,44]){g.beginPath();g.arc(w*.5+x,h*.40+50,7,0,7);g.fill()}
  word(g,'夢遊列車',w*.5,h*.80,58,'#f0e3c6',{weight:700});if(locale!=='en')word(g,'DREAM  EXPRESS',w*.5,h*.88,17,'#f0e3c6',{face:sans,weight:400})
})
const green=()=>bill((g,w,h)=>{
  g.fillStyle='#dfe3d2';g.fillRect(0,0,w,h);g.fillStyle='#4d7a63';g.fillRect(0,0,w,96);word(g,label('時刻表','Timetable','時刻表'),w*.5,66,46,'#eef0e0',{face:sans,weight:700})
  g.strokeStyle='#4d7a63';g.lineWidth=1.4;for(let i=0;i<8;i++){const y=140+i*44;g.beginPath();g.moveTo(26,y);g.lineTo(w-26,y);g.stroke()}g.beginPath();g.moveTo(w*.44,140);g.lineTo(w*.44,448);g.stroke()
  word(g,label('往','To','行先'),w*.235,171,22,'#2b3a33',{face:sans,weight:500});word(g,label('開車','Departure','発車'),w*.72,171,22,'#2b3a33',{face:sans,weight:500});word(g,'夢醒',w*.235,217,28,'#2b3a33',{face:sans,weight:700});word(g,label('等你上車','On boarding','乗車次第'),w*.72,216,23,'#2b3a33',{face:sans,weight:500})
})
const sign=()=>printed(768,160,(g,w,h)=>{g.fillStyle='#e6dfca';g.fillRect(0,0,w,h);g.textBaseline='middle';g.font='700 96px '+sans;g.fillStyle='#23282a';g.textAlign='center';g.fillText(label('候　車　亭','Waiting Area','待合所'),w/2,h/2+6,700)})

export function shelter({add,of,plain,wear,litKeep,p,root,time,lamp,mobile}){
  const boards=of('boards'),inner=of('inner'),timber=of('timber',false,{},2),lengthwise=of('timber',false,{},1),crosswise=of('timber',false,{},3),beam=of('inner',false,{},3),rail=of('inner',false,{},1),sheet=of('sheet',false,{side:T.DoubleSide}),screed=of('screed'),cream=plain('window bars',0xcfc7b4,.62,0,{age:['paint',{much:1,dust:.7}]}),dark=plain('stove pipe',0x26282a,.55,.5,{age:['iron',{much:.75,seed:.6,dust:.8,grime:'joint'}]})
  const out=[],into=[],bars=[],trim=[],lying=[],deep=[],panes=[],inside=[]
  // a wall as a flat shape with holes, stood up where it belongs; u runs along it
  const wall=(u0,u1,y1,holes,stand,top)=>{
    const s=new T.Shape((top||[[u0,0],[u1,0],[u1,y1],[u0,y1]]).map(V2));for(const q of holes)s.holes.push(new T.Path([[q.a,q.y0],[q.a,q.y1],[q.b,q.y1],[q.b,q.y0]].map(V2)))
    out.push(stand(new T.ExtrudeGeometry(s,{depth:t-.012,bevelEnabled:false}),.012));into.push(stand(new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false}),0))
  }
  const holes=on=>LIGHTS.filter(q=>q.on===on),X0=H.x0-t,X1=H.x1+t,Z0=H.z0-t,Z1=H.z1+t
  const back=(g,d)=>g.translate(0,0,H.z1+d),west=(g,d)=>g.rotateY(-PI/2).translate(H.x0-d,0,0),east=(g,d)=>g.translate(0,0,-(t)).rotateY(-PI/2).translate(H.x1+(d?0:-.0)+(d?0:0),0,0)
  const slope=[[Z0,0],[Z1,0],[Z1,pitch(Z1)-.02],[Z0,pitch(Z0)-.02]]
  wall(X0,X1,pitch(H.z1)-.02,holes('back'),back);wall(Z0,Z1,0,holes('west'),west,slope)
  // the east wall has no window
  {const s=new T.Shape(slope.map(V2)),stand=(d,at)=>new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).rotateY(-PI/2).translate(at,0,0);out.push(stand(t-.012,X1));into.push(stand(.012,H.x1+.012))}
  // the front, with its wide opening
  {const s=new T.Shape([[X0,0],[H.open[0],0],[H.open[0],H.lintel],[H.open[1],H.lintel],[H.open[1],0],[X1,0],[X1,pitch(Z0)-.02],[X0,pitch(Z0)-.02]].map(V2));out.push(new T.ExtrudeGeometry(s,{depth:t-.012,bevelEnabled:false}).translate(0,0,Z0));into.push(new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false}).translate(0,0,H.z0-.012))}
  add(out,boards,'hut outside','outside');add(into,inner,'hut inside','inside')
  // battens over the joints outside, posts at the corners and beside the opening, a rail to lean on inside
  const post=(x,z,h,w=.11)=>trim.push(box(x-w/2,x+w/2,0,h,z-w/2,z+w/2,.006))
  for(const [x,z] of [[X0+.03,Z0+.03],[X1-.03,Z0+.03],[X0+.03,Z1-.03],[X1-.03,Z1-.03]])post(x,z,pitch(z)-.03,.13)
  for(const x of H.open)post(x,H.z0-t/2,H.lintel+.02,.12);lying.push(box(H.open[0]-.1,H.open[1]+.1,H.lintel-.02,H.lintel+.13,Z0-.012,H.z0+.012,.006))
  for(let z=Z0+.36;z<Z1-.2;z+=.36){if(!holes('west').some(q=>z>q.a-.06&&z<q.b+.06))trim.push(box(X0-.014,X0+.004,.12,pitch(z)-.06,z-.02,z+.02));trim.push(box(X1-.004,X1+.014,.12,pitch(z)-.06,z-.02,z+.02))}
  deep.push(box(X0-.03,X0+.01,0,.16,Z0,Z1),box(X1-.01,X1+.03,0,.16,Z0,Z1));lying.push(box(X0,H.open[0],0,.16,Z0-.03,Z0+.01),box(H.open[1],X1,0,.16,Z0-.03,Z0+.01))
  add(trim,timber,'hut frame','outside');add(lying,lengthwise,'hut lintel','outside');add(deep,crosswise,'hut plinth','outside')
  add([box(H.x0,H.x1,.86,.93,H.z1-.022,H.z1+.002,.004),box(H.x0,H.x1,0,.12,H.z1-.018,H.z1)],rail,'rails','inside')
  inside.push(box(H.x0-.002,H.x0+.022,.86,.93,H.z0,H.z1,.004),box(H.x0,H.x0+.018,0,.12,H.z0,H.z1),box(H.x1-.018,H.x1,0,.12,H.z0,H.z1))
  for(let x=H.x0+.62;x<H.x1;x+=.62)inside.push(box(x-.035,x+.035,H.h-.075,H.h+.002,H.z0,H.z1,.004))
  add(inside,beam,'rails and beams','inside')

  // Windows: small panes, frosted, so nothing outside has a shape
  for(const q of LIGHTS){
    const w=q.b-q.a,h=q.y1-q.y0,nx=Math.max(2,Math.round(w/.32)),ny=3,stand=g=>q.on==='back'?g.translate(0,0,H.z1):g.rotateY(-PI/2).translate(H.x0,0,0),one=[]
    for(let i=0;i<=nx;i++)one.push(box(q.a+w*i/nx-(i%nx?.011:.028),q.a+w*i/nx+(i%nx?.011:.028),q.y0-.02,q.y1+.02,-.018,t+.018,.0045));for(let j=0;j<=ny;j++)one.push(box(q.a-.02,q.b+.02,q.y0+h*j/ny-(j%ny?.010:.028),q.y0+h*j/ny+(j%ny?.010:.028),-.016,t+.016,.0045))
    one.push(box(q.a-.06,q.b+.06,q.y0-.055,q.y0-.025,-.06,t+.05,.004));for(const g of one)bars.push(stand(g))
    // which pane, how far across it, and how large it is
    const glass=back=>{const g=new T.PlaneGeometry(w,h),U=g.attributes.uv,R=new Float32Array(16);for(let i=0;i<4;i++)R.set([U.getX(i)*nx,U.getY(i)*ny,w/nx,h/ny],i*4);g.setAttribute('rub',new T.BufferAttribute(R,4));return back?g.rotateY(PI):g}
    panes.push([stand(glass(true).translate((q.a+q.b)/2,(q.y0+q.y1)/2,.040)),stand(glass(false).translate((q.a+q.b)/2,(q.y0+q.y1)/2,.046))])
  }
  add(bars,cream,'window bars',null)
  // Seen from inside they hold a little of the morning; seen from outside they hold the lamp.
  const morning=plain('frosted, inside',0x59647a,.55,0,{emissive:0x8593b8,emissiveIntensity:.42,age:['frost',{much:1}]}),evening=plain('frosted, outside',0xa7adb8,.42,0,{emissive:0xffb873,emissiveIntensity:.8,age:['frost',{much:.9,free:1}]})
  add(panes.map(q=>q[0]),morning,'panes inside',null).castShadow=true;add(panes.map(q=>q[1]),evening,'panes outside',null)

  add(new T.PlaneGeometry(H.x1-H.x0,H.z1-H.z0+t).rotateX(-PI/2).translate((H.x0+H.x1)/2,.004,(H.z0+H.z1-t)/2),screed,'hut floor','hutfloor').castShadow=false
  add(new T.PlaneGeometry(H.x1-H.x0,H.z1-H.z0).rotateX(PI/2).translate((H.x0+H.x1)/2,H.h,(H.z0+H.z1)/2),inner,'hut ceiling','ceiling')

  // Roof: rafters that show under the eaves, boards, tin
  const rx0=X0-ROOF.over,rx1=X1+ROOF.over,{front,back:rear}=ROOF,rafters=[],lean=(x0,x1,z0,z1,y0,y1)=>{const s=new T.Shape([[z0,pitch(z0)+y0],[z1,pitch(z1)+y0],[z1,pitch(z1)+y1],[z0,pitch(z0)+y1]].map(V2));return new T.ExtrudeGeometry(s,{depth:x1-x0,bevelEnabled:false}).rotateY(-PI/2).translate(x1,0,0)}
  for(let x=rx0+.12;x<rx1;x+=.62)rafters.push(lean(x-.026,x+.026,front+.02,rear-.02,-.112,-.022))
  add(rafters,crosswise,'rafters','eaves')
  add([lean(rx0,rx1,front,rear,-.024,-.004)],crosswise,'roof boards','eaves')
  {const g=new T.PlaneGeometry(rx1-rx0+.04,1),P=g.attributes.position;for(let i=0;i<4;i++){const z=P.getY(i)>0?front-.018:rear+.03;P.setXYZ(i,P.getX(i)+(rx0+rx1)/2,pitch(z)+.012,z)}g.computeVertexNormals();if(g.attributes.normal.getY(0)<0)g.index.array.reverse(),g.computeVertexNormals();add(g,sheet,'tin roof','roofing')}
  add([lean(rx0-.022,rx0,front-.02,rear+.02,-.14,.022),lean(rx1,rx1+.022,front-.02,rear+.02,-.14,.022),box(rx0,rx1,pitch(front)-.14,pitch(front)+.020,front-.024,front),box(rx0,rx1,pitch(rear)-.13,pitch(rear)+.02,rear,rear+.022)],cream,'fascia',null)
  // braces that carry the eaves over the way in
  const brace=[];for(const x of [X0+.03,H.open[0],H.open[1],X1-.03])brace.push(new T.TubeGeometry(new T.CatmullRomCurve3([[x,1.98,Z0-.01],[x,2.24,Z0-.13],[x,2.60,Z0-.42],[x,pitch(front+.20)-.10,front+.20]].map(q=>new T.Vector3(...q))),16,.021,7),box(x-.03,x+.03,pitch(Z0)-.20,pitch(Z0)-.11,front+.12,Z0+.02))
  add(brace,crosswise,'braces',null)
  add([rod(.030,[rx1-.08,.04,rear+.075],[rx1-.08,pitch(rear)-.10,rear+.075],12),rod(.045,[rx0,pitch(rear)-.09,rear+.07],[rx1,pitch(rear)-.075,rear+.07],12)],dark,'gutter',null)
  // the stove's pipe, up through the roof, under a hat
  const [px,pz]=FLUE,top=pitch(pz)+.95
  add([rod(.0505,[px,.80,pz],[px,top,pz],26),rod(.0535,[px,1.44,pz],[px,1.50,pz],26),rod(.062,[px,H.h-.012,pz],[px,H.h,pz],26),rod(.11,[px,pitch(pz)-.01,pz],[px,pitch(pz)+.05,pz],22),new T.ConeGeometry(.125,.075,22).translate(px,top+.10,pz),...[0,1,2].map(i=>rod(.005,[px+.05*Math.cos(i*2.1),top-.04,pz+.05*Math.sin(i*2.1)],[px+.08*Math.cos(i*2.1),top+.08,pz+.08*Math.sin(i*2.1)],5))],dark,'stove pipe',null)
  const smoke=chimneySmoke(time,p.sun,mobile);smoke.position.set(px,top+.05,pz);root.add(smoke)

  // Paper on the walls, and the name over the door
  const maps=[],still=new T.Matrix4(),brass=plain('drawing pin',0x9a7a3e,.32,.9,{age:['brass',{much:.9}]}),strip=tape(wear)
  // spot puts something that faces +z where it belongs
  const print=(map,g,group,spot,look,{two=true,z=.8}={})=>{
    maps.push(map);map.channel=1;g.applyMatrix4(spot);g.setAttribute('uv1',g.attributes.uv.clone())
    const o=new T.Mesh(litKeep(g,p,group,still),wear(aged(new T.MeshStandardMaterial({name:'paper',map,roughness:z,...(two?{side:T.DoubleSide,shadowSide:T.DoubleSide}:{})}),...look)));o.name='wall paper';o.receiveShadow=o.castShadow=true;root.add(o)
  }
  const place=(x,y,z,turn,lean=0)=>new T.Matrix4().makeRotationY(turn).multiply(new T.Matrix4().makeRotationZ(lean)).setPosition(x,y,z)
  const hold=(l,m,spot,name)=>add(l.map(g=>g.applyMatrix4(spot)),m,name,null),soft=(w,h,spot)=>{const o=contact(w,h);o.applyMatrix4(spot);root.add(o)}
  {
    // The poster: four pins, of which one has gone, and that corner has rolled up
    const w=.54,h=.764,at=place(-.5,1.52,H.z1-.0015,PI,.008),n=mobile?20:44;soft(w,h,at)
    print(red(),paper(w,h,{curls:[[1,-1,.150,.045],[-1,-1,.020,.030]],bow:.007,n,seed:2}),'inside',at,['paper',{much:.95,seed:.37,dust:.9,size:[w,h],folds:[2,3]}])
    hold([[-1,1],[1,1],[-1,-1]].map(([x,y],i)=>pin().rotateZ(i*2).translate(x*(w/2-.014-.003*i),y*(h/2-.013),.0045)),brass,at,'drawing pins')
  }
  {
    // The timetable: tape, which has given up at the upper left and taken the corner with it
    const w=.48,h=.679,at=place(H.x0+.0015,1.50,1.06,PI/2,-.011),n=mobile?18:40;soft(w,h,at)
    print(green(),paper(w,h,{curls:[[1,1,.075,.030],[1,-1,.030,.05]],bow:.006,n,seed:5}),'inside',at,['paper',{much:.85,seed:.71,dust:.6,free:1,size:[w,h],folds:[2,2]}])
    hold([[-.5,.482,.75],[-.5,-.488,-.72],[.02,.500,.05]].map(([x,y,a])=>new T.PlaneGeometry(.062,.019,5,1).rotateZ(a).translate(x*w+.004,y*h,.0062)),strip,at,'tape')
  }
  add([box(-1.55,-.39,H.lintel+.17,H.lintel+.43,Z0-.05,Z0-.014,.006)],lengthwise,'sign board',null)
  {
    const w=1.10,h=.215,at=place(-.97,H.lintel+.30,Z0-.0520,PI,0);print(sign(),new T.PlaneGeometry(w,h,24,6),'outside',at,['board',{much:1,seed:.23,size:[w,h]}],{two:false})
    hold([-1,1].flatMap(x=>[-1,1].map(y=>new T.CylinderGeometry(.0060,.0066,.003,12).rotateX(PI/2).translate(x*(w/2-.030),y*(h/2-.035),.0015))),dark,at,'nails')
  }

  // The square of light under the lamp
  const cookie=printed(128,128,(g,w)=>{g.fillStyle='#000';g.fillRect(0,0,w,w);g.filter='blur(5px)';g.fillStyle='#fff';g.fillRect(17,17,w-34,w-34)})
  const pool=new T.SpotLight(0xffd9a0,0,5,.80,.05,1.1);pool.map=cookie;pool.name='pool of light';pool.position.set(LAMP[0],LAMP[1]+.05,LAMP[2]);pool.target.position.set(LAMP[0]-.12,0,LAMP[2]+.26)
  pool.shadow.camera.near=.22;root.add(pool,pool.target)
  // It hangs from its flex, and the light goes where the lamp goes
  const shade=penumbra(pool,{size:mobile?1024:2048}),at=new T.Vector3(),to=new T.Vector3()
  Object.assign(lamp,shade.uniforms)
  root.add(motes(time,lamp.uLamp,LAMP,mobile?60:130))
  return {
    shade,
    tick(on,hang){
      pool.intensity=19*on;evening.emissiveIntensity=.10+1.15*on
      hang.updateWorldMatrix(true,false);pool.position.copy(at.set(0,.05,0).applyMatrix4(hang.matrixWorld));pool.target.position.copy(to.set(-.12,-LAMP[1],.26).applyMatrix4(hang.matrixWorld))
    },
    dispose(){for(const m of [...maps,cookie])m.dispose();shade.dispose()}
  }
}
