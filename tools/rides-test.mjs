// The save code there and back, and what the counter takes in about a ride.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
globalThis.localStorage={}
const {gather,write,brief,understand,merge}=await import('../src/saveCode.js'),{default:worker}=await import('../counter/worker.js')
Object.assign(localStorage,{dreamRide:JSON.stringify({reached:[11,1,3,2],done:[11,1,3]}),dreamDiary:JSON.stringify({rides:7,ends:2,rooms:{1:312.4,3:88,11:41}}),dreamLast:'1'})
const code=write(),m=understand(code);assert.match(code,/^[0-9A-HJKMNP-TV-Z]{25}$/)
assert.deepEqual([...m.been].sort((a,b)=>a-b),[1,2,3,11]);assert.deepEqual([...m.done].sort((a,b)=>a-b),[1,3,11]);assert.equal(m.rides,7);assert.equal(m.ends,2);assert.ok(m.last)
for(const [n,s] of [[1,312.4],[3,88],[11,41]])assert.ok(Math.abs(m.rooms[n]/s-1)<.16,n+' '+m.rooms[n])
assert.ok(understand(code.toLowerCase().replaceAll('0','o')),'typed by hand');assert.ok(understand('https://x.y/#s='+code.replaceAll('-','')),'a whole address')
assert.equal(understand('hello'),null);let missed=0,all=0;for(let i=0;i<25;i++)for(const c of '0123456789ABCDEFGHJKMNPQRSTVWXYZ'){const s=[...code.replaceAll('-','')];if(s[i]===c)continue;s[i]=c;all++;if(understand(s.join('')))missed++}assert.equal(missed,0,missed+' of '+all+' slips not seen')
// taken in where somebody else has been elsewhere: both remain, exact times stay exact
Object.assign(localStorage,{dreamRide:JSON.stringify({reached:[11,5],done:[11]}),dreamDiary:JSON.stringify({rides:1,rooms:{1:311,5:900}})});delete localStorage.dreamLast;merge(m)
const g=gather();assert.deepEqual([...g.been].sort((a,b)=>a-b),[1,2,3,5,11]);assert.equal(g.rooms[1],311);assert.equal(g.rooms[5],900);assert.ok(g.rooms[3]>70);assert.equal(g.rides,7);assert.ok(g.last)
assert.equal(write(),(merge(understand(write())),write()),'taken in twice changes nothing')
// six figures: every place on the line, every slip of one figure
const {LINE}=await import('../src/curation.js');for(let far=1;far<LINE.length;far++)for(const s of [10,95,1800,20000]){
  const six=brief({been:new Set(LINE.slice(1,far+1)),done:new Set(),last:far===12,rides:1,ends:0,rooms:{1:s},extra:0}),q=understand(six.slice(0,3)+' '+six.slice(3));assert.match(six,/^\d{6}$/);assert.deepEqual([...q.been],LINE.slice(1,far+1));assert.equal(q.last,far===12);assert.ok(s<30?q.total===0:Math.abs(q.total/s-1)<.12,s+' '+q.total)
  for(let i=0;i<6;i++)for(let c=0;c<10;c++)if(String(c)!==six[i])assert.equal(understand(six.slice(0,i)+c+six.slice(i+1)),null)}
for(const k of Object.keys(localStorage))delete localStorage[k];merge(understand(brief({been:new Set([11,1,3]),done:new Set(),last:false,rides:3,ends:0,rooms:{1:600},extra:0})));assert.deepEqual([...gather().been],[11,1,3]);assert.deepEqual([...gather().done],[11,1]);const six=brief();merge(understand(six));assert.equal(brief(),six,'typed twice changes nothing')
const db=new DatabaseSync(':memory:');db.exec(readFileSync('counter/rides.sql','utf8'))
const DB={prepare:sql=>({bind:(...a)=>({first:()=>db.prepare(sql).get(...a)})})}
const leg={ride:crypto.randomUUID(),leg:3,room:1,end:'gone',input:'touch',language:'zh-Hant',known:false,tall:true,s:80,idle:3,wait:2,first:9,try:30,tries:2,open:-1,hints:1,miss:4,far:98,asked:1,slow:3,things:{lift:2,'<b>':1}}
const send=async(b,o='https://drmexp.aifree.win',method='POST')=>(await worker.fetch(new Request('https://drmexp.aifree.win/ride',{method,headers:{Origin:o,'Content-Type':'text/plain'},body:method==='POST'?JSON.stringify(b):undefined}),{DB})).status
assert.equal(await send(leg),204);assert.equal(await send({...leg,s:120,open:95,end:'on'}),204);const rows=db.prepare('SELECT * FROM rides').all();assert.equal(rows.length,1);assert.equal(rows[0].ended,'on');assert.deepEqual(JSON.parse(rows[0].data).things,{lift:2})
for(const bad of [{room:13},{ride:'me'},{end:'x'},{s:'80'},{tries:null},{input:'mind'}])assert.equal(await send({...leg,...bad}),400)
assert.equal(await send(leg,'https://example.org'),403);assert.equal(await send(leg,undefined,'GET'),405)
db.exec("UPDATE ride_days SET n=30000");assert.equal(await send({...leg,leg:4}),429);assert.equal(db.prepare('SELECT COUNT(*) n FROM rides').get().n,1)
console.log('OK · save codes, merging, rides, limits   '+code+'  '+six)
