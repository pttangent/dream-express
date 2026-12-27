// Where the keys of the telephone are: read by the model (tools/webcore/goods.js) and by the keys that move (webcorePhone.js).
// Metres; x to the right, z towards whoever holds it. The rows hang a little, as thumbs go.
const LETTERS=['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','_','↑']
export const crown=x=>.0171+.0018*(1-(x/.024)**2)
// between an ellipse and a rectangle
export const oval=(w,d,e=2.6,n=40)=>Array.from({length:n},(_,i)=>{const a=i/n*2*Math.PI,c=Math.cos(a),s=Math.sin(a);return [Math.sign(c)*Math.abs(c)**(2/e)*w/2,Math.sign(s)*Math.abs(s)**(2/e)*d/2]})
export const KEYS=[...'123456789*0#'].map((text,i)=>{const c=i%3-1,r=Math.floor(i/3);return {text,small:LETTERS[i],kind:'digit',x:c*(.0133-r*.0002),z:.0172+r*.0085-(c?.0013:0),turn:-c*.10,w:.0106,d:.0060,e:2.7}})
KEYS.push({kind:'way',x:0,z:.0040,w:.0128,d:.0100,e:2.3},{kind:'call',x:-.0142,z:.0052,turn:.22,w:.0098,d:.0054,e:2.5},{kind:'end',x:.0142,z:.0052,turn:-.22,w:.0098,d:.0054,e:2.5},{kind:'soft',x:-.0122,z:-.0032,turn:-.20,w:.0100,d:.0034,e:2.6},{kind:'soft',x:.0122,z:-.0032,turn:.20,w:.0100,d:.0034,e:2.6})
