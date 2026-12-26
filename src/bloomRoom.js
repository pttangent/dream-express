import * as T from 'three'
import {sprig} from './floraPlants.js'
import {household,steamOf,worn,lathe,tube,sheet,pages,book,glasses,bitten,crumbs,merged,rod,SPARED,STOOL,CHAIR,TABLE,SUPPORT} from './bloomThings.js'

// Where everything is put, from the first door to the last.
const {PI,sin,cos}=Math,SILL=.10,X=-3.345
export async function settle(scene,p,time){
  const H=await household(scene,p,time),{put,add,contact,root}=H,flowers=[],plane=(m,r)=>new T.Mesh(new T.CircleGeometry(r,40).rotateX(-PI/2),m)
  const POT=.205,soil=POT*.86
  // ---- by the door: three pots, a hand and a half apart, and each cut to the same height
  for(const z of [2.62,2.0,1.38]){put('pot',POT,[X,SILL,z],[0,z*2.1,0]);contact(X,SILL,z,.32,.32,.55);flowers.push(['trim',X,SILL+soil,z])}
  // the broom, the pan with what has just been pulled up, and the gloves
  const broom=put('broom',1.22,[2.985,.006,.86],[-.03,.35,-.150]),stood=contact(2.98,0,.86,.34,.22,.6)
  const pan=[2.50,.46],PY=-1.15;put('dustpan',.36,[pan[0],.001,pan[1]],[0,PY,0]);contact(pan[0],0,pan[1],.46,.46,.55)
  flowers.push(['pulled',pan[0],.022,pan[1]])
  const clod=crumbs(120,.030,911).scale(1,1,.8);add(clod,worn('soil',0x2b1c11,1,0,{pic:'cast',size:.05,tone:.9}),'soil').position.set(pan[0]+.004*sin(PY),.0165,pan[1]+.004*cos(PY))
  // (as it came the pair stood on its edge: this is the way it lies)
  const pair=put('gloves',.27,[2.64,.001,1.24]);pair.quaternion.setFromUnitVectors(new T.Vector3(0.1673,0.6233,0.7639).normalize(),new T.Vector3(0,1,0)).premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),2.2));pair.position.y-=0.0638*.27;contact(2.62,0,1.22,.36,.34,.55)
  // ---- farther on the pots are given up, one after the other
  put('pot',POT,[X,SILL,-1.42],[0,1,0]);contact(X,SILL,-1.42,.32,.32,.55);flowers.push(['over',X,SILL+soil,-1.42])
  put('pot',POT,[X,SILL,-2.55],[0,4,0]);contact(X,SILL,-2.55,.32,.32,.55)
  put('burst',.27,[X+.015,SILL,-5.62],[0,PI/2+.2,0]);contact(X,SILL,-5.62,.40,.40,.55);flowers.push(['wild',X-.01,SILL+soil*1.06,-5.64])
  put('pot',POT,[X+.02,SILL+.082,-6.55],[PI/2-.12,.9,0]);contact(X,SILL,-6.55,.36,.30,.55)
  // ---- by the second open window, the can
  const wood=(name,hex,o)=>worn(name,hex,.52,0,{pic:'wood',size:.55,tone:.85,gloss:.5,...o}),oak=wood('stool',0x8d6a45),brown=worn('table',0x5b3820,.40,0,{pic:'wood',size:.34,tone:1.25,gloss:.6}),[sx,sz]=STOOL
  const stool=[lathe([[0,.385],[.150,.385],[.158,.391],[.158,.405],[.150,.411],[0,.411]],44)];for(let i=0;i<3;i++){const a=i*2.094+.5;stool.push(rod(.0135,[sx+.085*cos(a),.39,sz+.085*sin(a)],[sx+.150*cos(a),0,sz+.150*sin(a)],10));const b=a+2.094;stool.push(rod(.0075,[sx+.128*cos(a),.15,sz+.128*sin(a)],[sx+.128*cos(b),.15,sz+.128*sin(b)],8))}
  stool[0].translate(sx,0,sz);add(merged(stool),oak,'stool');contact(sx,0,sz,.5,.5,.5)
  const can=put('can',.42,[sx,.411,sz],[0,PI+.35,0]);can.userData.excludeProbe=true
  const fill=new T.Mesh(new T.PlaneGeometry(.30,.30).rotateX(-PI/2),new T.MeshStandardMaterial({name:'fill',color:0x141d1c,roughness:.03,metalness:0})),into={value:new T.Matrix4()};fill.userData.excludeProbe=true;root.add(fill)
  // cut off where the tin is
  fill.material.onBeforeCompile=s=>{s.uniforms.uInto=into;s.vertexShader='uniform mat4 uInto;varying vec3 vIn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvIn=(uInto*modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader='varying vec3 vIn;\n'+s.fragmentShader.replace('#include <map_fragment>','if(length(vIn.xz-vec2(.105,0.))>.203||vIn.y>.50)discard;')}
  const level=()=>{can.updateMatrixWorld();into.value.copy(can.matrixWorld).invert();fill.position.set(.105,.29,0).applyMatrix4(can.matrixWorld)};level()
  // ---- and here she sits
  const [cx,cz]=CHAIR,[tx,tz]=TABLE,chair=put('chair',.92,[cx,0,cz],[0,-PI/2-.42,0]);contact(cx,0,cz,.62,.62,.6)
  const top=.700,foot=[];for(let i=0;i<3;i++){const a=i*2.094+.2;foot.push(tube([[tx+.018*cos(a),.21,tz+.018*sin(a)],[tx+.10*cos(a),.185,tz+.10*sin(a)],[tx+.17*cos(a),.075,tz+.17*sin(a)],[tx+.235*cos(a),.012,tz+.235*sin(a)]],.0135,20,8))}
  const post=lathe([[0,.16],[.026,.17],[.034,.20],[.030,.24],[.020,.27],[.024,.31],[.030,.36],[.021,.43],[.017,.55],[.024,.62],[.060,.665],[.075,.676],[0,.676]],28).translate(tx,0,tz),slab=lathe([[0,.676],[.285,.676],[.296,.681],[.300,.689],[.296,.697],[.287,.700],[0,.700]],64).translate(tx,0,tz)
  add(merged([...foot,post,slab]),brown,'table');contact(tx,0,tz,.62,.62,.5)
  const on=(o,x,z,y=top)=>{o.position.set(tx+x,y,tz+z);root.add(o);return o}
  put('teacup',.152,[tx+.155,top,tz-.125],[0,-.9,0]);contact(tx+.155,top,tz-.125,.19,.19,.5)
  const steam=steamOf(time,p.sun);steam.position.set(tx+.155,top+.058,tz-.125);scene.add(steam)
  const B=book(),leaf=worn('page',0xffffff,.82,0,{pic:'lime',size:.2,tone:.10,gloss:.1,map:(()=>{const t=pages();t.channel=1;return t})(),side:T.DoubleSide}),paper=worn('edges',0xd9cdaf,.9,0,{pic:'wood',size:.03,tone:.5}),cloth=worn('cover',0x4f6250,.8,0,{pic:'cast',size:.05,tone:.4}),open=new T.Group()
  B.leaves.setAttribute('uv',B.leaves.attributes.uv1.clone());add(B.leaves,leaf,'pages',open);add(B.block,paper,'edges',open);add(B.cover,cloth,'cover',open);on(open,-.012,.070,top+.0045);open.rotation.y=-.30;contact(tx-.012,top,tz+.070,.34,.26,.5)
  // the sheet lies on the left page, a corner of it over the edge; paper that has been folded once does not lie flat
  const slip=new T.PlaneGeometry(.098,.138,8,10).rotateX(-PI/2),q=slip.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i);q.setY(i,.0022+.0030*Math.abs(z/.069)**1.5+.0035*Math.max(0,-x/.049)**2)}slip.computeVertexNormals();slip.setAttribute('uv1',slip.attributes.uv.clone())
  const note=add(slip,worn('sheet',0xffffff,.88,0,{pic:'lime',size:.2,tone:.08,gloss:.1,map:(()=>{const t=sheet();t.channel=1;return t})(),side:T.DoubleSide}),'sheet');note.position.set(tx-.078,top+.0215,tz+.098);note.rotation.set(0,-.17,.035)
  const S=glasses(),frame=worn('frame',0x3a2413,.28,.1,{pic:'lime',size:.02,tone:.6}),lens=new T.MeshPhysicalMaterial({name:'lens',color:0xffffff,roughness:.03,metalness:0,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}),specs=new T.Group();add(S.frame,frame,'frame',specs);const l=add(S.lens,lens,'lens',specs);l.castShadow=false
  // folded open and left lying on the page, arms down
  specs.rotation.set(-PI/2+.10,0,0,'YXZ').y=-.62;specs.position.set(tx+.055,top+.0265,tz+.110);root.add(specs)
  const china=worn('plate',0xf0ebdd,.16,0,{tone:.10,gloss:.15}),plate=add(lathe([[0,.0035],[.036,.0035],[.040,.0045],[.062,.0125],[.0645,.0135],[.0635,.0115],[.042,.0015],[.030,.0002],[0,.0002]],56),china,'plate')
  on(plate,-.165,-.120);contact(tx-.165,top,tz-.120,.16,.16,.45)
  const biscuit=worn('biscuit',0xb98148,.86,0,{pic:'cast',size:.045,tone:1.1,code:'diffuseColor.rgb*=mix(1.,.62,smoothstep(.024,.032,length(vOwn.xz))*step(.0,1.));'}),bit=add(merged([bitten(),crumbs(26,.043,71).translate(.012,.0004,.014)]),biscuit,'biscuit');on(bit,-.165,-.120,top+.0040);bit.rotation.y=2.4
  add(crumbs(16,.06,37).translate(tx-.09,top,tz-.06),biscuit,'crumbs')
  // ---- at the last door the broom again, the other way up
  const [ux,uz]=SUPPORT,LEAN=.075,stick=put('broom',1.22,[ux,0,uz],[0,0,0]);stick.rotation.set(PI-.05,.8,LEAN,'YXZ');stick.position.set(ux+.0,1.12,uz)
  const support=[];for(const [phase,turns,h,up] of [[.3,4.6,1.16,1],[2.6,3.8,1.06,1],[4.4,3.0,.84,.9]]){const pts=[],N=Math.round(turns*9);for(let i=0;i<=N;i++){const t=i/N,y=h*t,a=phase+t*turns*2*PI,r=(y>.66?.030+.11*(y-.66)/.4:.024)+.012;const n=[cos(a),0,sin(a)];pts.push([ux+LEAN*0+n[0]*r,y,uz+n[2]*r,...n])}support.push({points:pts,normal:[0,0,1],density:1.25*up,spread:.045,strands:1,thick:.0042})}
  for(const [cx,cz,r] of [[...CHAIR,.20],[...TABLE,.12],[...STOOL,.16]])p.obstacles.push([cx-r,cz-r,cx+r,cz+r])
  return {level,note,broom,stood,can,chair,root,support,rose:{at:new T.Vector3(-.422,.653,-.004),u:new T.Vector3(.819,.574,0),v:new T.Vector3(0,0,1),w:new T.Vector3(-.574,.819,0),r:.075*.42},
    seat:{at:[cx-.06,1.13,cz+.03],to:[cx-3.4,.78,cz+3.4],up:[cx-.74,1.5,cz+.34]},
    flowers(S,place){
      const kind=(seed,stage,o)=>S.shape(sprig(seed,stage,o)),neat=[0,1,2].map(i=>kind(710+i,.5,{height:[.150,.155],lean:.12,dye:1})),gone=[0,1,2].map(i=>kind(720+i,[.5,.62,.4][i],{stems:3,height:[.20,.36],lean:.6,dye:1})),loose=[0,1,2].map(i=>kind(730+i,[.5,.62,.4][i],{stems:3,height:[.20,.36],lean:.6})),old=[.86,.55,.93].map((s,i)=>kind(750+i,s,{height:[.17,.22],lean:.5})),one=kind(771,.52,{height:[.150,.152],lean:.10})
      let s=313;const r=()=>(s=(s*16807)%2147483647)/2147483647
      const red=()=>{const k=.9+.2*r();return [1.0*k,(.075+.04*r())*k,(.09+.05*r())*k]}
      for(const [how,x,y,z] of flowers){
        if(how==='trim')for(let i=0;i<9;i++){const a=i?i*PI/4+.2:0,d=i?.052:0;place(neat[i%3],x+d*cos(a),y,z+d*sin(a),1,{turn:a*2.3,tip:[.05*(r()-.5),.05*(r()-.5)],paint:red()})}
        if(how==='over')for(let i=0;i<8;i++){const a=r()*6.3,d=.060*Math.sqrt(r());place(gone[i%3],x+d*cos(a),y,z+d*sin(a),.85+.35*r(),{turn:r()*6.3,tip:[.7*(r()-.5)+.02,-.20-.45*r()],paint:red()})}
        if(how==='wild')for(let i=0;i<9;i++){const a=r()*6.3,d=.062*Math.sqrt(r());place(loose[i%3],x+d*cos(a),y,z+d*sin(a),.85+.4*r(),{turn:r()*6.3,tip:[.7*(r()-.5)+.02,-.25-.45*r()]})}
        // lying on their sides, roots and all
        if(how==='pulled')for(let i=0;i<5;i++){const a=PY+(i-2)*.13+(r()-.5)*.2,q=(i-2)*.026,b=.004*i;place(old[i%3],x+q*cos(PY)+b*sin(PY),y+.004*(i%3),z-q*sin(PY)+b*cos(PY),.80+.16*r(),{turn:a,tip:[PI/2-.02,0]})}
      }
      place(one,SPARED[0],0,SPARED[1],1.05,{turn:.4})
    }}
}
