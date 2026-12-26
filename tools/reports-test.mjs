import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from '../counter/worker.js'

const db=new DatabaseSync(':memory:')
db.exec(readFileSync('counter/reports.sql','utf8'))
const DB={prepare:sql=>({bind:(...args)=>({first:()=>db.prepare(sql).get(...args)})})}
const data={id:crypto.randomUUID(),room:5,language:'zh-Hant',controls:'pad',message:"can't move"}
const send=(body,method='POST',origin='https://pttangent.github.io')=>worker.fetch(new Request('https://drmcotrain.aifree.win/report',{
  method,headers:{Origin:origin,'Content-Type':'application/json'},body:body&&JSON.stringify(body)
}),{DB})
assert.equal((await send(null,'OPTIONS')).status,204)
assert.equal((await send(null,'GET')).status,405)
assert.equal((await send(data,'POST','https://example.org')).status,403)
assert.equal((await send({...data,message:' '})).status,400)
assert.equal((await send({...data,message:'a'.repeat(1001)})).status,400)
assert.equal((await send(data)).status,201)
assert.equal((await send(data)).status,204)
assert.equal(db.prepare('SELECT message FROM reports').get().message,data.message)
for(let i=1;i<=12;i++)assert.equal((await send({...data,id:crypto.randomUUID()},'POST','https://drmcotrain.aifree.win')).status,i<12?201:429)
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM reports').get().n,12)
console.log('OK · reports, origins, validation, duplicate and rate limits')
