import {bedroomPlan} from './bedroomPlan.js'
import {weirdRoom} from './weird.js'
import {webcorePlan} from './webcorePlan.js'
import {memoryRoom} from './memoryRooms.js'
import {bloom} from './bloom.js'
import {cloud} from './cloud.js'
import {pool} from './pool.js'
import {liminal} from './liminal.js'
import {stationPlan} from './stationPlan.js'
import {foyerPlan} from './foyerPlan.js'
import {STORAGE,WORKSHOP,EMPTY} from './curation.js'
import {lostPropertyPlan} from './lostProperty.js'
import {workshopPlan} from './workshop.js'
import {plan as emptyPlan} from './emptyCar.js'
export function planFor(id){
  if(id===0)return stationPlan()
  if(id===1)return bloom()
  if(id===2)return cloud()
  if(id===3)return pool()
  if(id===5)return bedroomPlan()
  if([4,6,8].includes(id))return memoryRoom(id)
  if(id===7)return webcorePlan()
  if(id===9)return weirdRoom()
  if(id===10)return liminal()
  if(id===11)return foyerPlan()
  if(id===STORAGE)return lostPropertyPlan(id)
  if(id===WORKSHOP)return workshopPlan(id)
  if(id===EMPTY)return emptyPlan(id)
  return null
}
