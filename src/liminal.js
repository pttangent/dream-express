import {Plan} from './plan.js'

// A compression, a blind threshold, then a high daylit bay. No two openings
// line up across the corridor. At eye level the exit is concealed on entry.
// What one never sees, and only notices when it is missing. None of it has a chart and none of it is traced, so the bake stays good.
function seal(p,piers,h,R){
  const hid={detail:true,trace:false},T_=.42,z0=p.front,z1=p.back,m='bulkhead'
  // A roof with a thickness, and closed corners: the sun came in along the top of the walls
  p.block(m,-R-T_-.1,R+T_+.1,h+.004,h+.34,z0-.45,z1+.45,hid)
  p.block(m,-R-T_-.1,R+T_+.1,-.4,h+.2,z1+.02,z1+.45,hid)
  for(const s of [-1,1])p.block(m,Math.min(s*(R+.004),s*(R+T_+.1)),Math.max(s*(R+.004),s*(R+T_+.1)),-.4,h+.2,z0-.45,z0-.004,hid)
  // Seen from under the floor, as its reflection is, walls and piers were open below, and the sky stood in them. y: just above the mirror
  const under=(x0,x1,a,b,mat)=>p.quad(mat,[[x0,.0045,a],[x1,.0045,a],[x1,.0045,b],[x0,.0045,b]],hid)
  for(const s of [-1,1])under(Math.min(s*R,s*(R+3)),Math.max(s*R,s*(R+3)),z0-3,z1+3,'shutter')
  under(-R,R,z1,z1+3,m);under(-R,-p.doorWidth/2,z0-3,z0,'reveal');under(p.doorWidth/2,R,z0-3,z0,'reveal')
  for(const [s,z,d,w,t] of piers){const a=s*(R-w),b=s*R,e=.004;under(Math.min(a,b)+e,Math.max(a,b)-e,z-d/2+e,z+d/2-e,t===h?m:'shutter')}
  // and behind every joint between two slabs something of the same colour, or single points of daylight stand in it
  for(const s of [-1,1]){
    const x=s*(R+.012),wall=(a,b,lo,hi)=>p.quad('shutter',s>0?[[x,lo,a],[x,lo,b],[x,hi,b],[x,hi,a]]:[[x,lo,b],[x,lo,a],[x,hi,a],[x,hi,b]],hid)
    for(const [a,b,lo,hi] of p.openings[s])for(const z of [a,b]){wall(z-.06,z+.06,-.1,lo-.004);wall(z-.06,z+.06,hi+.004,h+.1)}
    const q=s*(R-.05),r=s*(R+.3),l=Math.min(q,r),n=Math.max(q,r)
    p.quad('screed',[[l,-.006,z1],[n,-.006,z1],[n,-.006,z0],[l,-.006,z0]],hid)
  }
}
export function liminal(){
  const p=new Plan(10,{
    width:5.8,height:6.35,front:-21,back:4,doorHeight:2.57,doorWidth:1.38,
    camera:{eye:[-.04,1.53,3.45],target:[-.25,1.98,-9.6],fov:55},eyeHeight:1.53,
    sun:[1,1.12,-.37],sunRGB:[6.9,7.06,7.18],sky:[1.12,1.42,1.85],
    air:[.098,.125,.165],cloudColor:[2.2,2.55,3.05],fog:.010,scatter:.011,
    exposure:1.35,dust:.027,baseline:.006,ppm:17,env:.42
  })
  p.material('shutter',0x73767a,'concrete',.81)
  p.material('reveal',0x939da5,'concrete',.7)
  p.material('bulkhead',0x64676b,'cast',.79)
  p.material('screed',0x70757a,'screed',.34)
  p.material('metal',0x414a52,'steel',.32,.44)
  p.material('zinc',0x9da49f,'paint',.42,.22)
  p.material('light',0xffffff,'plain',.55,0,[6,7.3,8.1])
  p.material('opal',0xcfdae5,'plain',.34,0,[1.75,2.45,3.3])
  p.material('gap',0x151b22,'plain')
  p.floor('screed');p.ceiling('bulkhead');p.rear('bulkhead')
  p.gate={light:false}      // from the far end the strip over the way in stands in the haze like a crack in the wall
  const h=p.height,R=p.width/2
  // Relief between high, sideways-facing piers. Sunlight enters only through
  // the literal holes in the mesh, including the tall end slot on the left.
  for(let s of [-1,1]){
    const openings=s===1
      ?[[-20.3,-18.6,3.21,5.94],[-16.35,-15.24,3.21,5.94],[-12.25,-10.0,3.21,5.94],[-7.81,-6.01,3.64,5.94],[-3.74,-1.85,3.08,5.94]]
      :[[-19.2,-18.45,.2,6.05],[-14.5,-14.05,1.12,6.05],[-8.55,-7.9,4.61,6.05],[-.64,-.28,1.7,6.05]]
    ;(p.openings??={})[s]=openings
    let prev=p.front
    for(const [a,b,lo,hi] of openings){
      p.side('shutter',s,(prev+a)/2,a-prev,0,h,.42)
      p.side('shutter',s,(a+b)/2,b-a,0,lo,.42)
      p.side('shutter',s,(a+b)/2,b-a,hi,h,.42)
      const x=s*(R+.22)
      p.trim('metal',[x,lo+.026,(a+b)/2],[.15,.052,b-a])
      // a steel lintel in the head of it, for the beams come down on some of these
      if(s===1)p.trim('metal',[s*(R+.102),hi-.040,(a+b)/2],[.21,.12,b-a+.02])
      if(b-a>1.25)p.trim('metal',[x,(lo+hi)/2,(a+b)/2],[.085,hi-lo,.036])
      prev=b
    }
    p.side('shutter',s,(prev+p.back)/2,p.back-prev,0,h,.42)
  }
  // The first pier cuts off the long sight line. The observer can round
  // its edge instead of teleporting through the masonry.
  const piers=[
    [-1,.22,.67,.95,h], [1,.68,.72,.58,h],
    [-1,-3.45,1.32,1.99,4.02],[1,-2.98,1.22,.83,1.69],
    [-1,-5.68,1.80,1.58,h],[1,-7.55,1.56,1.46,h],
    [-1,-9.73,1.10,1.33,2.3],[1,-12.93,1.22,.87,1.33],
    [-1,-13.13,1.49,1.63,h],[1,-17.54,1.29,1.58,h],
    [-1,-17.08,1.68,1.54,3.63]
  ]
  for(const [s,z,d,w,t] of piers){
    p.box(t===h?'bulkhead':'shutter',[s*(R-w*.5),t*.5,z],[w,t,d],{solid:true,charts:(s===1?'x':'X')+'Zz'+(t<h?'Y':'')})
  }
  for(let z of [-1.5,-10.5,-19.5]){
    p.box('bulkhead',[0,h-.24,z],[5.8,.48,.26],{charts:'Zyz'})
  }
  seal(p,piers,h,R)
  p.end('reveal','zinc','metal',{frame:.045,light:'light'})
  // Threshold illumination, recessed diffuser facing the passage.
  p.box('metal',[0,2.96,-20.89],[1.71,.096,.22])
  p.box('light',[0,2.904,-20.87],[1.55,.018,.13])
  p.trim('opal',[0,2.94,-20.769],[1.51,.046,.014])
  // where the pulls are; handles.js hangs them there
  for(const s of [-1,1]){
    p.trim('metal',[s*.135,1.07,-20.947],[.058,.41,.055],{door:s,proxy:true})
    p.trim('zinc',[s*.135,1.07,-20.904],[.038,.38,.044],{door:s,proxy:true})
  }
  return p.finish()
}
