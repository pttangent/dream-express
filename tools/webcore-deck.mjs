// public/webcore/deck.webp: a pack of cards, 13 by 4 and a back, each 140 by 190.
// The traditional English pattern as redrawn by Adrian Kennard (me.uk/cards), given to the public domain (CC0),
// out of the npm package @letele/playing-cards 0.1.0 (CC0). Only the ace of spades has a plain pip in place of the maker's mark, and the back is printed in blue.
// Usage: npm i @letele/playing-cards react react-dom @babel/runtime @resvg/resvg-js in a folder of its own,
// copy dist/index.esm.js there as deck.mjs, and run this file from there: node webcore-deck.mjs <folder for the pngs>, then python webcore-deck.py <that folder>
import fs from 'fs'
import {createRequire} from 'module'
import {pathToFileURL} from 'url'
const here=createRequire(process.cwd()+'/'),{createElement}=here('react'),{renderToStaticMarkup}=here('react-dom/server'),{Resvg}=here('@resvg/resvg-js')
const pack=await import(pathToFileURL(process.cwd()+'/deck.mjs')),out=process.argv[2]
const names='HSDC'.split('').flatMap(s=>['a','2','3','4','5','6','7','8','9','10','j','q','k'].map(r=>s+r));names.push('B1')
names.forEach((n,i)=>fs.writeFileSync(`${out}/${String(i).padStart(2,'0')}.png`,new Resvg(renderToStaticMarkup(createElement(pack[n],{width:560,height:760})),{fitTo:{mode:'width',value:560}}).render().asPng()))
