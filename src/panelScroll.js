// Keep the dialog as the native scroll container for wheel, touch and stick input.
const panel=document.querySelector('#panel')
const track=panel.querySelector('#scrollTrack'), thumb=track.firstElementChild
let travel=0, limit=0, grab=0
function position(){
  thumb.style.transform='translateY('+travel*Math.max(0,Math.min(1,panel.scrollTop/(limit||1)))+'px)'
}
function layout(){
  const height=panel.clientHeight, length=height-32
  limit=panel.scrollHeight-height
  track.hidden=limit<=1||length<40
  if(track.hidden)return
  const size=Math.max(28,length*height/panel.scrollHeight)
  track.style.height=length+'px'
  thumb.style.height=size+'px'
  travel=length-size
  position()
}
const observer=new ResizeObserver(layout)
observer.observe(panel)
observer.observe(panel.querySelector('section'))
observer.observe(panel.querySelector('#languages'))
panel.addEventListener('scroll',position,{passive:true})
function drag(e){
  if(track.hasPointerCapture(e.pointerId))
    panel.scrollTop=(e.clientY-track.getBoundingClientRect().top-grab)*limit/travel
}
track.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return
  e.preventDefault()
  const rect=thumb.getBoundingClientRect()
  grab=e.clientY>=rect.top&&e.clientY<=rect.bottom?e.clientY-rect.top:rect.height/2
  track.setPointerCapture(e.pointerId)
  drag(e)
}
track.onpointermove=drag
