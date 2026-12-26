// What a visitor can and cannot do in carriage 08 (room 9), and what the eyes do meanwhile.
// node tools/weird-walk.mjs [grass|marble|reach|gaze|stare|self|again|plain|phone ...]   HOST, SHOTS=directory for pictures along the way
import {chromium} from 'playwright'
const HOST=process.env.HOST||'http://localhost:5214/',SHOTS=process.env.SHOTS,gl=process.env.GL||(process.platform==='darwin'?'metal':'d3d11')
const b=await chromium.launch({channel:'chrome',args:['--use-angle='+gl,'--ignore-gpu-blocklist']}),t0=Date.now();let bad=0
const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,x)}
async function open(o={},q=''){const c=await b.newContext({viewport:{width:960,height:540},...o}),p=await c.newPage();p.on('pageerror',e=>ok('page error',false,e.message))
  await p.goto(HOST+'?study&room=9'+q,{waitUntil:'commit'});await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:60000});return p}
const put=(p,x,z,yaw=0,pitch=0)=>p.evaluate(([x,z,yaw,pitch])=>{const c=study.player;if(x!=null){c.position.x=x;c.position.z=z}c.rotation.set(pitch,yaw,study.current.gear?.over?Math.PI:0)},[x,z,yaw,pitch])
const at=p=>p.evaluate(()=>{const c=study.player,g=study.current.gear;return {x:c.position.x,y:c.position.y,z:c.position.z,pitch:c.rotation.x,over:g?.over,seen:g?.seen,blame:g?.blame,shut:study.shut,room:study.current.p.id}})
const till=(p,f,ms=12000,a)=>p.waitForFunction(f,a,{timeout:ms}),shot=(p,n)=>SHOTS&&p.screenshot({path:SHOTS+'/'+n+'.jpg',type:'jpeg',quality:86}),wait=(p,ms)=>p.waitForTimeout(ms)
// Walk, with the key held down, turned towards each place in turn
async function walk(p,places,ms=12000){await p.keyboard.down('KeyW')
  try{for(const [x,z] of places){const end=Date.now()+ms;for(;;){const a=await at(p),dx=x-a.x,dz=z-a.z;if(Math.hypot(dx,dz)<.24)break;if(Date.now()>end)return false;await put(p,null,0,Math.atan2(-dx,-dz),0);await wait(p,30)}}}finally{await p.keyboard.up('KeyW')}
  return true}
const up=async p=>{const a=await at(p);await put(p,a.x,a.z,0,a.over?-1.2:1.2);await till(p,o=>study.current.gear.over!==o&&!study.current.gear.turning,9000,a.over)}
const IN=[[1.2,1.5],[1.62,.2],[1.62,-3.3],[-1.6,-3.55],[-1.7,-6.3],[1.6,-6.45]]
const jobs={
  // from the door one comes in by to the next carriage, by the keys only
  async grass(){const p=await open();ok('the door is shut at first',(await at(p)).shut);await shot(p,'in')
    ok('one can walk in, and round both corners',await walk(p,IN));await put(p,null,0,-Math.PI/2,0);await p.keyboard.down('KeyW');await wait(p,900);await p.keyboard.up('KeyW');const e=await at(p);ok('and there it stops',e.z>-7.1&&e.x<2.4,e.x.toFixed(2)+' '+e.z.toFixed(2))
    await up(p);const f=await at(p);ok('looking up, one ends up standing on the glass',f.over&&Math.abs(f.y-3.25)<.05&&Math.abs(f.x)<1.8&&f.z<-4.4&&f.z>-9.2);await put(p,null,0,0,.95);await wait(p,900);await shot(p,'glass')
    ok('over the glass, in at the second opening',await walk(p,[[1.1,-8.8],[1.68,-9.9],[1.68,-11.3],[-1.6,-11.42]]));await put(p,null,0,0,0);await p.keyboard.down('KeyW');await wait(p,700);await p.keyboard.up('KeyW');ok('which stops as well',(await at(p)).z>-12.2);ok('the door is still shut',(await at(p)).shut)
    await up(p);const a=await at(p);ok('looking up again one is back on the grass, and the door gives',!a.over&&Math.abs(a.y-1.55)<.05&&!a.shut)
    ok('the way to it is free',await walk(p,[[0,-13.0]]));await put(p,0,-13.0,-.75,.42);await till(p,()=>study.current.gear.round===1);await wait(p,1800);await shot(p,'window');await put(p,0,-15.3);await wait(p,1500);await shot(p,'door')
    await p.keyboard.down('KeyW');await till(p,()=>study.moving);await p.keyboard.up('KeyW');await wait(p,900);await shot(p,'corridor');await till(p,()=>study.current.p.id===8&&!study.moving,60000);ok('and one comes out in the next carriage',true)},
  // every place one can get to on foot, from where one comes in, by the same rule the walking uses; on the grass and on the marble
  async reach(){const p=await open()
    const flood=(which,x,z)=>p.evaluate(([w,x0,z0])=>{const p=study.current.p,list=p[w],R=.216,s=.05,seen=new Set(),q=[[Math.round(x0/s),Math.round(z0/s)]],hit=(x,z)=>Math.abs(x)>2.4-R||z>4-R||z<-17+R||list.some(([a,b,c,d])=>{const u=x-Math.min(c,Math.max(a,x)),v=z-Math.min(d,Math.max(b,z));return u*u+v*v<R*R});let far=9
      while(q.length){const [i,j]=q.pop(),k=i+','+j;if(seen.has(k)||hit(i*s,j*s))continue;seen.add(k);far=Math.min(far,j*s);q.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])}return {far:+far.toFixed(2),end:seen.has('34,-129')}},[which,x,z])
    const g=await flood('below',0,3.4),c=await flood('above',0,3.4),d=await flood('below',0,-8.4)
    ok('on the grass there is no way past, anywhere',g.far>-7.1&&g.end,JSON.stringify(g));ok('nor on the marble',c.far>-12.21&&c.far<-10.7,JSON.stringify(c));ok('but beyond, the grass goes on to the door',d.far<-16.6,d.far)
    await p.evaluate(()=>study.current.gear.lock.skip());const h=await flood('below',0,3.4);ok('whoever has been here finds the last wall open at its end',h.far<-16.6,h.far)
    ok('and walks through',await walk(p,[[1.8,-6.45],[1.85,-7.9],[1.6,-8.6]].map((q,i)=>q).reduce((l,q)=>[...l,q],IN.slice())));await put(p,.6,-5.95,-2.3+Math.PI,-.05);await wait(p,300);await put(p,1.0,-6.0,-.75,0);await wait(p,500);await shot(p,'open')},
  // under their eyes one is slow; where none of them reaches, not
  async gaze(){const p=await open()
    const map=await p.evaluate(()=>{const g=study.current.gear,l=study.current.live.eyes,c=study.player.position.clone(),o=[];for(let z=3.5;z>-7;z-=.25){let s='';for(let x=-2;x<=2;x+=.5){c.set(x,1.55,z);let f=1;l.forEach((e,i)=>{const q=e.quaternion.clone();e.lookAt(c);e.updateMatrixWorld();f*=1-g.looks(c)[i];e.quaternion.copy(q);e.updateMatrixWorld()});s+=Math.round((1-f)*9)}o.push(s)}return o});if(process.env.MAP)console.log(map.join('\n'))
    ok('there are places in their sight and places out of it',map.join('').match(/9/g)?.length>20&&map.join('').match(/0/g)?.length>20)
    const pace=()=>p.evaluate(()=>study.current.p.pace())
    await put(p,-.1,3.2,-.3);await wait(p,900)
    const on=await pace()
    ok('visible gaze slows movement',on>=.57&&on<.63,String(on))
    await put(p,-.1,3.2,Math.PI)
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
    const off=await pace()
    ok('turning away at the same position immediately restores full pace',off===1,String(off))
    await put(p,1.6,-.45,0);await wait(p,350)
    ok('unwatched corridor keeps full pace',await pace()===1)},
  async stare(){const p=await open(),turned=()=>p.evaluate(()=>{const c=study.player.position,l=study.current.live.eyes.slice(0,-1);return l.map(o=>{const d=o.getWorldDirection(c.clone());return +d.dot(c.clone().sub(o.position).normalize()).toFixed(2)})})
    for(const [name,x,z,yaw,over] of [['on the grass',1.5,-6.45,-Math.PI/2,false],['on the marble',-1.7,-11.42,Math.PI/2,true]]){
      if(over){await put(p,1.3,-6.45);await up(p);await put(p,1.68,-11.4);await wait(p,1800)}else{await put(p,-1.7,-6.0);await wait(p,900)}
      const t=await p.evaluate(([x,z,yaw])=>new Promise(done=>{const c=study.player,l=study.current.live.eyes.slice(0,-1);c.position.x=x;c.position.z=z;c.rotation.y=yaw;c.rotation.x=0;let s=null;const f=n=>{const g=study.current.gear;if(g.blame)s??=n;const all=l.every(o=>o.getWorldDirection(c.position.clone()).dot(c.position.clone().sub(o.position).normalize())>.985);if(s&&all)done(n-s);else if(s&&n-s>3000)done(9999);else requestAnimationFrame(f)};requestAnimationFrame(f)}),[x,z,yaw])
      ok(name+', where it stops, all of them turn to one at once',t<430,t.toFixed(0)+' ms '+JSON.stringify(await turned()))
      await wait(p,500);const s=await p.evaluate(()=>study.current.live.eyes.slice(0,-1).map(o=>o.userData.u.uPupil.value));ok('and their pupils are small',s.every(v=>v<.2),Math.max(...s).toFixed(2));if(!over){await put(p,null,0,1.5,.55);}
      await put(p,null,0,yaw+Math.PI,0);await wait(p,300);ok('they let go when one turns round',!(await at(p)).blame)}},
  // the picture in the great pupil: somebody there, who walks as one walks
  async self(){const p=await open();await put(p,1.3,-6.45);await up(p);await put(p,0,-5.6,0,.92);await wait(p,2600);await shot(p,'self')
    const look=()=>p.evaluate(()=>{const s=study.current.live.self,r=study.renderer,rt=s.uniforms.uOwn.value,n=rt.image.width;return {on:s.uniforms.uOwnOn.value,met:study.current.live.met,n}});const a=await look();ok('the great one has the room in its pupil',a.on>.9&&a.met,JSON.stringify(a))
    ok('and nobody stands in it',await p.evaluate(()=>{let n=0;study.current.scene.traverse(o=>{if(o.name==='somebody')n++});return n===0}));await put(p,0,-5.6,Math.PI,-.4);await wait(p,1500);ok('looked away from, nothing is drawn',!(await look()).met)},
  async arrows(){const p=await open(),rolls=()=>p.evaluate(()=>study.current.live.arrows.map(a=>+a.rotation.z.toFixed(2)));const a=await rolls()
    await put(p,1.5,-6.45,-Math.PI/2,0);await wait(p,1900);const seen=await rolls();ok('an arrow one is looking at does not change',seen[4]===a[4]);await put(p,1.5,-6.45,Math.PI/2,0);await wait(p,350);await put(p,1.62,-1.0,Math.PI,0);await wait(p,350);ok('behind one’s back they all come to point up',(await rolls()).every(v=>Math.abs(v-1.57)<.02))
    const low=()=>p.evaluate(()=>study.current.live.plants.stand.list.filter(q=>q.low<1).length),n=await low();await walk(p,[[1.62,-2.6]]);ok('steps stay in the grass',await low()>n+5)},
  // no turning over: it grows light, and one stands there
  async plain(){const p=await open({reducedMotion:'reduce'});await put(p,1.3,-6.45,0,1.2);const r=await p.evaluate(()=>new Promise(done=>{const l=new Set(),w=[],f=()=>{const g=study.current.gear,c=study.player;if(g.turning){l.add([c.rotation.x,c.rotation.y,c.rotation.z,c.position.y].map(v=>v.toFixed(2)).join());w.push(study.eyes.white)}if(g.over&&!g.turning)return done({poses:[...l],white:Math.max(...w)});requestAnimationFrame(f)};f()}));ok('two pictures and white between them',r.poses.length<=3&&r.white>.95,r.poses.join(' | '))},
  // a thumb on the stick, and a finger that draws the ceiling down
  async phone(){const p=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}),s=await p.context().newCDPSession(p),touch=(type,...l)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:l.map(([x,y,id])=>({x,y,id}))});await wait(p,700);await shot(p,'phone')
    const j=await p.locator('#joystick').boundingBox(),x=j.x+j.width/2,y=j.y+j.height/2,z=(await at(p)).z;await put(p,1.65,1.4);await touch('touchStart',[x,y,1]);await touch('touchMove',[x,y-34,1]);await wait(p,1100);const w=await at(p);await touch('touchEnd');ok('the stick walks',w.z<.6,z.toFixed(1)+' '+w.z.toFixed(2))
    await put(p,1.4,-6.45,0,0);await wait(p,300);const drag=async d=>{await touch('touchStart',[200,300,2]);for(let i=1;i<=10;i++){await touch('touchMove',[200,300+d*i/10,2]);await wait(p,20)}};await drag(210);await wait(p,500);await shot(p,'phone-up')
    await till(p,()=>study.current.gear.over&&!study.current.gear.turning,9000);await touch('touchEnd');ok('one stroke of the thumb, and one is over',true);await put(p,0,-5.9,0,.85);await wait(p,2200);await shot(p,'phone-glass')
    await put(p,-1.6,-11.42,0,0);await drag(210);await till(p,()=>!study.current.gear.over&&!study.current.gear.turning,9000);await touch('touchEnd');ok('and the same stroke brings one down again',!(await at(p)).shut)}
}
const only=process.argv.slice(2),queue=Object.entries(jobs).filter(([n])=>only.length?only.includes(n):true)
for(const [n,f] of queue)await f().catch(e=>ok(n,false,e.message.split('\n')[0])).finally(()=>Promise.all(b.contexts().map(c=>c.close())))
await b.close();console.log(bad?bad+' failed':'all ok',((Date.now()-t0)/1000).toFixed(0)+' s');process.exit(bad?1:0)
