import {printed, words as label} from './sceneText.js'
import * as T from 'three'
import {lit,litKeep} from './lit.js'
import {bare,box,rod,rounded} from './railcar.js'
import {merged} from './interior.js'

import {FRONT} from './foyerPlan.js'
// Beside the door to the next carriage: a small shelf with an ink pad, a stamp and some paper, as stations keep them
// for whoever passes through. The first mark of the journey is made here, by oneself, and then the door gives.
const X=-.640,Y=.735,Z=FRONT+.004,PI=Math.PI,serif='"Noto Serif TC","Songti TC","PMingLiU",serif'
function mark(g,x,y,r,turn,alpha,seed){
  let s=seed;const rnd=()=>(s=(s*16807)%2147483647)/2147483647
  const c=document.createElement('canvas');c.width=c.height=r*2.3;const q=c.getContext('2d');q.translate(c.width/2,c.height/2);q.strokeStyle=q.fillStyle='#a8342a';q.textAlign='center';q.textBaseline='middle'
  q.lineWidth=r*.055;q.beginPath();q.arc(0,0,r,0,2*PI);q.stroke();q.lineWidth=r*.022;q.beginPath();q.arc(0,0,r*.90,0,2*PI);q.stroke()
  // a train seen from the front, over clouds
  q.lineWidth=r*.045;q.beginPath();q.moveTo(-r*.27,r*.16);q.lineTo(-r*.27,-r*.18);q.quadraticCurveTo(-r*.25,-r*.42,0,-r*.42);q.quadraticCurveTo(r*.25,-r*.42,r*.27,-r*.18);q.lineTo(r*.27,r*.16);q.closePath();q.stroke()
  for(const k of [-1,1]){q.strokeRect(k*r*.125-r*.085,-r*.25,r*.17,r*.17);q.beginPath();q.arc(k*r*.15,r*.06,r*.032,0,2*PI);q.fill()}
  q.beginPath();for(const [a,b,w] of [[-.42,.24,.13],[-.20,.20,.15],[.05,.23,.17],[.30,.21,.14]]){q.moveTo((a+w)*r,b*r);q.arc(a*r,b*r,w*r,0,PI,true)}q.stroke()
  q.font='600 '+r*.24+'px '+serif;q.fillText(label('夢 遊 列 車','Dream Express','夢 遊 列 車'),0,-r*.62,r*1.32);q.fillText(label('等 待 室','Waiting Car','待 合 室'),0,r*.54,r*1.32)
  // rubber never takes the ink evenly
  q.globalCompositeOperation='destination-out';for(let i=0;i<900;i++){q.globalAlpha=.25+.6*rnd();q.beginPath();q.arc((rnd()*2-1)*r*1.1,(rnd()*2-1)*r*1.1,r*(.004+.018*rnd()*rnd()),0,2*PI);q.fill()}
  g.save();g.translate(x,y);g.rotate(turn);g.globalAlpha=alpha;g.globalCompositeOperation='multiply';g.drawImage(c,-c.width/2,-c.height/2);g.restore()
}
export function stampDesk(p,root,plain,{say=()=>{}}={}){
  const M=new T.Matrix4(),put=(g,m,name,to=root,place)=>{const o=new T.Mesh(lit(bare(g),p,null,place||M),m);o.name=name;o.castShadow=o.receiveShadow=true;to.add(o);return o}
  const steel=plain('stamp shelf',0x8d988f,.40,.15,{age:['iron',{much:.30,dust:.5}]}),wood=plain('stamp handle',0x7a4a28,.42,0,{age:['wood',{own:true,much:.6,dust:0}]}),brass=plain('stamp collar',0xa98444,.34,.85,{age:['brass',{own:true,much:.8}]}),rubber=plain('stamp rubber',0x3a1613,.75,0,{age:['rubber',{own:true,much:.3}]}),tin=plain('ink tin',0x27323a,.38,.3,{age:['iron',{much:.35,dust:.3,seed:.4}]}),pad=plain('ink pad',0x5e1512,.90,0,{age:['cloth',{much:.3,size:[.09,.06]}]})
  const W=.155,D=.150
  put(merged([box(X-W,X+W,Y-.0022,Y,Z,Z+D,.001),box(X-W,X+W,Y-.018,Y-.0008,Z+D-.0024,Z+D,.0011),box(X-W,X+W,Y-.0008,Y+.060,Z,Z+.0022,.001),...[-1,1].map(s=>{const t=new T.Shape();t.moveTo(0,0);t.lineTo(D*.86,0);t.lineTo(D*.86,-.012);t.quadraticCurveTo(.02,-.030,.012,-.110);t.lineTo(0,-.110);t.closePath();return new T.ExtrudeGeometry(t,{depth:.0022,bevelEnabled:false}).rotateY(-PI/2).translate(X+s*(W-.018),Y-.0022,Z)}),...[-1,1].flatMap(s=>[.044].map(y=>new T.SphereGeometry(.0042,14,6,0,2*PI,0,PI/2).scale(1,.5,1).rotateX(PI/2).translate(X+s*.12,Y+y,Z+.0022)))]),steel,'stamp shelf')
  // the pad in its tin, the lid open behind it
  const IX=X-.080,IZ=Z+.078,tray=rounded(0,-.036,.104,.072,.010),hole=rounded(0,-.0335,.099,.067,.0085,T.Path);tray.holes.push(hole)
  put(merged([new T.ExtrudeGeometry(tray,{depth:.0105,bevelEnabled:false,curveSegments:8}).rotateX(-PI/2).translate(IX,Y,IZ),box(IX-.050,IX+.050,Y,Y+.0015,IZ-.034,IZ+.034,.0005)]),tin,'ink tin')
  put(new T.ExtrudeGeometry(rounded(0,-.0325,.097,.065,.008),{depth:.0060,bevelEnabled:true,bevelSize:.0008,bevelThickness:.0012,bevelSegments:3,curveSegments:8}).rotateX(-PI/2).translate(IX,Y+.0018,IZ),pad,'ink pad')
  {const m=new T.Matrix4().makeRotationX(-1.92).setPosition(IX,Y+.0105,IZ-.0365),lid=rounded(0,0,.106,.073,.010),t=new T.ExtrudeGeometry(lid,{depth:.0012,bevelEnabled:true,bevelSize:.0006,bevelThickness:.0010,bevelSegments:2,curveSegments:8}).applyMatrix4(new T.Matrix4().makeRotationX(.36)).translate(IX,Y+.0100,IZ-.0375);put(t,tin,'ink tin lid')}
  // slips of paper; others have been here
  const PX=X+.072,PZ=Z+.084,PW=.104,PH=.118,turn=.07
  const sheet=printed(624,708,(g,w,h)=>{g.fillStyle='#ece5d2';g.fillRect(0,0,w,h);let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<900;i++){g.fillStyle='rgba(112,92,58,'+.06*r()+')';g.fillRect(r()*w,r()*h,1+2*r(),1+2*r())}
    g.fillStyle='#46525a';g.textAlign='center';g.font='500 34px '+serif;g.letterSpacing='14px';g.fillText(label('旅客紀念章','Souvenir Stamp','記念スタンプ'),w/2+7,66,480);g.fillRect(70,92,w-140,2)
    mark(g,190,236,96,-.28,.30,5);mark(g,446,560,96,.42,.22,9);mark(g,176,590,96,.12,.16,15)})
  const paperMat=map=>plain('stamp paper',0xffffff,.84,0,{map,side:T.DoubleSide,age:['paper',{much:.22,dust:.05,seed:.61,size:[PW,PH]}]}),layer=(map,y,tr)=>{const g=new T.PlaneGeometry(PW,PH,10,12).rotateX(-PI/2),P=g.attributes.position;for(let i=0;i<P.count;i++){const a=P.getX(i)/PW*2,b=P.getZ(i)/PH*2;P.setY(i,.0006+.0032*Math.max(0,b)**4*Math.max(0,a)+.0012*Math.max(0,-a)**4)}g.computeVertexNormals();g.rotateY(tr).translate(PX,y,PZ);g.setAttribute('uv1',g.attributes.uv.clone());map.channel=1;const o=new T.Mesh(litKeep(g,p,null,M),paperMat(map));o.name='stamp paper';o.receiveShadow=true;root.add(o);return o}
  put(box(-PW/2,PW/2,0,.0065,-PH/2,PH/2).rotateY(turn+.012).translate(PX,Y,PZ),plain('stamp papers',0xd9d1bb,.9,0,{age:['cloth',{much:.4,size:[.01,.01]}]}),'stamp papers')
  layer(sheet,Y+.0068,turn)
  // one's own: the same sheet with one more on it, seen from the moment the stamp comes off it
  const mine=printed(624,708,(g,w,h)=>{g.drawImage(sheet.image,0,0);mark(g,372,318,102,-.10,.92,23)}),own=layer(mine,Y+.0072,turn);own.visible=false
  // the stamp: turned wood, a collar, a rubber
  const stamp=new T.Group();stamp.name='stamp';root.add(stamp)
  const lathe=(l,n=40)=>new T.LatheGeometry(l.map(q=>new T.Vector2(...q)),n),REST=new T.Vector3(IX+.012,Y+.0090,IZ+.004),HIT=new T.Vector3(PX+(372/624-.5)*PW,Y+.0084,PZ+(318/708-.5)*PH),at=new T.Matrix4().setPosition(REST)
  put(lathe([[0,.0155],[.0135,.0155],[.0125,.022],[.0082,.031],[.0068,.041],[.0082,.052],[.0128,.064],[.0148,.073],[.0132,.082],[.0076,.0875],[0,.089]]),wood,'stamp handle',stamp,at)
  put(lathe([[0,.0092],[.0172,.0092],[.0178,.0102],[.0178,.0140],[.0168,.0155],[0,.0155]]),brass,'stamp collar',stamp,at)
  put(lathe([[0,0],[.0166,0],[.0172,.0008],[.0170,.0092],[0,.0092]]),rubber,'stamp rubber',stamp,at)
  stamp.position.copy(REST);stamp.rotation.set(0,.5,0)
  const reach=new T.Mesh(box(X-W-.02,X+W+.02,Y-.03,Y+.17,Z,Z+D+.05),new T.MeshBasicMaterial());reach.visible=false;reach.name='stamp desk';root.add(reach)
  const me={stamp,reach,open:false,t:-1},ease=(a,b,t)=>T.MathUtils.smootherstep(t,a,b);let rung=false
  return Object.assign(me,{
    press(){if(me.t<0||me.t>1.5){me.t=0;rung=false}},
    skip(){me.open=true;own.visible=true},
    tick(dt){
      if(me.t<0||me.t>1.5)return
      me.t+=dt;const t=me.t,over=ease(.06,.44,t),back=ease(.92,1.42,t),down=ease(.40,.54,t)-ease(.66,.80,t),k=over*(1-back)
      stamp.position.lerpVectors(REST,HIT,k);stamp.position.y+=.050*Math.sin(Math.min(1,k*1.0)*PI)*.35+.040*k*(1-down);stamp.rotation.set(.10*Math.sin(k*PI),.5-.6*k,-.08*Math.sin(k*PI))
      if(t>.54&&!rung){rung=true;own.visible=true;say('stamp')}
      if(t>1.02)me.open=true
    }})
}
