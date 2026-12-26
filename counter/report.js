// Only writes are exposed to players. Read reports through the private D1 console.
export async function report(request,db,headers){
  const reply=status=>new Response(null,{status,headers})
  if(request.method==='OPTIONS'){
    return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type'}})
  }
  if(request.method!=='POST')return reply(405)
  if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return reply(415)
  const limit=24576
  if(Number(request.headers.get('Content-Length'))>limit)return reply(413)
  let data
  try{
    const reader=request.body.getReader(),decoder=new TextDecoder()
    let size=0,text=''
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      size+=value.byteLength
      if(size>limit){await reader.cancel();return reply(413)}
      text+=decoder.decode(value,{stream:true})
    }
    data=JSON.parse(text+decoder.decode())
  }catch{return reply(400)}
  const {id,room,language,controls,message,context}=data||{}
  if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)||
     !Number.isInteger(room)||room<0||room>12||
     !['zh-Hant','en','ja'].includes(language)||!['pad','mouse','touch'].includes(controls)||
     typeof message!=='string'||!message.trim()||message.length>1000)return reply(400)
  // where they stood and what they had just done, as the page wrote it down; older pages send none
  let around=null;if(context&&typeof context==='object'){around=JSON.stringify(context);if(around.length>16000)around=null}
  // Bound the inbox without storing IPs or fingerprinting visitors.
  const row=await db.prepare(`INSERT OR IGNORE INTO reports(id,room,language,controls,message,site,context)
    SELECT ?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM reports WHERE created_at>=datetime('now','-1 minute'))<12
    AND (SELECT COUNT(*) FROM reports WHERE created_at>=datetime('now','-1 day'))<300 RETURNING id`)
    .bind(id,room,language,controls,message.trim(),request.headers.get('Origin'),around).first()
  if(row)return reply(201)
  return reply(await db.prepare('SELECT id FROM reports WHERE id=?').bind(id).first()?204:429)
}
