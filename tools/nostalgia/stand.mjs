// once it has come down, would it really stay like that? the middle of each thing against what it stands on
import {createRequire} from 'node:module'
const HOST=process.env.HOST||'http://localhost:5214/'
const {chromium}=createRequire(import.meta.url)('playwright'),b=await chromium.launch({channel:'chrome',args:['--use-angle=d3d11']}),p=await b.newPage({viewport:{width:640,height:360}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)))
await p.goto(HOST+'?study&capture&room=5',{waitUntil:'commit'});await p.waitForSelector('body[data-drawn=true]',{state:'attached',timeout:45000});await p.waitForTimeout(400)
console.log(await p.evaluate(()=>{const L=study.current.live,d=L.drift,V=study.player.position.constructor,out=[];const names=o=>{while(o&&!o.name)o=o.children[0];return o?.name}
  for(const [i,e] of d.list.entries()){if(e.fast||!e.obj.visible)continue;if(!e.mid){e.obj.position;d.place(e,99,99,0,0,.01)}if(!e.flat){out.push('? '+i);continue}
    // what is within 4 mm of the lowest point, in the plane
    const o=e.obj;o.updateWorldMatrix(true,true);const inv=o.matrixWorld.clone().invert(),P=[];const k=o.getWorldScale(new V).x;o.traverse(m=>{if(!m.isMesh||/beam/.test(m.name))return;const g=m.geometry.attributes.position,M=inv.clone().multiply(m.matrixWorld);for(let j=0;j<g.count;j++){const v=new V().fromBufferAttribute(g,j).applyMatrix4(M).multiplyScalar(k).sub(e.mid).applyQuaternion(e.flat);if(v.y<e.low+.004)P.push([v.x,v.z])}})
    let gap=-9;for(let a=0;a<24;a++){const c=Math.cos(a*Math.PI/12),s=Math.sin(a*Math.PI/12);gap=Math.max(gap,-Math.max(...P.map(p=>p[0]*c+p[1]*s)))}
    if(gap>.003)out.push(`${i} ${o.name||names(o)}  off its feet by ${(gap*1000).toFixed(0)} mm, h ${(e.low*-1000).toFixed(0)} size ${e.half.toArray().map(v=>(v*2000)|0)} at ${o.position.toArray().map(v=>v.toFixed(2))}`)}
  return d.list.length+' things\n'+out.join('\n')}));await b.close()
