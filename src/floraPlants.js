import * as T from 'three'
import {Plant,petal,leaf,stalk,bulb,dome,frame,dice,step,TAU,GOLD} from './floraShapes.js'

// What grows. Each function draws one plant of its kind; the same seed gives the same
// plant. `stage` goes from a bud (0) over a fresh flower (.5) to an old one (1).
const {lerp,clamp}=T.MathUtils
const X=(m,q)=>m.clone().multiply(q)
const turn=(y,x=0)=>new T.Matrix4().makeRotationY(y).multiply(new T.Matrix4().makeRotationX(x))
const shift=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z)
const head=(st,r,nod=.35)=>{const d=st.dir(1),p=st.at(1);return frame(p.toArray(),[d.x+r.sway(nod),d.y,d.z+r.sway(nod)],r()*TAU)}
// a stem that starts at the root and is never straight
function sprout(r,h,out,a=r()*TAU,crook=.035){
  const c=Math.cos(a)*out,s=Math.sin(a)*out,k=()=>r.sway(crook)*h
  return [[c*.12,-.02,s*.12],[c*.3+k()*.4,h*.28,s*.3+k()*.4],[c*.62+k(),h*.64,s*.62+k()],[c+k()*.6,h,s+k()*.6]]
}
const GOLDEN=[1.25,.92,.12]
function stamens(plant,at,n,o){
  // thread and anther, only for those who come close
  const {r0,r1,len,lean,colour,tip,seed,size=.0011,base=0}=o,r=dice(seed)
  for(let i=0;i<n;i++){
    const q=i*GOLD,k=Math.sqrt((i+.5)/n),a=lean*k+r.sway(.16),rr=lerp(r0,r1,k),l=len*r.in(.78,1.1),c=Math.cos(q),s=Math.sin(q)
    const X0=rr,Y0=base,X1=rr+Math.sin(a)*l,Y1=base+Math.cos(a)*l
    plant.add('solid',[[1,2],null,null],(u,v)=>{const w=(u-.5)*size*.42,x=lerp(X0,X1,v)+Math.sin(v*3)*l*.05,y=lerp(Y0,Y1,v);return [x*c-w*s,y,x*s+w*c]},{at,tint:colour,ao:(u,v)=>.35+.65*v,rand:r()})
    const t=r()*3
    plant.add('solid',[[4,3],null,null],(u,v)=>{const f=u*TAU,m=Math.sin(v*Math.PI),x=X1+Math.cos(f)*m*size*.62+(v-.5)*size*1.7*Math.cos(t),z=Math.sin(f)*m*size*.62+(v-.5)*size*1.7*Math.sin(t);return [x*c-z*s,Y1+(v-.5)*size*.9+m*size*.2,x*s+z*c]},{at,tint:tip,ao:.95,rand:r()})
  }
}

export function daisy(seed,stage=.5){
  const p=new Plant(),r=dice(seed),n=stage<.2?3:r()<.5?4:3
  let H=0
  for(let k=0;k<n;k++){
    const h=r.in(.40,.60)*(k?r.in(.72,.98):1),st=stalk(p,sprout(r,h,r.in(.02,.085),k*TAU/n+r.sway(.8)),.0021,.0014,{ao:.9})
    H=Math.max(H,h)
    const s=clamp(stage+(k?r.in(-.32,.2):0),0,1),at=head(st,r,.55)
    daisyHead(p,at,s,seed*9+k)
    for(let j=0;j<4;j++){
      const t=.12+j*.17+r.sway(.05),L=r.in(.040,.062)*(1-.45*t)
      leaf(p,frame(st.at(t).toArray(),[0,1,0],r()*TAU),'leafDaisy',{L,W:L*.72,r0:.001,lift:r.in(.5,.95),bend:r.in(.5,1.1),seed:seed+j*7+k,cuts:[[4,7],[2,3],j<2?[1,2]:null]})
    }
  }
  for(let j=0;j<5;j++){const L=r.in(.05,.075);leaf(p,frame([r.sway(.02),.0,r.sway(.02)],[0,1,0],j*1.3+r()),'leafDaisy',{L,W:L*.8,r0:.008,lift:r.in(.35,.9),bend:r.in(.2,.8),seed:seed+50+j,cuts:[[4,7],[2,3],[1,1]]})}
  p.height=H;return p
}
function daisyHead(p,at,s,seed,whole=false,dye=0){
  const r=dice(seed),n=Math.round(r.in(19,27)),open=step(s,.06,.32),old=step(s,.72,1)
  const L=r.in(.0215,.0262)*lerp(.55,1,open),R=.0086*lerp(.75,1.12,s)
  bulb(p,at,'scales',v=>[lerp(.0016,R*1.02,Math.sin(v*1.45)),-.0052+v*.0052],[[14,5],[6,2],null],{uv:[2,.8],ao:(a,b)=>.8,tint:[.95,1,.8]})
  dome(p,shiftY(at,-.0004),'discDaisy',R,.0026+.0034*step(s,.3,1),[[20,6],[8,2],[5,1]],{rand:r(),tint:old>.4?[.86,.74,.62]:[1.08,1,1],ao:(a,b)=>.92-.25*step(b,.86,1)})
  // the outer florets have opened: small yellow tubes with a rim
  const m=whole?84:Math.round(84*step(s,.2,.5)),hh=.0026+.0034*step(s,.3,1)
  for(let i=0;i<m;i++){
    const q=i*GOLD,k=Math.sqrt((i*1.0/m)*.62+.36),b=Math.asin(Math.min(.985,k)),x=R*k,y=hh*Math.cos(b),lean=b*.62,l=.0011*r.in(.75,1.15)
    const cc=Math.cos(q),ss=Math.sin(q)
    p.add('solid',[[4,2],null,null],(u,v)=>{const f=u*TAU,w=v>.9?.00016:v>.4?.00052:.00028,a=x+Math.sin(lean)*l*Math.min(1,v*1.6)+Math.cos(f)*w,z=Math.sin(f)*w,yy=y+Math.cos(lean)*l*Math.min(1,v*1.6)-(v>.9?.0004:0);return [a*cc-z*ss,yy,a*ss+z*cc]},{at,tint:old>.4?[1.0,.62,.12]:[1.3,.92,.10],ao:(u,v)=>v>.9?.4:.5+.5*v,rand:r()})
  }
  for(let i=0;i<n;i++){
    if(old>.3&&r()<old*.22)continue
    const q=i*TAU/n+r.sway(.09),lay=i%2?.035:-.035
    const lift=lerp(1.45,r.in(-.02,.20)+lay,open)-old*r.in(.3,1.0),W=L*r.in(.29,.36)*1.12
    petal(p,at,r()<.5?'daisyA':'daisyB',{paint:dye,L:L*r.in(.9,1.06),W,r0:R*.86,lift,bend:lerp(-.5,r.in(.05,.42),open)+old*.3,cup:-r.in(.05,.22)-old*.35,twist:r.sway(.28),wave:.05,crush:.012+old*.03,turn:q,skew:r.sway(.14),roll:r.sway(.10),
      seed:seed*31+i,cuts:[[4,6],[2,3],null],tint:lerpC([1,1,1],[.93,.86,.70],old*r()),flutter:.35,ao:(a,b)=>.60+.40*step(b,0,.4)})
    // from afar two petals are one
    if(i%2)petal(p,at,'daisyA',{paint:dye,L,W:W*1.9,r0:R*.86,lift,bend:.1,turn:q,seed:seed*31+i,cuts:[null,null,[1,1]],flutter:.3,ao:.9})
  }
}
// A few stems with one flower each, all of the same age. Cut from the same formulas at any age, corner
// for corner, so that one drawing can turn into the other.
export function sprig(seed,stage,{kind='daisy',stems=1,height=[.16,.24],lean=.3,dye=0}={}){
  const p=new Plant(),r=dice(seed);let H=0
  for(let k=0;k<stems;k++){
    const h=r.in(...height),st=stalk(p,sprout(r,h,r.in(.004,.03),k*TAU/stems+r.sway(.8)),.0017,.0012,{ao:.9}),at=head(st,r,lean);H=Math.max(H,h)
    ;(kind==='daisy'?daisyHead:cosmosHead)(p,at,stage,seed*9+k,true,dye)
    for(let j=0;j<3;j++){const t=.10+j*.2+r.sway(.05),L=r.in(.026,.040);leaf(p,frame(st.at(t).toArray(),[0,1,0],r()*TAU),kind==='daisy'?'leafDaisy':'leafCosmos',{L,W:L*.72,r0:.001,lift:r.in(.5,.95),bend:r.in(.5,1.1),seed:seed+j*7+k,cuts:[[4,7],[2,3],j<2?[1,2]:null]})}
  }
  for(let j=0;j<4;j++){const L=r.in(.026,.044);leaf(p,frame([r.sway(.01),0,r.sway(.01)],[0,1,0],j*1.6+r()),'leafDaisy',{L,W:L*.8,r0:.004,lift:r.in(.25,.7),bend:r.in(.2,.8),seed:seed+50+j,cuts:[[4,7],[2,3],[1,1]]})}
  p.height=H;return p
}
const shiftY=(m,y)=>m.clone().multiply(shift(0,y,0))
const lerpC=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t))

export function cosmos(seed,stage=.5){
  const p=new Plant(),r=dice(seed),h=r.in(.66,.92),main=stalk(p,sprout(r,h,r.in(.02,.07)),.0028,.0013,{ao:.9})
  cosmosHead(p,head(main,r,1.1),stage,seed*5)
  const arms=stage<.2?2:3
  for(let k=0;k<arms;k++){
    const t=r.in(.34,.62),b=main.at(t),a=r()*TAU,l=h*(1-t)*r.in(.72,1.02),o=l*r.in(.25,.42)
    const st=stalk(p,[b.toArray(),[b.x+Math.cos(a)*o*.55,b.y+l*.36,b.z+Math.sin(a)*o*.55],[b.x+Math.cos(a)*o*.9,b.y+l*.7,b.z+Math.sin(a)*o*.9],[b.x+Math.cos(a)*o,b.y+l,b.z+Math.sin(a)*o]],.0016,.0010,{cuts:[[6,10],[3,4],[1,1]]})
    cosmosHead(p,head(st,r,1.0),k===2?r.in(.0,.14):clamp(stage+r.in(-.2,.25),0,1),seed*5+k+1)
  }
  for(let j=0;j<7;j++){
    const t=.08+j*.115,b=main.at(t),a=j*1.57+r.sway(.4)
    for(const q of [0,Math.PI]){const L=r.in(.085,.125)*(1-.4*t);leaf(p,frame(b.toArray(),[0,1,0],a+q),'leafCosmos',{L,W:L*1.05,r0:.001,lift:r.in(.45,.95),bend:r.in(.4,1.1),cup:.25,wave:.09,seed:seed+j*3+(q?1:0),cuts:[[5,7],[2,3],j%2?[1,1]:null]})}
  }
  p.height=h;return p
}
function cosmosHead(p,at,s,seed,whole=false){
  const r=dice(seed),open=step(s,.1,.36),old=step(s,.74,1),n=8,L=r.in(.032,.039)*lerp(.3,1,open),R=.0062
  bulb(p,at,'solid',v=>[lerp(.0012,lerp(.0042,.0052,open),Math.sin(v*1.5)),-.0055+v*.0062],[[10,4],[5,2],[3,1]],{tint:[.34,.46,.20],ao:.85})
  for(let i=0;i<8;i++)petal(p,at,'leafBroad',{L:.0095,W:.0058,r0:.0022,lift:lerp(1.3,-.15,open),bend:.5,turn:i*TAU/8+.2,cup:.2,seed:seed+90+i,cuts:[[2,4],[1,1],null],tint:[.62,.62,.62],flutter:0})
  if(open<.05&&!whole){bulb(p,at,'cosmosA',v=>[.0046*Math.sin(Math.PI*(.12+.86*v))**.8,v*.0085],[[14,7],[6,3],[4,2]],{paint:.8,tint:[.8,.9,.72],uv:[3,.8]});return}
  dome(p,at,'discCosmos',R,.0028,[[18,6],[8,2],[5,1]],{rand:r(),ao:(a,b)=>.95-.3*step(b,.85,1),tint:old>.5?[.7,.55,.4]:[1.1,1,1]})
  stamens(p,at,46,{r0:.0004,r1:R*.92,len:.0036,lean:.75,colour:[1.0,.62,.12],tip:[1.35,.98,.14],seed:seed+3,size:.0010,base:.0016})
  for(let i=0;i<n;i++){
    const q=i*TAU/n+r.sway(.07),up=i%2
    petal(p,at,r()<.5?'cosmosA':'cosmosB',{L:L*r.in(.94,1.05),W:L*r.in(.80,.94),r0:R*.62,lift:lerp(1.35,(up?.24:.13)+r.sway(.13),open)-old*r.in(.2,.8),bend:lerp(-.3,r.in(.05,.42),open)+old*.4,cup:r.in(-.10,.16),wave:r.in(.05,.10),crush:.018+old*.05,twist:r.sway(.24),turn:q,skew:r.sway(.10),roll:up?.05:-.05,
      seed:seed*31+i,cuts:[[7,8],[3,3],[1,1]],paint:1,flutter:.7,tint:lerpC([1,1,1],[.90,.86,.80],old*r())})
  }
}

export function poppy(seed,stage=.5){
  const p=new Plant(),r=dice(seed);let H=0
  const n=stage<.15?3:3+(r()<.5)
  for(let k=0;k<n;k++){
    const h=r.in(.44,.64)*(k?r.in(.70,.96):1),s=k===0?stage:k===2?r.in(0,.12):clamp(stage+r.sway(.4),.2,1),bud=s<.16
    const pts=sprout(r,h,r.in(.02,.09),k*TAU/n+r.sway(.6),.05)
    if(bud){const e=pts[3],q=r()*TAU,d=.016;pts.push([e[0]+Math.cos(q)*d*.7,e[1]+.007,e[2]+Math.sin(q)*d*.7],[e[0]+Math.cos(q)*d*1.35,e[1]-.010,e[2]+Math.sin(q)*d*1.35])}
    const st=stalk(p,pts,.0019,.0013,{layer:'stemHairy',hairy:.0036,cuts:[[7,bud?20:14],[3,bud?8:5],[1,bud?4:2]]})
    H=Math.max(H,h)
    if(bud)poppyBud(p,frame(st.at(1).toArray(),st.dir(1).toArray(),r()*TAU),seed+k)
    else poppyHead(p,head(st,r,.75),s,seed*7+k)
  }
  for(let j=0;j<8;j++){const L=r.in(.09,.15);leaf(p,frame([r.sway(.02),0,r.sway(.02)],[0,1,0],j*.82+r()),'leafPoppy',{L,W:L*.72,r0:.006,lift:r.in(.6,1.2),bend:r.in(.5,1.3),cup:.3,seed:seed+60+j,cuts:[[5,8],[2,3],j%2?[1,2]:null]})}
  p.height=H;return p
}
function poppyBud(p,at,seed){
  bulb(p,at,'stemHairy',v=>[.0072*Math.pow(Math.sin(Math.PI*(.04+.93*v)),.72),-.001+v*.021],[[14,10],[6,4],[4,2]],{uv:[2,1.1],tint:[.95,.98,.82]})
  for(let k=0;k<9;k++){const q=k*TAU/9;p.add('hairs',[[1,7],null,null],(a,b)=>{const R=.0072*Math.pow(Math.sin(Math.PI*(.06+.90*b)),.72)*.9+a*.0034;return [Math.cos(q+.3*b)*R,-.001+b*.021+a*.001,Math.sin(q+.3*b)*R]},{at,map:(a,b)=>[b*1.4+k*.23,a]})}
}
function poppyHead(p,at,s,seed){
  const r=dice(seed),open=step(s,.16,.42),old=step(s,.76,1),L=r.in(.037,.045)*lerp(.8,1,open)
  // the seed vessel with its star
  bulb(p,at,'solid',v=>[.0044*Math.pow(Math.sin(Math.PI*(.14+.62*v)),.8),v*.0115],[[12,6],[6,2],[4,1]],{tint:[.52,.66,.24],ao:(a,b)=>.45+.5*b})
  dome(p,shiftY(at,.0112),'discPoppy',.0047,.0008,[[14,2],[6,1],null],{tint:[.9,1.05,.55]})
  stamens(p,at,86,{r0:.0040,r1:.0050,len:.0118,lean:.95,colour:[1.15,1.12,.62],tip:[1.38,1.02,.22],seed:seed+3,size:.0017,base:.0015})
  if(true)for(let i=0;i<14;i++){const q=i*TAU/14;p.add('solid',[null,[1,1],null],(u,v)=>{const x=.004+v*.007,w=(u-.5)*.0035;return [x*Math.cos(q)-w*Math.sin(q),.002+v*.0085,x*Math.sin(q)+w*Math.cos(q)]},{at,tint:[1.3,1.0,.26]})}
  for(let i=0;i<4;i++){
    const inner=i>1,q=(i%2)*Math.PI+(inner?Math.PI/2:0)+r.sway(.16)
    petal(p,at,inner?'poppyB':'poppyA',{L:L*(inner?.93:1.04)*r.in(.95,1.06),W:L*(inner?1.42:1.62),r0:.0026,lift:lerp(1.42,(inner?.86:.58)+r.sway(.14),open)-old*.35,bend:lerp(.2,r.in(.35,.75),open)+old*.3,cup:lerp(.42,inner?.23:.17,open),wave:.085+old*.03,crush:.034+old*.03,twist:r.sway(.10),turn:q,late:1.3,
      seed:seed*31+i,cuts:[[14,12],[6,5],[2,3]],paint:1,flutter:1,ao:(a,b)=>.50+.50*step(b,.02,.6)})
  }
}

export function cornflower(seed,stage=.5){
  const p=new Plant(),r=dice(seed),h=r.in(.54,.78),main=stalk(p,sprout(r,h,r.in(.02,.08)),.0021,.0013,{tint:[.92,1.0,1.06]})
  cornHead(p,head(main,r,.7),stage,seed*5)
  for(let k=0;k<3+(r()<.6);k++){
    const t=r.in(.34,.72),b=main.at(t),a=r()*TAU,l=h*(1-t)*r.in(.7,1.05),o=l*r.in(.22,.45)
    const st=stalk(p,[b.toArray(),[b.x+Math.cos(a)*o*.6,b.y+l*.4,b.z+Math.sin(a)*o*.6],[b.x+Math.cos(a)*o,b.y+l,b.z+Math.sin(a)*o]],.0013,.0010,{cuts:[[6,9],[3,3],[1,1]],tint:[.92,1.0,1.06]})
    cornHead(p,head(st,r,.6),k>1?r.in(0,.2):clamp(stage+r.sway(.4),0,1),seed*5+k+1)
  }
  for(let j=0;j<11;j++){const t=.05+j*.082,L=r.in(.07,.12)*(1-.5*t);leaf(p,frame(main.at(t).toArray(),[0,1,0],j*GOLD),'grass',{L,W:.0072*(1-.4*t),r0:.001,lift:r.in(.8,1.2),bend:r.in(.4,1.2),cup:.3,seed:seed+j,cuts:[[2,7],[1,3],j%3?null:[1,1]],tint:[1.02,1.08,1.35]})}
  p.height=h;return p
}
function cornHead(p,at,s,seed){
  const r=dice(seed),open=step(s,.12,.4),old=step(s,.78,1)
  bulb(p,shiftY(at,-.002),'scales',v=>[.0066*Math.pow(Math.sin(Math.PI*(.07+.70*v)),.75),v*.0145],[[16,8],[6,3],[3,1]],{uv:[1.6,1.1],tint:[1,1,.95],ao:.95})
  const top=shiftY(at,.0105)
  dome(p,shiftY(at,.0112),'discCorn',.0042,.0022,[[12,3],[6,1],null],{ao:.55})
  const n=Math.round(r.in(9,12))
  for(let i=0;i<n;i++){
    const q=i*TAU/n+r.sway(.13),L=r.in(.0225,.0290)*lerp(.4,1,open)
    // the tube comes first, then it opens: hollow all the way
    petal(p,top,'cornflower',{L,W:L*1.18,r0:.0022,lift:lerp(1.35,r.in(.22,.62),open)-old*.2,bend:r.in(.0,.55),cup:r.in(.42,.72),wave:.05,crush:.03+old*.05,twist:r.sway(.3),turn:q,late:1.1,seed:seed*31+i,cuts:[[8,8],[3,3],i%3===2?null:[1,1]],flutter:.5,
      tint:lerpC([1,1,1],[1.15,1.1,1.05],old*r()),paint:.0,ao:(a,b)=>.45+.55*step(b,.08,.55)})
  }
  const m=Math.round(16*open)
  for(let i=0;i<m;i++){
    const q=i*GOLD,k=Math.sqrt((i+.5)/m),L=r.in(.0105,.0145)
    petal(p,top,'cornflower',{L,W:L*.62,r0:.0030*k,lift:1.45-.62*k+r.sway(.12),bend:.35*k,cup:.7,twist:r.sway(.6),turn:q,seed:seed*37+i,cuts:[[4,5],i%2?null:[1,2],i%5?null:[1,1]],tint:[1.55,.62,.86],flutter:.2,ao:(a,b)=>.30+.70*b})
    p.add('solid',[[4,3],null,null],(u,v)=>{const f=u*TAU,w=.00042*(1-.5*v),x=.0032*k+.0030*k*v,y=.004+v*.0085,z=Math.sin(f)*w,a=x+Math.cos(f)*w;return [a*Math.cos(q+.4)-z*Math.sin(q+.4),y,a*Math.sin(q+.4)+z*Math.cos(q+.4)]},{at:top,tint:(u,v)=>v>.7?[.85,.72,.95]:[.20,.10,.34],ao:(u,v)=>.4+.6*v})
  }
}

export function buttercup(seed,stage=.5){
  const p=new Plant(),r=dice(seed),h=r.in(.38,.58),main=stalk(p,sprout(r,h*.62,r.in(.01,.05)),.0021,.0015,{layer:'stemHairy',cuts:[[6,9],[3,4],[1,2]]})
  const n=5+(r()<.6)
  for(let k=0;k<n;k++){
    const t=k?r.in(.5,1):1,b=main.at(t),a=k*2.1+r.sway(.6),l=h-b.y+r.sway(.06),o=l*r.in(.18,.42)
    const st=stalk(p,[b.toArray(),[b.x+Math.cos(a)*o*.7,b.y+l*.45,b.z+Math.sin(a)*o*.7],[b.x+Math.cos(a)*o,b.y+l,b.z+Math.sin(a)*o]],.0012,.0008,{cuts:[[6,9],[3,3],[1,1]]})
    cupHead(p,head(st,r,.55),k===0?stage:r()<.2?r.in(0,.12):clamp(stage+r.sway(.35),.2,1),seed*5+k)
    if(k<2)leaf(p,frame(b.toArray(),[0,1,0],a),'leafButtercup',{L:.035,W:.034,r0:.002,lift:.9,bend:.8,seed:seed+k,cuts:[[4,5],[2,2],null]})
  }
  for(let j=0;j<6;j++){
    const a=j*1.05+r(),o=r.in(.03,.09),y=r.in(.07,.20),b=[Math.cos(a)*o,y,Math.sin(a)*o]
    stalk(p,[[0,0,0],[b[0]*.4,y*.65,b[2]*.4],b],.0011,.0007,{cuts:[[5,6],[3,2],null],layer:'stemHairy'})
    const L=r.in(.05,.075);leaf(p,frame(b,[Math.cos(a)*.3,1,Math.sin(a)*.3],-a),'leafButtercup',{L,W:L*1.08,r0:-L*.36,lift:.22,bend:r.in(.3,.9),cup:.12,seed:seed+20+j,cuts:[[6,6],[3,2],[1,1]]})
  }
  p.height=h;return p
}
function cupHead(p,at,s,seed){
  const r=dice(seed),open=step(s,.1,.34),old=step(s,.8,1),L=r.in(.0145,.0178)*lerp(.45,1,open)
  for(let i=0;i<5;i++)petal(p,at,'leafBroad',{L:.0068,W:.0052,r0:.0008,lift:lerp(1.3,.42,open),bend:-.2,cup:.4,turn:i*TAU/5+.63,seed:seed+70+i,cuts:[[2,3],[1,1],null],tint:[1.12,1.02,.72],flutter:0})
  bulb(p,at,'solid',v=>[.0027*Math.cos(v*1.5),.001+.0036*Math.sin(v*1.5)],[[9,4],[5,2],[3,1]],{tint:[.80,.86,.20],ao:.8})
  if(open>.2)stamens(p,at,44,{r0:.0022,r1:.0032,len:.0046,lean:.72,colour:[1.3,1.0,.16],tip:[1.4,.98,.08],seed:seed+3,size:.00095})
  for(let i=0;i<5;i++){
    if(old>.4&&r()<.3)continue
    petal(p,at,'buttercup',{L:L*r.in(.95,1.05),W:L*r.in(1.06,1.2),r0:.0010,lift:lerp(1.45,.80+r.sway(.10),open)-old*.4,bend:lerp(-.6,.30,open),cup:lerp(.55,.30,open),wave:.03,crush:.008,turn:i*TAU/5+r.sway(.08),roll:.09,late:.9,seed:seed*31+i,cuts:[[7,8],[3,2],[1,1]],flutter:.3,ao:(a,b)=>.55+.45*step(b,0,.5)})
  }
}

export function lace(seed,stage=.5){
  const p=new Plant(),r=dice(seed),h=r.in(.66,.96),main=stalk(p,sprout(r,h,r.in(.02,.08)),.0030,.0018,{layer:'stemHairy',hairy:.0024})
  umbel(p,head(main,r,.45),stage,seed*5,r.in(.040,.054))
  if(r()<.75){
    const t=r.in(.45,.62),b=main.at(t),a=r()*TAU,l=h*(1-t)*r.in(.62,.9),o=l*.35
    const st=stalk(p,[b.toArray(),[b.x+Math.cos(a)*o*.7,b.y+l*.45,b.z+Math.sin(a)*o*.7],[b.x+Math.cos(a)*o,b.y+l,b.z+Math.sin(a)*o]],.0019,.0013,{layer:'stemHairy',cuts:[[6,9],[3,3],[1,1]]})
    umbel(p,head(st,r,.4),clamp(stage+r.sway(.5),0,1),seed*5+1,r.in(.026,.040))
  }
  for(let j=0;j<7;j++){const t=.02+j*.11,L=r.in(.12,.19)*(1-.6*t);leaf(p,frame(main.at(t).toArray(),[0,1,0],j*GOLD+r()),'leafLace',{L,W:L*.95,r0:.002,lift:r.in(.6,1.1),bend:r.in(.6,1.3),cup:.25,wave:.08,seed:seed+j,cuts:[[6,8],[2,3],j%2?null:[1,2]]})}
  p.height=h;return p
}
function umbel(p,at,s,seed,R){
  const r=dice(seed),n=30,nest=step(s,.78,1),young=1-step(s,.05,.35);R*=1-.35*young
  for(let i=0;i<9;i++)petal(p,at,'leafLace',{L:R*.55,W:R*.30,r0:.001,lift:-.35+r.sway(.2),bend:.3,turn:i*TAU/9,seed:seed+i,cuts:[[2,4],null,null]})
  const H=R*.42
  for(let i=0;i<n;i++){
    const k=Math.sqrt((i+.5)/n),q=i*GOLD+r.sway(.1),b=k*1.12,rad=R*Math.sin(b)/Math.sin(1.12)*(1-.62*nest),y=H+R*.20*(1-k*k)*(1-nest*2.4)+nest*R*.5*k+r.sway(.0014)
    const c=[Math.cos(q)*rad,y,Math.sin(q)*rad]
    const e=new T.Vector3(...c)
    p.add('stem',[[3,4],[1,2],null],(u,v)=>{const w=.00042,f=u*TAU,x=Math.pow(v,1.25);return [c[0]*x+Math.cos(f)*w,c[1]*(v*1.15-.15*v*v),c[2]*x+Math.sin(f)*w]},{at,uv:[1,1],ao:(u,v)=>.35+.5*v,tint:[1.0,1.05,.85]})
    const size=R*r.in(.155,.195)*(1-.25*k*young),m=frame(c,[c[0]*.55*(1-nest*1.8),R*.8,c[2]*.55*(1-nest*1.8)],r()*TAU),A=X(at,m)
    const fl=15
    for(let j=0;j<fl;j++){
      const kk=Math.sqrt((j+.5)/fl),qq=j*GOLD,x=size*kk,yy=size*.34*(1-kk*kk)+r.sway(.0004),w=size*r.in(.25,.33)*(1+.25*kk),t=r()*TAU,sl=kk*.55
      const cc=Math.cos(qq),ss=Math.sin(qq)
      p.add('laceFloret',[[1,1],null,null],(u,v)=>{const a=(u-.5)*2*w,b=(v-.5)*2*w,X0=a*Math.cos(t)-b*Math.sin(t),Z0=a*Math.sin(t)+b*Math.cos(t),xx=x+X0;return [xx*cc-Z0*ss,yy-X0*sl+.0004,xx*ss+Z0*cc]},{at:A,ao:.78+.22*r(),tint:nest>.4?[.95,.94,.80]:[1.06,1.06,1.07],rand:r(),flutter:.1})
    }
    p.add('stem',[[1,1],null,null],(u,v)=>[(u-.5)*size*1.1,-.0006,(v-.5)*size*1.1],{at:A,ao:.4,tint:[.9,1,.7]})
    p.add('umbellet',[null,[1,1],null],(u,v)=>{const a=(u-.5)*2.3*size,b=(v-.5)*2.3*size;return [a,size*.2,b]},{at:A,ao:.95,rand:r(),tint:nest>.4?[1.36,1.34,1.14]:[1.62,1.61,1.62]})
  }
  p.add('umbel',[null,null,[6,2]],(a,b)=>{const q=a*TAU,x=b*R*1.12*(1-.5*nest);return [Math.cos(q)*x,H+R*.28*(1-b*b*1.1),Math.sin(q)*x]},{at,map:(a,b)=>[.5+.46*b*Math.cos(a*TAU),.5+.46*b*Math.sin(a*TAU)],tint:nest>.4?[1.36,1.34,1.14]:[1.62,1.61,1.62]})
}

export function delphinium(seed,stage=.5){
  const p=new Plant(),r=dice(seed),h=r.in(.86,1.12),st=stalk(p,sprout(r,h,r.in(.02,.06),r()*TAU,.02),.0038,.0012,{cuts:[[8,16],[3,6],[1,3]]})
  const n=44,t0=.40
  for(let i=0;i<n;i++){
    const k=i/n,t=lerp(t0,.985,Math.pow(k,.86)),q=i*GOLD+r.sway(.2),o=lerp(.022,.004,k)*(1+r.sway(.2)),b=st.at(t),open=1-step(k,.60+.2*stage,.86+.12*stage)
    const e=[b.x+Math.cos(q)*o,b.y+o*.55,b.z+Math.sin(q)*o]
    p.add('stem',[[4,2],[1,1],null],(u,v)=>{const f=u*TAU,w=.0007;return [lerp(b.x,e[0],v)+Math.cos(f)*w,lerp(b.y,e[1],v)+Math.sin(f)*w,lerp(b.z,e[2],v)]},{ao:.6})
    const size=lerp(.0200,.0058,Math.pow(k,1.5)),at=frame(e,[Math.cos(q)+r.sway(.2),.32+r.sway(.25),Math.sin(q)+r.sway(.2)],r()*TAU)
    if(open<.12){bulb(p,at,'delphinium',v=>[size*.42*Math.pow(Math.sin(Math.PI*(.06+.9*v)),.8),v*size*1.15],[[8,5],[4,2],[3,1]],{uv:[1,.9],tint:lerpC([.72,1.15,.62],[1,1,1],step(k,.99,.7))});continue}
    for(let j=0;j<5;j++)petal(p,at,'delphinium',{L:size*r.in(.92,1.08),W:size*.98,r0:size*.10,lift:lerp(1.3,.30+(j%2)*.16+r.sway(.14),open),bend:r.in(-.1,.4),cup:.22,wave:.07,crush:.03,turn:j*TAU/5+r.sway(.1),seed:seed*31+i*5+j,cuts:[[4,5],[2,1],j%2||i%2?null:[1,1]],flutter:.35,ao:(a,b)=>.55+.45*b})
    if(i%2===0)p.add('delphinium',[null,null,[1,1]],(u,v)=>{const w=size*1.15;return [(u-.5)*2*w,size*.35,(v-.5)*2*w]},{at,uv:[1,1]})
    // the spur behind, the pale bee in the middle
    p.add('delphinium',[[5,4],null,null],(u,v)=>{const f=u*TAU,w=size*.16*(1-.75*v);return [Math.cos(f)*w,-v*size*.85,Math.sin(f)*w+v*v*size*.3]},{at,ao:.8})
    for(let j=0;j<4;j++)petal(p,at,'daisyA',{L:size*.42,W:size*.30,r0:size*.05,lift:1.05-j%2*.3,bend:-.3,cup:.4,turn:j*TAU/4+.3,seed:seed+i*9+j,cuts:[[2,3],null,null],tint:[.96,.95,1.02],flutter:.1,ao:(a,b)=>.5+.5*b})
  }
  for(let j=0;j<8;j++){const t=.03+j*.05,b=st.at(t),a=j*GOLD,o=r.in(.05,.10),e=[b.x+Math.cos(a)*o,b.y+o*.7,b.z+Math.sin(a)*o]
    stalk(p,[b.toArray(),[lerp(b.x,e[0],.5),b.y+o*.5,lerp(b.z,e[2],.5)],e],.0014,.0008,{cuts:[[5,5],[2,2],null]})
    const L=r.in(.07,.10);leaf(p,frame(e,[Math.cos(a)*.35,1,Math.sin(a)*.35],-a),'leafButtercup',{L,W:L*1.1,r0:-L*.35,lift:.2,bend:.6,cup:.1,seed:seed+j,cuts:[[6,6],[3,2],[1,1]]})}
  p.height=h;return p
}

// ---- what stands between and under them
export function grass(seed,kind=0){
  const p=new Plant(),r=dice(seed),n=kind===1?9:16,H=kind===1?.26:kind>1?.54:.37
  for(let i=0;i<n;i++){
    const a=r()*TAU,o=r()*.035,L=H*r.in(.55,1.12),W=(kind===1?.0085:.0046)*r.in(.8,1.25),dry=r()<.10,at=frame([Math.cos(a)*o,-.01,Math.sin(a)*o],[r.sway(.3),1,r.sway(.3)],0)
    const s={L,W,r0:0,lift:r.in(1.2,1.5),bend:r.in(.25,1.35),cup:.35,twist:r.sway(.9),late:2.2,turn:r()*TAU,seed:seed*31+i,flutter:0,ao:(u,v)=>.55+.45*v,tint:dry?[1,1,1]:[r.in(.8,1.12),r.in(.88,1.1),r.in(.75,1.1)]},of=dry?'grassDry':'grass'
    petal(p,at,of,{...s,cuts:[[2,9],[1,3],null]})
    if(i%2===0)petal(p,at,of,{...s,W:W*2,cup:0,cuts:[null,null,[1,2]]})
  }
  if(kind>1)for(let k=0;k<3;k++){
    const st=stalk(p,sprout(r,r.in(.52,.74),r.in(.02,.08)),.0010,.0005,{cuts:[[5,8],[2,3],kind===3?[1,2]:null],tint:[1.2,1.05,.8]})
    const L=r.in(.10,.15);for(const q of [0,1.3])petal(p,frame(shiftV(st.at(1),-L*.12),st.dir(1).toArray(),q),'panicle',{L,W:L*.62,lift:1.57,bend:.35,cup:.1,seed:seed+k,cuts:[[3,6],[1,2],q?null:[1,1]],flutter:.5,ao:1})
  }
  p.height=H;return p
}
const shiftV=(v,y)=>[v.x,v.y+y,v.z]
export function rosette(seed){
  const p=new Plant(),r=dice(seed)
  for(let j=0;j<8;j++){const L=r.in(.10,.19);leaf(p,frame([r.sway(.02),-.005,r.sway(.02)],[0,1,0],j*GOLD),'leafBroad',{L,W:L*r.in(.62,.78),r0:.004,lift:r.in(.55,1.15),bend:r.in(.4,1.3),cup:.22,wave:.06,seed:seed+j,cuts:[[6,9],[2,4],[1,2]],tint:[r.in(.85,1.1),1,.95]})}
  p.height=.16;return p
}
export function clover(seed){
  const p=new Plant(),r=dice(seed)
  for(let j=0;j<11;j++){
    const a=j*GOLD,o=.012+r()*.085,y=r.in(.07,.17),e=[Math.cos(a)*o,y,Math.sin(a)*o]
    stalk(p,[[e[0]*.5,-.01,e[2]*.5],[e[0]*.75,y*.6,e[2]*.75],e],.0008,.0006,{cuts:[[4,5],[2,2],null]})
    const w=r.in(.026,.040),t=r()*TAU,tl=r.sway(.5),tm=r.sway(.5)
    p.add('leafClover',[[8,8],[2,2],[1,1]],(u,v)=>{const x=(u-.5)*w,z=(v-.5)*w,q=Math.hypot(x,z)/w;return [e[0]+x*Math.cos(t)-z*Math.sin(t),y+x*tl+z*tm+w*(.42*q*q-.05*Math.cos(3*Math.atan2(x,z))*q),e[2]+x*Math.sin(t)+z*Math.cos(t)]},{rand:r(),ao:.95,tint:[r.in(.9,1.1),1.05,.95]})
  }
  p.height=.14;return p
}
// The climber is a rambling rose: compound leaves, and flowers in handfuls.
function rose(p,at,s,seed){
  const r=dice(seed),open=step(s,.12,.5),R=r.in(.0150,.0195)
  for(let i=0;i<5;i++)petal(p,at,'leafBroad',{L:.0085,W:.0044,r0:.0012,lift:lerp(1.35,-.35,open),bend:.3,turn:i*TAU/5+.4,cup:.2,seed:seed+60+i,cuts:[[2,3],null,null],tint:[1.05,1.02,.9],flutter:0})
  bulb(p,at,'solid',v=>[lerp(.0011,.0026,Math.sin(v*1.5)),-.0050+v*.0052],[[8,3],[4,1],null],{tint:[.50,.62,.26],ao:.8})
  if(open<.05){bulb(p,at,'rose',v=>[.0040*Math.pow(Math.sin(Math.PI*(.08+.88*v)),.75),v*.0118],[[12,7],[6,3],[4,2]],{paint:1,tint:[1.02,.92,.94],uv:[2,.8]});return}
  // turn after turn, each set smaller, steeper and more curled than the one outside it
  const rings=[[5,1,.12,.42],[5,.90,.42,.35],[5,.76,.74,.25],[4,.58,1.02,.10],[4,.42,1.26,-.10]]
  rings.forEach(([n,size,lift,bend],j)=>{for(let i=0;i<n;i++){
    const L=R*size*r.in(.93,1.07)
    petal(p,at,'rose',{L,W:L*1.22,r0:.0012*(1-j*.12),lift:lerp(1.42,lift+r.sway(.12),open),bend:lerp(-.5,bend,open),cup:lerp(.6,.20+j*.10,open),wave:.05,crush:.02,turn:i*TAU/n+j*.63+r.sway(.12),late:2.2,seed:seed*31+j*7+i,
      cuts:[[5,6],j<3?[2,3]:[2,2],j===0||j===2&&i%2===0?[1,1]:null],paint:1,flutter:.25,tint:[1,1-.035*j,1-.045*j],ao:(a,b)=>lerp(.42,1,step(b,.05,.7))*(1-.06*j)})
  }})
  stamens(p,at,16,{r0:.0004,r1:.0016,len:.0062,lean:.5,colour:[1.3,1.2,.7],tip:[1.35,1.0,.3],seed:seed+3,size:.0010})
}
function roseLeaf(p,at,size,seed,young){
  const r=dice(seed),L=size*2.5,n=2+(r()<.5),bend=r.in(.4,1.1),spot=t=>[L*t*Math.cos(.55-bend*t*.6),L*t*Math.sin(.55-bend*t*.6),0]
  const q=(t,w,o=0)=>{const [x,y]=spot(t);return [x,y,o]}
  p.add('stem',[[4,5],[2,2],null],(a,b)=>{const [x,y]=spot(b),f=a*TAU;return [x,y+Math.sin(f)*.0007,Math.cos(f)*.0007]},{at,tint:young?[1.2,.72,.6]:[1.05,.95,.8]})
  const tint=young?[1.30,.92,.78]:[r.in(.86,1.1),r.in(.92,1.05),.95]
  const one=(t,turn,k)=>{const [x,y]=spot(t),l=size*k;leaf(p,X(at,shift(x,y,0)),'leafRose',{L:l,W:l*.80,r0:.0018,lift:r.in(-.05,.35),bend:r.in(.2,.9),cup:.24,wave:.05,turn,seed:seed*7+Math.round(t*90+turn*9),cuts:[[5,6],[2,2],[1,1]],tint})}
  one(1,0,1.08);for(let i=0;i<n;i++)for(const s of [-1,1])one(.42+.42*i/Math.max(1,n-1)+r.sway(.03),s*(1.25-.2*i),lerp(.78,1,i/n))
}
export function shoot(seed,bloom=0){
  const p=new Plant(),r=dice(seed),h=r.in(.08,.17),st=stalk(p,[[0,0,0],[r.sway(.03),h*.5,r.sway(.03)],[r.sway(.06),h*.95,r.sway(.06)]],.0016,.0008,{cuts:[[6,7],[3,3],null],tint:[1.1,.86,.68]})
  const n=3+Math.floor(r()*3)
  for(let j=0;j<n;j++){const t=(j+.5)/n;roseLeaf(p,frame(st.at(t).toArray(),[r.sway(.7),1,r.sway(.7)],j*GOLD+r()),r.in(.017,.034)*(t>.85?.7:1),seed+j*11,t>.8&&!bloom)}
  for(let k=0;k<bloom;k++){
    const a=k*GOLD+r(),b=st.at(.80+.2*k/Math.max(1,bloom)),l=r.in(.018,.040),o=l*r.in(.6,1.0),e=[b.x+Math.cos(a)*o,b.y+l*.9,b.z+Math.sin(a)*o]
    stalk(p,[b.toArray(),[lerp(b.x,e[0],.45),b.y+l*.5,lerp(b.z,e[2],.45)],e],.0008,.0007,{cuts:[[5,4],[2,1],null],tint:[1.05,.95,.75]})
    rose(p,frame(e,[Math.cos(a)*.75+r.sway(.3),.85,Math.sin(a)*.75+r.sway(.3)],r()*TAU),k===bloom-1&&bloom>2?0:r()<.2?r.in(.2,.35):r.in(.5,1),seed*13+k)
  }
  p.height=h;return p
}
