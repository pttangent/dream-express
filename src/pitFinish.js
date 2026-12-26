import {linear,random} from './plan.js'

// Shared by the renderer and the offline Embree path tracer. The stable index
// follows the ball through every collision, including after it changes cells.
const colours=[0xd51e30,0xf9b11f,0x3168b9,0x398d63,0xf0578a,0xf9ba33,0xa66ac4,0xec542d,0x3862a4,0xc93557,0xf5d6bc,0xef8fb2,0x804598,0xdda336]
// What a child would call them
const names=['red','yellow','blue','green','pink','yellow','purple','orange','blue','red','cream','pink','purple','yellow']
export function hues(count){
  const rand=random(235848)
  return Array.from({length:count},()=>{const name=names[Math.floor(rand()*names.length)];rand();return name})
}
export function pigments(count){
  const rand=random(235848)
  const data=new Float32Array(count*3)
  for(let i=0;i<count;i++){
    const v=linear(colours[Math.floor(rand()*colours.length)]),t=.83+.2*rand()
    for(let c=0;c<3;c++)data[3*i+c]=v[c]*t
  }
  return data
}
