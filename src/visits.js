// Count one visit per browser in a 30-minute window, including reloads and room links.
export async function showVisits(endpoint,preview=false){
  const key='dreamVisitAt'
  let recent=false
  try{recent=Date.now()-Number(localStorage.getItem(key))<1800000}catch{}
  const count=!preview&&!recent
  try{
    const response=await fetch(endpoint,{method:count?'POST':'GET',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
    if(!response.ok)return
    const {total}=await response.json()
    if(!Number.isSafeInteger(total)||total<0)return
    const label=document.querySelector('#visits')
    formatVisits(label,total)
    label.hidden=false
    if(count)localStorage.setItem(key,Date.now())
  }catch{} // Offline or blocked counters must never interrupt boarding.
}

export function formatVisits(label,total){
  const lang=document.documentElement?.lang
  if(label.dataset)label.dataset.total=total
  label.textContent=total.toLocaleString('zh-TW')+(lang==='en'?(total===1?' visit':' visits'):lang==='ja'?' 回':' 人次')
}
