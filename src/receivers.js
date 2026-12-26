import {printed, words as label} from './sceneText.js'
import * as T from 'three'
import {objects} from './objects.js'
import {random} from './plan.js'

// Tube centres, measured from the left/right edges of the cabinetry.  In the
// light transport scene a simplified housing and the luminous face of the tube
// keep screen spill on the desk, wall, and adjacent machines.
const channels={
  blue:[.34,1.6,3.2],snow:[1.54,2.29,2.68],warning:[2.2,.32,.14],
  portrait:[.42,.65,.75],bars:[1.43,1.22,1.45],clock:[.22,1.57,1.18],off:[0,0,0]
}
export function receiver(p,x,y,z,a,size,channel,cream=false){
  const spec={kind:'tv',x,y,z,a,size,channel,cream}
  p.extras.push(spec)
  const mat='tube-'+channel,caseMat=cream?'oatPlastic':'coalPlastic'
  if(!p.materials[mat])p.material(mat,0x121819,'plain',.22,0,channels[channel])
  if(!p.materials[caseMat])p.material(caseMat,cream?0xbbae92:0x2c3436,'paint')
  const before=p.faces.length
  p.trim(caseMat,[0,.407,-.012],[.99,.795,.686],{proxy:true})
  p.trim(mat,[-.034,.445,.363],[.794,.596,.019],{proxy:true,show:'Z'})
  for(const f of p.faces.slice(before))for(const q of f.p){
    const [i,j,k]=q.map(v=>v*size)
    q[0]=x+i*Math.cos(a)+k*Math.sin(a)
    q[1]=y+j;q[2]=z-i*Math.sin(a)+k*Math.cos(a)
  }
}
function broadcast(channel){
  return printed(512,384,(g,w,h)=>{
    const rng=random(2008)
    const text=(s,x,y,size,c='#e8ffff')=>{
      g.font='600 '+size+'px "Courier New",monospace'
      g.textAlign='center';g.fillStyle=c;g.fillText(s,x,y)
    }
    const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
    rect('#060d11',0,0,w,h)
    if(channel==='blue'){
      const grad=g.createLinearGradient(0,0,0,h)
      for(const [t,c] of [[0,'#243d5b'],[.22,'#338fca'],[.57,'#104876'],[.652,'#5d9dc6'],[.67,'#2d6387'],[.9,'#13273f'],[1,'#192b3f']])grad.addColorStop(t,c)
      rect(grad,0,0,w,h)
      for(let i=0;i<360;i++)rect('rgba(154,225,255,'+rng()*.35+')',rng()*w,254+Math.pow(rng(),2.7)*130,9+rng()*74,rng()*2)
      const moon=g.createRadialGradient(340,159,1,340,159,73)
      moon.addColorStop(0,'#ffffff');moon.addColorStop(.085,'#e0fbff');moon.addColorStop(.17,'#65d9ff');moon.addColorStop(1,'#76dfff00')
      rect(moon,230,70,224,220)
    }
    if(channel==='warning'){
      rect('#7c090a',0,0,w,h);rect('#ce2020',0,54,w,79)
      text(label('緊急','E M E R G E N C Y','緊急'),256,106,34);text(label('廣播系統','BROADCAST SYSTEM','放送システム'),256,173,29)
      text(label('請  留  在  原  地','STAY WHERE YOU ARE','その場を動かないでください'),256,229,30);text(label('請勿調整電視','DO NOT ADJUST YOUR SET','テレビを調整しないでください'),256,297,21)
      text('CH 08     03 : 17 : 58',256,344,20)
    }
    if(channel==='bars'){
      ;['#fffcec','#f3da37','#06edeb','#27e258','#da24e8','#f11927','#1720da'].forEach((c,i)=>rect(c,i*w/7,0,w/7+1,h*.705))
      for(let i=0;i<11;i++)rect('hsl(0 0% '+i*9+'%)',i*w/11,h*.705,w/11+1,40)
      text(label('測試   ￭   頻道 08','TEST   ￭   CHANNEL  08','テスト   ￭   チャンネル 08'),256,354,25)
    }
    if(channel==='portrait'){
      // Original, drawn from a handful of soft pools of phosphor light.
      function oval(x,y,a,b,c,d){
        g.save();g.translate(x,y);g.scale(a,b)
        const r=g.createRadialGradient(-.25,-.18,.015,0,0,1)
        r.addColorStop(0,c);r.addColorStop(.5,d);r.addColorStop(1,'#04070a00')
        rect(r,-1,-1,2,2);g.restore()
      }
      oval(263,198,131,188,'#d4d7dd','#858f91')
      oval(243,124,103,69,'#cfdbd9','#a3a6a8')
      for(let s of [-1,1]){
        oval(260+s*43,172,45,25,'#000205','#0e1a21')
        oval(251+s*43,168,8,6,'#d1ffff','#608787')
      }
      oval(256,205,25,46,'#fafff2','#aab5b2')
      oval(261,255,55,16,'#000205','#182228')
      text(label('播放 ▸','PLAY ▸','再生 ▸'),88,60,24);text('00:04:11',393,344,21)
    }
    if(channel==='clock'){
      for(let j=0;j<12;j++)rect('#19393c',35,43+j*25,442,1)
      for(let i=0;i<16;i++)rect('#19393c',45+i*28,42,1,278)
      g.strokeStyle='#51e7be';g.lineWidth=3;g.beginPath()
      for(let x=42;x<471;x++)g.lineTo(x,190+(.15+rng()*.31)*78*Math.sin(x*.11)+40*Math.sin(x*.027))
      g.stroke()
      text(label('音訊 / 線路 B','AUDIO / LINE  B','音声 / 回線 B'),165,80,23,'#72ecba');text('03 : 17 : 58',320,303,32,'#83e8b3')
    }
    if(channel==='snow')rect('#9aaebc',0,0,w,h)
  })
}

function glass(spec,t){
  const {channel}=spec
  const code=Object.keys(channels).indexOf(channel)
  const map=broadcast(channel)
  const m=new T.ShaderMaterial({
    name:'Phosphor '+channel,uniforms:{feed:{value:map},t,program:{value:code}},
    vertexShader:`
      varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      uniform sampler2D feed;uniform float t,program;varying vec2 v;
      float sq(float x){return x*x;}
      float r(vec2 q){
        vec3 p=fract(q.xyx*vec3(.1031,.11369,.13787));
        p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);
      }
      void main(){
        vec2 c=v*2.-1.,uv=v+.017*c*dot(c,c);
        float f=floor(t*23.976),row=floor(v.y*212.);
        float noise=r(floor(v*vec2(381.,232.))+f);
        float band=fract(1.-v.y+t*.173);
        float jump=exp(-sq((band-.87)*29.));
        float tear=pow(r(vec2(row,f)),8.);
        uv.x+=(r(vec2(f,row))-.5)*(.002+jump*.074+tear*.015);
        uv.x+=.003*sin(uv.y*44.+t*.42);
        uv=clamp(uv,.001,.999);
        vec3 sig=texture2D(feed,uv).rgb;
        sig.r=texture2D(feed,uv+vec2(.003,0.)).r;
        sig.b=texture2D(feed,uv-vec2(.004,0.)).b;
        if(program==1.)sig=vec3(.43,.64,.79)*pow(noise,1.75)*2.;
        if(program==3.)sig=mix(sig,vec3(noise*.4),.21+.13*sin(t*1.4));
        sig+=vec3(noise-.5)*(.047+.15*jump)+jump*.07;
        float stripe=1.-.23*(1.-smoothstep(.24,.82,fwidth(v.y)*187.))*(.5+.5*cos(v.y*1175.));
        float corner=smoothstep(.96,1.14,length(pow(abs(c),vec2(5.))));
        vec3 phosphor=max(sig,vec3(0.))*stripe*(1.-.33*dot(c,c))*mix(2.95,1.82,step(.5,program));
        if(program==6.)phosphor=vec3(.004,.01,.011);
        vec2 refl=(v-vec2(.27,.85))*vec2(1.,4.3);
        phosphor+=.059*exp(-dot(refl,refl)*13.);
        gl_FragColor=vec4(mix(phosphor,vec3(.004),corner),1.);
      }`
  })
  const g=new T.PlaneGeometry(.802,.602,32,24),pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i)/.401,y=pos.getY(i)/.301
    pos.setXYZ(i,x*.401*(1-.035*y*y),y*.301*(1-.035*x*x),.016+.045*(1.-x*x*.56-y*y*.44))
  }
  g.computeVertexNormals()
  return {g,m}
}
export function receivers(scene,p){
  const b=objects(scene,'Video receiver'),time={value:0}
  const {box,at,cyl,add}=b
  for(const spec of p.extras.filter(o=>o.kind==='tv')){
    const {x,y,z,a,size,cream}=spec
    at([x,y,z],a,size,()=>{
      const body=cream?0xc5b89a:0x333b3d,rim=cream?0xe7dabc:0x566164,shadow=cream?0x665f4f:0x151b1e
      box(body,0,.416,-.098,.94,.777,.569,.054)
      box(body,0,.421,.191,1,.793,.329,.042)
      box(rim,0,.419,.34,.973,.76,.041,.019)
      box(shadow,-.034,.455,.362,.852,.651,.027,.013)
      box(0x0d1619,-.034,.455,.373,.823,.624,.018,.009,'polish')
      const {g,m}=glass(spec,time)
      const screen=add(g,m)
      screen.translateX(-.034*size);screen.translateY(.455*size);screen.translateZ(.373*size)
      screen.name='CRT / '+spec.channel;screen.userData.signal=true
      for(let side of [-1,1]){
        box(shadow,side*.343,.022,.081,.165,.044,.413,.008)
        for(let i=0;i<13;i++)
          box(shadow,side*.47,.652,-.31+i*.021,.005,.12,.008)
      }
      for(let i=0;i<26;i++)box(shadow,.425,.297+i*.017,.364,.056,.005,.008)
      for(let i=0;i<7;i++)box(shadow,-.04+i*.045,.086,.366,.027,.019,.014)
      box(shadow,-.325,.084,.364,.15,.024,.006)
      box(0x101617,.358,.153,.369,.188,.036,.017,.006)
      cyl(shadow,.412,.083,.37,.026,.026,.043,'steel',[Math.PI/2,0,0])
      cyl(spec.channel==='off'?0xee390e:0x84f8b2,.313,.087,.369,.008,.008,.012,'lit',[Math.PI/2,0,0],10)
    })
  }
  b.finish()
  return t=>{time.value=t}
}
