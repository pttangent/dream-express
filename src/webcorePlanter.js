import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {random} from './plan.js'
// A monitor that was put out on the balcony. The tube is broken, somebody filled it with earth, and it has begun to grow out of the
// front and through the lid. Its leads are still on it and lie on the boards.
const AT=[-3.75,.316,-9.05],YAW=2.62,W=.42,H=.37,PI=Math.PI
const rr=(w,h,r,n=5)=>{const p=[];for(const [x,y,a] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=n;i++){const t=(a+i/n)*PI/2;p.push([x*(w/2-r)+r*Math.cos(t),y*(h/2-r)+r*Math.sin(t)])}return p}
const tone=(g,c)=>{g=g.index?g.toNonIndexed():g;for(const n of Object.keys(g.attributes))if(n!=='position'&&n!=='normal'&&n!=='color')g.deleteAttribute(n);if(!g.attributes.color){const a=new Float32Array(g.attributes.position.count*3),q=new T.Color(c);for(let i=0;i<a.length;i+=3)q.toArray(a,i);g.setAttribute('color',new T.BufferAttribute(a,3))}return g}
const mesh=(P,I,C)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));if(C)g.setAttribute('color',new T.Float32BufferAttribute(C,3));if(I)g.setIndex(I);g.computeVertexNormals();return g}
const block=(w,h,d,x,y,z,r=.0015)=>{const s=new T.Shape(rr(w-.002,h-.002,Math.min(r,w/2-.0011,h/2-.0011),3).map(v=>new T.Vector2(...v)));return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.001,bevelSize:.001,bevelSegments:2}).translate(x,y,z)}
// years outdoors: yellowed on top, streaked, green where water stays, dull scratches
const NOISE=`varying vec3 w7;float k7(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float n7(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(k7(i),k7(i+vec3(1,0,0)),f.x),mix(k7(i+vec3(0,1,0)),k7(i+vec3(1,1,0)),f.x),f.y),mix(mix(k7(i+vec3(0,0,1)),k7(i+vec3(1,0,1)),f.x),mix(k7(i+vec3(0,1,1)),k7(i+vec3(1,1,1)),f.x),f.y),f.z);}\n`
const aged=m=>{m.onBeforeCompile=s=>{s.vertexShader='varying vec3 w7;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nw7=position;');s.fragmentShader=NOISE+s.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
    float grime;{vec3 p=w7;float a=n7(p*9.+3.),b=n7(p*vec3(70.,9.,70.)),c=n7(p*160.),d=n7(p*34.);
      grime=smoothstep(.42,.80,.55*a+.30*b+.15*d+.30*smoothstep(.02,-.18,p.y));
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.02,.90,.66),smoothstep(-.1,.19,p.y)*.75*(.6+.4*a));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.40,.36,.28),grime*.72);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.17,.06),smoothstep(.60,.78,.6*a+.4*d)*smoothstep(-.02,-.17,p.y)*.75);
      diffuseColor.rgb*=1.-.22*step(.80,c);
      float line=abs(n7(vec3(p.x*5.+p.y*21.,p.z*9.,p.y*3.))-.5);diffuseColor.rgb*=1.+.30*(1.-smoothstep(.0,.010,line))*step(.55,d);}`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+.35*grime+.10*(n7(w7*90.)-.5),.2,1.);')
  .replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*.16;\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'webcore planter';return m}
export function planter(scene,goods,set){
  const r=random(411),span=(a,b)=>a+(b-a)*r()
  // what the model has there now goes: a box with flowers in it, the flowers and their earth
  set.all.get('balcony').traverse(o=>{if(!o.isMesh||!/^balcony/.test(o.name))return;if(/ abs~?$/.test(o.name)){o.visible=false;return}if(!/ (leaf|petal|soil)~?$/.test(o.name))return
    const g=o.geometry,a=g.attributes.position,i=g.index;if(!i)return;const keep=[],inn=k=>{const x=a.getX(k),z=a.getZ(k);return x>-4.02&&x<-3.48&&z>-9.32&&z<-8.78};for(let k=0;k<i.count;k+=3)if(!inn(i.getX(k)))keep.push(i.getX(k),i.getX(k+1),i.getX(k+2));g.setIndex(keep)})
  const box=new T.Group();box.name='長出花的螢幕';box.position.set(AT[0],AT[1]+H/2+.0145,AT[2]);box.rotation.set(-.02,YAW,0,'YXZ')
  const put=(g,m,n)=>{const q=new T.Mesh(g,m);q.name=n;q.castShadow=q.receiveShadow=true;box.add(q);return q}
  const CASE='#d3c8ab',DARK='#17150f',parts=[],OPEN=[.318,.248,.026],UP=.030
  // ---- the front: a frame round the tube, and what one could turn and press under it
  {const s=new T.Shape(rr(W-.012,H-.012,.020).map(v=>new T.Vector2(...v)));s.holes.push(new T.Path(rr(OPEN[0]+.008,OPEN[1]+.008,OPEN[2]+.003).map(([x,y])=>new T.Vector2(x,y+UP)).reverse()));parts.push(tone(new T.ExtrudeGeometry(s,{depth:.040,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:4,curveSegments:8}).translate(0,0,.0),CASE))
    // the slope down to the glass
    const a=rr(OPEN[0]-.002,OPEN[1]-.002,OPEN[2]),b=rr(OPEN[0]-.022,OPEN[1]-.022,OPEN[2]-.006),P=[],I=[],n=a.length;for(const [q,z] of [[a,.0445],[b,.018],[b,.004]])for(const [x,y] of q)P.push(x,y+UP,z);for(let k=0;k<2;k++)for(let i=0;i<n;i++){const j=(i+1)%n,u=k*n;I.push(u+i,u+n+i,u+j,u+j,u+n+i,u+n+j)}parts.push(tone(mesh(P,I),'#b9ae92'))}
  const y0=-.137;parts.push(tone(block(.250,.030,.0012,-.050,y0,.0450,.004),'#c3b89b'))
  for(let i=0;i<6;i++){const x=-.150+i*.030;if(i===3){parts.push(tone(block(.0205,.0115,.0006,x,y0,.0462,.002),DARK));continue}parts.push(tone(block(.0215,.0125,.0004,x,y0,.0461,.002),'#4a4538'),tone(block(.0180,.0095,i===1?.0022:.0060,x,y0,.0462,.002),'#c9bd9f'));
    // a mark on each: more, less, wide, narrow
    parts.push(tone(new T.BoxGeometry(.0055,.0011,.0004).translate(x,y0+.0105,.0466),'#5a5341'));if(i%2)parts.push(tone(new T.BoxGeometry(.0011,.0055,.0004).translate(x,y0+.0105,.0466),'#5a5341'))}
  {const x=.158;parts.push(tone(new T.CylinderGeometry(.0135,.0135,.003,28).rotateX(PI/2).translate(x,y0,.0470),'#4a4538'),tone(new T.CylinderGeometry(.0110,.0116,.010,28).rotateX(PI/2).translate(x,y0,.0510),'#c4b797'),tone(new T.TorusGeometry(.0040,.0007,6,18,5).rotateZ(PI*.62).translate(x,y0,.0563),'#5a5341'),tone(new T.BoxGeometry(.0013,.0045,.0008).translate(x,y0+.0035,.0562),'#5a5341'),tone(block(.007,.0035,.002,x-.030,y0,.0462,.001),'#2c3a1c'))}
  for(const x of [.098,.118]){parts.push(tone(new T.CylinderGeometry(.0072,.0078,.007,20,1).rotateX(PI/2).translate(x,y0,.0495),'#38342a'));for(let i=0;i<14;i++){const a=i/14*2*PI;parts.push(tone(new T.BoxGeometry(.0009,.0014,.0068).rotateZ(a).translate(x+.0077*Math.cos(a+PI/2),y0+.0077*Math.sin(a+PI/2),.0495),'#2a271f'))}parts.push(tone(new T.BoxGeometry(.0010,.0052,.0006).rotateZ(x*31).translate(x,y0,.0533),'#cfc5aa'))}
  parts.push(tone(block(.040,.0075,.0006,-.0,UP-OPEN[1]/2-.0105,.0455,.001),'#8f8672'))
  // ---- the back of it, with a hole in the lid that nobody sawed
  {const S=[[.004,.408,.358,0],[-.05,.404,.352,0],[-.12,.398,.344,0],[-.165,.386,.330,0],[-.20,.350,.300,-.006],[-.27,.292,.250,-.014],[-.335,.236,.205,-.020],[-.345,.222,.192,-.020],[-.347,.0,.0,-.020]],rows=[];for(let k=0;k<S.length-1;k++){const a=S[k],b=S[k+1],n=Math.max(1,Math.round(Math.abs(b[0]-a[0])/.0105));for(let i=0;i<n;i++)rows.push(a.map((v,d)=>v+(b[d]-v)*i/n))}rows.push(S.at(-1))
    const M=132,P=[],Q=[],I=[],J=[],edge=[],ring=(w,h)=>{const p=rr(Math.max(w,.002),Math.max(h,.002),Math.min(.030,Math.max(w,.002)/2-.0005,Math.max(h,.002)/2-.0005),8),l=[0];for(let i=1;i<=p.length;i++){const a=p[i-1],b=p[i%p.length];l.push(l[i-1]+Math.hypot(a[0]-b[0],a[1]-b[1]))}return Array.from({length:M},(_,k)=>{const d=l.at(-1)*k/M;let i=0;while(l[i+1]<d)i++;const t=(d-l[i])/(l[i+1]-l[i]||1),a=p[i],b=p[(i+1)%p.length];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]})}
    for(const [z,w,h,y] of rows){const o=ring(w,h),q=ring(w-.007,h-.007);for(let i=0;i<M;i++){P.push(o[i][0],o[i][1]+y,z);Q.push(q[i][0],q[i][1]+y,Math.min(z+.0035,.004))}}
    const teeth=a=>.030*Math.sin(a*3+1)+.017*Math.sin(a*7+2)+.012*(((a*4.1)%1+1)%1-.5)+.009*Math.sin(a*17),gone=(x,y,z)=>{if(y<.095)return false;const X=x+.015,Z=z+.145,a=Math.atan2(Z,X);return Math.hypot(X/1.10,Z/.95)<.098+teeth(a)}
    const cell=(i,k)=>{const j=(i+1)%M,v=[k*M+i,k*M+j,(k+1)*M+j,(k+1)*M+i],c=[0,1,2].map(d=>v.reduce((s,q)=>s+P[q*3+d],0)/4);return [v,gone(...c)]},open=new Set()
    for(let k=0;k<rows.length-1;k++)for(let i=0;i<M;i++){const [v,g]=cell(i,k);if(g){open.add(k*M+i);continue}const [a,b,c,d]=v;I.push(a,d,b,b,d,c);J.push(a,b,d,b,c,d)}
    // the broken edge has a thickness, and is paler than the outside
    for(const q of open){const k=Math.floor(q/M),i=q%M,j=(i+1)%M;for(const [n,a,b] of [[k*M+(i+M-1)%M,k*M+i,(k+1)*M+i],[k*M+j,k*M+j,(k+1)*M+j],[(k-1)*M+i,k*M+i,k*M+j],[(k+1)*M+i,(k+1)*M+i,(k+1)*M+j]])if(!open.has(n))edge.push([a,b])}
    const o=mesh(P,I),q=mesh(Q,J);parts.push(tone(o,CASE),tone(q,'#4b4536'));const E=[];for(const [a,b] of edge){const g=v=>[P[v*3],P[v*3+1],P[v*3+2]],h=v=>[Q[v*3],Q[v*3+1],Q[v*3+2]];E.push(...g(a),...g(b),...h(a),...h(a),...g(b),...h(b))}parts.push(tone(mesh(E),'#e6dcc0'))
    for(const s of [-1,1])for(let i=0;i<11;i++){const z=-.030-i*.0105;parts.push(tone(new T.BoxGeometry(.0024,.085,.0048).translate(s*(.2012+z*.028),.052,z),DARK))}
    for(let i=0;i<9;i++)parts.push(tone(new T.BoxGeometry(.13,.0042,.003).translate(0,-.075+i*.0105,-.3475),DARK));parts.push(tone(block(.070,.046,.0008,.04,.045,-.349,.002),'#a9aca6'))
    // a foot to turn on
    parts.push(tone(new T.CylinderGeometry(.115,.135,.022,40).translate(0,-H/2-.004,-.11),'#b7ac8f'))}
  put(mergeGeometries(parts),aged(new T.MeshStandardMaterial({vertexColors:true,roughness:.52,side:T.DoubleSide})),'螢幕外殼')
  // ---- what is left of the tube: thick, bent, and grey behind
  {const a=rr(OPEN[0]-.020,OPEN[1]-.020,OPEN[2]-.006,4),n=a.length,l=[0];for(let i=1;i<=n;i++)l.push(l[i-1]+Math.hypot(a[i%n][0]-a[i-1][0],a[i%n][1]-a[i-1][1]));const K=64,P=[],C=[],face=new T.Color('#3a423e'),rim=new T.Color('#a9cdbf'),back=new T.Color('#6d706a'),sag=(x,y)=>.030-.42*(x*x+y*y)*1.2,out=[],inn=[]
    for(let k=0;k<K;k++){const d=l.at(-1)*k/K;let i=0;while(l[i+1]<d)i++;const t=(d-l[i])/(l[i+1]-l[i]),x=a[i][0]+(a[(i+1)%n][0]-a[i][0])*t,y=a[i][1]+(a[(i+1)%n][1]-a[i][1])*t;out.push([x,y]);const an=Math.atan2(y,x),big=.80+.10*Math.sin(an*2+.7)-.34*Math.max(0,Math.cos(an-2.45))**6-.30*Math.max(0,Math.cos(an+.55))**10,q=Math.min(.965,big+(k%3===0?.12:k%3===1?-.02:.07)*r());inn.push([x*q+span(-.004,.004),y*q+span(-.004,.004)])}
    const v=(p,z,c)=>{P.push(p[0],p[1]+UP,sag(...p)+z);c.toArray(C,C.length)},quad=(A,B,D,E,z0,z1,c)=>{v(A,z0,c);v(B,z0,c);v(D,z1,c);v(D,z1,c);v(B,z0,c);v(E,z1,c)},TH=.0095
    for(let k=0;k<K;k++){const j=(k+1)%K;quad(out[k],out[j],inn[k],inn[j],0,0,face);quad(out[j],out[k],inn[j],inn[k],-TH,-TH,back);v(inn[k],0,rim);v(inn[j],0,rim);v(inn[k],-TH,rim);v(inn[k],-TH,rim);v(inn[j],0,rim);v(inn[j],-TH,rim)}
    put(mesh(P,null,C),new T.MeshPhysicalMaterial({vertexColors:true,roughness:.07,clearcoat:1,clearcoatRoughness:.04,side:T.DoubleSide,envMapIntensity:1.3}),'破掉的映像管')}
  // ---- behind it: the neck of the tube with its coil, a board, wires that came off
  {const g=[tone(new T.CylinderGeometry(.013,.013,.10,20).rotateX(PI/2).translate(0,.028,-.285),'#8fa39a'),tone(new T.TorusGeometry(.036,.013,12,30).translate(0,.028,-.225),'#7a3f1c'),tone(new T.TorusGeometry(.041,.005,8,30).translate(0,.028,-.238),'#c26c34'),tone(new T.TorusGeometry(.030,.006,8,30).translate(0,.028,-.206),'#d9d3c0'),tone(new T.BoxGeometry(.115,.095,.002).translate(.005,.03,-.322),'#2c5a35')];for(let i=0;i<9;i++)g.push(tone(new T.BoxGeometry(span(.006,.018),span(.006,.016),.012).translate(span(-.045,.05),span(-.005,.07),-.316),['#1c1b18','#a97b34','#3a5fa0','#7f8387'][i%4]))
    put(mergeGeometries(g),new T.MeshStandardMaterial({vertexColors:true,roughness:.5}),'映像管的頸')}
  // ---- earth
  const top=(x,z)=>-.072+.030*Math.cos(x*8)*Math.cos((z+.12)*8)+.012*Math.sin(x*41+z*17)+.008*Math.sin(z*57-x*23)-.030*Math.max(0,z*40)**2*.0
  {const n=44,m=40,P=[],I=[],C=[],c=new T.Color();for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const z=.014-j/m*.270,w=z>-.165?.386:.386-(-.165-z)*.85,x=(i/n-.5)*w;P.push(x,top(x,z)+(r()-.5)*.006,z);c.set(r()<.06?'#6e6353':r()<.4?'#2a1d12':'#3b2a1b');c.toArray(C,C.length)}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;I.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}put(mesh(P,I,C),new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}),'土')}
  scene.add(box);box.updateMatrixWorld(true);const w=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(box.matrixWorld)
  // ---- what grows: out through the front, and up through the lid
  {const rows=[[-.085,.004,-.10,.72,1.02],[.010,-.004,-.02,.95,1.18],[.090,.002,-.07,.78,1.05],[-.030,.012,-.07,.35,1.15],[.060,.012,-.13,.20,1.1],[-.10,-.010,-.02,1.05,.82],[-.03,.050,-.15,-.05,1.35],[.045,.045,-.17,.12,1.2],[-.075,.040,-.17,-.10,1.1]],m=new T.InstancedMesh(goods.geometry('violet'),goods.material('violet'),rows.length),o=new T.Object3D();o.rotation.order='XYZ';rows.forEach(([x,h,z,lean,s],i)=>{o.position.set(x,top(x,z)+h-.012,z);o.rotation.set(lean,i*2.3,0);o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.name='紫羅蘭';m.castShadow=m.receiveShadow=true;m.frustumCulled=false;box.add(m)}
  const roots=[[-.07,-.05,20,.085,.030],[.01,-.03,26,.085,.045],[.08,-.05,20,.085,.030],[-.02,-.145,30,.24,.022],[.03,-.135,18,.21,.018],[-.045,-.16,16,.21,.018]].map(([x,z,n,h,R])=>{const q=w(x,top(x,z)-.004,z);return [q.x,q.y,q.z,n,h,R]})
  // ---- leads. World places: from the back over the edge of the stool to the boards, and along them
  const g=[],lead=(pts,R,c,n=160)=>{const p=new T.CatmullRomCurve3(pts.map(q=>q.isVector3?q:new T.Vector3(...q)),false,'centripetal');g.push(tone(new T.TubeGeometry(p,n,R,8),c));return p},end=(p,build)=>{const q=p.getPoint(1),t=p.getTangent(1),yaw=Math.atan2(t.x,t.z);for(const [k,c] of build)g.push(tone(k.rotateY(yaw).translate(q.x,q.y,q.z),c))}
  const b1=w(-.06,-.10,-.348),b2=w(.05,-.09,-.348),f1=b1.clone().add(new T.Vector3(-.05,-.01,.06)),f2=b2.clone().add(new T.Vector3(-.04,.0,.07)),k1=.0046,k2=.0052
  end(lead([b1,f1,[-3.97,.20,-8.76],[-4.02,.03,-8.70],[-4.10,k1,-8.72],[-4.22,k1,-8.84],[-4.20,k1,-9.06],[-4.06,k1,-9.22],[-4.10,k1,-9.44],[-4.02,k1,-9.62],[-3.84,k1,-9.66],[-3.70,k1,-9.58],[-3.56,k1,-9.62]],k1,'#1d1c1a',220),[[block(.024,.017,.034,0,.004,0,.004).translate(0,0,0),'#1d1c1a'],[new T.BoxGeometry(.0062,.0014,.017).translate(-.0063,.004,.044),'#c8b27a'],[new T.BoxGeometry(.0062,.0014,.017).translate(.0063,.004,.044),'#c8b27a'],[new T.CylinderGeometry(.0062,.0048,.024,12).rotateX(PI/2).translate(0,.002,-.010),'#1d1c1a']])
  const vga=lead([b2,f2,[-3.80,.22,-8.70],[-3.78,.04,-8.63],[-3.86,k2,-8.56],[-4.04,k2,-8.52],[-4.30,k2,-8.62],[-4.42,k2,-8.86],[-4.36,k2,-9.12],[-4.24,k2+.009,-9.20],[-4.10,k2,-9.32],[-3.92,k2,-9.42],[-3.88,k2,-9.62],[-3.98,k2,-9.80],[-4.16,k2,-9.82]],k2,'#cfc6ae',240)
  end(vga,[[block(.039,.0150,.032,0,.005,.0,.004),'#c9c0a8'],[block(.0305,.0095,.0070,0,.005,.033,.003),'#b9bcbd'],[block(.0265,.0065,.0004,0,.005,.0405,.002),'#24407c'],...[-1,1].flatMap(s=>[[new T.CylinderGeometry(.0034,.0034,.030,10).rotateX(PI/2).translate(s*.0168,.005,.010),'#8a8472'],[new T.CylinderGeometry(.0013,.0013,.012,8).rotateX(PI/2).translate(s*.0168,.005,.040),'#b9bcbd']])])
  {const q=vga.getPoint(.90),t=vga.getTangent(.90);g.push(tone(new T.CylinderGeometry(.0092,.0092,.032,18).rotateX(PI/2).rotateY(Math.atan2(t.x,t.z)).translate(q.x,.0092,q.z),'#b8af97'))}
  // torn wires, out of the front and down
  const top7=AT[1]+.0012,edge=AT[2]-.25
  for(const [x,c,to] of [[-.118,'#a3281e',[[-3.60,.005,-9.44],[-3.50,.002,-9.55],[-3.58,.002,-9.70]]],[-.106,'#c79a22',[[-3.63,.005,-9.42],[-3.68,.002,-9.56],[-3.56,.002,-9.68]]],[-.094,'#2d6b3c',null],[.122,'#2b4d96',null]]){const s=w(x,-.045,-.04),e=w(x,-.066,.034),d=w(x,-.076,.060),h=w(x,-.12,.066),l=w(x*.92,0,.100),f=w(x*.8,0,to?.13:.135);l.y=f.y=top7
    const over=to?[[f.x,top7,Math.max(f.z,edge+.012)],[f.x+.006,top7-.001,edge-.003],[f.x+.010,top7-.030,edge-.010]]:[f,[f.x+(x<0?.05:-.05),top7,f.z+.012]];const p=lead([s,e,d,h,l,...over,...(to||[])],.0011,c,110),q=p.getPoint(1),t=p.getTangent(1);g.push(tone(new T.CylinderGeometry(.0006,.0006,.007,5).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),t)).translate(q.x+t.x*.003,q.y+t.y*.003,q.z+t.z*.003),'#c8743a'))}
  // the button that is missing
  g.push(tone(block(.018,.0095,.006,0,0,0,.002).rotateX(-PI/2).rotateY(.7).translate(-3.47,.001,-9.36),'#c9bd9f'))
  {const q=new T.Mesh(mergeGeometries(g),new T.MeshStandardMaterial({vertexColors:true,roughness:.48}));q.name='螢幕的電線';q.castShadow=q.receiveShadow=true;scene.add(q)}
  // ---- and the glass that fell out of it
  {const P=[],C=[],face=new T.Color('#454f4a'),rim=new T.Color('#b4d8ca');for(let i=0;i<34;i++){const on=i<8,q=on?w(span(-.17,.17),0,span(.075,.12)):new T.Vector3(-3.60+span(-.22,.20),0,-9.46+span(-.20,.18)),y=on?AT[1]+.0002:.0004,R=span(.006,i%6?.020:.044),n=3+(i%3),a0=r()*6.28,th=.0045,tl=span(-.10,.10),v=Array.from({length:n},(_,k)=>{const a=a0+k/n*6.28+span(-.4,.4),d=R*span(.55,1);return [q.x+d*Math.cos(a),q.z+d*Math.sin(a),d*Math.cos(a)*tl]});const p=(k,h,c)=>{P.push(v[k][0],y+Math.max(0,v[k][2]+R*Math.abs(tl))+h,v[k][1]);c.toArray(C,C.length)};if(on&&Math.max(Math.abs(q.x-AT[0])/.26,Math.abs(q.z-AT[2])/.25)>.92)continue
      for(let k=1;k<n-1;k++){p(0,th,face);p(k+1,th,face);p(k,th,face)}for(let k=0;k<n;k++){const j=(k+1)%n;p(k,0,rim);p(k,th,rim);p(j,0,rim);p(j,0,rim);p(k,th,rim);p(j,th,rim)}}
    const q=new T.Mesh(mesh(P,null,C),new T.MeshPhysicalMaterial({vertexColors:true,roughness:.06,clearcoat:1,side:T.DoubleSide}));q.name='映像管的碎片';q.castShadow=q.receiveShadow=true;scene.add(q)}
  return {roots}
}
