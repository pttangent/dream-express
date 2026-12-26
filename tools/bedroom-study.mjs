// Usage: URL=http://localhost:5177 node tools/bedroom-study.mjs [views.json]
// Each view is [filename, eye, target, optional vertical field of view].
// This tool only reads the running application; it never installs a test room.
import {chromium} from 'playwright'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',args:[process.platform==='darwin'?'--use-angle=metal':'--use-angle=d3d11','--ignore-gpu-blocklist']})
const w=Number(process.env.W||1280),h=Number(process.env.H||Math.round(w*9/16))
const mobile=process.env.MOBILE==='1',out=process.env.DIR||'.work/study'
const host=process.env.URL||'http://localhost:5177'
await mkdir(out,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
  page.on('console',m=>{if(m.text().includes('Rebake'))console.log(m.text());if(['error','warning'].includes(m.type())){console.log(m.text().slice(0,1100));errors.push(m.text())}})
  await page.goto(host+'/?study&room=5&capture'+(process.env.LIVE?'':'&time=4')+(process.env.FLAGS||''))
  await page.waitForSelector('body[data-drawn=true]',{timeout:45000,state:'attached'})
  const stats=await page.evaluate(async()=>{
    const scene=study.current.scene
    const getMap=t=>t?.image?.currentSrc?.split('/bedroom/').pop()||t?.image?.tagName||t?.name||'-'
    const items=[]
    const id=new Map()
    const rnd=n=>n==null?undefined:Math.round(n*1000)/1000
    const xyz=study.camera.position.clone()
    scene.updateMatrixWorld()
    scene.traverseVisible(node=>{
      if(!node.isMesh&&!node.isPoints&&!node.isLine)return
      const bounds={min:xyz.clone().setScalar(Infinity),max:xyz.clone().setScalar(-Infinity)}
      const a=node.geometry.attributes.position
      for(let j=0;j<a.count;j++){
        xyz.fromBufferAttribute(a,j).applyMatrix4(node.matrixWorld)
        bounds.min.min(xyz);bounds.max.max(xyz)
      }
      const path=[node.name||'('+node.type+')']
      for(let p=node.parent;p&&p!==scene;p=p.parent)if(p.name)path.unshift(p.name)
      for(const m of [node.material].flat()){
        if(!id.has(m))id.set(m,id.size+1)
        const record={
          item:path.join(' / '),slot:id.get(m),material:m.name||node.name.split(' ').at(-1)||m.type,
          type:m.type,base:m.color?.getHexString(),colors:!!m.vertexColors,
          map:getMap(m.map),normal:getMap(m.normalMap||m.userData.stock?.normal),roughMap:getMap(m.roughnessMap||m.userData.stock?.rough),ao:getMap(m.aoMap),
          rough:rnd(m.roughness),metal:rnd(m.metalness),coat:rnd(m.clearcoat),sheen:rnd(m.sheen),
          opacity:rnd(m.opacity),lightmap:m.userData.useAtlas||false,gi:!!m.userData.hasGI,near:m.userData.nearVisibility||'',
          min:bounds.min.toArray().map(rnd),max:bounds.max.toArray().map(rnd),
          tris:(node.geometry.index?.count||node.geometry.attributes.position.count)/3
        }
        items.push(record)
      }
    })
    return {items,distinct:id.size,visibility:scene.userData.visibility}
  })
  console.log('Meshes',stats.items.length,'materials',stats.distinct,stats.visibility)
  await writeFile(out+'/surfaces.json',JSON.stringify(stats,null,1))
  const fields=Object.keys(stats.items[0])
  await writeFile(out+'/surfaces.csv',[fields,...stats.items.map(o=>fields.map(k=>o[k]??''))].map(row=>row.map(c=>'"'+(''+c).replaceAll('"','""')+'"').join(',')).join('\n')+'\n')
  if(process.env.CHECK){
    const hits=await page.evaluate(async()=>{
      const {detect}=await import('/tools/bedroom-geometry.js')
      return detect(study.current.scene)
    })
    console.log('Triangle scan',hits.triangles,hits.checks,hits.results.length)
    await writeFile(out+'/crossings.json',JSON.stringify(hits,null,1))
    await writeFile(out+'/hits.txt',hits.results.map(o=>
      [Math.round(o.longest*1000),o.count,o.a,o.b,o.p.map(v=>v.toFixed(3)).join(' '),o.box.map(v=>v.toFixed(2)).join(' ')].join(' | ')).join('\n')+'\n')
  }
  if(process.argv[2]){
    const views=JSON.parse(await readFile(process.argv[2],'utf8'))
    for(const [name,eye,to,fov=52.8] of views){
      const result=await page.evaluate(async({eye,to,fov,frames})=>{
        const {player:cam,current:{p},renderer}=study
        p.eyeHeight=eye[1];cam.position.set(...eye);cam.lookAt(...to);cam.fov=fov;cam.updateProjectionMatrix()
        for(let i=0;i<frames;i++)await new Promise(requestAnimationFrame)
        const {render,memory}=renderer.info
        return [render.calls,render.triangles,memory.textures]
      },{eye,to,fov,frames:Number(process.env.FRAMES||26)})
      console.log(name,...result)
      await page.screenshot({path:out+'/'+name+'.png'})
    }
  }
  if(errors.length)process.exitCode=1
}finally{await browser.close()}
