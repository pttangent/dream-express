// The letters of the game in the handheld: 16 dots high, as on the Chinese cartridges of the time. Only those that are used, out of GNU Unifont
// (SIL OFL 1.1). node tools/webcore-font.mjs unifont.hex
import fs from 'node:fs'
const used=new Set([...fs.readFileSync('src/webcoreMeadow.json','utf8').replace(/"[a-z]+":/g,''),...' !?.,:0123456789/ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz\''].filter(c=>c>=' ')),out={}
for(const l of fs.readFileSync(process.argv[2],'utf8').split('\n')){const [k,v]=l.split(':'),c=String.fromCodePoint(parseInt(k,16)||0);if(used.has(c))out[c]=v.trim()}
const miss=[...used].filter(c=>!out[c]);if(miss.length)throw Error('missing '+miss.join(''));fs.writeFileSync('src/webcoreFont.json',JSON.stringify(out)+'\n');console.log(Object.keys(out).length+' letters')
