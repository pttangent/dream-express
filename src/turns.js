// Long work done in short turns, so that a slow machine can draw and listen in between.
const door=typeof MessageChannel==='function'?new MessageChannel():null,waiting=[]
if(door)door.port1.onmessage=()=>waiting.shift()?.()
export const breath=()=>door?new Promise(done=>{waiting.push(done);door.port2.postMessage(0)}):Promise.resolve()
export function turns(ms=20){let since=performance.now();return async()=>{if(performance.now()-since>ms){await breath();since=performance.now()}}}
