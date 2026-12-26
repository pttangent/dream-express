// WCAG 2.3.1, roughly: in any window a ninth of the screen, how many times a second does a quarter of it
// change by 10 % of white in the same direction at once? (more than 3 pairs a second fails)
import {chromium} from 'playwright'
const id=process.argv[2]||7,b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:640,height:360}})
await p.goto(''+(process.env.URL||'http://localhost:5177')+'/?room='+id+'&study&capture&time=10');await p.waitForSelector('body[data-drawn]',{state:'attached',timeout:60000})
const run=(name,path)=>p.evaluate(async([name,path])=>{const f=new Function('t','return '+path),c=document.createElement('canvas');c.width=160;c.height=90;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';const N=14400,ref=new Float32Array(N).fill(-1),dir=new Int8Array(N),ev={};let peak=0,worst=0,where=''
 for(let i=0;i<70;i++){const t=i/20,q=f(t);study.player.position.set(q[0],1.5,q[1]);study.player.rotation.set(0,q[2],0);study.time=40+t;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));g.drawImage(study.renderer.domElement,0,0,160,90);const d=g.getImageData(0,0,160,90).data,L=new Float32Array(N),h=new Int8Array(N)
  for(let k=0;k<N;k++){const l=L[k]=.2126*(d[k*4]/255)**2.2+.7152*(d[k*4+1]/255)**2.2+.0722*(d[k*4+2]/255)**2.2;if(ref[k]<0)ref[k]=l;const v=l-ref[k];if(Math.abs(v)>=.1&&Math.min(l,ref[k])<.8){h[k]=Math.sign(v);ref[k]=l}else if(Math.sign(v)===dir[k])ref[k]=l;if(h[k])dir[k]=h[k]}
  if(i<5)continue
  for(let y=0;y<=60;y+=10)for(let x=0;x<=107;x+=10){let u=0,w=0;for(let a=0;a<30;a++)for(let b=0;b<53;b++){const s=h[(y+a)*160+x+b];if(s>0)u++;else if(s<0)w++}
   u/=1590;w/=1590;peak=Math.max(peak,u,w);const key=x+','+y,E=ev[key]??={last:0,at:[]},s=u>.25&&u>w?1:w>.25?-1:0;if(s&&s!==E.last){E.last=s;E.at.push(t)}while(E.at[0]<t-1)E.at.shift();if(E.at.length/2>worst){worst=E.at.length/2;where=key+' @'+E.at.map(x=>x.toFixed(2)).join(' ')}}}
 return `${name}: flashes/s ${worst}, largest area at once ${(peak*100).toFixed(0)}% ${where}`},[name,path])

const ALL=[['left, on','[-1.45,3.6-t*2.22,0]'],['left, back','[-1.3,-3.2+t*2.22,3.14]'],['right, on','[1.2,2.6-t*2.22,0]'],['right, back','[1.2,-4.4+t*2.22,3.14]'],['bedroom, on','[-.3,8.05-Math.min(5.5,t*2.22),0]'],['bedroom, back','[-.4,1.9+t*1.8,3.14]'],['far part, on','[-.3,-4.2-t*2.22,0]'],['far part, back','[-.3,-13.4+t*2.22,3.14]'],['stand by the chrome','[-1.5,-.6,-1.57]'],['past the grey desk','[-1.3,-4-t*1.1,.7]'],['along the balcony','[-1.6,-9.5-t*.9,.9]'],['still','[-.35,8.05,0]']]
const walks=process.env.ONLY?ALL.filter(a=>a[0].includes(process.env.ONLY)):ALL.filter((_,i)=>i%2==process.env.H)
for(const js of process.env.JS?JSON.parse(process.env.JS):[''])for(const a of walks){if(js)await p.evaluate(js=>new Function('s','by',js)(study.current.scene,re=>{const l=[];study.current.scene.traverse(o=>re.test(o.name)&&l.push(o));return l}),js);console.log(js?js.slice(0,60)+' | ':'',await run(...a))}
await b.close();process.exit(0)
