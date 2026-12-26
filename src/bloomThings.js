import {printed, words as label, t as translateScene, language as locale} from './sceneText.js'
import * as T from 'three'
import {LatheGeometry} from 'three'
import {one,thing,skin} from './things.js'
import {scan} from './surface.js'
import {plume} from './fire.js'
import {merged} from './interior.js'
import {box,rod} from './railcar.js'
import {SHEET} from './notices.js'

// What stands about in the gallery. It all belongs to one person, who was here this morning.
// Where she walks: from door to door, never straight, and off to whatever she looks after.
export const way=z=>.55*Math.sin(z*.31+.6)+.22*Math.sin(z*.83)
export const SPARED=[.24,.30],STOOL=[-2.36,-13.25],CHAIR=[1.52,-16.55],TABLE=[1.70,-17.22],SUPPORT=[1.34,-19.28]
const BY=[[[way(-1.6),-1.6],[-2.75,-2]],[[way(-5.6),-5.6],[-2.75,-6]],[[way(-12.7),-12.7],[STOOL[0]+.4,STOOL[1]+.1],[-2.7,-14.1]],[[way(-15.9),-15.9],[CHAIR[0]-.45,CHAIR[1]+.25]],[[way(-18.4),-18.4],[TABLE[0]-.62,TABLE[1]-.22]]]
const near=(x,z,[a,b],[c,d])=>{const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));return Math.hypot(x-a-u*t,z-b-v*t)}
// how far the nearest place is where feet have been
export const trodden=(x,z)=>{let d=Math.abs(x-way(z));for(const l of BY)for(let i=1;i<l.length;i++)d=Math.min(d,near(x,z,l[i-1],l[i])+.06);return d}
const legs=[];for(const [cx,cz,r] of [[...CHAIR,.21],[...TABLE,.20],[...STOOL,.15]])legs.push([cx,cz,r])
// nothing grows under a chair that is sat on, and before the pots it stays low: she still goes there
const LOW=[[-3.0,-5.72,.34],[-3.0,-2.0,.30]]
// where the long end of the ribbon on the door has come to lie, and how high on what it lies on. What is under it is weighed down
export const RIBBON=[[.148,.018,-19.885],[.172,.016,-19.78],[.250,.019,-19.665],[.375,.016,-19.585],[.470,.017,-19.465]]
const under=(x,z)=>{if(z>-17.6||x<-.4||x>1.6)return 9;let d=9;for(let i=1;i<RIBBON.length;i++){const [a,,b]=RIBBON[i-1],[c,,e]=RIBBON[i];d=Math.min(d,near(x,z,[a,b],[c,e]))}return d}
export const kept=(x,z)=>under(x,z)<.085||legs.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.03)||Math.hypot(x-SPARED[0],z-SPARED[1])<.95||z>-.35&&x>2.1||z>1.2||Math.hypot(x-SUPPORT[0],z-SUPPORT[1])<.13
export const pressed=(x,z)=>{let k=1;for(const [a,b,r] of legs)k=Math.min(k,Math.max(0,(Math.hypot(x-a,z-b)-r)/.62));for(const [a,b,r] of LOW)k=Math.min(k,Math.max(-.45,(Math.hypot(x-a,z-b)-r)/.5));return Math.min(k,Math.max(.12,(Math.hypot(x-SUPPORT[0],z-SUPPORT[1]-.12)-.10)/.75),Math.max(-.40,(under(x,z)-.12)/.42))}

// A plain material with the marks of use, taken from the thing's own shape so that it goes with it
function worn(name,color,roughness,metalness,{pic='lime',size=.3,tone=.5,gloss=.35,code='',...extra}={}){
  const m=new T.MeshStandardMaterial({name,color,roughness,metalness,shadowSide:T.DoubleSide,...extra})
  m.onBeforeCompile=s=>{
    s.uniforms.uPic={value:scan(pic)}
    s.vertexShader='varying vec3 vOwn,vOwnN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOwn=position;vOwnN=normal;')
    s.fragmentShader='varying vec3 vOwn,vOwnN;uniform sampler2D uPic;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec3 an_=abs(vOwnN);vec2 on_=an_.y>max(an_.x,an_.z)?vOwn.xz:an_.x>an_.z?vOwn.zy:vOwn.xy;on_/=${size.toFixed(3)};
      vec3 pic_=texture2D(uPic,on_).rgb*.62+texture2D(uPic,on_.yx*3.1+.3).rgb*.38-.5;
      diffuseColor.rgb*=1.+${tone.toFixed(2)}*pic_.r;float roughnessFactor=clamp(roughness+${gloss.toFixed(2)}*pic_.g,.05,1.);${code}`)
  }
  m.customProgramCacheKey=()=>'worn-'+pic+size+tone+gloss+code.length;return m
}
const lathe=(p,n=56)=>new LatheGeometry(p.map(q=>new T.Vector2(...q)),n)
const tube=(p,r,n=40,k=8)=>new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q=>new T.Vector3(...q)),false,'centripetal'),n,r,k)

// A sheet torn off a pad, written on in pencil by someone who learnt to write with a brush.
function sheet(){
  return printed(640,900,g=>{let s=23;const r=()=>(s=(s*16807)%2147483647)/2147483647
  g.fillStyle='#f3eedf';g.fillRect(0,0,640,900);for(let i=0;i<700;i++){g.fillStyle='rgba(110,90,60,'+.05*r()+')';g.fillRect(r()*640,r()*900,2*r()+1,2*r()+1)}
  g.strokeStyle='rgba(120,140,150,.28)';g.lineWidth=1.5;if(locale==="zh-Hant")for(let i=0;i<9;i++){const x=92+i*57;g.beginPath();g.moveTo(x,60);g.lineTo(x,850);g.stroke()}
  g.textAlign='center';g.textBaseline='middle'
  if(locale!=='zh-Hant'){
    g.font='32px Georgia,serif';g.fillStyle='#414044'
    SHEET.forEach((line,i)=>g.fillText(translateScene(line),320,90+i*56,540))
  }else SHEET.forEach((t,i)=>{let y=120+16*r();[...t].forEach(k=>{g.save();g.translate(577-i*57+4*(r()-.5),y);g.rotate(.07*(r()-.5));g.fillStyle='rgba(62,60,62,'+(.74+.2*r())+')';g.font=(47+4*r())+'px "DFKai-SB","BiauKai","Kaiti TC","KaiTi","STKaiti","Noto Serif TC",serif';g.fillText(k,0,0);g.restore();y+=58+5*r()})})
  // and the small white one, next to the last line
  g.strokeStyle='rgba(66,64,66,.8)';g.lineWidth=2;g.translate(118,640);for(let i=0;i<15;i++){g.save();g.rotate(i/15*6.283+.12*r());g.beginPath();g.moveTo(-3,-12);g.bezierCurveTo(-8,-26,-6,-42,0,-46-5*r());g.bezierCurveTo(7,-41,8,-26,3,-12);g.stroke();g.restore()}
  g.beginPath();g.arc(0,0,10,0,7);g.stroke();g.beginPath();g.moveTo(1,12);g.bezierCurveTo(8,70,-10,110,4,170);g.moveTo(0,110);g.bezierCurveTo(-28,96,-38,78,-48,80);g.bezierCurveTo(-38,108,-20,112,0,112);g.stroke()
  })
}
// Two pages of a book left open. Tao Yuanming, about 406: the first of the poems on returning to the fields.
const POEM='少無適俗韻　性本愛丘山　誤落塵網中　一去三十年　羈鳥戀舊林　池魚思故淵　開荒南野際　守拙歸園田　方宅十餘畝　草屋八九間　榆柳蔭後簷　桃李羅堂前　曖曖遠人村　依依墟里煙　狗吠深巷中　雞鳴桑樹顛　戶庭無塵雜　虛室有餘閒　久在樊籠裡　復得返自然'.split('　')
function pages(){
  return printed(1024,760,g=>{const serif='"Noto Serif TC","Songti TC","Source Han Serif TC","PMingLiU",serif'
  g.fillStyle='#e9e0c9';g.fillRect(0,0,1024,760)
  let s=5;const r=()=>(s=(s*16807)%2147483647)/2147483647
  for(let i=0;i<900;i++){g.fillStyle='rgba(120,90,50,'+.05*r()+')';g.fillRect(r()*1024,r()*760,1+2*r(),1+2*r())}
  g.fillStyle='#2b2620';g.textAlign='center';g.textBaseline='middle'
  const line=(t,x,y,q)=>[...t].forEach((k,i)=>{g.font='500 '+q+'px '+serif;g.fillText(k,x,y+i*q*1.18)})
  // read from the right: the title, then two lines of verse to a column
  if(locale!=='zh-Hant'){
    const verse=label('',
      'Back to the Fields · Tao Yuanming|I was never one for worldly ways.|My heart was always in the hills.|I stumbled into the dusty net|and thirty years slipped by.|A caged bird longs for its old wood,|a pond fish for its native pool.|I break ground in the southern fields,|a simple man come home to farm.|Ten mu and a little more,|eight or nine rooms under thatch.|Elm and willow shade the eaves,|peach and plum stand by the door.|A village fades into the distance,|smoke curls above its roofs.|Dogs bark deep down the lane,|a cock crows high in the mulberry.|No worldly bustle at my gate,|in these bare rooms, time to spare.|So long behind the bars,|now free to live as I was born.|II|Few visitors out here in the fields,|few wheels in this narrow lane.|By day I close my gate of twigs.|No worldly thought enters the room.|Sometimes through the village|we part the grass to visit friends.|We have no idle talk to trade,|only news of mulberry and hemp.|Day by day the plants grow tall,|day by day my fields spread wide.|I fear the frost and sleet will come|and lay them low among the weeds.',
      '田園に帰る　陶淵明|幼い頃から世になじめず|山や丘を愛してきた。|ふと浮世の網にかかり|気づけば三十年。|籠の鳥は昔の森を恋い|池の魚はもとの淵を思う。|南の野を切り開き|不器用なまま畑に帰る。|屋敷は十畝あまり|茅葺きの家は八、九間。|楡と柳が裏の軒を覆い|桃と李が家の前に並ぶ。|遠くの村はかすみ|炊煙がゆるやかにたなびく。|路地の奥で犬が吠え|桑の梢で鶏が鳴く。|庭に世の煩いはなく|がらんとした部屋に暇がある。|長い籠暮らしを終えて|また自然に帰れた。|その二|野には人の訪れもまれで|袋小路に車の音もない。|昼も柴の戸を閉じれば|静かな部屋に雑念もない。|時には村の片隅で|草を分けて行き交う。|会っても余談はなく|桑と麻の育ちを語るだけ。|桑も麻も日々伸びて|私の畑も日々広がる。|ただ霜やあられに遭い|雑草とともに散るのが怖い。').split('|')
    verse.forEach((v,i)=>{g.font='22px Georgia,serif';g.fillText(v,i<21?256:768,i<21?90+i*29:110+(i-21)*44,400)})
    for(const x of [36,548])g.strokeRect(x,52,440,650)
    return
  }
  line('歸園田居' ,958,86,27);line('陶淵明',918,128,17)
  POEM.forEach((t,i)=>{const col=Math.floor(i/2);line(t,866-col*33-(col>7?104:0),84+(i%2)*292,21)})
  g.strokeStyle='#8f8368';g.lineWidth=1;for(const x of [36,548])g.strokeRect(x,52,440,650)
  // the second of the poems, on the page that has been turned to
  line('其二',462,86,24);'野外罕人事　窮巷寡輪鞅　白日掩荊扉　虛室絕塵想　時復墟曲中　披草共來往　相見無雜言　但道桑麻長　桑麻日已長　我土日已廣　常恐霜霰至　零落同草莽'.split('　').forEach((t,i)=>line(t,400-Math.floor(i/2)*44,84+(i%2)*292,21))
  })
}
function book(){
  const W=.128,H=.190,N=18,P=[],U=[],I=[]
  // each side rises out of the fold and then lies down
  const rise=u=>.0165*Math.sin(Math.PI*Math.min(1,u*1.18+.10))**.8*(1-.55*u)+.004
  for(const s of [-1,1])for(let i=0;i<=N;i++)for(const v of [0,1]){const u=i/N;P.push(s*(W*u),rise(u),(v-.5)*H);U.push(.5+s*u*.5,1-v)}
  for(const o of [0,2*(N+1)])for(let i=0;i<N;i++){const a=o+2*i;o?I.push(a,a+1,a+2,a+2,a+1,a+3):I.push(a,a+2,a+1,a+2,a+3,a+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv1',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals()
  const side=[];for(const s of [-1,1])for(const v of [-1,1])for(let i=0;i<N;i++){const a=i/N,b=(i+1)/N,q=[[s*W*a,0],[s*W*b,0],[s*W*b,rise(b)],[s*W*a,rise(a)]].map(([x,y])=>new T.Vector3(x,y,v*H/2)),f=new T.BufferGeometry().setFromPoints(s*v>0?[q[0],q[1],q[2],q[0],q[2],q[3]]:[q[0],q[2],q[1],q[0],q[3],q[2]]);f.computeVertexNormals();side.push(f)}
  for(const s of [-1,1]){const f=new T.PlaneGeometry(H,rise(1)).rotateY(s*Math.PI/2).translate(s*W,rise(1)/2,0);side.push(f)}
  for(const f of side)if(!f.attributes.uv)f.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(f.attributes.position.count*2),2))
  return {leaves:g,block:merged(side),cover:merged([box(-W-.004,-.004,-.003,0,-H/2-.004,H/2+.004,.001),box(.004,W+.004,-.003,0,-H/2-.004,H/2+.004,.001),box(-.005,.005,-.0035,-.001,-H/2-.004,H/2+.004)])}
}
function glasses(){
  const rim=s=>{const o=[];for(let i=0;i<=30;i++){const a=i/30*Math.PI*2;o.push([s*.0305+.0225*Math.cos(a),.0175*Math.sin(a)*(Math.sin(a)>0?.92:1.02),0])}return tube(o,.0011,60,7)}
  const arm=s=>tube([[s*.0530,.006,0],[s*.0560,.006,-.004],[s*.0572,.006,-.045],[s*.0560,.004,-.100],[s*.0545,-.010,-.128],[s*.0535,-.022,-.138]],.0012,40,7)
  return {frame:merged([rim(-1),rim(1),tube([[-.0085,.004,0],[0,.0085,.0015],[.0085,.004,0]],.0011,14,7),arm(-1),arm(1)]),
    lens:merged([-1,1].map(s=>new T.CircleGeometry(.0222,30).scale(1,.80,1).translate(s*.0305,0,0)))}
}
const bitten=()=>{const s=new T.Shape(),R=.031;s.moveTo(R,0);s.absarc(0,0,R,0,Math.PI*1.12,false)
  // teeth
  const a=[Math.cos(Math.PI*1.12)*R,Math.sin(Math.PI*1.12)*R],b=[R,0];for(let i=1;i<=5;i++){const t=i/5,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,q=t-.1;s.quadraticCurveTo(a[0]+(b[0]-a[0])*q+.0015,a[1]+(b[1]-a[1])*q+.0068,x,y)}
  return new T.ExtrudeGeometry(s,{depth:.0052,bevelEnabled:true,bevelSize:.0014,bevelThickness:.0014,bevelSegments:3,curveSegments:26}).rotateX(-Math.PI/2).translate(0,.0014,0)}
const crumbs=(n,R,seed)=>{let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;return merged(Array.from({length:n},()=>{const a=r()*6.3,d=R*Math.sqrt(r()),k=.0006+.0013*r()*r();return new T.IcosahedronGeometry(k,0).scale(1,.7,1).translate(d*Math.cos(a),k*.5,d*Math.sin(a))}))}

export const steamOf=(time,sun)=>plume({name:'steam',time,n:34,life:3.6,uniforms:{sun:{value:new T.Vector3(...sun).normalize()}},
  path:`float k=1.-exp(-s*.9);o=vec3((sd.x-.5)*.036,.012+.052*s+.020*k,(sd.y-.5)*.036)*vec3(1.-.4*k,1.,1.-.4*k);o+=stray(vec3(o.x*8.,o.y*9.,sd.z*3.),time*.8)*.0075*s;r=.0060+.0085*s;`,
  tone:`float along=pow(max(0.,dot(-f,sun)),3.);light=vec3(.62,.66,.70)+vec3(1.9,1.6,1.15)*(.25+.75*max(0.,dot(n,sun))+1.6*along);
    thick=.040*smoothstep(0.,.20,age)*pow(1.-age,1.7);`})

export async function household(scene,p,time){
  const names=['can','dustpan','gloves','chair','teacup','pot','burst'],kit=Object.fromEntries(await Promise.all([one('platform/broom.glb').then(k=>['broom',k]),...names.map(n=>one('bloom/'+n+'.glb').then(k=>[n,k]))]))
  const root=new T.Group();root.name='household';scene.add(root)
  const add=(g,m,name,parent=root)=>{const o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;parent.add(o);return o}
  const looks={},shapes={},put=(name,size,at,turn=[0,0,0],parent=root,extra)=>{const o=add(shapes[name]??=thing(kit[name]),extra?skin(name,kit[name],extra):looks[name]??=skin(name,kit[name]),name,parent);o.scale.setScalar(size);o.position.set(...at);o.rotation.set(...turn,'YXZ');return o}
  // what a thing takes away from the light just where it stands
  const soft=(()=>{const n=64,d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot(x+.5-n/2,y+.5-n/2)/(n/2);d[(y*n+x)*4+3]=255*Math.pow(Math.max(0,1-r),1.7)}const t=new T.DataTexture(d,n,n);t.magFilter=T.LinearFilter;t.needsUpdate=true;return t})()
  const dark=new T.MeshBasicMaterial({name:'contact',color:0x0b0805,map:null,alphaMap:null,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  dark.onBeforeCompile=s=>{s.uniforms.uSoft={value:soft};s.vertexShader='varying vec2 vS;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=uv;');s.fragmentShader='varying vec2 vS;uniform sampler2D uSoft;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.a*=texture2D(uSoft,vS).a;')}
  const contact=(x,y,z,w,d=w,k=.6)=>{const m=dark.clone();m.onBeforeCompile=dark.onBeforeCompile;m.opacity=k;const o=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),m);o.position.set(x,y+.0015,z);o.renderOrder=1;o.userData.excludeProbe=true;root.add(o);return o}
  return {root,put,add,contact,time,kit}
}
export {worn,lathe,tube,sheet,pages,book,glasses,bitten,crumbs,merged,box,rod}
