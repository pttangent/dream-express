// 十站全部開放。
// 11 是等待室：列車的第 1 節，在月臺和第一站之間。它不算在十站裡，也不收印章。
export const FOYER=11
// 12 是夢醒：路線圖上的終點，每一期展覽都在這裡結束。同樣不算在十站裡，也不收印章。
export const WAKE=12
// 編號是車廂自己的（檔案、烘焙、網址 ?room= 都用它），順序是列車的。兩件事分開，換順序就只改這一行。
// 花 池 雲 童 懷舊 傷 網 怪 類比 閾限。池核在雲核前面：從水裡走出來，後面的腳印才是濕的。
// 類比核緊接閾限核：關掉電視，走進最後那間空的水泥房間。
export const LINE=[0,FOYER,1,3,2,4,5,6,7,9,8,10,WAKE]
// Passenger service ends here.
export const LAST_PASSENGER_CAR=10
// 13 不在路線上，乘客到不了那裡。
export const STORAGE=13
export const STOPS=LINE.filter(n=>n&&n!==FOYER&&n!==WAKE)
export const stop=n=>STOPS.indexOf(n)+1   // 第幾站
export const OPEN=new Set([0,FOYER,1,2,3,4,5,6,7,8,9,10,WAKE])
export const place=n=>LINE.indexOf(n)
export const isOpen=n=>OPEN.has(n)
export function nextOpen(from,dir){
  if(!dir)return null
  for(let i=place(from)+dir;i>=0&&i<LINE.length;i+=dir)if(OPEN.has(LINE[i]))return LINE[i]
  return null
}
