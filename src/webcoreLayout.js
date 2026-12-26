// Which page hangs where. One letter is one page, one character is one 0.6 m cell.
// Read a wall from the way in (left) to the way out (right), top row first.
// '.' is where the wall has fallen out, '#' a window, ',' where there is wall and nothing on it. Pages: tools/webcore/prints.js
// '~' is where there is no wall any more: behind it the grid of the floor runs on and on (picture 'void')
export const CELL=.6,COLUMNS=40,ROWS=6
const wall=(rows,names)=>{
  const text=rows.map(r=>r.replace(/ /g,'')),seen={},out=[]
  if(text.length!==ROWS||text.some(r=>r.length!==COLUMNS))throw Error('Wall is not 40 by 6: '+text.map(r=>r.length))
  text.forEach((r,j)=>[...r].forEach((c,i)=>{if('.,#~'.includes(c))return;const s=seen[c]??={c0:i,c1:i,r0:j,r1:j,n:0};s.c0=Math.min(s.c0,i);s.c1=Math.max(s.c1,i);s.r1=j;s.n++}))
  for(const [c,s] of Object.entries(seen)){
    const w=s.c1-s.c0+1,h=s.r1-s.r0+1
    if(s.n!==w*h)throw Error('Not a rectangle: '+c);if(!names[c])throw Error('No page for '+c)
    out.push({col:s.c0,row:ROWS-1-s.r1,w,h,page:names[c]})
  }
  const at=(c,r)=>text[ROWS-1-r]?.[c],voids=[]
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLUMNS;c++){if(at(c,r)!=='~')continue;const c0=c;while(at(c+1,r)==='~')c++;voids.push([c0,r,c-c0+1])}
  return {panels:out,voids,open:(c,r)=>at(c,r)==='.',glass:(c,r)=>at(c,r)==='#',gone:(c,r)=>at(c,r)==='~'}
}
// The first eight columns are her room (webcoreBedroom.js, webcoreLife.js): wallpaper, a mirror, and nothing of the net but its light.
// left: she, who lets go of the net bit by bit. From column 25 on there is a real wall again, and then none
export const LEFT=wall([
  ',,,,,,,, ~~~~~~~~ ~~~~~~~~ ,,,,,,,, ,,,,,,,,',
  ',,,,###, AAAAAA~~ BBBB~~~C C,,,,,,, ,,,,,,,,',
  ',,,,###, AAAAAA~~ BBBB~~~C C,,,,,,. ....,,,,',
  ',,,,###, AAAAAA~~ BBBB~~~C C,,,,,,. .....,,,',
  ',,,,,,,, AAAAAA~~ BBBB~~~C C,,,,,,. ......,,',
  ',,,,,,,, ~~~~~~~~ ~~~~~~~C C,,,,... ......,,'],{A:'hands',B:'violets',C:'stream'})
// right: where 「he」 was made up
export const RIGHT=wall([
  ',,,,,,,, ~~~~~~~~ ~~~~~~~~ ~~~~~~~~ ~~~~~~~~',
  ',,,,,,,, ##~DDDDD ~EEEE~FF FF~~GGG~ HHHH##,,',
  ',,,,,,,, ##~DDDDD ~EEEE~FF FF~~GGG~ HHHH##,,',
  ',,,,,,,, ##~DDDDD ~EEEE~FF FF~~GGG~ HHHH##,,',
  ',,,,,,,, ~~~DDDDD ~~~~~~FF FF~~GGG~ HHHH,,,,',
  ',,,,,,,, ~~~~~~~~ ~~~~~~~~ ~~~~~~~~ ~~~~,,,,'],{D:'mm',E:'player',F:'discs',G:'acts',H:'worlds'})
// at the very end, beside the door
export const FRONT_PAGES=['scope'],BACK_PAGES=[]
// what opens when somebody comes near: ten in all, never the same twice
export const CHILDREN={L1:['c-hand','c-wave'],L2:['c-violet','c-load'],R1:['c-globe','c-lost'],R2:['c-disc','c-game'],R3:['c-eyes','c-phone']}
export const CHILD=[2,1.5]
// windows in the two side walls: [wall, first column, first row from the floor, columns, rows]
export const WINDOWS=[['L',4,2,3,3],['R',8,2,2,3],['R',36,2,2,3]]
// the pages that are switched on. The rest only take the light of the others
export const LIT=['hands','violets','stream','mm','player','discs','acts','worlds','scope',...Object.values(CHILDREN).flat()]
