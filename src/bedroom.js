import {detailLighting} from './bedroomContact.js'
import {movingSun} from './bedroomSun.js'
import {calibrateMaterials} from './bedroomMaterials.js'
import {roomFan} from './bedroomFan.js'
import {nickelLamp} from './bedroomTaskLamp.js'
import {curtains} from './bedroomDrapes.js'
import {airFlow,FAN} from './bedroomAir.js'
import {stargazing} from './bedroomStargazing.js'
import {homework} from './bedroomDesk.js'
import {collections} from './bedroomCollections.js'
import {bedroomBelongings} from './bedroomBelongings.js'
import {clippings} from './bedroomScraps.js'
import {library} from './bedroomLibrary.js'
import {bedQuilt} from './bedQuilt.js'
import {childToys} from './childToys.js'
import {resources,finishes} from './bedroomSurface.js'
import {hardware} from './periodGear.js'
import {breath} from './turns.js'

import {roomLight,dryAir} from './bedroomLight.js'
import {nostalgia} from './nostalgia.js'
export async function bedroom(scene,p,gi){
  const tex=await resources()
  finishes(scene,p,tex)
  await breath()
  const air=airFlow(),fan=roomFan(scene,air)
  await breath()
  const clock=await clippings(scene,tex,air)
  const radio=await collections(scene,tex)
  await breath()
  library(scene)
  await breath()
  bedroomBelongings(scene,p)
  await breath()
  roomLight(scene,p)
  await breath()
  const voile=curtains(scene,air,tex)
  await breath()
  homework(scene)
  await breath()
  stargazing(scene,p)
  await breath()
  const dust=dryAir(scene,air,p)
  await breath()
  bedQuilt(scene,p,tex)
  await breath()
  const toys=childToys(scene,p,air)
  await breath()
  const lamp=nickelLamp(scene)
  await breath()
  const gear=await hardware(scene,tex.art,[lamp,fan])
  await breath()
  const disposeStocks=calibrateMaterials(scene,tex)
  gear.lamp=lamp;gear.fan=fan;gear.anchors={fan:{x:FAN[0],y:FAN[1],z:FAN[2]}}
  const boy=await nostalgia(scene,p,{gear,air,tex,gi,lamp})
  await breath()
  // what was brought in later is made of the same stuff as everything else
  const disposeOwn=calibrateMaterials(scene.getObjectByName('The last week of summer'),tex)
  let sun,disposeContact
  const tick=(t,cam)=>{
    air.tick(t);fan.tick();voile.tick(t,cam)
    clock();radio();toys(t);gear.tick(t);dust(t);lamp.tick(t);boy.tick(t,cam);sun?.update(t)
  }
  tick.attach=async(renderer,mobile)=>{
    disposeContact=await detailLighting(scene,p)
    boy.attach(renderer);await boy.ready()
    sun=movingSun(scene,p,renderer,mobile);boy.flight.bind(sun.axis)
  }
  tick.gear=gear;tick.live=boy.live;tick.sky=(...a)=>boy.sky(...a)
  tick.dispose=()=>{disposeContact?.();sun?.dispose();boy.dispose();disposeOwn();disposeStocks();tex.art.dispose();voile.dispose();lamp.dispose()}
  return tick
}
