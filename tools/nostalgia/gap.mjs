// the door a finger's width open, with the dark behind it as main.js hangs it: is any light left over the top?
import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
const HOST=process.env.HOST||'http://localhost:5214/',SHOTS=process.env.SHOTS||'.work/nostalgia'
mkdirSync(SHOTS,{recursive:true})
const {chromium}=createRequire(import.meta.url)('playwright'),b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:900,height:700}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)))
await p.goto(HOST+'?study&capture&room=5',{waitUntil:'commit'});await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:45000});await p.addStyleTag({content:'#hud,#toast,#loader{display:none!important}'})
for(const on of [false,true])for(const [n0,z,open] of [['far',2.6,.021],['near',1.3,.021],['wide',1.7,.36]]){const n=n0+(on?1:0)
  await p.evaluate(([z,open,on])=>{study.current.scene.getObjectByName('Over the way out').visible=on;const w=study.current,q=w.p,c=study.player,D=w.doors;window.__b??=D.map(d=>d.position.x);D.forEach((d,k)=>d.position.x=window.__b[k]+(k?1:-1)*(open<.1?open:q.doorWidth*open))
    if(!window.__n){let m;w.scene.traverse(o=>{if(!m&&o.isMesh&&o.geometry.type==='PlaneGeometry')m=o});const M=Object.getPrototypeOf(Object.getPrototypeOf(m)).constructor;const mat=m.material.clone();const o=m.clone(false);o.geometry=m.geometry.clone();o.geometry.dispose();window.__n=1;const P=m.geometry.constructor,g=new P(1,1),B=w.scene.getObjectByName('Over the way out')?.material;o.geometry=g;if(B)o.material=B;else{mat.color?.set?.(0);mat.map=null;mat.emissive?.set?.(0);o.material=mat}
      const h=q.doorHeight+.02;o.matrixAutoUpdate=true;o.rotation.set(0,0,0);o.scale.set(q.doorWidth+.025,h,1);o.position.set(0,q.threshold+h/2-.01,q.front-.11);o.visible=true;w.scene.add(o)}
    q.obstacles=[];c.position.set(0,q.eyeHeight,q.front+z);const up=Math.atan2(q.threshold+q.doorHeight-q.eyeHeight,z);c.rotation.set(up,0,0,'YXZ');c.fov=open<.1?18:40;c.updateProjectionMatrix()},[z,open,on]);await p.waitForTimeout(500);await p.screenshot({path:SHOTS+'/gap-'+n+'.png'})}
await b.close()
