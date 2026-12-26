import * as T from 'three'
import {objects} from './objects.js'
import {scan} from './surface.js'

// The collector intentionally keeps the service layer to a few draw calls,
// but its stock materials are too uniform for a close, upward-looking camera.
// Add a restrained world-space scan to each batch before surface.decorate()
// supplies the GI transport.  Calling the previous callback is important:
// world.js decorates these same materials later and must still be able to add
// the baked light-field uniforms and irradiance code.
function finishBatch(mesh,kind,scanName,scale,variation,roughVariation,roughness,metalness){
  if(!mesh?.material?.isMeshStandardMaterial)return
  const material=mesh.material
  const previous=material.onBeforeCompile
  const previousKey=material.customProgramCacheKey()
  material.roughness=roughness
  material.metalness=metalness
  material.userData.ceilingFinish=kind
  material.onBeforeCompile=function(shader,renderer){
    previous?.call(this,shader,renderer)
    // Keep TextureLoader out of the construction path.  mesh-reference.mjs
    // builds this scene under Node, while the browser invokes this callback
    // only when the material is actually compiled.
    shader.uniforms.uCeilingFinishMap={value:scan(scanName)}
    shader.uniforms.uCeilingFinish={value:new T.Vector3(scale,variation,roughVariation)}
    shader.vertexShader='varying vec3 vCeilingFinishWorld;\n'+shader.vertexShader
      .replace('#include <project_vertex>',`\n        vec4 ceilingFinishPosition=vec4(transformed,1.);\n        vCeilingFinishWorld=(modelMatrix*ceilingFinishPosition).xyz;\n        #include <project_vertex>`)
    shader.fragmentShader=`uniform sampler2D uCeilingFinishMap;
uniform vec3 uCeilingFinish;
varying vec3 vCeilingFinishWorld;
`+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 ceilingFinishUvA=vCeilingFinishWorld.xz*uCeilingFinish.x;
        vec2 ceilingFinishUvB=vCeilingFinishWorld.xy*(uCeilingFinish.x*1.23)+vec2(.37,.19);
        vec3 ceilingFinishSample=mix(texture2D(uCeilingFinishMap,ceilingFinishUvA).rgb,
          texture2D(uCeilingFinishMap,ceilingFinishUvB).rgb,.28);
        diffuseColor.rgb*=1.+(ceilingFinishSample.r-.5)*uCeilingFinish.y;`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        vec2 ceilingRoughUv=vCeilingFinishWorld.zy*(uCeilingFinish.x*1.17)+vec2(.11,.43);
        float ceilingRoughVariation=texture2D(uCeilingFinishMap,ceilingRoughUv).g-.5;
        roughnessFactor=clamp(roughnessFactor+ceilingRoughVariation*uCeilingFinish.z,.075,.99);`)
  }
  material.customProgramCacheKey=()=>previousKey+'-mall-ceiling-'+kind
}

// The ceiling in the kidcore car is an open mall service void, not a second
// skybox.  These are deliberately small solids which sit between the existing
// structural grid and the luminous panels.  Keeping all of the finishes in one
// `objects()` collector is important here: this whole service layer is four
// meshes, even though it has a useful amount of camera-facing detail.
export function mallCeiling(scene,p){
  const b=objects(scene,'Mall ceiling'),{box,cyl,wire,solid,bulb}=b
  const W=p.width*.5, front=p.front, back=p.back
  const metal=0xb79f7d, cream=0xd7c09b, edge=0xe4d1aa, dark=0x55463a, copper=0xa87955

  // A TorusGeometry gives the big pipe actual slip-joint collars rather than
  // painted rings.  The default torus normal is +Z, hence the two useful
  // ninety degree rotations for the other axes.
  const ring=(colour,[x,y,z],major,tube,rot=[0,0,0],finish='polish')=>
    solid(new T.TorusGeometry(major,tube,6,16),colour,[x,y,z],rot,finish)

  const clamp=(x,y,z,w,d,rot=0)=>{
    // A pair of saddles and their short threaded studs make the support read
    // as hardware attached to the service grid, not as floating decoration.
    box(cream,x,y,z,w,.028,d,.006,'paint',[0,rot,0])
    box(cream,x,y-.058,z,.036,.118,.042,.006,'paint',[0,rot,0])
    box(cream,x,y-.058,z+(d*.29),.026,.108,.026,.004,'paint',[0,rot,0])
    box(cream,x,y-.058,z-(d*.29),.026,.108,.026,.004,'paint',[0,rot,0])
  }

  // Main return duct: a generous 180 mm round run on the right, with two
  // visible joined elbows.  Repeated points keep the bends tight enough to
  // read as commercial ductwork while retaining smooth tube normals.
  wire(metal,[[1.72,3.575,3.91],[1.72,3.575,.42],[1.72,3.575,.17],
    [1.66,3.575,-.08],[1.44,3.575,-.22],[1.32,3.575,-.22],
    [1.32,3.558,-4.46],[1.32,3.558,-4.69],[1.44,3.558,-4.91],
    [1.77,3.558,-5.07],[1.77,3.558,-14.72]],.092,'steel',58,10)
  for(const [x,y,z,rx] of [[1.72,3.575,.42,Math.PI/2],[1.32,3.575,-.22,0],[1.32,3.558,-4.69,0],[1.77,3.558,-5.07,0]]){
    bulb(edge,[x,y,z],[.105,.105,.105],'steel')
    ring(edge,[x,y,z],.101,.014,[rx,0,0],'polish')
  }
  // Broad collars are separated enough to be visible in the perspective,
  // while the far end still leaves the light boxes unobstructed.
  for(const z of [2.42,.94,-1.28,-3.47,-6.19,-8.76,-11.28,-13.73]){
    const x=z>0?1.72:z> -4.91?1.32:1.77
    ring(edge,[x,3.558,z],.102,.013,[0,0,0],'polish')
    box(cream,x,3.566,z,.24,.028,.17,.006,'paint')
  }

  // A second, smaller copper pipe travels on the left.  It changes lanes at
  // the cross rail and then drops a short branch to a square diffuser.
  wire(copper,[[-1.63,3.624,3.94],[-1.63,3.624,.92],[-1.63,3.624,.68],
    [-1.53,3.624,.45],[-1.24,3.624,.34],[-1.06,3.624,.34],
    [-1.06,3.60,-2.72],[-1.06,3.60,-2.96],[-.92,3.60,-3.12],
    [-.72,3.60,-3.12]],.044,'steel',51,9)
  for(const [x,y,z,ry] of [[-1.63,3.624,.92,0],[-1.06,3.624,.34,0],[-1.06,3.60,-2.96,Math.PI/2]]){
    ring(edge,[x,y,z],.052,.009,[0,ry,0],'polish')
    bulb(copper,[x,y,z],[.056,.056,.056],'steel')
  }
  // The small vertical branch ends in a real capped service box above the
  // left side of the corridor, away from every luminous panel.
  cyl(dark,-.72,3.498,-3.12,.056,.056,.14,'vinyl')
  ring(edge,[-.72,3.566,-3.12],.064,.01,[Math.PI/2,0,0],'polish')
  box(cream,-.72,3.428,-3.12,.20,.08,.20,.012,'paint')

  // Square supply duct at the upper-left: closed pieces and a mitred-looking
  // diagonal transition keep the volume believable from below.
  box(metal,-1.83,3.548,-9.82,.27,.17,8.72,.018,'steel')
  box(metal,-1.63,3.548,-5.43,.27,.17,.38,.018,'steel',[0,.18,0])
  box(metal,-1.36,3.548,-5.07,.27,.17,.43,.018,'steel',[0,.56,0])
  for(const z of [-8.42,-6.32,-4.18,-2.08,.06,2.16]){
    box(edge,-1.83,3.642,z,.34,.018,.034,.005,'paint')
    box(edge,-1.83,3.457,z,.34,.018,.034,.005,'paint')
    // Riveted seam plates keep the long rectangular run from reading as a
    // single unbroken extrusion when it catches the warm panel light.
    for(const x of [-1.955,-1.705])cyl(copper,x,3.665,z,.014,.014,.018,'polish',undefined,12)
  }
  // Longitudinal gauge bars on the duct create calibrated trims at this scale.
  for(const x of [-1.955,-1.705])box(cream,x,3.55,-9.82,.018,.203,8.78,.004,'polish')

  // Right-upper square return grille.  The centre remains a recessed dark
  // cavity; nested bars and slats show a true grille when the camera looks up.
  const vx=1.20,vy=3.594,vz=-1.46,sz=.72
  box(dark,vx,vy-.012,vz,.52,.025,.52,.008,'vinyl')
  for(const [x,y,z,w,h,d] of [
    [vx,vy,vz-sz/2,.76,.075,.075],[vx,vy,vz+sz/2,.76,.075,.075],
    [vx-sz/2,vy,vz,.075,.075,.76],[vx+sz/2,vy,vz,.075,.075,.76]
  ])box(edge,x,y,z,w,h,d,.011,'paint')
  for(let i=-2;i<=2;i++){
    const q=i*.091
    box(metal,vx+q,vy+.022,vz,.035,.026,.53,.006,'steel')
    box(metal,vx,vy+.026,vz+q,.53,.026,.035,.006,'steel')
  }
  ring(edge,[vx,vy+.038,vz],.205,.009,[Math.PI/2,0,0],'polish')
  // A second, proud frame and four washer-head screws make the grille read as
  // a recessed return-air cassette rather than a dark square painted on the
  // ceiling.  Everything here stays above the louvre face.
  for(const [x,z,w,d] of [
    [vx, vz-.39, .86, .028],[vx, vz+.39, .86, .028],
    [vx-.39, vz, .028, .86],[vx+.39, vz, .028, .86]
  ])box(cream,x,3.646,z,w,.026,d,.006,'paint')
  for(const x of [-1,1])for(const z of [-1,1]){
    cyl(copper,vx+x*.352,3.669,vz+z*.352,.016,.016,.022,'polish',undefined,12)
    ring(edge,[vx+x*.352,3.682,vz+z*.352],.019,.004,[0,0,0],'polish')
  }
  // Four little fasteners break up the perfect square and give the frame a
  // useful scale cue in the right-hand upper field of view.
  for(const x of [-1,1])for(const z of [-1,1])cyl(copper,vx+x*.292,vy+.043,vz+z*.292,.014,.014,.016,'polish',undefined,10)

  // A smaller round diffuser, two branch take-offs, and an asymmetric flange
  // make the ceiling feel like a mall service bay rather than a single prop.
  const dx=-.02,dy=3.59,dz=-7.07
  cyl(edge,dx,dy,dz,.25,.25,.045,'paint')
  cyl(dark,dx,dy+.026,dz,.19,.19,.018,'vinyl')
  for(let i=0;i<7;i++){
    const q=(i-3)*.046
    box(cream,dx+q,dy+.049,dz,.018,.019,.30,.003,'polish')
  }
  ring(edge,[dx,dy+.056,dz],.224,.011,[Math.PI/2,0,0],'polish')
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
    const x=dx+Math.cos(a)*.205,z=dz+Math.sin(a)*.205
    cyl(copper,x,dy+.075,z,.012,.012,.018,'polish',undefined,12)
  }
  for(const [x,z] of [[-.34,-7.07],[.31,-7.07]]){
    wire(copper,[[x,3.609,z],[x,3.67,z],[x,3.67,z-.62]],.018,'steel',16,7)
    ring(edge,[x,3.61,z],.028,.006,[Math.PI/2,0,0],'polish')
  }

  // Suspension rods and slotted brackets are sparse near the camera so they
  // contribute depth without hiding any of the existing light panels.
  for(const [x,z] of [[-2.02,1.55],[-1.48,-1.52],[1.98,-2.88],[1.98,-9.95],[-1.98,-12.54]]){
    cyl(edge,x,3.445,z,.012,.012,.42,'polish')
    cyl(cream,x,3.669,z,.035,.028,.022,'paint')
    cyl(cream,x,3.238,z,.029,.025,.018,'paint')
    box(cream,x,3.33,z,.16,.034,.05,.005,'paint')
  }

  // Thin electrical conduits (two diameters) follow the grid and turn into
  // the vents.  They are separate from the large tubes and use real bends.
  wire(dark,[[.62,3.685,3.92],[.62,3.685,1.32],[.53,3.685,1.05],
    [.37,3.685,.91],[.37,3.685,-1.10],[.46,3.67,-1.25],[.72,3.67,-1.25]],.017,'vinyl',49,7)
  wire(copper,[[.86,3.635,-3.36],[.86,3.635,-5.03],[.68,3.635,-5.23],
    [.68,3.635,-6.44],[.53,3.635,-6.59],[.53,3.635,-7.05]],.026,'steel',41,8)
  for(const [x,z] of [[.62,1.32],[.37,.91],[.37,-1.10],[.86,-5.03],[.68,-5.23],[.53,-6.59]]){
    bulb(edge,[x,3.685,z],[.027,.027,.027],'polish')
  }

  // The seven existing p.trim('lamp') faces are the emitters.  Their sheet
  // metal housings get a little real-world construction around the perimeter:
  // raised anodized rails, corner screws and a small driver box above each
  // housing.  None of this drops below the cream bezel, so it cannot shade or
  // cover the luminous face from the room.
  const commercialPanels=[[0,2.83],[-1.18,.22],[.4,-2.24],[-.26,-5.41],[.76,-8.49],[-.52,-11.41],[0,-14.24]]
  for(const [x,z] of commercialPanels){
    box(edge,x-.5,3.389,z,.026,.026,1.052,.004,'polish')
    box(edge,x+.5,3.389,z,.026,.026,1.052,.004,'polish')
    box(edge,x,3.389,z-.522,1.026,.026,.026,.004,'polish')
    box(edge,x,3.389,z+.522,1.026,.026,.026,.004,'polish')
    box(copper,x-.493,3.286,z,.009,.014,.86,.002,'polish')
    box(copper,x+.493,3.286,z,.009,.014,.86,.002,'polish')
    box(cream,x,3.426,z,.24,.044,.15,.006,'paint')
    for(const sx of [-1,1])for(const sz of [-1,1])
      cyl(copper,x+sx*.477,3.414,z+sz*.492,.012,.012,.018,'polish',undefined,12)
  }
  // One shared flex drops from the driver rail and terminates at a junction;
  // the asymmetry is intentional and helps the row feel installed rather
  // than procedurally stamped.
  for(const [x,z] of [[0,2.83],[.4,-2.24],[-.52,-11.41]]){
    wire(copper,[[x+.17,3.45,z+.49],[x+.17,3.57,z+.49],[x+.27,3.63,z+.39]],.012,'steel',10,6)
    cyl(copper,x+.27,3.642,z+.39,.022,.022,.026,'polish',undefined,12)
  }

  // Small saddle clamps against the lower grid at repeatable service points.
  for(const [x,z,d,rot] of [[1.72,1.92,.27,0],[1.72,-2.55,.27,0],[1.77,-8.19,.27,0],[-1.83,-7.31,.32,0],[-1.83,-11.58,.32,0]])
    clamp(x,3.704,z,.19,d,rot)

  b.finish()

  // Four batches keep the call count low while still distinguishing satin
  // galvanized ductwork, painted housings, anodized rails and dark vinyl
  // cavities.  The callback is deliberately installed before world.js calls
  // decorate(), so the scan and the baked GI shader compose in one program.
  finishBatch(scene.getObjectByName('Mall ceiling steel'),'satin-galvanized','steel',.56,.18,.12,.33,.73)
  finishBatch(scene.getObjectByName('Mall ceiling paint'),'painted-service-metal','paint',.62,.13,.10,.43,.08)
  finishBatch(scene.getObjectByName('Mall ceiling polish'),'anodized-edge','steel',.78,.11,.09,.24,.79)
  finishBatch(scene.getObjectByName('Mall ceiling vinyl'),'recessed-vinyl','paint',.58,.08,.07,.49,.025)
}

