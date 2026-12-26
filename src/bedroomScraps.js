import * as T from 'three'
import {canvasMap,objects} from './objects.js'
import {random} from './plan.js'
import {picture} from './download.js'
import {local} from './bedroomPlan.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

function atlas(tex,launch,planet){
  return canvasMap(2048,3072,(g,w,h)=>{
    const r=random(9124)
    const colors=['#af4730','#244668','#e39526','#536453','#614139','#495580']
    const size=512
    function text(s,x,y,n,c='#3d3940',face='Bradley Hand, cursive'){
      g.font=n+'px '+face;g.fillStyle=c;g.fillText(s,x,y)
    }
    function line(pts,c,width,close=false){
      g.beginPath();for(let k=0;k<pts.length;k+=2)g.lineTo(pts[k],pts[k+1])
      if(close)g.closePath()
      g.strokeStyle=c;g.lineWidth=width;g.stroke()
    }
    function crayon(pts,c,n=5){
      g.globalAlpha=.5
      for(let j=0;j<n;j++)line(pts.map(a=>a+(r()-.5)*10),c,r()*4+.75)
      g.globalAlpha=1
    }
    function circle(x,y,R,c,width){
      g.beginPath();g.arc(x,y,R,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=width;g.stroke()
    }
    function star(x,y,sz,col){
      const a=[]
      for(let k=0;k<=5;k++)a.push(x+Math.cos(k*2.51327-1.57)*sz,y+Math.sin(k*2.51327-1.57)*sz)
      crayon(a,col,3)
    }
    function body(num,ink){
      g.save();g.translate(240,260);g.rotate(.307+(num%4)*.228);g.translate(-240,-260)
      crayon([188,363,184,173,239,78,292,167,301,366,188,363],ink)
      crayon([184,173,291,167,238,77,199,151,271,154,241,87,220,131,258,131,240,102],colors[0])
      crayon([185,268,123,359,119,398,182,364],colors[1])
      crayon([298,259,369,340,375,396,301,366],colors[1])
      for(let i=0;i<4;i++)circle(238+r()*4,227+r()*5,25+r()*3,colors[1],2)
      crayon([204,367,233,455,248,386,267,431,276,381,285,364],colors[0])
      crayon([224,374,235,415,250,375],colors[2])
      for(let y=310;y<348;y+=11)crayon([190,y,298,y-3],colors[0],3)
      if(num===7)text('U S A',212,291,27,colors[1])
      g.restore()
    }
    for(let k=0;k<24;k++){
      g.save();g.translate((k%4)*size,Math.floor(k/4)*size)
      g.beginPath();g.rect(0,0,size,size);g.clip()
      g.fillStyle=['#eadfc6','#e3d5b6','#ece2cd'][k%3];g.fillRect(0,0,size,size)
      if(k<4){
        const img=tex.art.image,half=img.width*.5
        g.drawImage(img,(k%2)*half+7,Math.floor(k*.5)*half+7,half-14,half-14,8,8,496,496)
      }else if(k===4||k===5||k===13||k===14){
        const photo=k===5||k===14?planet.image:launch.image
        const top=k===4?33:15,h=k===4?361:425
        if(k===4)text('JUNE    20     •     1996',15,23,15,'#482e23','monospace')
        g.drawImage(photo,17,top,478,h)
        if(k===4){
          text('COLUMBIA  LIFTS  OFF',20,432,34,'#292520','Georgia, serif')
          for(let i=0;i<3;i++)for(let y=447;y<502;y+=6){
            for(let j=0;j<17;j++)g.fillRect(20+162*i+j*9,y,3+r()*6,2+r()*2)
          }
          circle(260,416,5,colors[1],2)
        }else text(k===13?'STS – 78    6/20':'OUR  HOME    #17',105,490,32,colors[1])
      }else if(k>15){
        // from before he looked any higher
        const plane=(x,y,s,a,c,c2)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);crayon([-150,0,-120,-26,60,-34,128,-10,150,4,120,22,-100,22,-150,0],c);crayon([-20,-6,-70,96,-28,98,46,0],c2);crayon([-10,-26,-34,-104,0,-104,48,-30],c2);crayon([-140,-6,-168,-66,-138,-66,-104,-20],c2);for(let i=0;i<5;i++)circle(-60+i*30,-8,7,colors[1],2);g.restore()}
        const paper=(c,l)=>{g.fillStyle=c;g.fillRect(0,0,512,512);if(l)for(let i=0;i<42;i++){line([0,12*i,512,12*i],l+'40',1);line([12*i,0,12*i,512],l+'2c',1)}}
        if(k===16){plane(262,270,1.25,-.22,colors[0],colors[2]);text('MY  PLANE',150,470,42,colors[1]);crayon([40,120,90,96,140,116,170,100,210,124],colors[1],3)}
        else if(k===17){paper('#e5dabe','#5a5850');const i='#40464f';for(const [x,y] of [[256,150]]){line([x-190,y-12,x+190,y-12,x+190,y+16,x-190,y+16],i,3,true);line([x-22,y-60,x+22,y-60,x+26,y+60,x+12,y+118,x-12,y+118,x-26,y+60],i,3,true);line([x-70,y+96,x+70,y+96,x+70,y+114,x-70,y+114],i,3,true);line([x-40,y-64,x+40,y-64],i,4)}
          line([80,372,120,344,360,338,420,360,420,386,120,392],i,3,true);line([110,344,84,300,112,300,142,342],i,3);line([250,300,380,300],i,5);line([250,392,380,392],i,5);line([270,300,262,392],i,2);line([362,300,354,392],i,2);circle(300,418,18,i,3);line([424,330,424,410],i,4);text('BIPLANE    three views     1 / 48',96,482,20,i,'monospace')}
        else if(k===18){const s=g.createLinearGradient(0,0,0,512);s.addColorStop(0,'#2f6fb4');s.addColorStop(1,'#cfe4ee');g.fillStyle=s;g.fillRect(0,0,512,512);for(let i=0;i<70;i++){g.fillStyle='#ffffff'+(i%2?'2c':'48');g.beginPath();g.ellipse(r()*512,360+r()*110,30+r()*70,9+r()*20,0,0,6.3);g.fill()}
          g.save();g.translate(256,232);g.rotate(-.13);g.fillStyle='#f3f1ea';g.beginPath();g.moveTo(-206,4);g.quadraticCurveTo(-170,-24,-120,-25);g.lineTo(150,-27);g.quadraticCurveTo(206,-22,214,2);g.quadraticCurveTo(200,20,150,21);g.lineTo(-110,20);g.closePath();g.fill();g.fillStyle='#b5392b';g.fillRect(-196,0,404,5);g.beginPath();g.moveTo(-196,-8);g.lineTo(-222,-84);g.lineTo(-190,-84);g.lineTo(-140,-22);g.fill();g.fillStyle='#d8d6cf';g.beginPath();g.moveTo(34,8);g.lineTo(-74,104);g.lineTo(-46,106);g.lineTo(92,14);g.fill();g.fillStyle='#8b8f94';g.fillRect(-8,40,50,17);g.fillStyle='#28323c';for(let i=0;i<28;i++)g.fillRect(-140+i*10.6,-13,5,6);g.restore();text('THE  JET  AGE',128,472,38,'#23384e','Georgia, serif')}
        else if(k===19){paper('#ece2cd');text('How to fold a DART',88,56,34,colors[1],'Georgia, serif');for(let i=0;i<6;i++){const x=92+(i%3)*164,y=170+(i>2?190:0);g.save();g.translate(x,y);const c='#3d3940';if(i===0){line([-44,-66,44,-66,44,66,-44,66],c,3,true);g.setLineDash([7,6]);line([0,-66,0,66],c,2)}if(i===1){line([0,-66,44,-22,44,66,-44,66,-44,-22],c,3,true);line([-44,-22,0,-22,44,-22],c,2);line([0,-66,0,66],c,2)}if(i===2){line([0,-72,40,40,40,66,-40,66,-40,40],c,3,true);line([0,-72,0,66],c,2)}if(i===3){line([0,-72,24,66,-24,66],c,3,true);line([0,-72,0,66],c,2)}if(i===4){line([-10,-72,46,66,-10,66],c,3,true);line([-10,-72,12,66],c,2)}if(i===5){line([-62,30,64,-30,20,44,2,14],c,3,true);line([64,-30,2,14,-10,44],c,2)}g.setLineDash([]);g.restore();text(''+(i+1),x-60,y-76,22,colors[0],'Georgia, serif')}}
        else if(k===20){crayon([90,270,150,214,214,262,256,306,300,262,364,214,424,270],colors[1],8);crayon([230,300,256,352,282,300],colors[2],6);circle(256,292,16,colors[1],4);star(96,96,30,colors[2]);text('BIRD',206,470,44,colors[3])}
        else if(k===21){plane(270,250,1.05,-.5,colors[1],colors[0]);crayon([60,420,120,380,150,400,96,440],colors[2],9);crayon([40,452,104,408],colors[0],7);text('FASTER',178,474,44,colors[0])}
        else if(k===22){const s=g.createLinearGradient(0,0,0,512);s.addColorStop(0,'#e9b04a');s.addColorStop(.6,'#e2703a');s.addColorStop(1,'#7e2c2b');g.fillStyle=s;g.fillRect(0,0,512,512);for(let i=0;i<18;i++){g.fillStyle='#fff2c818';g.beginPath();g.moveTo(256,330);g.arc(256,330,460,i*.349,i*.349+.17);g.fill()}for(const [x,y,z] of [[256,236,1],[150,300,.7],[362,300,.7]]){g.save();g.translate(x,y);g.scale(z,z);g.fillStyle='#1f2b45';g.beginPath();g.moveTo(0,-74);g.lineTo(13,-20);g.lineTo(70,28);g.lineTo(70,40);g.lineTo(14,26);g.lineTo(10,56);g.lineTo(30,74);g.lineTo(-30,74);g.lineTo(-10,56);g.lineTo(-14,26);g.lineTo(-70,40);g.lineTo(-70,28);g.lineTo(-13,-20);g.closePath();g.fill();g.restore()}g.textAlign='center';text('AIR  SHOW',256,96,72,'#fff3d6','Impact, sans-serif');text('JULY 4     GATES OPEN AT 9',256,440,28,'#fff3d6','Georgia, serif');text('BRING A HAT',256,478,22,'#ffd99a','Georgia, serif');g.textAlign='left'}
        else{paper('#dfe8ee');const c=['Cirrus','Altocumulus','Cumulus','Stratus'];for(let j=0;j<4;j++){const y=64+j*104,s=g.createLinearGradient(0,y,0,y+88);s.addColorStop(0,'#3b78b8');s.addColorStop(1,'#a9cde4');g.fillStyle=s;g.fillRect(34,y,300,88);for(let i=0;i<70;i++){g.fillStyle='#ffffff'+(j===0?'30':'5a');g.beginPath();const x=50+r()*268;if(j===0)g.ellipse(x,y+16+r()*54,26,1.6,-.25,0,6.3);if(j===1)g.ellipse(50+(i%12)*24,y+18+Math.floor(i/12)*11,8,4.4,0,0,6.3);if(j===2){const q=(i%4)*70+64;g.arc(q+(r()-.5)*48,y+58-r()*28*(1-Math.abs(r()-.5)),11,0,6.3)}if(j===3)g.ellipse(x,y+40+r()*24,52,6,0,0,6.3);g.fill()}text(c[j],350,y+50,23,'#2a4258','Georgia, serif')}text('CLOUDS',36,46,34,'#8a2f22','Georgia, serif')}
      }else if(k===10){
        text('August    1996',52,73,57,'#823927','Georgia, serif')
        for(let j=0;j<=7;j++){
          line([25+j*66,135,25+j*66,471],'#665346',1)
          if(j<=5)line([25,135+67*j,487,135+67*j],'#645344',1)
        }
        for(let j=0;j<7;j++)text('SMTWTFS'[j],48+66*j,119,22,'#584231','serif')
        for(let day=1;day<=31;day++){
          const col=(day+3)%7,row=Math.floor((day+3)/7)
          const x=47+col*66,y=178+67*row
          text(''+day,x,y,25,col===0?'#8d2b22':'#483823','serif')
          if(day<31)crayon([x-16,y+9,x+33,y-30],'#8a3229',2)
          if(day===31)circle(x+11,y-13,28,colors[0],4)
        }
      }else if(k===11||k===12){
        g.fillStyle=k===11?'#314868':'#e5dabe';g.fillRect(0,0,512,512)
        const ink=k===11?'#efe7c6':'#585651'
        for(let i=0;i<42;i++){line([0,12*i,512,12*i],ink+'44',1);line([12*i,0,12*i,512],ink+'33',1)}
        text('ORBITER   /   SIDE VIEW',26,54,24,ink,'monospace')
        g.save();g.translate(2,11);g.rotate(-.09)
        for(const y of [199,336]){
          line([48,y,68,y-66,122,y-61,140,y-26,369,y-22,399,y-13,417,y-4,418,y+8,146,y+12,47,y],ink,3)
          line([128,y,167,y-11,218,y+3,126,y+11,118,y],ink,2)
          line([377,y-18,365,y-4,396,y-4,394,y-14],ink,2)
          line([55,y+22,410,y+22],ink,1)
          for(let j=0;j<17;j++)line([61+j*21,y+17,61+j*21,y+27],ink,1)
        }
        g.restore();text('OV-102       1 / 144',176,463,24,ink,'monospace')
      }else if(k===15){
        g.fillStyle='#293350';g.fillRect(0,0,512,512)
        for(let j=0;j<319;j++)circle(r()*512,r()*512,r()*1.52,'#efe8dd',.94)
        for(let j=0;j<7;j++)circle(258,250,45+j*30,'#d6ac84',.95)
        text('THE  SOLAR  SYSTEM',66,475,26,'#f2deac','serif')
        for(let j=0;j<7;j++){const a=r()*6.28,R=45+j*30;g.fillStyle=colors[j%5];g.beginPath();g.arc(258+R*Math.cos(a),250+R*Math.sin(a),6+r()*11,0,Math.PI*2);g.fill()}
      }else{
        if(k!==9)body(k,colors[k%4])
        else{
          for(let i=0;i<4;i++)circle(247+r()*7,243+r()*6,107+i,colors[1],2.4)
          crayon([147,212,183,175,223,170,212,245,250,267,228,294,220,316,180,242,158,254],colors[3])
          crayon([270,173,324,197,351,244,323,260,293,233,278,209,295,202],colors[3])
          g.strokeStyle=colors[0];g.lineWidth=3;g.beginPath();g.ellipse(250,244,225,107,.65,0,Math.PI*2);g.stroke()
        }
        for(let i=0;i<7;i++){let x=r()*435+32,y=r()*372+91;if(Math.abs(x-250)>112||Math.abs(y-242)>122)star(x,y,17+r()*15,colors[(k+i)%6])}
        const msg=['MY MOON SHIP','TO MARS','LIFT OFF!','1 ORBIT'][k-6]
        text(msg,34,56,33,colors[k%4])
      }
      for(let j=0;j<11035;j++){g.fillStyle=j%2?'#ffffef18':'#260d051b';g.fillRect(r()*512,r()*512,r()*2,1)}
      g.restore()
    }
  })
}
function faceClock(scene,b){
  const x=-2.685,y=2.264,z=-.106
  b.cyl(0x784424,x,y,z,.245,.245,.109,'wood',[0,0,-Math.PI/2],8)
  b.cyl(0xbb9054,x+.061,y,z,.224,.224,.014,'steel',[0,0,-Math.PI/2],8)
  const dial=canvasMap(512,512,g=>{
    g.fillStyle='#e8d8b8';g.fillRect(0,0,512,512)
    g.translate(256,256);g.textAlign='center';g.textBaseline='middle';g.font='bold 47px Georgia'
    for(let i=0;i<60;i++){
      g.save();g.rotate(Math.PI*i/30);g.fillStyle='#443124'
      g.fillRect(-2,-246,i%5===0?6:3,i%5===0?22:9);g.restore()
      if(i%5===0)g.fillText(i/5||12,195*Math.sin(i*Math.PI/30),-195*Math.cos(i*Math.PI/30))
    }
    g.font='italic 19px Georgia';g.fillText('Westfield',0,-87)
  })
  const obj=b.add(new T.CircleGeometry(.213,54),new T.MeshStandardMaterial({map:dial,roughness:.473}))
  obj.rotation.y=Math.PI/2;obj.position.set(x+.071,y,z);obj.receiveShadow=true
  obj.name='Westfield · dial'
  const axle=new T.Group()
  axle.position.set(x+.073,y,z);axle.rotation.y=Math.PI/2;scene.add(axle)
  const hands=[[.106,.013,.002],[.15,.008,.006],[.178,.003,.010]].map(([len,w,d],i)=>{
    const tail=i===2?.04:.014
    const g=new T.BoxGeometry(w,len+tail,.0023).translate(0,(len-tail)*.5,0)
    const m=new T.MeshStandardMaterial({name:'Enamel',color:i===2?0xa4322a:0x302721,roughness:.276})
    const hand=new T.Mesh(g,m)
    hand.position.z=d;hand.receiveShadow=true
    hand.name=['Hour hand','Minute hand','Quartz seconds'][i]
    axle.add(hand)
    return hand
  })
  b.bulb(0x9b6431,[x+.088,y,z],[.004,.009,.009],'steel')
  return t=>{
    const sec=16920+t
    hands[0].rotation.z=-Math.PI*sec/21600
    hands[1].rotation.z=-Math.PI*sec/1800
    hands[2].rotation.z=-Math.PI*Math.floor(sec)/30
  }
}

export async function clippings(scene,tex,air){
  const [launch,planet]=await Promise.all(['sts078-s-009.jpg','as17-148-22727.jpg'].map(f=>picture('bedroom/'+f).then(i=>new T.Texture(i))))
  const map=atlas(tex,launch,planet)
  launch.dispose();planet.dispose()
  const papers=[],b=objects(scene,'Pins, tabs and clock'),r=random(855)
  function add(base,w,h,idx,roll=0,tape=true,free=false){
    const g=new T.PlaneGeometry(w,h,12,12),p=g.attributes.position,uv=g.attributes.uv
    const tug=new Float32Array(2*p.count)
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i),v=uv.getY(i)
      const corner=Math.pow(Math.abs(u-.5)*2,2.6)
      tug[2*i]=free?(base[1]>.1&&base[1]<.77?0:base[1]>.77?.013:.017)*corner*v*v:(.014+.013*corner)*(1-v)**3
      tug[2*i+1]=base[0]*11+base[2]*1.9+u*2.8+v*1.2
      const lift=(.008*Math.sin(5*u+roll*7)+.012)*Math.pow(1-v,5)+.004*Math.cos(u*6+v*8)+.0014*Math.sin(u*24)
      p.setZ(i,free?.0005+.0012*(1+Math.cos(5*u+2*v))*Math.pow(v,4):.008+lift)
      uv.setXY(i,((idx%4)+.002+.996*u)/4,1-(Math.floor(idx/4)+.998-.996*v)/6)
    }
    g.setAttribute('tug',new T.BufferAttribute(tug,2))
    g.computeVertexNormals()
    const rot=new T.Euler(free?-Math.PI/2:0,base[3],roll,'YXZ')
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(rot).setPosition(...base.slice(0,3)))
    papers.push(g)
    if(tape){
      b.at(base.slice(0,3),[0,base[3],roll,'YXZ'],1,()=>{
        for(let s of [-1,1]){
          const a=s*(r()-.5)
          const x=s*w*(.35+r()*.09)
          if(r()>.5&&w>.34){
            b.box(0xd5b376,x,h*.482,.0135,.063,.019,.0013,0,'fabric',[0,0,a])
          }else b.bulb(r()>.44?0xad3424:0xcf9635,[x,h*.44,.0130],.0058,'polish')
        }
      })
    }
  }
  function left(z,y,w,h,i,k=0){add([-2.7412,y,z,Math.PI/2],w,h,i,k)}
  function right(z,y,w,h,i,k=0){add([2.7412,y,z,-Math.PI/2],w,h,i,k)}
  left(-.012,1.642,.548,.609,18,-.027)
  left(-.829,2.026,.858,1.018,2,.026)
  left(-1.644,2.624,.228,.154,20,-.057)
  left(-.529,1.297,.329,.272,16,-.064)
  left(-.976,1.301,.403,.271,21,.09)
  left(-1.544,1.916,.426,.464,22,-.046)
  left(-1.811,1.543,.236,.291,19,.062)
  left(-1.397,1.518,.296,.251,23,-.128)
  left(-2.177,1.814,.393,.62,17,.087)
  left(-2.192,1.274,.378,.391,10,-.025)
  left(-1.617,2.335,.284,.214,20,.156)
  right(-1.335,2.026,.376,.55,18,.08)
  right(-1.341,1.589,.269,.214,19,-.11)
  right(-1.367,1.332,.201,.208,16,.08)
  right(1.885,1.83,.528,.711,22,-.021)
  right(2.541,2.133,.561,.716,17,.086)
  right(2.984,1.455,.392,.489,23,-.13)
  right(2.196,1.253,.421,.253,21,.076)
  for(const [x,y,w,h,i,roll] of [[2.083,1.841,.326,.272,6,.051],[2.463,1.722,.321,.438,12,-.113],[2.095,1.507,.303,.207,7,-.11],[2.265,2.21,.285,.23,5,.12],[-2.127,1.514,.356,.409,4,.064],[-2.203,2.106,.462,.487,15,-.03]])add([x,y,-3.7622,0],w,h,i,roll)
  for(const [x,y,w,h,i,roll] of [[.1,1.591,.968,.751,17,.031],[-.769,1.722,.589,.784,23,-.055],[-.789,1.104,.377,.279,16,.047],[.932,1.221,.286,.379,22,.039],[-1.534,1.481,.393,.407,21,-.077]])add([x,y,4.2858,Math.PI],w,h,i,roll)
  for(const [z,y,w,h,i] of [[-4.82,1.69,.791,.625,0],[-6.362,2.464,.431,.309,9],[-8.28,1.76,.483,.708,3],[-8.997,1.47,.401,.334,7],[-9.792,1.546,.638,.571,15],[-10.562,1.618,.721,.843,1],[-13.984,1.462,1.032,.834,11]])left(z,y,w,h,i,(r()-.5)*.155)
  for(const [z,y,w,h,i] of [[-4.907,1.565,.638,.795,0],[-8.205,2.363,.362,.436,4],[-9.322,2.269,.391,.421,6],[-11.998,1.474,.724,.698,3]])right(z,y,w,h,i,.08)
  // With the book open, the unassembled wing rests on a child's drawing,
  // and a few old pages are already on the floor under the half-open drawer.
  for(const [x,y,z,w,h,i,a] of [[1.934,.767,-1.697,.23,.297,11,-1.125],[1.927,.770,-1.593,.204,.274,8,-1.596],[1.807,.773,-1.649,.209,.285,7,-1.483],[1.646,.471,-1.672,.148,.184,12,-1.326],[1.262,.0221,-1.017,.213,.279,12,-.82],[1.297,.025,-.948,.2,.258,6,-1.257],[-1.071,.023,1.706,.195,.224,15,.245],[-1.856,.703,1.609,.106,.114,14,.772],[-.901,.025,1.691,.21,.237,3,-.412]])add([x,y,z,a],w,h,i,0,false,true)
  const clock=faceClock(scene,b);b.finish()
  const m=new T.MeshStandardMaterial({map,roughness:.723,metalness:0,side:T.DoubleSide,shadowSide:T.DoubleSide})
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,air.uniforms)
    shader.vertexShader='attribute vec2 tug;uniform vec4 jet;uniform vec3 inlet;uniform float uSec;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 rel=position-inlet;
      float dz=dot(rel,jet.xyz);
      float r=.441+.404*max(0.,dz);
      vec3 ortho=rel-jet.xyz*dz;
      // A jet spreading over the worktop entrains the warm air along it.
      float spread=mix(.45,1.,smoothstep(.03,.77,position.y));
      float air=jet.w*smoothstep(-.13,.14,dz)*exp(-dot(ortho*vec3(1.,.7,1.),ortho)/(r*r))*spread/(1.+.18*dz*dz);
      float flap=.5+.41*sin(uSec*6.24+tug.y-dz*2.18)+.09*sin(uSec*13.41+tug.y);
      transformed+=normal*tug.x*(.085+air*1.335)*flap;
    `)
  }
  m.customProgramCacheKey=()=>'pin-at-top'
  const obj=new T.Mesh(mergeGeometries(papers),m)
  papers.forEach(g=>g.dispose());obj.castShadow=obj.receiveShadow=true
  obj.name='Clippings · boyhood flights, August 1996'
  scene.add(obj)
  return clock
}
