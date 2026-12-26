import {objects} from './src/objects.js'
import {random} from './src/plan.js'

function stacks(scene,books){
  const b=objects(scene,books?'Reading':'VHS'),rnd=random(4859)
  const {at,box,cyl}=b
  const positions=books?
    [[1.25,1.12,3],[-.98,-.54,1],[1.7,-2.04,5],[-1.3,-7.87,3],[-1.29,-8.46,1],[.85,-11.2,2]]:
    [[.78,1.28,3],[-1.45,1.35,1],[-1.3,1.36,2],[.814,-2.17,4],[-1.25,-5.85,2],[.77,-9.21,5],[1.64,-11.25,3],[-1.85,-12.72,7]]
  for(const [x,z,n] of positions){
    let y=books?.015:.001,angle=rnd()*3.14
    for(let j=0;j<n;j++){
      const w=.154+.07*rnd(),d=1.34*w,h=.019+.029*rnd()
      angle+=rnd()*.67-.39
      at([x+(rnd()-.5)*.062,y,z+(rnd()-.5)*.051],angle,1,()=>{
        if(books){
          const cloth=[0x3f6274,0x977344,0x8e4238,0x216059,0x77464f][Math.floor(rnd()*5)]
          box(0xe2d4b0,0,h/2,0,w-.009,h-.006,d-.012)
          for(const s of [-1,1])box(cloth,0,h/2+s*(h/2-.0015),0,w,.003,d)
          box(cloth,-w/2+.004,h/2,0,.01,h,d,.003)
          box(0xc6a46b,0,h+.0008,-.033,w*.62,.001,d*.11)
        }else{
          box(0x17171a,0,.014,0,.191,.028,.106,.003)
          box(0x282a2d,0,.017,-.049,.195,.027,.011,.002)
          box(0xffefd6,0,.029,.005,.088,.002,.052)
          for(let i=0;i<3;i++)box(0x343337,-.009,.0302,-.008+i*.009,.057,.001,.003)
          for(let s of [-1,1]){
            box(0x494f52,s*.067,.028,0,.036,.002,.06)
            cyl(0xc1c0b6,s*.067,.029,0,.015,.015,.003)
            cyl(0x292c2c,s*.067,.031,0,.0074,.0074,.002)
          }
        }
      })
      y+=books?h:.032
    }
  }
  b.finish()
}

export function piles(scene,id){
  if(id===5||id===8)stacks(scene,id===5)
}
