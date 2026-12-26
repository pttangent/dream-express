// The light in the rooms, at eight times of the day; what lies between them is worked out. For each: when (0 the sun comes up,
// .25 noon, .5 it goes down, .75 midnight), what the light does to the dark parts of a room, to the bright ones, and the
// colour of what comes in low from the side
const DAYLIGHT=[
  [.00,[.40,.37,.52],[1.02,.76,.68],[.62,.27,.15]],   // the sun comes up
  [.10,[.74,.76,.86],[1.06,.99,.90],[.40,.28,.14]],
  [.25,[.95,.97,1.0],[1.04,1.03,1.0],[.12,.11,.09]],  // noon
  [.39,[.80,.72,.66],[1.14,.95,.70],[.58,.34,.10]],   // the long afternoon
  [.49,[.44,.31,.36],[1.12,.60,.32],[.92,.34,.08]],   // it goes down
  [.58,[.21,.18,.36],[.62,.42,.60],[.20,.07,.13]],    // violet
  [.75,[.075,.11,.24],[.28,.36,.62],[.02,.04,.09]],   // night
  [.91,[.17,.29,.54],[.44,.66,1.00],[.03,.10,.20]]]   // the blue before the morning
// the sky outside the cars: overhead, along the ground, and (as above) what comes in low
const OUTSIDE=[
  [.00,[.31,.30,.50],[1.0,.53,.36],[1,1,1]],
  [.07,[.35,.38,.58],[1.0,.74,.58],[1,1,1]],
  [.25,[.34,.45,.68],[.60,.70,.88],[1,1,1]],
  [.40,[.36,.37,.52],[.86,.60,.36],[1,1,1]],
  [.49,[.34,.22,.36],[1.25,.46,.17],[1,1,1]],
  [.555,[.15,.11,.29],[.66,.25,.30],[1,1,1]],
  [.63,[.035,.045,.13],[.115,.085,.20],[1,1,1]],
  [.75,[.010,.014,.036],[.026,.032,.066],[1,1,1]],
  [.90,[.014,.024,.062],[.040,.056,.12],[1,1,1]],
  [.96,[.13,.19,.40],[.44,.44,.60],[1,1,1]]]
// what is different where something is lit of its own: {time: [dark parts, bright parts]}
const LAMPS={
  8:{.0:[[.52,.50,.58],[1.0,.92,.90]],.49:[[.50,.42,.44],[1.05,.84,.72]],.58:[[.42,.38,.52],[.98,.90,1.0]],.75:[[.38,.38,.50],[.96,.98,1.08]],.91:[[.40,.44,.60],[.92,.98,1.10]]},   // a hundred sets are on
  7:{.58:[[.30,.28,.52],[.90,.84,1.05]],.75:[[.26,.30,.52],[.92,.96,1.12]],.91:[[.30,.42,.68],[.86,.98,1.16]]},   // screens stay on
  6:{.58:[[.27,.21,.36],[.80,.62,.78]],.75:[[.20,.18,.31],[.66,.62,.86]],.91:[[.22,.30,.50],[.62,.76,1.02]]},
  5:{.49:[[.50,.33,.27],[1.14,.68,.38]],.58:[[.34,.22,.22],[1.12,.74,.44]],.75:[[.21,.14,.15],[1.02,.66,.36]]},    // somebody has lit the lamp
  4:{.75:[[.10,.11,.24],[.46,.40,.66]]},
  3:{.75:[[.06,.10,.22],[.20,.30,.54]]},
  2:{.49:[[.42,.27,.36],[1.08,.52,.31]],.58:[[.20,.15,.34],[.46,.30,.52]],.75:[[.05,.07,.17],[.11,.16,.35]],.91:[[.12,.21,.43],[.27,.44,.78]]}}   // out there is nothing but the sky
// two of them are dark by themselves; at night there would be nothing left. How much more is seen of the dark, and of the bright
const LIFT={8:[2.1,1.25],10:[7,1.15]}
const N=256,SOFT=[.018,.045,.11,.26]
export const LEVELS=SOFT.length
// 256 moments of a day, for the dark, the bright and the low light; each four times, softer and softer, for what is far away
export function hours(room){
  const keys=room===0?OUTSIDE:DAYLIGHT.map(([at,...c])=>{const l=LAMPS[room]?.[at];return l?[at,l[0],l[1],c[2]]:[at,...c]}),out=new Float32Array(N*4*3*LEVELS)
  const lift=LIFT[room]??[1,1]
  for(let part=0;part<3;part++){
    const line=Array.from({length:N},(_,i)=>{const a=i/N;let j=keys.findLastIndex(k=>k[0]<=a);const p=keys[j],q=keys[(j+1)%keys.length],k=(a-p[0])/((q[0]-p[0]+1)%1);return [0,1,2].map(c=>Math.log(p[part+1][c])*(1-k)+Math.log(q[part+1][c])*k)})
    SOFT.forEach((s,l)=>{const w=[];let sum=0;for(let d=-N/2;d<N/2;d++){const v=Math.exp(-.5*(d/N/s)**2);w.push(v);sum+=v}
      for(let i=0;i<N;i++)for(let c=0;c<3;c++){let v=0;for(let d=0;d<N;d++)v+=line[(i+d-N/2+N)%N][c]*w[d];out[((part*LEVELS+l)*N+i)*4+c]=Math.exp(v/sum)*(lift[part]??1)}})}
  return {data:out,width:N,height:3*LEVELS}
}
