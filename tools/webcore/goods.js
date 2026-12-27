import * as T from 'three'
import {KEYS,crown,oval} from '../../src/webcorePhonePlan.js'
import {Thing,at,rr,ring,curve,slab,loft,box,cyl,washer,turned,tube,ball,board,screw,wire,random} from './kit.js'

// Ten things and a computer one could see into, around the year 2000. No maker's names.
// Lying down: x to the right, y towards whoever looks, top edge at -z. Standing (computer, camera): y up, front +z.
const BLUE=[.38,.68,.97],DEEP=[.20,.40,.95],TEAL=[.20,.76,.84],VIOLET=[.62,.48,.96],SMOKE=[.66,.68,.80],PINK=[.98,.52,.76],ICE=[.84,.92,.98]
const CREAM=0xece6d6,WHITE=0xf1f2f4,INK=0x14151b,SILVER=0xc9ccd2,LIME=0xf0c83a
const all=[]
const thing=(name,f)=>{const t=new Thing(name);f(t);all.push(t);return t}
const button=(t,x,z,r,h,c,y=0,o={})=>t.solid(slab(ring(r,r,28),h,r*.35,{y,n:4,dome:r*.10}).translate(x,0,z),c,{rough:.28,...o})
const cross=(t,x,z,a,w,h,c,y)=>{const o=[[w,w],[w,a],[-w,a],[-w,w],[-a,w],[-a,-w],[-w,-w],[-w,-a],[w,-a],[w,-w],[a,-w],[a,w]].map(q=>q);t.solid(slab(o,h,.0009,{y,n:3}).translate(x,0,z),c,{rough:.34});t.solid(slab(ring(w*.6,w*.6,20),.0006,.0002,{y:y+h-.0003}).translate(x,0,z),c,{rough:.5})}
const lcd=(t,x,z,w,d,y,map,rim=INK,o={})=>{t.solid(slab(rr(w+.007,d+.007,.002,3),.0012,.0004,{y:y-.0012,n:2}).translate(x,0,z),rim,{rough:.2,...o});t.solid(slab(rr(w,d,.0004,1),.0003,.0001,{y,n:1}).translate(x,0,z),0xffffff,{map,over:[x-w/2,z-d/2,x+w/2,z+d/2].map((v,i)=>v),rough:.16})}

// ---- 1. a pad with a window in it
thing('gamepad',t=>{
  const o=curve([[0,-.062],[.040,-.066],[.074,-.050],[.084,-.010],[.080,.034],[.066,.072],[.050,.076],[.040,.046],[.022,.030],[0,.028],[-.022,.030],[-.040,.046],[-.050,.076],[-.066,.072],[-.080,.034],[-.084,-.010],[-.074,-.050],[-.040,-.066]],5)
  t.shell(slab(o,.034,.0125,{n:7}),BLUE,.08)
  at([0,.010,-.014],0,()=>board(t,.120,.070,{kind:'green',seed:11,chips:5,small:44,tall:.004,clear:(x,z)=>Math.abs(x)>.012||z>-.01}))
  // the middle: cream, with the little screen one can take out
  const mid=curve([[0,-.060],[.022,-.056],[.030,-.034],[.029,-.006],[.018,.016],[0,.021],[-.018,.016],[-.029,-.006],[-.030,-.034],[-.022,-.056]],5);t.solid(slab(mid,.010,.0030,{y:.0275,n:5}),CREAM,{rough:.36})
  lcd(t,0,-.030,.036,.030,.0382,'lcdpet',0x30323a)
  t.solid(slab([[0,-.0055],[.0052,.0040],[-.0052,.0040]],.0040,.0012,{y:.0366}).translate(0,0,.0075),WHITE,{rough:.3})
  // where stick, cross and the four buttons sit; those themselves give way under the thumb, so they are in src/webcorePad.js
  t.solid(washer(.0125,.0165,.0050,.0016).translate(-.052,.0320,-.030),0x9fb6d8,{rough:.3});t.solid(cyl(.0122,.0010,24).translate(-.052,.0318,-.030),INK)
  t.solid(slab(ring(.0150,.0150,36),.0016,.0006,{y:.0326}).translate(-.052,0,.010),0x23356c,{rough:.4})
  for(const [x,z,c] of [[0,-.0115,0x35c6b4],[.0115,0,0x4a7cf0],[0,.0115,0xf0c83a],[-.0115,0,0xf07fae]]){t.solid(washer(.0056,.0070,.0016,.0005,28).translate(.053+x,.0332,-.020+z),0x23356c,{rough:.4});t.solid(cyl(.0056,.0008,20).translate(.053+x,.0330,-.020+z),INK)}
  // what the triggers push on, and two motors down in the grips
  for(const s of [-1,1]){t.solid(slab(rr(.030,.014,.004,4),.010,.002,{y:.010}).translate(s*.056,0,-.054),0x2b4486,{rough:.4});at([s*.058,.010,.044],[0,s*.15,0],()=>{t.solid(cyl(.0085,.020,24).rotateX(Math.PI/2).translate(0,.006,-.010),SILVER,{metal:1,rough:.28});t.solid(cyl(.0070,.006,24).rotateX(Math.PI/2).translate(0,.004,.011),0x8a8d94,{metal:1,rough:.4})});wire(t,[[s*.058,.016,.034],[s*.054,.020,.022],[s*.048,.014,.012]],0xc83a3a);wire(t,[[s*.060,.015,.034],[s*.057,.021,.020],[s*.044,.014,.010]],0x202020);for(const [x,z] of [[.074,-.02],[.030,.026],[.062,.060]])screw(t,s*x,.0035,z)}
  t.solid(tube([[0,.012,-.060],[.002,.010,-.080],[.030,.0032,-.104],[.076,.0032,-.098],[.112,.0032,-.070],[.108,.0032,-.030],[.114,.0032,.012]],.0026,10),0xb9c2d6,{rough:.5});for(let i=0;i<5;i++)t.solid(cyl(.0046-.0004*i,.0016,18).rotateX(Math.PI/2).translate(.0004*i,.0115-.0003*i,-.062-.0030*i),0xaab4cc,{rough:.5})
})
// ---- 2. a handheld, upright
thing('handheld',t=>{
  const W=.078,H=.134,o=rr(W,H,[.024,.006,.006,.006],8);t.shell(slab(o,.0265,.0042,{n:5}),VIOLET,.09)
  at([0,.0125,.0],0,()=>board(t,.066,.120,{kind:'green',seed:23,chips:6,small:52,clear:(x,z)=>z>-.002}))
  t.solid(slab(rr(.066,.061,.004,4),.0020,.0008,{y:.0255}).translate(0,0,-.031),INK,{rough:.12});lcd(t,.0015,-.032,.0435,.0395,.0280,'lcdgame',INK);t.solid(ball(.0011,.0006,.0011,10).translate(-.0275,.0277,-.036),0xff4a5a,{glow:.8})
  cross(t,-.0215,.0195,.0108,.0037,.0044,0x23242c,.0245);for(const [x,z] of [[.0265,.0145],[.0135,.0205]])button(t,x,z,.0050,.0042,0x23242c,.0250)
  for(const x of [-.0085,.0075])t.solid(slab(rr(.0095,.0032,.0016,5),.0022,.0009,{y:.0258}).rotateY(.42).translate(x,0,.0405),0x8f93a4,{rough:.5})
  for(let i=0;i<5;i++)for(let j=0;j<5-(i>3?1:0);j++)t.solid(cyl(.00085,.0004,10).translate(.0165+i*.0037,.0264,.0440+j*.0036),0x0b0b12)
  // two cells, a speaker, a cartridge in its slot
  for(const s of [-1,1])at([s*.0085,.0065,.034],0,()=>{t.solid(cyl(.0052,.043,20).rotateX(Math.PI/2).translate(0,0,-.0215),s>0?0x2a58d8:0x2a58d8,{rough:.3});t.solid(cyl(.00525,.010,20).rotateX(Math.PI/2).translate(0,0,s>0?-.0217:.0117),0xcaa65a,{metal:1,rough:.3})})
  t.solid(cyl(.0105,.004,28).translate(.0240,.0190,.0512),0x4a4c55,{metal:1,rough:.4});t.solid(washer(.004,.0100,.0004).translate(.0240,.0231,.0512),0x17181d,{rough:.8});t.solid(box(.052,.0070,.050,.001).translate(0,.0062,-.036),0x5c6278,{rough:.45})
  for(const [x,z] of [[-.033,-.060],[.033,-.060],[-.033,.060]])screw(t,x,.0012,z)
})
// ---- 3. a video tape
thing('tape',t=>{
  const W=.187,D=.103,H=.025;t.shell(slab(rr(W,D,.0028,3),H,.0016,{n:3}),BLUE,.12)
  for(const [s,R] of [[-1,.0395],[1,.0290]])at([s*.0465,0,-.004],0,()=>{t.solid(cyl(R,.0127,64).translate(0,.0062,0),0x33211c,{rough:.22});for(const y of [.0040,.0200])t.shell(washer(.0125,.0440,.0010,.0002,56).translate(0,y,0),ICE,.07);t.solid(cyl(.0130,.0170,40).translate(0,.0040,0),0xf4f5f8,{rough:.35});for(let i=0;i<6;i++){const a=i*Math.PI/3;t.solid(box(.0042,.0030,.0022).rotateY(-a).translate(.0088*Math.cos(a),.0222,.0088*Math.sin(a)),0xf4f5f8)}t.solid(cyl(.0062,.0008,24).translate(0,.0212,0),0x20222a)})
  // the way the tape goes: over two rollers and along the front
  const y=.0127;for(const [x,z] of [[-.084,.040],[.084,.040],[-.070,.042],[.070,.042]])t.solid(cyl(.0028,.018,16).translate(x,.0036,z),0xf0f1f4,{rough:.3});t.solid(box(.150,.0125,.00012).translate(0,y,.0452),0x33211c,{rough:.2});for(const [a,b] of [[[-.0855,.040],[-.0855,-.010]],[[.0855,.040],[.0750,-.010]]])t.solid(box(.00012,.0125,Math.hypot(a[0]-b[0],a[1]-b[1])).rotateY(Math.atan2(b[0]-a[0],b[1]-a[1])).translate((a[0]+b[0])/2,y,(a[1]+b[1])/2),0x33211c,{rough:.2})
  t.shell(slab(rr(W-.002,.0085,.0012,2),.0225,.001,{y:.0022}).translate(0,0,.0515),DEEP,.16)
  // windows' frames, label in its recess, ribs to hold it by
  for(const s of [-1,1])t.shell(slab(rr(.050,.040,.004,4),.0009,.0003,{y:.0251}).translate(s*.0605,0,-.004),ICE,.05);t.solid(slab(rr(.066,.044,.0012,2),.0004,.0001,{y:.0250,n:1}).translate(0,0,-.004),0xffffff,{map:'vhs',over:[-.033,-.026,.033,.018],rough:.5})
  for(let i=0;i<13;i++)for(const s of [-1,1])t.shell(box(.0010,.0008,.020).translate(s*(.066+i*.0017),.0254,-.0385),BLUE,.2);for(const [x,z] of [[-.088,-.046],[.088,-.046],[0,.030],[-.088,.030],[.088,.030]])screw(t,x,.0010,z,.0020)
})
// ---- 4. three floppies
;[['floppy0',BLUE],['floppy1',VIOLET],['floppy2',PINK]].forEach(([n,c],k)=>thing(n,t=>{
  const W=.090,D=.094,o=[[W/2,D/2-.001],[W/2-.001,D/2],[-W/2+.001,D/2],[-W/2,D/2-.001],[-W/2,-D/2+.001],[-W/2+.001,-D/2],[W/2-.005,-D/2],[W/2,-D/2+.005]];t.shell(slab(o,.0033,.0006,{n:2}),c,.10)
  t.solid(cyl(.0428,.0002,72).translate(0,.0016,.002),0x2a1d1a,{rough:.16});t.solid(cyl(.0125,.0008,40).translate(0,.0014,.002),SILVER,{metal:1,rough:.3});t.solid(box(.0042,.0002,.0042).translate(0,.0023,.002),0x1a1a20);t.solid(box(.0050,.0002,.0022).translate(.0075,.0023,.002),0x1a1a20)
  t.solid(slab(rr(.047,.032,.0008,2),.0038,.0003,{y:-.00025,n:1}).translate(-.004,0,-.0315),k===1?0x2a2c36:SILVER,{metal:1,rough:.34});t.solid(box(.0115,.0006,.0245).translate(.0085,.0036,-.0315),0x20222a)
  t.solid(slab(rr(.070,.052,.0010,2),.0002,.00005,{y:.0032,n:1}).translate(0,0,.0195),0xffffff,{map:n,over:[-.035,-.0065,.035,.0455],rough:.75});for(const s of [-1,1])t.solid(box(.0034,.0036,.0034).translate(s*.0405,.0016,.0410),INK)
}))
// ---- 5. a pet that has to be fed
thing('egg',t=>{
  const o=Array.from({length:44},(_,i)=>{const a=i/44*2*Math.PI,s=Math.sin(a);return [.0212*(1+.10*s)*Math.cos(a),.0262*s]});t.shell(slab(o,.0150,.0070,{n:6,dome:.0022,belly:.0012}),TEAL,.08)
  at([0,.0045,0],0,()=>board(t,.030,.038,{o:ring(.0165,.0205,30),kind:'green',seed:7,chips:1,small:16,tall:.0025}));t.solid(cyl(.0055,.0022,24).translate(0,.0022,.009),SILVER,{metal:1,rough:.25})
  t.solid(slab(rr(.0265,.0240,.0034,4),.0016,.0006,{y:.0162}).translate(0,0,-.0025),0xe9edf2,{rough:.3});t.solid(slab(rr(.0195,.0180,.0010,2),.0003,.0001,{y:.0178,n:1}).translate(0,0,-.0025),0xffffff,{map:'lcdpet',over:[-.00975,-.0115,.00975,.0065],rough:.15})
  for(const [x,z] of [[-.0090,.0150],[0,.0175],[.0090,.0150]])button(t,x,z,.0024,.0024,LIME,.0152)
  t.shell(washer(.0014,.0032,.0024,.0006,20).translate(0,.0062,-.0285),TEAL,.2)
  {const n=30;for(let i=0;i<n;i++){const u=i/(n-1),a=u*4.6;t.solid(ball(.00095,.00095,.00095,8).translate(.012*Math.sin(a)*(1+u*.6)+.0,.0014+.006*Math.exp(-u*9),-.032-.030*u-.006*(1-Math.cos(a))),SILVER,{metal:1,rough:.2})}t.solid(washer(.0098,.0113,.0014,.0006,36).translate(-.012,.0002,-.078),SILVER,{metal:1,rough:.18})}
})
// ---- 6. a cartridge, 7. a memory card
thing('cartridge',t=>{
  const W=.057,D=.065,o=[[W/2,D/2],[-W/2,D/2],[-W/2,-D/2+.002],[-W/2+.002,-D/2],[W/2-.010,-D/2],[W/2-.009,-D/2+.004],[W/2,-D/2+.004]];t.shell(slab(o,.0078,.0011,{n:3}),TEAL,.08)
  at([0,.0026,.002],0,()=>{board(t,.050,.056,{kind:'green',seed:31,chips:4,small:30,h:.0010,tall:.0022,clear:(x,z)=>z<.016});t.solid(cyl(.0062,.0016,28).translate(.014,.0012,-.017),SILVER,{metal:1,rough:.22});for(let i=0;i<26;i++)t.solid(box(.00105,.0001,.0078).translate((i-12.5)*.00165,.0011,.0236),0xe0b650,{metal:1,rough:.24})})
  t.shell(slab(rr(.040,.030,.0150,8),.0007,.0003,{y:.0077}).translate(0,0,-.011),ICE,.10);for(let i=0;i<6;i++)for(const s of [-1,1])t.shell(box(.0060,.0007,.0011).translate(s*.0252,.0079,-.024+i*.0022),TEAL,.25);screw(t,0,.0008,.012)
})
thing('card',t=>{
  const W=.043,D=.064;t.shell(slab([...rr(W,D,.0045,4)],.0072,.0014,{n:3}),DEEP,.10)
  at([0,.0022,.004],0,()=>board(t,.036,.050,{kind:'blue',seed:41,chips:3,small:20,h:.0010,tall:.0020}));for(let i=0;i<8;i++)t.solid(box(.0032,.0002,.0095).translate((i-3.5)*.0043,.0036,-.0262),0xe0b650,{metal:1,rough:.24});for(const s of [-1,1])for(let i=0;i<5;i++)t.shell(box(.0012,.0058,.0011).translate(s*.0216,.0036,.010+i*.0028),DEEP,.3)
  t.solid(slab([[0,.0032],[-.0028,-.0018],[.0028,-.0018]],.0004,.0001,{y:.0071,n:1}).translate(0,0,-.012),WHITE);t.solid(slab(rr(.030,.0012,.0005,3),.0003,.0001,{y:.0071,n:1}).translate(0,0,-.018),WHITE)
})
// ---- 8. a player for cassettes, and what one hears it with
thing('player',t=>{
  const W=.089,D=.116,H=.031;t.shell(slab(rr(W,D,.009,6),H,.0050,{n:5}),TEAL,.09)
  at([0,.0040,0],0,()=>board(t,.076,.100,{kind:'blue',seed:53,chips:4,small:34,tall:.004}));for(const s of [-1,1])at([-.030*s-.006,.0100,.046],0,()=>{t.solid(cyl(.0068,.044,20).rotateZ(Math.PI/2).translate(.022,0,0),0xd9dce2,{rough:.3})})
  // the cassette
  t.solid(slab(rr(.064,.100,.0025,3),.0095,.0010,{y:.0158}),0xdfe5f2,{map:'cassette',over:[-.032,-.050,.032,.050],rough:.35});
  // a plate over half of it, and a ring one looks through
  const plate=curve([[.040,-.020],[.036,.014],[.018,.036],[-.012,.040],[-.0395,.034],[-.0395,-.050],[-.012,-.054],[.024,-.046]],6);t.solid(slab(plate,.0040,.0015,{y:.0292}),0xe6e9ef,{rough:.38})
  t.solid(washer(.0165,.0300,.0052,.0016,72).translate(-.002,.0310,-.006),0xc4c8cf,{metal:1,rough:.24,paint:(x,y,z)=>{const q=Math.hypot(x,z);return Math.floor(q*3200)%2?0xb6bac2:0xd2d6dc}});t.solid(cyl(.0166,.0010,48).translate(-.002,.0326,-.006),0x0c0d14,{rough:.10})
  for(const [x,z] of [[-.0085,-.0060],[.0045,-.0060]]){t.solid(washer(.0030,.0052,.0012,.0003,28).translate(x,.0334,z),WHITE);for(let i=0;i<6;i++){const a=i*Math.PI/3;t.solid(box(.0014,.0010,.0009).rotateY(-a).translate(x+.0026*Math.cos(a),.0339,z+.0026*Math.sin(a)),WHITE)}}
  for(let i=0;i<9;i++)t.solid(slab(rr(.012,.0024,.0012,4),.0016,.0006,{y:.0328}).translate(-.0305,0,-.044+i*.0046),0xaab0ba,{metal:1,rough:.3})
  for(let i=0;i<4;i++)t.solid(slab(rr(.0040,.0125,.0014,3),.010,.0012,{y:.0105}).translate(.0452,0,-.036+i*.0160),i===1?0x2a58d8:0xe6e9ef,{rough:.35});t.solid(washer(.0055,.0085,.0058,.0014,32).rotateZ(Math.PI/2).translate(.0470,.0155,.040),0xaab0ba,{metal:1,rough:.3})
  // two ear pieces on a flex
  t.solid(tube([[.020,.016,-.060],[.022,.014,-.070],[.040,.0016,-.082],[.074,.0016,-.066],[.082,.0016,-.020],[.066,.0016,.026],[.076,.0016,.062],[.062,.0016,.084]],.00115,7),0xf0f2f6,{rough:.45});t.solid(tube([[.062,.0016,.084],[.050,.0016,.094],[.028,.0016,.090],[.012,.0050,.078]],.0009,7),0xf0f2f6);t.solid(tube([[.062,.0016,.084],[.060,.0016,.102],[.040,.0016,.114],[.022,.0050,.106]],.0009,7),0xf0f2f6);t.solid(cyl(.0024,.012,14).rotateX(Math.PI/2).translate(.020,.0165,-.071),SILVER,{metal:1})
  for(const [x,z,a] of [[.006,.076,.4],[.016,.104,-.3]])at([x,.0072,z],[0,a,0],()=>{t.solid(slab(ring(.0080,.0080,30),.0050,.0020,{y:-.0030}),0xf0f2f6,{rough:.35});t.solid(slab(ring(.0070,.0070,30),.0034,.0015,{y:.0012,dome:.0012}),0x2b2d38,{rough:.95});t.solid(cyl(.0023,.0170,14).rotateX(Math.PI/2).translate(.0,-.0010,.0040),0xf0f2f6)})
})
// ---- 9. a toy camera. Stands
thing('camera',t=>{
  const W=.118,H=.066,D=.034,body=(z,k,e=0)=>rr(W*k,H*k,.016,7).map(([x,y])=>[x,H/2+y,z+e*(1-(x/(W/2))**2)]);t.shell(loft([body(-D/2,.90),body(-D/2+.0015,.955),body(-D/2+.005,1),body(D/2-.006,1,.003),body(D/2-.0015,.955,.005),body(D/2,.90,.006)]),BLUE,.08)
  at([0,.034,-.006],[-Math.PI/2,0,0],()=>board(t,.100,.050,{kind:'green',seed:61,chips:4,small:44,tall:.004,clear:(x,z)=>Math.abs(x)<.04}));for(const s of [-1,1]){t.solid(cyl(.0100,.044,26).translate(s*.040,.010,-.002),s<0?0xf0c83a:0x23242c,{rough:.4});t.solid(cyl(.0066,.050,20).translate(s*.040,.007,-.002),0x1b1c22)}
  t.solid(cyl(.0062,.030,20).rotateZ(Math.PI/2).translate(.016,.054,-.006),0x2a2c36,{rough:.35});wire(t,[[.030,.054,-.006],[.036,.050,.004],[.030,.040,.006]],0xc83a3a);wire(t,[[.000,.054,-.006],[-.010,.046,.006],[-.004,.036,.006]],0x2f6fd0)
  // a cream shield round the lens
  const front=(o,h,r,z,x=0,y=H/2)=>slab(o,h,r,{n:5}).rotateX(Math.PI/2).translate(x,y,z);t.solid(front(curve([[.019,-.030],[.026,-.006],[.020,.020],[0,.033],[-.020,.020],[-.026,-.006],[-.019,-.030],[0,-.034]],6).map(([a,b])=>[a,-b]),.0085,.0035,.0165),CREAM,{rough:.36})
  for(const [r,h,c,m] of [[.0185,.0100,0x23242c,0],[.0160,.0128,SILVER,1],[.0142,.0136,INK,0]])t.solid(cyl(r,h,48).rotateX(Math.PI/2).translate(0,.030,.0185),c,{metal:m,rough:m?.2:.35});t.solid(washer(.0070,.0128,.0024,.0006,48).rotateX(Math.PI/2).translate(0,.030,.0312),0x17181e,{rough:.6});t.solid(ball(.0080,.0080,.0030,28).translate(0,.030,.0318),0x101538,{rough:.03});
  t.solid(front(rr(.018,.011,.002,3),.004,.001,.0180,-.036,.052),INK);t.solid(front(rr(.0145,.0080,.001,2),.0010,.0003,.0216,-.036,.052),0x8fa6d8,{rough:.05});t.solid(front(rr(.024,.013,.002,3),.004,.001,.0180,.036,.052),0xe6e9ef);t.solid(front(rr(.0205,.0095,.001,2),.0012,.0003,.0214,.036,.052),0xf7f8ff,{rough:.12,paint:x=>Math.floor((x+1)*1100)%2?0xf7f8ff:0xc9d0e4})
  for(const s of [-1,1]){t.solid(slab(rr(.014,.034,.006,5),.0075,.0030,{n:5}).rotateX(Math.PI/2).rotateZ(0).translate(s*.0505,.024,.0135),CREAM,{rough:.42});for(let i=0;i<5;i++)t.solid(box(.009,.0012,.0010,.0004).translate(s*.0505,.0125+i*.0056,.0216),0xcfc8b4)}
  t.solid(slab(ring(.0072,.0072,30),.0040,.0014,{y:H-.0008}).translate(-.032,0,.0),0xf07fae,{rough:.3});t.solid(slab(rr(.022,.010,.003,4),.0024,.0009,{y:H-.0008}).translate(.026,0,0),0x23242c)
  t.solid(tube([[.0590,.052,0],[.066,.050,.002],[.080,.012,.008],[.094,.0014,.028],[.080,.0014,.060],[.056,.0014,.052],[.064,.0014,.026],[.0660,.030,.003],[.0592,.047,0]],.0012,8),0x2a58d8,{rough:.7})
})
// ---- 10. a telephone: what stays on the table, and what one holds
thing('phone-base',t=>{
  const prof=(y,k,z=0)=>rr(.172*k,.208*k,.034*k,7).map(([a,b])=>[a,y,b+z]);t.shell(loft([prof(.004,.94),prof(.0055,.975),prof(.009,1),prof(.022,1),prof(.040,.955,-.004),prof(.052,.86,-.012),prof(.058,.76,-.018),prof(.0595,.70,-.020)]),VIOLET,.09)
  at([0,.012,.004],0,()=>board(t,.138,.170,{kind:'green',seed:71,chips:6,small:70,tall:.007,clear:(x,z)=>z>-.05}))
  for(const s of [-1,1]){at([s*.034,.014,-.056],0,()=>{t.solid(cyl(.0165,.020,32),0xd6b25a,{metal:1,rough:.24});t.solid(washer(.0040,.0140,.0012).translate(0,.0202,0),0xb8954a,{metal:1,rough:.35})});t.shell(slab(rr(.028,.056,.010,5),.020,.005,{y:.052}).translate(s*.054,0,-.050),VIOLET,.14);t.solid(cyl(.0040,.010,16).translate(s*.054,.062,-.044),WHITE)}t.solid(ball(.0055,.0055,.0055,16).translate(0,.028,-.056),SILVER,{metal:1,rough:.2})
  // keys on a sloping bed
  at([0,.0545,.030],[.10,0,0],()=>{t.solid(slab(rr(.086,.104,.010,5),.0040,.0016),0xe9edf6,{rough:.35});for(let i=0;i<12;i++)t.solid(slab(rr(.0185,.0135,.0045,4),.0062,.0022,{y:.0036,n:4}).translate((i%3-1)*.0245,0,-.034+Math.floor(i/3)*.0205),0xffffff,{map:'keys',over:[(i%3-1)*.0245-.0095-(i%3)*0,-.034+Math.floor(i/3)*.0205-.007,(i%3-1)*.0245+.0095,-.034+Math.floor(i/3)*.0205+.007],rough:.32,key:i})})
  for(let i=0;i<5;i++)wire(t,[[-.05+i*.022,.014,.05-i*.012],[-.044+i*.02,.030+.004*i,.02],[-.03+i*.014,.034,-.012],[-.034+i*.017,.016,-.034]],[0xc83a3a,0x2f6fd0,0xf0c83a,0x2f9a5a,0xf4f4f4][i],.0008)
  for(const [x,z] of [[-.070,-.086],[.070,-.086],[-.070,.086],[.070,.086]])t.solid(slab(ring(.008,.008,20),.0045,.0012).translate(x,0,z),0x3a3c48,{rough:.9})
})
thing('phone-hand',t=>{
  const R=[],n=22;for(let i=0;i<=n;i++){const u=i/n*2-1,a=Math.abs(u),w=.0165+.0110*T.MathUtils.smoothstep(a,.50,.80),h=.0105+.0050*T.MathUtils.smoothstep(a,.55,.85),end=a>.93?Math.sqrt(Math.max(.02,1-((a-.93)/.07)**2)):1;R.push(rr(w*2*end,h*2*end,h*.85*end,6).map(([z,y])=>[u*.108,.016*(1-u*u)*1.5+y-.012*T.MathUtils.smoothstep(a,.55,.85),z]))}t.shell(loft(R),VIOLET,.09)
  for(const s of [-1,1])at([s*.084,-.0205,0],[0,0,s*.10],()=>{t.shell(slab(ring(.0265,.0265,44),.016,.0050,{n:5}),VIOLET,.12);t.solid(cyl(.0215,.0020,40).translate(0,-.0012,0),0x2b2d38,{rough:.6});for(let i=0;i<19;i++){const q=i?i<7?.0068:.0136:0,a=i<7?i*1.047:i*.5236;t.solid(cyl(.0012,.0004,8).translate(q*Math.cos(a),-.0016,q*Math.sin(a)),0x05060a)}t.solid(cyl(.0185,.0072,36).translate(0,.0024,0),s>0?0xd6b25a:SILVER,{metal:1,rough:.28})})
  wire(t,[[-.078,-.006,.004],[-.040,.014,.006],[0,.022,.003],[.040,.014,-.004],[.078,-.006,-.004]],0xc83a3a,.0010);wire(t,[[-.078,-.006,-.004],[-.040,.012,-.006],[0,.020,-.003],[.040,.012,.004],[.078,-.006,.004]],0x2f6fd0,.0010);at([0,.0165,0],0,()=>t.solid(box(.060,.0040,.013,.001),0x8f93a4,{metal:1,rough:.4}))
})
// ---- the computer on her desk: one coloured, see-through egg with a tube in it
thing('computer',t=>{
  const N=64,mix=(a,b,u)=>a+(b-a)*u,sgn=(v,e)=>Math.sign(v)*Math.abs(v)**e
  const oval=(z,a,top,low,e,flat=0)=>Array.from({length:N},(_,i)=>{const q=i/N*2*Math.PI,c=(top+low)/2,h=(top-low)/2;let y=sgn(Math.sin(q),2/e)*h;return [sgn(Math.cos(q),2/e)*a,Math.max(c+y,low+flat),z]})
  // the body, front to back
  const S=[[.166,.1890,.392,.030,5.0],[.160,.1945,.398,.024,4.8],[.140,.1985,.403,.018,4.4],[.110,.2000,.406,.014,4.0],[.070,.1990,.405,.012,3.6],[.030,.1950,.400,.012,3.3],[-.010,.1870,.390,.014,3.0],[-.050,.1755,.375,.018,2.8],[-.090,.1600,.354,.026,2.65],[-.125,.1410,.327,.040,2.5],[-.155,.1190,.296,.060,2.4],[-.178,.0950,.264,.084,2.3],[-.195,.0700,.234,.108,2.2],[-.206,.0440,.206,.132,2.1],[-.211,.0180,.182,.156,2.0]]
  const R=[];for(let i=0;i<S.length-1;i++)for(let k=0;k<2;k++){const p=[-1,0,1,2].map(d=>S[Math.min(S.length-1,Math.max(0,i+d))]),u=k/2;R.push(oval(...[0,1,2,3,4].map(m=>.5*(2*p[1][m]+(p[2][m]-p[0][m])*u+(2*p[0][m]-5*p[1][m]+4*p[2][m]-p[3][m])*u*u+(3*p[1][m]-p[0][m]-3*p[2][m]+p[3][m])*u**3))))}R.push(oval(...S.at(-1)));t.shell(loft(R,[false,true]),[.36,.74,.98],.34)
  // the front: ice white, rolled at the rim, hollow towards the tube
  const F=(z,a,top,low,e)=>oval(z,a,top,low,e),Q=(z,w,h,r,cy=.232)=>{const o=rr(w,h,r,15);return o.map(([x,y])=>[x,cy+y,z])};const rim=(z,k,e)=>F(z,.1905*k,.212+.183*k,.212-.184*k,e)
  const inner=(z,w,h,cy=.236)=>Array.from({length:N},(_,i)=>{const q=i/N*2*Math.PI;return [sgn(Math.cos(q),.34)*w/2,cy+sgn(Math.sin(q),.34)*h/2,z]});
  t.solid(loft([rim(.164,.985,5),rim(.172,1.0,5),rim(.180,.998,5),rim(.187,.985,5),rim(.1910,.962,5),rim(.1925,.935,5),inner(.1925,.308,.250),inner(.1912,.300,.242),inner(.1800,.288,.228),inner(.1660,.282,.220)],[false,false]),0xe9eff8,{rough:.26,crease:.75,paint:(x,y,z)=>z>.1908?(Math.floor((y+1)*420)%2?0xe9eff8:0xd3deee):0xe4ebf6})
  t.shell(loft([rim(.158,.992,5),rim(.168,1.018,5),rim(.180,1.020,5),rim(.190,1.004,5),rim(.1945,.975,5)],[false,false]),[.40,.72,.98],.16)
  // two speakers, a slot for discs, one light, one button
  for(const s of [-1,1])at([s*.128,.077,.1925],[Math.PI/2,0,0],()=>{t.solid(washer(.0270,.0325,.0034,.0012,56),0x8fb4ea,{rough:.3});t.solid(slab(ring(.0272,.0272,48),.0022,.0004,{dome:.0030}),0xffffff,{map:'perf',over:[-.0272,-.0272,.0272,.0272],rough:.5})})
  at([0,.073,.1925],[Math.PI/2,0,0],()=>{t.solid(slab(rr(.146,.020,.010,8),.0024,.0010),0xdfe8f5,{rough:.28});t.solid(slab(rr(.126,.0026,.0013,4),.0005,.0001,{y:.0022}),0x10121a);t.solid(slab(ring(.0062,.0062,28),.0030,.0012,{y:.0008}).translate(0,0,.0225),0x7fd0ff,{glow:.55})})
  // inside: a grey glass funnel, its neck in copper, a wide board under it, tin and wires
  const fun=[[.1640,.276,.214,8],[.158,.338,.268,7],[.135,.342,.272,6],[.128,.332,.262,5.6],[.095,.302,.236,4.6],[.058,.244,.192,3.4],[.024,.172,.140,2.7],[-.006,.110,.096,2.3],[-.030,.066,.062,2]].map(([z,w,h,e])=>Array.from({length:N},(_,i)=>{const q=i/N*2*Math.PI;return [sgn(Math.cos(q),2/e)*w/2,.236+sgn(Math.sin(q),2/e)*h/2,z]}));t.solid(loft(fun),0x8f97a8,{rough:.22,paint:(x,y,z)=>z>.126?0xd2d8e4:z>.05?0xaab2c2:0x8c94a6})
  t.solid(box(.292,.010,.012,.002).translate(0,.374,.148),0xb9bec8,{metal:1,rough:.35});t.solid(box(.292,.010,.012,.002).translate(0,.098,.148),0xb9bec8,{metal:1,rough:.35})
  at([0,.236,-.034],[-Math.PI/2,0,0],()=>{t.solid(turned([[.030,-.036],[.066,-.036],[.068,-.030],[.052,-.006],[.046,.020],[.050,.026],[.050,.032],[.030,.032]],56),0xffffff,{map:null,rough:.35,metal:.85,paint:(x,y,z)=>{const a=Math.atan2(z,x);return Math.floor((a+4)*22)%2?0xd8743a:0xa8501f}});t.solid(washer(.026,.056,.006,.001,48).translate(0,-.004,0),0xe8ecf2,{rough:.4});t.solid(cyl(.0145,.100,28).translate(0,.020,0),0x9db2c8,{rough:.1});for(const y of [.046,.056,.064])t.solid(washer(.0150,.0215,.0046,.0008,32).translate(0,y,0),y===.056?0x2a2c36:0xe8ecf2);t.solid(slab(rr(.074,.066,.004,3),.0016,.0003,{y:.106}),0xffffff,{map:'green',over:[-.037,-.033,.037,.033]});t.solid(cyl(.017,.012,24).translate(0,.094,0),0xd9dce4)})
  for(const s of [-1,1]){t.solid(box(.0016,.080,.150,.0004).translate(s*.146,.092,.046),0xc3c9d4,{metal:1,rough:.34});for(let i=0;i<6;i++)for(let j=0;j<2;j++)t.solid(cyl(.0085,.0024,14).rotateZ(Math.PI/2).translate(s*.146+.0012,.078+j*.030,-.016+i*.025),0x1c2030,{rough:.8})}
  wire(t,[[.082,.318,.076],[.108,.336,.030],[.112,.250,-.030],[.086,.090,-.052]],0xd8343a,.0026);t.solid(slab(ring(.017,.017,28),.006,.003,{dome:.003}).rotateZ(-.7).rotateX(.5).translate(.080,.317,.078),0x2b2d36,{rough:.7})
  at([0,.036,.034],0,()=>{board(t,.250,.200,{kind:'green',seed:83,chips:12,small:70,tall:.016,h:.002});t.solid(box(.046,.052,.040,.004).translate(.086,.028,-.058),0x24262e,{rough:.4});for(let i=0;i<7;i++)t.solid(box(.0024,.040,.050).translate(-.110+i*.0065,.021,-.050),0xaeb3bd,{metal:1,rough:.35});t.solid(box(.150,.034,.165,.003).translate(-.004,.022,.060),0xb4b9c4,{metal:1,rough:.32});for(const [x,z,r,h,c] of [[-.055,-.080,.012,.034,0x20304a],[-.026,-.084,.010,.030,0x20304a],[.036,-.080,.013,.036,0x1d1e24],[.108,.012,.009,.024,0x20304a]])t.solid(cyl(r,h,24).translate(x,.002,z),c,{rough:.3})})
  for(let i=0;i<8;i++)wire(t,[[-.10+i*.004,.040,-.030],[-.112+i*.004,.130,-.046],[-.050+i*.004,.200,-.100],[-.014+i*.004,.225,-.128]],[0xf4f4f4,0xc83a3a,0xf0c83a,0x2f6fd0,0x2f9a5a,0x2a2c36,0xe08a2a,0xb0b4c0][i],.0014)
  // a handle one could carry it by, louvres under it, and a foot
  {const n=26,H=[];for(let i=0;i<=n;i++){const u=i/n*2-1,x=u*.086,y=.378+.050*(1-Math.abs(u)**2.6),z=-.060,s=1+.5*Math.abs(u)**5,dy=-.050*2.6*Math.abs(u)**1.6*Math.sign(u)/.086,l=Math.hypot(1,dy),nx=-dy/l,ny=1/l;H.push(rr(.044*s,.0125*s,.0060*s,5).map(([b,a])=>[x+nx*a,y+ny*a,z+b]))}t.shell(loft(H),[.40,.72,.98],.18)}
  t.shell(loft([oval(.130,.120,.022,.0,3,0),oval(.060,.130,.022,.0,3,0),oval(-.060,.105,.034,.0,3,0),oval(-.110,.070,.050,.0,3,0)]),[.62,.84,.98],.16);for(const s of [-1,1])t.solid(slab(ring(.011,.011,24),.004,.001).translate(s*.090,0,.105),0x3a3c48,{rough:.9})
})
// ---- a telephone for the pocket, 48 by 113 by 21 mm: two covers with a metal band between them, one curved window over earpiece and
// screen, a place for every key. The keys themselves go down when they are pressed, so they are not in here (src/webcorePhone.js)
thing('mobile',t=>{
  const o=curve([[0,-.0565],[.0140,-.0560],[.0222,-.0500],[.0240,-.0400],[.0236,-.0180],[.0224,.0040],[.0226,.0260],[.0222,.0420],[.0170,.0535],[0,.0565],[-.0170,.0535],[-.0222,.0420],[-.0226,.0260],[-.0224,.0040],[-.0236,-.0180],[-.0240,-.0400],[-.0222,-.0500],[-.0140,-.0560]],7)
  const ringAt=(y,d,lift=0)=>o.map(([x,z])=>{const l=Math.hypot(x*2.3,z),k=1-d/Math.hypot(x,z);return [x*k,y+lift*(1-(x*k/.024)**2),z*k]})
  // the back cover, deeper in colour, swells for the palm; the front one is crowned from side to side
  t.shell(loft([ringAt(.0004,.0075),ringAt(.0010,.0040),ringAt(.0026,.0017),ringAt(.0050,.0005),ringAt(.0092,.0001)],[true,false]),DEEP,.20)
  t.shell(loft([ringAt(.0112,.0001),ringAt(.0140,.0004),ringAt(.0158,.0016),ringAt(.0166,.0034,.0006),ringAt(.0170,.0062,.0013),ringAt(.0171,.0110,.0017),ringAt(.0171,.0170,.0018)],[false,true]),BLUE,.30)
  t.solid(loft([ringAt(.0090,.0003),ringAt(.0091,-.0004),ringAt(.0097,-.0007),ringAt(.0107,-.0007),ringAt(.0113,-.0004),ringAt(.0114,.0003)],[false,false]),0xdfe4ee,{metal:1,rough:.16})
  // inside: board, cell, the motor with half a weight on it, the coil that rings, a spring contact or two
  at([0,.0090,.002],0,()=>board(t,.037,.092,{kind:'green',seed:31,chips:6,small:60,tall:.0018,clear:(x,z)=>z>-.044}));t.solid(slab(rr(.033,.048,.002,3),.0050,.0010,{y:.0030}).translate(0,0,.022),0x3158c8,{rough:.38});t.solid(slab(rr(.030,.014,.001,2),.0002,.0001,{y:.0029,n:1}).translate(0,0,.022),0xf1f2f4)
  at([.0130,.0060,-.0470],0,()=>{t.solid(cyl(.0022,.0085,18).rotateZ(Math.PI/2).translate(.004,0,0),SILVER,{metal:1,rough:.28});t.solid(cyl(.0022,.0022,18,0).rotateZ(Math.PI/2).translate(-.0060,.0010,0),0xcaa65a,{metal:1,rough:.3})})
  // the window: a satin frame with a bright edge, black behind the glass, the slot one listens at
  const lens=(d,dy)=>curve([[0,-.0535+d],[.0130-d*.6,-.0528+d],[.0196-d,-.0470+d*.6],[.0206-d,-.0380],[.0200-d,-.0200],[.0182-d,-.0105-d*.5],[.0100,-.0070-d],[0,-.0058-d],[-.0100,-.0070-d],[-.0182+d,-.0105-d*.5],[-.0200+d,-.0200],[-.0206+d,-.0380],[-.0196+d,-.0470+d*.6],[-.0130+d*.6,-.0528+d]],7)
  t.solid(slab(lens(0),.0022,.0009,{y:.0168,n:5,dome:.0008}),0xc3cad8,{metal:.85,rough:.30});t.solid(slab(lens(.0011),.0006,.0003,{y:.0188,n:3,dome:.0008}),0xf4f6fa,{metal:1,rough:.10});t.solid(slab(lens(.0016),.0004,.0002,{y:.0193,n:3,dome:.0008}),0x0a0c16,{rough:.12})
  for(let i=0;i<3;i++){const w=[.0085,.0110,.0085][i];t.solid(slab(rr(w,.0010,.0005,4),.0005,.0002,{y:.0199}).translate(0,0,-.0492+i*.0019),0x3c4256,{metal:.8,rough:.35})}
  // a well round every key: a dark seat and a thin bright lip
  for(const k of KEYS){const y=crown(k.x);at([k.x,y,k.z],[0,k.turn||0,0],()=>{t.solid(slab(oval(k.w+.0017,k.d+.0017,k.e),.0009,.0004,{y:-.0002,n:3}),k.kind==='way'?0xe8ecf4:0x8fa0cc,{metal:k.kind==='way'?1:.7,rough:k.kind==='way'?.12:.28});t.solid(slab(oval(k.w+.0008,k.d+.0008,k.e),.0004,.0001,{y:.0005,n:2}),0x0b1026,{rough:.7})})}
  // sides and ends: volume, the loop for a strap, sockets, the hole one speaks into
  for(const z of [-.0300,-.0215])at([-.0243,.0102,z],[0,0,Math.PI/2],()=>t.solid(slab(rr(.0032,.0074,.0014,5),.0011,.0005,{y:0,n:4,dome:.0003}),0xe6ebf5,{rough:.3}));at([.0232,.0102,-.0462],[0,0,0],()=>t.solid(tube([[-.001,0,-.0032],[.0022,0,-.0030],[.0036,0,0],[.0022,0,.0030],[-.001,0,.0032]],.0006,8),0xdfe4ee,{metal:1,rough:.2}))
  t.solid(slab(rr(.0115,.0024,.0008,3),.0010,.0003,{y:-.0005}).rotateX(Math.PI/2).translate(0,.0070,.0560),0x14161e,{rough:.6});for(const x of [-.0100,.0100])t.solid(cyl(.0013,.0008,16).rotateX(Math.PI/2).translate(x,.0070,.0552),0x14161e);for(const x of [-.0016,0,.0016])t.solid(cyl(.0004,.0004,8).translate(x,crown(0)-.0002,.0512),0x0b0d14)
  // the aerial: a ribbed rubber stub in a bright collar
  t.solid(cyl(.0041,.0030,26).rotateX(-Math.PI/2).translate(.0142,.0102,-.0530),0xdfe4ee,{metal:1,rough:.18});for(let i=0;i<7;i++)t.solid(cyl(.0034-.0001*i,.0019,22).rotateX(-Math.PI/2).translate(.0142,.0102,-.0556-i*.0019),0x1b2a62,{rough:.55});t.solid(ball(.0029,.0029,.0026,18).translate(.0142,.0102,-.0690),0x1b2a62,{rough:.5})
  for(const [x,z] of [[-.0175,-.0440],[.0165,.0440],[-.0165,.0440]])screw(t,x,.0016,z,.0013)
})
export default all
