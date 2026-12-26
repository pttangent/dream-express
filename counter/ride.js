// One stretch of a ride: how long in one carriage, whether its door was tried and when it gave, and how it was left. Numbers
// and a few fixed words only; no address is kept, and nothing that could say who it was or that somebody came back.
const ENDS=['on','back','map','skip','gone','new'],COUNTS=['s','idle','wait','first','try','tries','open','hints','miss','far','asked','slow']
export const DAILY=30000
export async function ride(request,db,headers,site){
  const reply=status=>new Response(null,{status,headers})
  if(request.method!=='POST')return reply(405)
  if(Number(request.headers.get('Content-Length'))>4096)return reply(413)
  let d
  try{const text=await request.text();if(text.length>4096)return reply(413);d=JSON.parse(text)}catch{return reply(400)}
  if(!d||typeof d.ride!=='string'||!/^[a-f0-9-]{36}$/.test(d.ride)||!Number.isInteger(d.leg)||d.leg<1||d.leg>400||
    !Number.isInteger(d.room)||d.room<0||d.room>12||!ENDS.includes(d.end)||!['pad','mouse','touch'].includes(d.input)||
    !['zh-Hant','en','ja'].includes(d.language)||COUNTS.some(k=>typeof d[k]!=='number'||!Number.isFinite(d[k])||d[k]<-1||d[k]>1e5))return reply(400)
  const things={};if(d.things&&typeof d.things==='object')for(const [k,v] of Object.entries(d.things).slice(0,30))if(/^[\w-]{1,20}$/.test(k)&&Number.isInteger(v)&&v>0&&v<1e5)things[k]=v
  const data=JSON.stringify({...Object.fromEntries(COUNTS.map(k=>[k,d[k]])),known:d.known===true,tall:d.tall===true,things})
  // one small row that counts the day, so that nobody can fill the shelf
  const {n}=await db.prepare("INSERT INTO ride_days(day,n) VALUES(date('now'),1) ON CONFLICT(day) DO UPDATE SET n=n+1 RETURNING n").bind().first()
  if(n>DAILY)return reply(429)
  await db.prepare(`INSERT INTO rides(ride,leg,day,room,ended,input,language,site,data) VALUES(?,?,date('now'),?,?,?,?,?,?)
    ON CONFLICT(ride,leg) DO UPDATE SET ended=excluded.ended,input=excluded.input,data=excluded.data WHERE room=excluded.room RETURNING leg`)
    .bind(d.ride,d.leg,d.room,d.end,d.input,d.language,site,data).first()
  return reply(204)
}
