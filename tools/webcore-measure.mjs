// node tools/webcore-measure.mjs : the measurements of carriage 07, for Blender (blender/webcore_things.py)
import fs from 'node:fs'
import * as P from '../src/webcorePlan.js'
import {WINDOWS} from '../src/webcoreLayout.js'
import {PAGES,ATLAS,HIGH} from '../src/webcoreAtlas.js'
const {TOYS,FURNITURE,LONG,MIRROR,CHROME,BUST,BALCONY,ROOM,WIDTH,HEIGHT,BACK,FRONT}=P
fs.mkdirSync('.work/things',{recursive:true});fs.writeFileSync('.work/things/plan.json',JSON.stringify({TOYS,FURNITURE,LONG,MIRROR,CHROME,BUST,BALCONY,ROOM,WIDTH,HEIGHT,BACK,FRONT,WINDOWS,ATLAS,HIGH,PAGES}));console.log('measured')
