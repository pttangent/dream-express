// everything one can carry, put down in many places, by clicks at the furniture and the floor: what runs through what?
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const HOST=process.env.HOST||'http://localhost:5214/'
const {chromium}=createRequire(import.meta.url)('playwright'),b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11']}),p=await b.newPage({viewport:{width:640,height:360}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)))
await p.goto(HOST+'?study&capture&room=5',{waitUntil:'commit'});await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:45000});await p.waitForTimeout(500);await p.addScriptTag({content:readFileSync(new URL('geo.js',import.meta.url),'utf8')})
const r=await p.evaluate(async()=>{
  const L=study.current.live,V=(x,y,z)=>study.player.position.clone().set(x,y,z),rest=()=>new Promise(r=>setTimeout(r,60)),bad=[],miss=[],sm=h=>[...h.size].sort((a,b)=>a-b)[1];let n=0,none=0,far=0,ms=0
  const eyes=[[1.2,-3.0,1.92,.77,-1.7],[.4,-4.2,-2.02,.9155,-4.55],[.2,-3.5,.1,.02,-2.6],[.5,-5,-.5,.02,-5.6],[-.6,3,-1.95,.7045,1.5],[1.2,-12.5,2.1,.85,-13.2],[0,-12,-1.0,.02,-13.0],[1.1,-1.2,1.75,.75,-.5]],names=Object.keys(L.items),was={}
  for(const n of names){const o=L.items[n].obj;was[n]=o.matrix.clone()}
  for(const [ex,ez,x,y,z] of eyes)for(const k of names){const e=L.items[k];e.obj.visible=true;e.fixed=null
    // take, then look there and click
    const r=L.ray,o=V(ex,1.4,ez);const c=e.obj.getWorldPosition(V(0,0,0));e.where='down';r.set(c.clone().add(V(0,.5,.02)),V(0,-1,-.04).normalize())
    let q=L.gear.hit(r);if(!q||q===true||!L.items||!e)continue;if(L.items[k].where!=='hand')continue
    r.set(o,V(x,y,z).sub(o).normalize());const t0=performance.now();q=L.gear.hit(r);ms=Math.max(ms,performance.now()-t0);if(e.where!=='down'){none++;miss.push(k+' @'+[x,z]);await new Promise(r=>setTimeout(r,0));continue}
    n++;await new Promise(r=>setTimeout(r,520));const g=e.obj.getWorldPosition(V(0,0,0));far=Math.max(far,Math.hypot(g.x-x,g.z-z))
    for(const h of GEO.audit(new RegExp('^~Carried · '+k+'$|^~Carried · '+k+'#')))if(sm(h)>3&&Math.min(...h.size)>0)bad.push(k+' @'+[x,z]+' x '+h.b+' '+h.size.join('x'))}
  return {n,none,far:far.toFixed(2),ms:ms.toFixed(1),miss:miss.join(' | '),bad}})
console.log(JSON.stringify(r,null,1));await b.close()
