import {report} from './report.js'
const sites=['https://pttangent.github.io','https://drmexp.aifree.win','https://drmcotrain.aifree.win']
export default {
  async fetch(request,{DB}){
    const url=new URL(request.url)
    if(!['/visits','/report'].includes(url.pathname))return new Response(null,{status:404})
    const site=request.headers.get('Origin')||url.origin
    if(!sites.includes(site)||(!request.headers.has('Origin')&&request.method!=='GET'))return new Response(null,{status:403})
    const headers={'Access-Control-Allow-Origin':site,'Cache-Control':'no-store','Vary':'Origin'}
    if(url.pathname==='/report')return report(request,DB,headers)
    const sql=request.method==='POST'
      ? 'UPDATE visits SET total=total+1 WHERE id=1 RETURNING total'
      : request.method==='GET'?'SELECT total FROM visits WHERE id=1':null
    if(!sql)return new Response(null,{status:405})
    return Response.json(await DB.prepare(sql).first(),{headers})
  }
}
