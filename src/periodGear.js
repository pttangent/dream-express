import * as T from 'three'
import {canvasMap,objects} from './objects.js'
import {model,json} from './download.js'
import {local,tvUnit,tvPos,redPos,radioPos,pcPos,gamePos,pads,keysPos,speakerPos,cornerTV} from './bedroomPlan.js'
import {cables} from './bedroomCables.js'
import {setDisplay} from './afterSchool.js'

function stencil(key,art,aspect){
  const round=key==='speaker',width=round?512:key==='grille'?256:512
  return canvasMap(width,Math.min(1024,Math.max(72,Math.round(width/aspect))),(g,w,h)=>{
    function text(txt,color,sz,style='bold',x=.5,y=.5){
      g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
      g.font=style+' '+sz+'px monospace';g.fillText(txt,x*w,y*h,w*.94)
    }
    function circle(x,y,r,color){
      g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()
    }
    const bg=c=>{g.fillStyle=c;g.fillRect(0,0,w,h)}
    if(key==='grille'||round){
      if(round){
        g.beginPath();g.arc(w/2,h/2,w*.499,0,Math.PI*2);g.clip()
        const funnel=g.createRadialGradient(w/2,h/2,2,w/2,h/2,w/2)
        for(const [n,c] of [[0,'#3b302d'],[.25,'#201c18'],[.36,'#4d4339'],[.77,'#35302a'],[.81,'#211c18'],[.93,'#534942'],[1,'#39302b']])funnel.addColorStop(n,c)
        bg(funnel)
      }else bg('#b29c7d')
      const gap=round?6:10
      for(let j=1;j*gap<h;j++)for(let x=gap/2;x<w;x+=gap){
        const u=x+(j%2)*gap/2
        circle(u,j*gap+1,gap*.33,round?'#776452':'#e3c79d')
        circle(u,j*gap-1,gap*.34,round?'#1e1b19':'#4b392a')
      }
    }else if(key==='rating'){
      bg('#d4cdbb')
      g.strokeStyle='#27231f';g.lineWidth=3;g.strokeRect(6,6,w-12,h-12)
      g.fillStyle='#302a24';g.fillRect(11,11,w-22,43)
      text('MISTRAL    •    MODEL  27C-92','#f1e7d2',29,'bold',.5,.15)
      text('COLOR TELEVISION        AC 120 V   60 Hz    126 W','#282422',15,'bold',.5,.31)
      text('CAUTION     •    RISK OF ELECTRIC SHOCK     •    DO NOT OPEN','#26241b',13,'bold',.5,.424)
      text('Refer servicing to qualified service personnel.','#39352c',15,'normal',.5,.531)
      text('CHASSIS   C-3       /        MFD   SEP 1992','#302e27',16,'bold',.5,.656)
      for(let i=29;i<232;){const len=(i*29%11)%4+1;g.fillStyle='#2d2921';g.fillRect(i,h*.72,len,38);i+=len+1+(i%3)}
      text('NO. 20945835','#262119',23,'normal',.731,.819)
    }else if(key==='frequency'){
      bg('#2c302c')
      for(let i=1;i<82;i++){
        const x=Math.round(i*w/82)
        g.fillStyle='#e9d8b6';g.fillRect(x,5,1,i%5===0?16:10)
        g.fillRect(x,h-15,1,9)
      }
      text('FM  88   92   96   100   104   108 MHz','#eadabd',14,'bold',.5,.43)
      text('AM   530   700    900    1200   1600','#efa55e',11,'bold',.5,.68)
      g.fillStyle='#ce4a24';g.fillRect(w*.6,0,3,h)
    }else if(key==='cassette'){
      bg('#392e29');g.fillStyle='#c6a678';g.fillRect(10,18,w-20,h*.25)
      text('A     60   •   NORMAL','#443830',34,'bold',.5,.18)
      text('STEREO   /   HIGH FIDELITY','#c39d71',26,'bold',.5,.83)
    }else if(key==='flight'){
      const a=art.image
      g.drawImage(a,10,.539*a.height,.483*a.width,.389*a.height,0,0,w,h)
      g.fillStyle='#8f241b';g.fillRect(0,h*.751,w,h*.26)
      text('SKY  •  PATROL     16','#ffe292',36,'italic bold',.5,.886)
    }else if(key==='portablegame'){
      bg('#797e4a')
      for(let k=0;k<40;k++){
        g.fillStyle='#373b25';g.fillRect(k*w/40,h*.6*(.9+.1*Math.sin(k*.3))+.23*h,w/40+1,h)
      }
      text('0180    04','#303d1f',43,'bold',.55,.17)
      text('✈','#33391e',102,'bold',.412,.47)
    }else{
      const plates={
        loft:['W E S T W O O D','#2b1f16','#d6b688'],stereo:['M I S T R A L','#4e3a2b','#c1ad8a'],television:['SUPER  STEREO   //   27','#443830','#bcab94'],
        vhs:['VHS   •   HQ      4 HEAD   Hi-Fi','#292322','#c8ae86'],
        
        time:['▸ 0 0   4 2   1 8','#131a19','#6dcfb2'],turbo:['66','#2e2722','#a4bd62'],
        computer:['PIONEER 486','#654e3a','#e8d8ad'],disc:['COMPACT  DISC  4×','#d6c4a4','#524936'],
        boombox:['FULL AUTO STOP     ▫    FM   STEREO','#c1b096','#513c2a'],
        portable:['C O M E T','#403431','#bda489'],console:['J E T • 16','#d9cbb5','#6b3140'],
        pad:['SELECT    START','#dbccb5','#483443'],lcd:['Pocket   SKY','#e5d7bd','#533c72']
      }
      const [txt,b,c]=plates[key]??[key,'#ae9171','#382f24']
      bg(b);text(txt,c,Math.min(h*.68,w*1.56/txt.length),'bold')
    }
  })
}
// Keycap legends are indexed in the same order as the Blender model.
// A single indexed mesh preserves the ink even on the stepped rows.
function printKeys(root,caps){
  const vertices=[],uv=[],idx=[],columns=11,rows=Math.ceil(caps.length/columns)
  const texture=canvasMap(columns*112,rows*112,(g,w,h)=>{
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#373732'
    caps.forEach(([legend,x,y,z,width,depth],i)=>{
      if(!legend)return
      const nx=i%columns,ny=Math.floor(i/columns),a=nx*112+56,b=ny*112+56
      g.save();g.translate(a,b);g.scale(.017/width,.017/depth)
      g.font='bold '+(legend.length>1?28:39)+'px Arial'
      g.fillText(legend,0,0,83*width/.017);g.restore()
      const l=width*.42,d=depth*.414,k=vertices.length/3
      for(const [u,v] of [[-1,1],[1,1],[1,-1],[-1,-1]]){
        vertices.push(x+l*u,y,z+d*v)
        uv.push((a+54*u)/w,1-(b+54*v)/h)
      }
      idx.push(k,k+1,k+2,k,k+2,k+3)
    })
  })
  const geo=new T.BufferGeometry()
  geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
  const keys=new T.Mesh(geo,new T.MeshStandardMaterial({map:texture,roughness:.551,depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-.5}))
  keys.name='Double-shot legends · 101';keys.receiveShadow=true;root.add(keys)
}
export async function hardware(scene,art,controls=[]){
  const [{scene:master},spec]=await Promise.all([
    model('bedroom/hardware.glb'),
    json('bedroom/hardware.json')
  ])
  const resources=new Map(),targets=[],displays={},endpoints={}
  const getLabel=(key,w,h)=>{
    if(!resources.has(key)){
      const map=stencil(key,art,w/h)
      const m=new T.MeshStandardMaterial({map,roughness:key==='grille'?.49:.424,metalness:key==='grille'?.24:0,alphaTest:key==='speaker'?.3:0})
      if(key==='time'||key==='turbo'){m.emissiveMap=map;m.emissive.setScalar(.66)}
      resources.set(key,m)
    }
    return resources.get(key)
  }
  function add(key,pos,action,sc=1){
    const root=master.getObjectByName(key).clone(true)
    root.position.set(...pos.slice(0,3))
    root.rotation.set(pos[4]||0,pos[3],pos[5]||0,'YXZ')
    root.scale.setScalar(sc)
    root.traverse(o=>{
      if(!o.isMesh)return
      o.castShadow=o.receiveShadow=true
      o.material.side=T.FrontSide;o.material.shadowSide=T.DoubleSide
      if(o.material.name==='Aluminium')o.material.metalness=.582
    })
    for(const [label,x,y,z,w,h,axis] of spec[key].labels){
      const obj=new T.Mesh(new T.PlaneGeometry(w,h),getLabel(label,w,h))
      obj.name='Print · '+label
      obj.position.set(x,y,z)
      if(axis==='Y')obj.rotation.x=-Math.PI/2
      if(axis==='z')obj.rotation.y=Math.PI
      obj.receiveShadow=true;root.add(obj)
    }
    if(spec[key].glass)displays[key]=setDisplay(root,spec[key].glass,key)
    root.updateMatrixWorld(true);scene.add(root)
    if(spec[key].keycaps)printKeys(root,spec[key].keycaps)
    if(spec[key].ports){
      const ports={}
      for(const [id,[x,y,z]] of Object.entries(spec[key].ports)){
        ports[id]=root.localToWorld(new T.Vector3(x,y,z)).toArray()
      }
      if(key==='Speaker')(endpoints.Speaker??=[]).push(ports)
      else endpoints[key]=ports
    }
    if(action){
      root.userData.action=action
      const bounds=new T.Box3().setFromObject(root).expandByScalar(.012)
      targets.push({root,bounds})
    }
    return root
  }
  const deck=add('RecordDeck',[...local(tvUnit,-.253,.385,.132),tvUnit[3]],'VHS')
  add('Stereo',tvPos,'Stereo',1.149)
  add('Portable',redPos,'Portable')
  add('Loft',cornerTV,'Loft')
  add('Boombox',radioPos,'radio',1.116)
  add('Desktop',pcPos,'Desktop')
  add('Keyboard',keysPos,'Desktop')
  for(const pos of speakerPos)add('Speaker',pos)
  add('Console',gamePos,'Stereo')
  add('Cart',[...local(gamePos,0,.07,-.042),gamePos[3]],'Stereo')
  for(const p of pads)add('Controller',p,'Stereo')
  add('LCD',[.252,.023,1.612,-.714],'Stereo')
  add('Cart',[.528,.035,1.394,.312,-Math.PI*.5])
  add('Cart',[.681,.035,1.093,-.516,-Math.PI*.5])
  add('Cart',[.61,.055,1.117,-.19,-Math.PI*.5])
  cables(scene,endpoints)
  for(const control of controls){
    control.root.updateMatrixWorld(true)
    const bounds=new T.Box3().setFromObject(control.root).expandByScalar(control.sweep||.012)
    targets.push({root:control.root,bounds,control})
  }
  const extra=[]
  function hit(ray,test=false){
    const hits=[]
    for(const f of extra){const h=f(ray);if(h)hits.push(h)}
    for(const {root,bounds,control} of targets){
      if(!ray.ray.intersectsBox(bounds))continue
      const f=ray.intersectObject(root,true)[0]
      if(f&&f.distance<5.75)hits.push({action:control||root.userData.action,d:f.distance,index:f.object.userData.controlIndex})
    }
    if(!hits.length)return null
    const {action,d,index}=hits.sort((a,b)=>a.d-b.d)[0]
    if(ray.intersectObjects(scene.children.filter(o=>o.userData.barrier),false)[0]?.distance<d-.026)return null
    if(test)return true
    if(action?.press)return action.press(index)
    if(action==='VHS'&&gear.onDeck)return gear.onDeck()
    if(action==='Stereo'&&gear.onSet){const m=gear.onSet();if(m)return m}
    if(action==='Desktop'&&gear.onDesk)return gear.onDesk()
    if(action==='radio')return {tone:action,source:{x:radioPos[0],y:radioPos[1]+.12,z:radioPos[2]}}
    if(action==='VHS')return {tone:action,message:'錄影帶倒帶'}
    return displays[action].press()
  }
  const tick=t=>{for(const d of Object.values(displays))d.tick(t)}
  const part=key=>{const o=master.getObjectByName(key).clone(true);o.position.set(0,0,0);o.rotation.set(0,0,0);o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;m.material.side=T.FrontSide;m.material.shadowSide=T.DoubleSide}});return o}
  const gear={hit,tick,displays,part,spec,extra,targets,deck,label:getLabel}
  return gear
}
