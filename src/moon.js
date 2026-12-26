import {canvasMap} from './objects.js'
import {picture} from './download.js'
// Through the telescope there is a moon. It is a very good one: he took all of a wet afternoon over it.
// Pencil, a rubber, a finger and a bowl to go round; drawn a stroke at a time by tools/nostalgia/drawmoon.py
export function pencilMoon(){
  const map=canvasMap(1024,1024,(g,w,h)=>g.clearRect(0,0,w,h))
  picture('bedroom/moon-drawing.webp').then(i=>{map.image.getContext('2d').drawImage(i,0,0,1024,1024);map.needsUpdate=true}).catch(()=>{})
  return map
}
