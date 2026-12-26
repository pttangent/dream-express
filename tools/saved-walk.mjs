// What the browser remembers between two visits, and the two carriages one does not walk out of half way.
//   node tools/saved-walk.mjs [http://localhost:5214]
import {chromium} from 'playwright'
const base=process.argv[2]||process.env.BASE||'http://localhost:5214',b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']});let bad=0
const ok=(name,v,more='')=>{if(!v)bad++;console.log((v?'ok   ':'FAIL ')+name+(v?'':'  '+more))}
const context=async store=>{const c=await b.newContext({viewport:{width:900,height:560}});if(store)await c.addInitScript(s=>{if(!localStorage.seeded){localStorage.seeded=1;for(const [k,v] of Object.entries(s))localStorage[k]=JSON.stringify(v)}},store);return c}
const open=async(c,q='')=>{const p=await c.newPage();p.on('pageerror',e=>ok('no error',false,e.message));await p.goto(base+'/?study'+q);await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:60000});return p}
const there=(p,n)=>p.waitForFunction(n=>study.current.p.id===n&&!study.moving,n,{timeout:40000}).then(()=>true,()=>false)
const lit=p=>p.evaluate(()=>[...document.querySelectorAll('nav button')].map((b,i)=>b.classList.contains('ahead')?0:i+1).filter(Boolean).join())
const press=(p,i)=>p.evaluate(i=>document.querySelectorAll('nav button')[i-1].click(),i)
await Promise.all([
  // someone who has never been, and then has
  (async()=>{const c=await context();let p=await open(c);ok('the first time the map leads nowhere',await lit(p)==='',await lit(p));await press(p,3);await p.waitForTimeout(400);ok('and does nothing',!await p.evaluate(()=>study.moving));await p.close()
    p=await open(c,'&room=6');ok('a door is shut until the thing is done',await p.evaluate(()=>study.shut));await p.evaluate(()=>study.current.gear.lock.skip());await p.waitForTimeout(400);ok('then it opens',!await p.evaluate(()=>study.shut));await p.close()
    p=await open(c);ok('another day, from the platform',await lit(p)==='6',await lit(p));await press(p,6);ok('one is there at once',await there(p,6));ok('the picture has its holes again',await p.evaluate(()=>!study.current.gear.lock.open));ok('but the door lets one through',!await p.evaluate(()=>study.shut));await p.close();await c.close()})(),
  // someone with the stamps of an earlier version, and the last stretch, which is seen through to the end the first time
  (async()=>{const c=await context({dreamStations:[1,3,2,4,5,6,9]}),p=await open(c),held=n=>p.evaluate(n=>study.journey.held(n),n);ok('old stamps count',await lit(p)==='1,2,3,4,5,6,8',await lit(p));await p.evaluate(()=>study.jump(8,true));ok('into the room with the sets',await there(p,8));ok('no way out of it by the map',await lit(p)==='',await lit(p));await press(p,1);await p.waitForTimeout(500);ok('none',!await p.evaluate(()=>study.moving));ok('nor by the leaflet',await p.evaluate(()=>{document.querySelector('#info').click();const q=!document.querySelector('#again');document.querySelector('#close').click();return q}));ok('its door is shut',await p.evaluate(()=>study.shut))
    await p.reload();await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:60000});await there(p,8);ok('loading the page anew does not make it a second time',await held(8)&&await p.evaluate(()=>study.shut))
    await p.evaluate(()=>study.journey.unlock(8));ok('nor when it is done',!await p.evaluate(()=>study.journey.may(1,8)));await p.evaluate(()=>study.jump(10,true));ok('the empty room',await there(p,10));ok('nor from there',await lit(p)==='',await lit(p));await p.evaluate(()=>study.jump(12,true));ok('the last carriage',await there(p,12));ok('there is no leaving it',await lit(p)===''&&await held(12),await lit(p))
    // and then once more
    await p.evaluate(()=>study.jump(0,true));await there(p,0);await press(p,9);ok('the sets again',await there(p,8));ok('they are on',!await p.evaluate(()=>study.current.gear.lock.open));ok('and one may go, by the map',(await lit(p)).startsWith('1,2,3'),await lit(p));ok('and by the leaflet',await p.evaluate(()=>{document.querySelector('#info').click();const q=!!document.querySelector('#again');document.querySelector('#close').click();return q}));ok('and by the door',!await p.evaluate(()=>study.shut))
    await p.evaluate(()=>study.go(1));ok('on',await there(p,10));ok('not held there',!await held(10)&&await p.evaluate(()=>study.journey.back(10)===8));await p.evaluate(()=>study.go(-1));ok('and back',await there(p,8));await p.evaluate(()=>study.jump(12,true));ok('the last one again',await there(p,12));ok('one may leave that too',!await held(12));await press(p,2);ok('for anywhere',await there(p,3));await p.close()
    const q=await open(c);ok('it is on the list, afterwards',await q.evaluate(()=>{document.querySelector('#count').click();return !!document.querySelector('#end')}));await q.close();await c.close()})()
]).catch(e=>ok('all of it',false,e.message.split('\n')[0]))
await b.close();console.log(bad?bad+' failed':'all ok');process.exit(bad?1:0)
