import {Plan} from './plan.js'
import {Mason,steps,range,ovolo,cavetto,cyma,arcTo} from './mason.js'
import {doorPair} from './joinery.js'

// The long gallery of a house whose garden has come in. Tall windows down one side, painted
// panelling down the other, an oak floor. By the door one came in at it is kept as a floor
// should be; farther on there is no floor any more.
export const HALF=3.2,BACK=4,FRONT=-20,PITCH=4,BAYS=6,TOP=4.95,DEEP=.46
export const HEAD=3.72,WIN=1.06,SILL=.10
export const middles=Array.from({length:BAYS},(_,k)=>BACK-(k+.5)*PITCH)
export const openLeaves=[1,4]
// how far the garden has got: 0 bare boards, 1 no boards at all
export const grown=(x,z)=>{const t=Math.min(1,Math.max(0,(1.5-z)/6.4));return t*t*(3-2*t)}

export function bloom(){
  const p=new Plan(1,{
    width:HALF*2,height:TOP,front:FRONT,back:BACK,nearFloor:0,eyeHeight:1.5,share:.45,threshold:0,doorWidth:1.44,doorHeight:2.5,
    camera:{eye:[.35,1.5,3.2],target:[-.25,1.12,-8],fov:62},
    sun:[-1,.56,-.62],sunRGB:[9.4,7.7,5.3],sky:[1,1.1,1.4],
    dome:{up:[.80,1.16,2.00],side:[1.95,1.98,2.05],down:[2.70,2.58,2.50],glow:[2.0,1.5,1.0],power:6},
    air:[.86,.88,.84],fog:.0016,scatter:0,exposure:1.58,baseline:0,grain:.010,vignette:.24,bloom:.62,env:.8,ppm:14,
    tint:[1.0,1,1.03],heavens:{sun:[4.9,4.2,3.2],up:[.24,.40,.80],side:[.60,.64,.74],gain:[9.5,9.5,9.5],lid:[-7,-7,.24],house:[0,(FRONT+BACK)/2,4.4,(BACK-FRONT)/2],wind:[1.4,.3],from:[820,300]}
  })
  p.material('wall',0xd2dad0,'plain',.60)
  p.material('trim',0xe9e6da,'plain',.46)
  p.material('ceiling',0xeeebe2,'plain',.84)
  p.material('oak',0xa8855f,'plain',.44,0,[0,0,0],{bakeAlbedo:[.25,.235,.145]})
  p.material('sash',0xe4e4da,'plain',.42)
  p.material('leaf',0xe2e2d8,'paint',.42)
  p.material('brass',0xb08a4c,'steel',.30,.75)
  p.material('ground',0xc9c6be,'plain',.8)
  const m=p.mason=new Mason(),H=TOP

  // --- oak, laid slantwise
  const q=Math.SQRT1_2
  m.patch('oak',steps(-HALF-.02,HALF+.02,.16),steps(BACK,FRONT,.16),(x,z)=>[x,0,z],{normal:()=>[0,1,0],uv:(x,z)=>[(x+z)*q,(x-z)*q]})

  // --- the wall's line on the plan: shallow pilasters between the bays, on both sides
  const PW=.21,PD=.065
  const line=s=>{
    const w=[];for(let k=0;k<=BAYS;k++){const z=BACK-k*PITCH;const a=k===0?[]:[[s*HALF,z+PW],[s*(HALF-PD),z+PW]],b=k===BAYS?[]:[[s*(HALF-PD),z-PW],[s*HALF,z-PW]]
      if(k===0)w.push([s*(HALF-PD),z]);w.push(...a,...b);if(k===BAYS)w.push([s*(HALF-PD),z])}
    return w
  }
  const skirt=[[0,0],[.024,0],[.024,.17],...cyma([.024,.17],[.008,.225],7),[0,.23]]
  const dado=[[0,.93],[.016,.935],...cavetto([.016,.935],[.030,.965],4),[.046,.97],[.046,.995],...ovolo([.046,.995],[.028,1.018],4),[0,1.03]]
  const cornice=[[0,4.02],[.018,4.02],[.018,4.06],...cyma([.018,4.06],[.052,4.12],7),[.058,4.125],[.058,4.225],[.10,4.232],...ovolo([.10,4.232],[.15,4.285],6),[.215,4.292],[.215,4.352],...cyma([.215,4.352],[.29,4.44],9),[.29,4.462],[.27,4.47]]
  for(const s of [-1,1]){
    const w=line(s),turn=s>0?1:-1
    m.wrap('trim',cornice,w,0,{turn,step:.25})
    // dentils under the cornice, one after another as long as the wall goes
    for(let z=BACK-.1;z>FRONT+.05;z-=.118){
      const k=Math.round((BACK-z)/PITCH),face=Math.abs(BACK-k*PITCH-z)<PW-.02?HALF-PD:HALF
      if(Math.abs(Math.abs(BACK-k*PITCH-z)-PW)<.055)continue
      m.block('trim',[s*(face-.058-.019),4.175,z],[.038,.072,.066],{skip:s>0?'XY':'xY'})
    }
    // cove from the cornice to the flat of the ceiling
    m.patch('ceiling',range(10),steps(BACK,FRONT,.3),(t,z)=>{const a=t*Math.PI/2,R=.48;return [s*(HALF-.27-R*(1-Math.cos(a))),4.47+R*Math.sin(a),z]},{normal:t=>{const a=t*Math.PI/2;return [-s*Math.cos(a),-Math.sin(a),0]}})
  }
  const cx=HALF-.27-.48
  m.patch('ceiling',steps(-cx,cx,.24),steps(BACK,FRONT,.24),(x,z)=>[x,H,z],{normal:()=>[0,-1,0],uv:(x,z)=>[x,z]})
  // raised ribs lay the ceiling out in long fields, with a rose in every second one
  const rib=[[0,0],[.014,0],...ovolo([.014,.004],[.034,.022],4),[.034,.046],...ovolo([.034,.046],[.012,.066],4),[0,.07]]
  for(let k=0;k<3;k++){const z1=BACK-.45-k*8,z0=BACK+.45-(k+1)*8;m.frame('trim',rib,[-cx+.28,H,z1],[2*cx-.56,0,0],[0,0,z0-z1],[0,-1,0]);m.frame('trim',rib,[-cx+.42,H,z1-.14],[2*cx-.84,0,0],[0,0,z0-z1+.28],[0,-1,0])
    const zc=(z0+z1)/2,rose=[[.62,0],[.60,.018],[.56,.022],[.53,.012],[.45,.014],...arcTo(.41,.022,.028,0,180,6),[.36,.014],[.24,.022],[.20,.045],[.12,.055],[.10,.075],...arcTo(.05,.075,.04,0,90,5),[0,.115]]
    for(const r of m.runs(rose)){m.patch('trim',range(64),r.map((_,i)=>i),(u,i)=>{const a=u*2*Math.PI,e=r[Math.round(i)];const lobe=e.x>.44&&e.x<.615?1+.018*Math.cos(a*24):1;return [e.x*lobe*Math.cos(a),H-e.y,zc+e.x*lobe*Math.sin(a)]},{face:[0,-1,0]})}
  }

  // --- the panelled side
  {
    const w=line(1);m.wrap('trim',skirt,w,0,{turn:1});m.wrap('trim',dado,w,0,{turn:1})
    m.wrap('wall',steps(0,4.03,.17).map(y=>[0,y]),w,0,{turn:1,step:.18})
    const bead=[[0,0],[.010,0],...arcTo(.010,.010,.010,-90,60,5),[.012,.022],...cyma([.012,.022],[.004,.046],6),[0,.05]]
    const X=HALF,n=[-1,0,0]
    for(const c of middles){
      const half=PITCH/2-PW-.17
      m.frame('trim',bead,[X,.33,c+half],[0,0,-2*half],[0,.50,0],n)
      // one broad field between two narrow ones
      const b=.98
      m.frame('trim',bead,[X,1.17,c+b],[0,0,-2*b],[0,2.70,0],n);m.frame('trim',bead.map(([a,e])=>[a*.7,e*.7]),[X,1.27,c+b-.10],[0,0,-2*b+.2],[0,2.50,0],n)
      for(const s of [-1,1]){const lo=b+.12,wd=half-lo;m.frame('trim',bead,[X,1.17,c+s*(lo+wd/2)+wd/2],[0,0,-wd],[0,2.70,0],n)}
    }
  }
  // --- the side of the windows
  {
    const X=-HALF,o=X-DEEP
    // wall pieces: beside, over and under every opening
    const strip=(a,b,y0,y1)=>m.patch('wall',steps(a,b,.17),steps(y0,y1,.17),(z,y)=>[X,y,z],{normal:()=>[1,0,0],uv:(z,y)=>[z,y]})
    for(let k=0;k<=BAYS;k++){
      const z=BACK-k*PITCH,a=k===0?0:PW,b=k===BAYS?0:PW
      m.patch('wall',steps(z+a,z-b,.14),steps(0,4.03,.17),(zz,y)=>[X+PD,y,zz],{normal:()=>[1,0,0],uv:(zz,y)=>[zz,y]})
      for(const [e,s] of [[a,1],[b,-1]])if(e)m.patch('wall',[0,1],steps(0,4.03,.17),(t,y)=>[X+PD*t,y,z+s*e],{normal:()=>[0,0,s],uv:(t,y)=>[t*PD,y]})
    }
    for(const c of middles){
      strip(c+PITCH/2-PW,c+WIN,0,4.03);strip(c-WIN,c-PITCH/2+PW,0,4.03);strip(c+WIN,c-WIN,HEAD,4.03);strip(c+WIN,c-WIN,0,SILL)
      // short lengths of skirting and rail between window and pilaster
      for(const s of [-1,1]){const a=c+s*(PITCH/2-PW),b=c+s*(WIN+.17),pts=s>0?[[X,a],[X,b]]:[[X,b],[X,a]];m.wrap('trim',skirt,pts,0,{turn:-1});m.wrap('trim',dado,pts,0,{turn:-1})}
      // reveals, the stone under one's hand, the soffit
      for(const s of [-1,1]){m.patch('trim',steps(X,o,.12),steps(SILL,HEAD,.17),(x,y)=>[x,y,c+s*WIN],{normal:()=>[0,0,-s],uv:(x,y)=>[x,y]})
        const bead=[[0,0],[.008,0],...arcTo(.008,.008,.008,-90,60,4),[.004,.034],[0,.036]]
        for(const [y0,y1] of [[.32,.95],[1.10,2.62],[2.77,3.56]])m.frame('trim',bead,[X-.07,y0,c+s*WIN],[-(DEEP-.22),0,0],[0,y1-y0,0],[0,0,-s],{step:.3})}
      m.patch('trim',steps(X,o,.12),steps(c-WIN,c+WIN,.17),(x,z)=>[x,HEAD,z],{normal:()=>[0,-1,0],uv:(x,z)=>[x,z]})
      m.patch('ground',steps(X+.03,o-.12,.12),steps(c-WIN,c+WIN,.17),(x,z)=>[x,SILL,z],{normal:()=>[0,1,0],uv:(x,z)=>[x,z]})
      m.patch('ground',steps(SILL-.03,SILL,.03),steps(c-WIN,c+WIN,.3),(y,z)=>[X+.03,y,z],{normal:()=>[1,0,0],uv:(y,z)=>[y,z]})
      const arch=[[0,0],[.030,0],[.030,.050],[.042,.056],[.042,.110],...ovolo([.042,.110],[.066,.145],5),[.066,.165],[0,.17]]
      const N=[1,0,0]
      for(const s of [-1,1])m.line('trim',arch,[X,0,c+s*WIN],[X,HEAD,c+s*WIN],N,[0,0,s],{step:.2,mitre:[0,1].map(()=>0)})
      m.line('trim',arch,[X,HEAD,c-WIN-.17],[X,HEAD,c+WIN+.17],N,[0,1,0],{step:.2})
    }
    // --- sashes: a fixed light over two tall leaves; two of the six windows stand open
    const lock=.30,x=X-lock,sec=(w,d)=>[[-d/2,-w/2+.004],[-d/2+.004,-w/2],[d/2-.012,-w/2],[d/2,-w/2+.012],[d/2,w/2-.012],[d/2-.012,w/2],[-d/2+.004,w/2],[-d/2,w/2-.004]]
    const T=2.86,glass=p.panes=[]
    middles.forEach((c,k)=>{
      const out=[1,0,0],B=(w,d,a,b,o2=out)=>m.bar('sash',sec(w,d),a,b,o2,{step:.4})
      B(.07,.10,[x,SILL,c-WIN+.035],[x,HEAD,c-WIN+.035]);B(.07,.10,[x,SILL,c+WIN-.035],[x,HEAD,c+WIN-.035])
      B(.07,.10,[x,HEAD-.035,c-WIN],[x,HEAD-.035,c+WIN]);B(.10,.11,[x,T,c-WIN],[x,T,c+WIN]);B(.06,.12,[x,SILL+.02,c-WIN],[x,SILL+.02,c+WIN])
      for(const e of [-.5,0,.5])B(.028,.045,[x,T,c+e*(WIN*2-.14)*.5*1.0],[x,HEAD,c+e*(WIN*2-.14)*.5])
      glass.push({o:[x,T+.05,c-WIN+.07],a:[0,0,2*WIN-.14],b:[0,HEAD-T-.12,0]})
      for(const s of [-1,1]){
        const open=openLeaves.includes(k)?(s>0?1.72:1.42):0,hz=c+s*(WIN-.07),L=WIN-.075,ca=Math.cos(open),sa=Math.sin(open)
        const at=(d,y)=>[x-d*sa,y,hz-s*d*ca],nn=[ca,0,-s*sa],y0=SILL+.055,y1=T-.055
        const F=(w,d,a,b)=>m.bar('sash',sec(w,d),a,b,nn,{step:.4})
        F(.062,.05,at(.031,y0),at(.031,y1));F(.062,.05,at(L-.031,y0),at(L-.031,y1));F(.062,.05,at(0,y1-.031),at(L,y1-.031));F(.17,.05,at(0,y0+.085),at(L,y0+.085))
        for(let j=1;j<4;j++){const y=y0+.17+(y1-y0-.17-.062)*j/4;F(.024,.036,at(.05,y),at(L-.05,y))}
        F(.024,.036,at(L/2,y0+.15),at(L/2,y1-.05))
        glass.push({o:at(.062,y0+.17),a:[-(L-.124)*sa,0,-s*(L-.124)*ca],b:[0,y1-y0-.232,0]})
      }
    })
    // the outside face, for whoever looks back at it past an open leaf, and to keep out the sun
    m.patch('ground',steps(BACK+.4,FRONT-.4,1),steps(-6,.10,1.2),(z,y)=>[o,y,z],{normal:()=>[-1,0,0]})
    for(let k=0;k<=BAYS;k++){const z=BACK-k*PITCH,a=k===0?z+.4:z+PITCH/2-WIN,b=k===BAYS?z-.4:z-PITCH/2+WIN;m.patch('ground',steps(a,b,.4),steps(.1,HEAD,.5),(zz,y)=>[o,y,zz],{normal:()=>[-1,0,0]})}
    m.patch('ground',steps(BACK+.4,FRONT-.4,.5),steps(HEAD,H+.5,.5),(z,y)=>[o,y,z],{normal:()=>[-1,0,0]})
  }

  // an outer skin a hand's breadth away, so the sun has no crack to come in by
  const sk=.16
  m.flat('ground',[-3.9,-1,FRONT-sk],[0,H+2,0],[7.8,0,0],{step:.9});m.flat('ground',[-3.9,-1,BACK+sk],[7.8,0,0],[0,H+2,0],{step:.9})
  m.flat('ground',[HALF+sk,-1,BACK+.4],[0,0,FRONT-BACK-.8],[0,H+2,0],{step:1});m.flat('ground',[-3.9,H+.12,BACK+.4],[7.8,0,0],[0,0,FRONT-BACK-.8],{step:1})
  // --- the two ends, each with its door
  for(const [z,n] of [[FRONT,1],[BACK,-1]]){
    const dw=p.doorWidth/2,dh=p.doorHeight,N=[0,0,n],flat=(x0,x1,y0,y1)=>m.patch('wall',steps(x0,x1,.17),steps(y0,y1,.17),(x,y)=>[x,y,z],{normal:()=>N,uv:(x,y)=>[x,y]})
    flat(-HALF,-dw,0,dh);flat(dw,HALF,0,dh);m.patch('wall',[...steps(-HALF,-dw,.17),...steps(-dw,dw,.17).slice(1,-1),...steps(dw,HALF,.17)],steps(dh,4.03,.17),(x,y)=>[x,y,z],{normal:()=>N,uv:(x,y)=>[x,y]})
    // above the cornice the wall follows the cove
    const E=HALF-PD
    m.patch('ceiling',[...range(12).map(t=>-cx-.48*Math.cos(t*Math.PI/2)),...steps(-cx+.2,cx-.2,.24),...range(12).map(t=>cx+.48*Math.sin(t*Math.PI/2))],range(5),(x,t)=>{const e=Math.max(0,Math.abs(x)-cx),y=4.47+Math.sqrt(Math.max(0,.48*.48-e*e));return [x,4.46+(y-4.46)*t,z]},{normal:()=>N})
    m.wrap('trim',cornice,n>0?[[-E,z],[E,z]]:[[E,z],[-E,z]],0,{turn:-1})
    for(const s of [-1,1]){const a=s*(dw+.21),b=s*E,pts=(n>0)===(s>0)?[[a,z],[b,z]]:[[b,z],[a,z]];m.wrap('trim',skirt,pts,0,{turn:-1});m.wrap('trim',dado,pts,0,{turn:-1})
      const bead=[[0,0],[.010,0],...arcTo(.010,.010,.010,-90,60,5),[.012,.022],...cyma([.012,.022],[.004,.046],6),[0,.05]],x0=Math.min(s*(dw+.42),s*(E-.2)),wd=Math.abs(E-.2-dw-.42)
      m.frame('trim',bead,[x0,.33,z],[wd,0,0],[0,.5,0],N);m.frame('trim',bead,[x0,1.17,z],[wd,0,0],[0,2.7,0],N);m.frame('trim',bead.map(([a,e])=>[a*.7,e*.7]),[x0+.1,1.27,z],[wd-.2,0,0],[0,2.5,0],N)}
    const arch=[[0,0],[.040,0],[.040,.065],[.054,.072],[.054,.135],...ovolo([.054,.135],[.085,.175],5),[.085,.20],[0,.205]]
    for(const s of [-1,1])m.line('trim',arch,[s*dw,0,z],[s*dw,dh,z],N,[s,0,0],{step:.2})
    m.line('trim',arch,[-dw-.205,dh,z],[dw+.205,dh,z],N,[0,1,0],{step:.2})
    // over the door a panel with a shallow hood
    m.frame('trim',arch.slice(0,-1).map(([a,b])=>[a*.6,b*.5]),[-dw-.10,dh+.32,z],[2*dw+.20,0,0],[0,.80,0],N)
    const hood=[[0,3.68],[.03,3.68],[.03,3.71],...cyma([.03,3.71],[.12,3.79],8),[.12,3.81],[0,3.84]]
    m.wrap('trim',hood,n>0?[[-dw-.22,z],[dw+.22,z]]:[[dw+.22,z],[-dw-.22,z]],0,{turn:-1})
  }
  // --- the door: two leaves, three fields each
  p.exit={door:'leaf',trim:'leaf',frame:.03}
  doorPair(p,{wall:'trim',z:FRONT,width:p.doorWidth,height:p.doorHeight,rails:[[.004,.21],[.95,.14],[p.doorHeight-.14,.14]],hex:0xe6e6dd,bronze:0xb08a4c})
  return p.finish()
}
