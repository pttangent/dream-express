import {STORAGE} from './curation.js'
// For whoever looks after the train. Both as they are: it runs, and the storage car stays shut.
// To open it here, turn them round, or put ?maintenance behind the address.
export const maintenance={passengerService:true,lostAndFound:false}
export const storage=query=>query.has('maintenance')||!maintenance.passengerService&&maintenance.lostAndFound?STORAGE:null
