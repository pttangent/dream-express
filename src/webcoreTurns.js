// while the room is put together: let the page draw a frame before the next piece
export const breath=()=>new Promise(r=>setTimeout(r))
// Heavy work takes turns. The fluid, the picture in the chrome, the sun's shadows and the moving light are
// each cheap enough for one frame, but not two of them in the same one: that is what is felt as a stutter.
// The most overdue goes first, and only one goes per frame.
const jobs=new Map();let frame=0,now=0,chosen=null,glass=-9
export const turns={
  // seconds between two runs. A job that nobody needs at the moment is given Infinity
  every(name,gap){const j=jobs.get(name);if(j)j.gap=gap;else jobs.set(name,{gap,last:-9})},
  next(){now=performance.now()/1000;frame++;chosen=null;if(frame-glass<4&&frame%2===1)return;let most=.92;for(const [name,j] of jobs){const late=(now-j.last)/j.gap;if(late>most){most=late;chosen=name}}},
  mine(name){if(chosen!==name)return false;jobs.get(name).last=now;chosen=null;return true},
  // the big mirror was drawn in this frame: while it is in sight, its frames carry nothing else
  mirror(){glass=frame},
  odd:()=>frame%2===1,
  reset(){jobs.clear();chosen=null;glass=-9}
}
