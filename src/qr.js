// Two addresses as they are printed on the board beside the door. Every number is a row of 29 dots; made once with the npm
// package qrcode, level M. When an address changes, its rows have to be made again.
export const CODES=[
  {name:'支持作者',url:'https://ko-fi.com/pttangent',rows:'8tfddr 4jia81 6gtu1p 6gnfj1 6he4bh 4iswn5 8tz2pr iio0 5wjc42 7eu409 da7ev 14105e 982mj 1fy56x 3og6nv 4mhxp6 7afwln 1tjh0t 5d9x0j 42b9zu 53629c 112c7 8tiijf 4ik0t5 6h25m8 6ggldg 6gyud5 4iilhu 8ua26b'},
  {name:'開源專案',url:'https://github.com/pttangent/dream-express',rows:'8tpyf3 4iwrb5 6har8d 6gwbbx 6hf80t 4j57i9 8tz2pr 13mdc 6lc9rw 1jyohd 84wf0w 4q1sei 6w15ak 69sx69 2ze9b0 2nkkj6 4a1hv0 5r5vqt 57h0tw 6jq7ya 54qz1z txy7 8tmuzg 4izo5v 6hgfzr 6h6fwv 6gysce 4ij1re 8u5v1w'}
]
const N=29,REST=4      // and four dots of nothing all round, or a phone does not find it
const dots=q=>q.rows.split(' ').flatMap((r,y)=>[...parseInt(r,36).toString(2).padStart(N,'0')].flatMap((b,x)=>b==='1'?[[x+REST,y+REST]]:[]))
export function paint(g,q,x,y,size,ink='#1f2a30',ground='#fbf8ee'){
  const s=size/(N+2*REST);g.fillStyle=ground;g.fillRect(x,y,size,size);g.fillStyle=ink;for(const [a,b] of dots(q))g.fillRect(x+a*s,y+b*s,s+.35,s+.35)
}
// Large, and made smaller by the browser: that way every dot comes out as wide as the next, whatever the screen
export function picture(q){const c=document.createElement('canvas');c.width=c.height=(N+2*REST)*16;paint(c.getContext('2d'),q,0,0,c.width);return '<img alt="" src="'+c.toDataURL()+'">'}
