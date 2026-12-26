import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from '../counter/worker.js'
import {showVisits} from '../src/visits.js'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('counter/schema.sql','utf8'))
const DB={prepare:sql=>({first:()=>db.prepare(sql).get()})}
const label={hidden:true}
global.document={querySelector:()=>label}
global.localStorage=new Map()
localStorage.getItem=k=>localStorage.get(k)??null
localStorage.setItem=(k,v)=>localStorage.set(k,v)
const path='https://test.invalid/visits'
global.fetch=(url,options)=>worker.fetch(new Request(url,{...options,headers:{Origin:'https://pttangent.github.io'}}),{DB})
await showVisits(path)
await showVisits(path)
assert.equal(label.textContent,'1 人次')
localStorage.clear()
await showVisits(path,true)
assert.equal(label.textContent,'1 人次')
await showVisits(path)
assert.equal(label.textContent,'2 人次')
assert.equal((await worker.fetch(new Request(path),{DB})).status,403)
console.log('OK')
