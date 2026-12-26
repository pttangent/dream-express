import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {random} from './plan.js'

// Two piles of clothes, folded by someone who took their time. One pile is thin
// things and one is warm things. The big ones are at the bottom.
const washed={
  cream:0xeee5d0,oat:0xd9c6a4,white:0xf1efe8,sky:0xa9c4dc,denim:0x5c7596,navy:0x3a4a6b,coral:0xe08a74,rose:0xdfaeb0,
  butter:0xeccf7c,mustard:0xcf9f3c,sage:0x9db79c,moss:0x68805f,lilac:0xb9aecb,plum:0x7d5a70,brick:0xb4614c,grey:0xaeb2b2,cocoa:0x86684f
}
// [colour, second colour, pattern, thickness in mm, inner layers]
// patterns: 0 plain, 1 stripes, 2 knit ribs, 3 checks
const thin=[
  ['denim','navy',0,31,3],['white','sky',1,20,2],['sage','moss',0,24,2],['cream','rose',0,21,2],['lilac','plum',0,20,2],['grey','white',0,25,3],
  ['coral','cream',0,19,2],['sky','white',3,22,2],['butter','cream',0,19,2],['navy','grey',1,20,2],['rose','cream',0,18,2],['oat','cream',0,19,2],
  ['sage','cream',3,19,2],['white','coral',1,18,2],['cream','oat',0,17,2],['denim','sky',0,17,2]
]
const warm=[
  ['cocoa','oat',2,46,2],['navy','grey',2,42,2],['brick','cream',2,41,2],['oat','cream',2,40,2],['moss','sage',3,30,3],
  ['plum','lilac',2,37,2],['cream','oat',2,37,2],['mustard','butter',2,34,2],['denim','sky',0,28,3],['rose','white',2,32,2]
]
// One folded thing: a soft cushion whose front edge is a fold and whose sides show how
// many times it was turned over. Washed often enough that nothing about it is square.
function garment(rng,w,d,h,layers,base,second,pattern,calm=1){
  const out=[],R=h/2,front=d/2-R,back=-d/2,Z=12
  for(let i=0;i<=Z;i++)out.push([back+.003+(front-back-.003)*i/Z,0])
  for(let i=1;i<12;i++){const a=-Math.PI/2+Math.PI*i/12;out.push([front+R*Math.cos(a),R+R*Math.sin(a)])}
  for(let i=Z;i>=0;i--)out.push([back+.003+(front-back-.003)*i/Z,h])
  for(let i=1;i<6;i++)out.push([back+.002*Math.cos(i/6*6.283),h*(1-i/6)])
  const m=out.length,re=Math.min(.011,h*.46),xs=[]
  for(let i=0;i<5;i++){const a=i/5*Math.PI/2;xs.push([-w/2+re-re*Math.cos(a),re*(1-Math.sin(a))])}
  for(let i=0;i<=16;i++)xs.push([-w/2+re+(w-2*re)*i/16,0])
  for(let i=4;i>=0;i--){const a=i/5*Math.PI/2;xs.push([w/2-re+re*Math.cos(a),re*(1-Math.sin(a))])}
  const n=xs.length*m,pos=[],local=[],weave=[],col=[],two=[],idx=[]
  const old=new T.Color(0xe9e1cf),A=new T.Color(washed[base]).lerp(old,.16),B=new T.Color(washed[second]).lerp(A,.34)
  const k=rng()*9,k2=rng()*9,period=.012+.016*rng()
  const point=(x,z,y)=>{
    const u=2*x/w,v=y/h,side=Math.abs(u)**5,q=2*z/d,corner=side*Math.abs(q)**3
    // fuller in the middle, giving way at the edges
    const puff=1-.13*side-.10*Math.max(0,-q)**4
    return [x*(1+.012*Math.sin(z*19+k))+.0016*Math.sin(z*34+k2)*calm,
      y*puff-(.0032*side+.0038*corner)*v*calm+v*calm*(.0022*Math.sin(x*21+k)*Math.sin(z*15+k2)+.0009*Math.sin(x*47+z*41+k)),
      z+(q>0?q:0)*(.0042*Math.sin(x*17+k)+.0016*Math.sin(x*43+k2))*calm]
  }
  const push=(x,z,y,vy)=>{pos.push(...point(x,z,y));local.push(x,vy,z);weave.push(pattern,layers+1,period,h);col.push(A.r,A.g,A.b);two.push(B.r,B.g,B.b)}
  for(const [x,inset] of xs)for(const [z,y] of out){
    const yy=R+(y-R)*(1-inset/R),zz=z*(1-inset/(d/2));push(x,zz,yy,yy/h)
  }
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;idx.push(a,b,b+m,a,b+m,a+m)}
  for(const [i,flip] of [[0,1],[xs.length-1,0]]){
    // the sides are closed along the middle, where the layers meet
    const c=pos.length/3,x=xs[i][0];for(let q=0;q<=Z;q++)push(x,(back+.006+(front-back)*q/Z)*.97,R,.5)
    const near=j=>Math.max(0,Math.min(Z,Math.round((out[j][0]-back)/(front-back)*Z)))
    for(let j=0;j<m;j++){const j2=(j+1)%m,a=i*m+j,b=i*m+j2,p=c+near(j),r=c+near(j2);flip?idx.push(a,p,b):idx.push(a,b,p);if(p!==r)flip?idx.push(b,p,r):idx.push(b,r,p)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('aLocal',new T.Float32BufferAttribute(local,3))
  g.setAttribute('aWeave',new T.Float32BufferAttribute(weave,4));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('aTwo',new T.Float32BufferAttribute(two,3))
  for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]]
  g.setIndex(idx);g.computeVertexNormals()
  return g
}
function cloth(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,shadowSide:T.DoubleSide})
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute vec3 aLocal,aTwo;attribute vec4 aWeave;varying vec3 vL,vTwo,vCN;varying vec4 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=aLocal;vTwo=aTwo;vW=aWeave;vCN=normal;')
    s.fragmentShader='varying vec3 vL,vTwo,vCN;varying vec4 vW;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {
        vec3 n=normalize(vCN);float top=smoothstep(.55,.85,n.y),kind=vW.x;
        // a folded thing is striped across its front and along its top alike
        float a=vL.x/vW.z,wa=max(.02,fwidth(a)),c=vL.z/vW.z,wc=max(.02,fwidth(c));
        float sa=smoothstep(.5-wa,.5+wa,abs(fract(a)-.5)*2.),sc=smoothstep(.5-wc,.5+wc,abs(fract(c)-.5)*2.);
        if(kind>.5&&kind<1.5)diffuseColor.rgb=mix(diffuseColor.rgb,vTwo,sa);
        if(kind>2.5&&kind<3.5)diffuseColor.rgb=mix(diffuseColor.rgb,vTwo,sa*.45+sc*.45*top);
        if(kind>1.5&&kind<2.5){
          float r=vL.x/.0052,fade=1.-smoothstep(.25,.8,fwidth(r));
          diffuseColor.rgb*=1.-.26*fade*(.5+.5*cos(6.2832*r));
          float cable=vL.z/.0045,f2=1.-smoothstep(.25,.8,fwidth(cable));
          diffuseColor.rgb*=1.-.10*f2*top*(.5+.5*cos(6.2832*cable));
        }
        if(kind>3.5){
          // the towel: loops, and its one yellow border
          float z=vL.z-.052,b=max(step(abs(z),.0085),max(step(abs(z-.0155),.0016),step(abs(z+.0155),.0016)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vTwo,b);
        }
        float fine=fract(sin(dot(floor(vL.xz*1400.)+floor(vL.y*40.),vec2(12.9898,78.233)))*43758.5453);
        diffuseColor.rgb*=1.-.07*fine*(1.-smoothstep(.2,.9,fwidth(vL.x*1400.)*.5));
        // where one piece rests on the next, light does not get in
        float tuck=pow(abs(vL.y*2.-1.),3.);
        diffuseColor.rgb*=mix(1.-.62*tuck,1.,top);
        diffuseColor.rgb*=mix(1.,.55,smoothstep(.2,-.6,n.y)*(1.-top));
        // from the side one can count how often it was turned over
        float flank=smoothstep(.55,.85,max(abs(n.x),-n.z)),leaf=abs(fract(vL.y*vW.y)-.5)*2.;
        diffuseColor.rgb*=1.-.5*flank*smoothstep(.72,1.,leaf)*(1.-smoothstep(.3,1.2,fwidth(vL.y*vW.y)));
      }`)
  }
  m.customProgramCacheKey=()=>'folded cloth'
  return m
}
// A shirt collar and its buttons, on the topmost shirt.
function collar(w){
  const parts=[],t=.0032
  const flat=(pts,y,c)=>{
    const s=new T.Shape(),N=pts.length,mix=(a,b,q)=>[a[0]+(b[0]-a[0])*q,-(a[1]+(b[1]-a[1])*q)]
    pts.forEach((q,i)=>{
      const a=mix(q,pts[(i+N-1)%N],.2),b=mix(q,pts[(i+1)%N],.2)
      i?s.lineTo(...a):s.moveTo(...a);s.quadraticCurveTo(q[0],-q[1],...b)
    });s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:true,bevelThickness:.0012,bevelSize:.0012,bevelSegments:2});g.rotateX(-Math.PI/2);g.translate(0,y,0);parts.push([g,c])
  }
  const k=w/.2
  for(const s of [-1,1])flat([[s*.004,.052],[s*.036,.078],[s*.062,.03],[s*.046,-.012],[s*.024,-.022],[s*.016,.012]].map(([x,z])=>[x*k,z*k]),.0036,0xdfe8ee)
  flat([[-.0095,.05],[.0095,.05],[.0095,.118],[-.0095,.118]].map(([x,z])=>[x*k,z*k]),.0006,0xdfe8ee)
  const ring=new T.TorusGeometry(.031*k,.0052,8,28,Math.PI);ring.rotateX(-Math.PI/2);ring.scale(1,.9,1);ring.translate(0,.0045,-.002);parts.push([ring,0xdfe8ee])
  for(const z of [.062,.086,.110]){const b=new T.CylinderGeometry(.0042,.0042,.0022,14);b.translate(0,.0055,z*k);parts.push([b,0xc9b48c])}
  return parts
}
// Everything in the chair's own space; the seat is at y=seat.
export function piles(seat){
  const rng=random(1931),root=new T.Group(),all=[];root.name='疊好的衣服'
  const tops=[]
  const stack=(list,cx,cz,lean)=>{
    let y=seat
    list.forEach(([a,b,pat,mm,layers],i)=>{
      const q=i/(list.length-1),h=mm*.00104,w=.238-.042*q+(rng()-.5)*.012,d=.312-.062*q+(rng()-.5)*.016
      const g=garment(rng,w,d,h,layers,a,b,pat)
      g.rotateZ((rng()-.5)*.016);g.rotateY((rng()-.5)*.075+lean*.3*q)
      g.translate(cx+lean*.05*q*q+(rng()-.5)*.007,y,cz+(.312-d)*.18+(rng()-.5)*.011)
      all.push(g);y+=h*.93
    })
    tops.push([cx+lean*.05,y,cz+.011])
  }
  stack(thin,-.119,.012,-.12)
  stack(warm,.119,.012,.16)
  // On the warm pile, first to hand: a towel.
  const [tx,ty,tz]=tops[1],towel=garment(rng,.205,.258,.037,2,'cream','mustard',4,.7)
  towel.rotateY(.03);towel.translate(tx,ty,tz);all.push(towel);tops[1][1]+=.035
  const m=new T.Mesh(mergeGeometries(all),cloth());m.castShadow=m.receiveShadow=true;m.name='衣服';root.add(m)
  const [sx,sy,sz]=tops[0],plain=new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),bits=[]
  // the shirt itself, then what makes it a shirt
  const shirt=garment(rng,.192,.246,.021,2,'sky','white',0,.25);shirt.translate(sx,sy,sz)
  const sm=new T.Mesh(shirt,m.material);sm.castShadow=sm.receiveShadow=true;root.add(sm)
  for(const [g0,c] of collar(.192)){
    const g=g0.index?g0.toNonIndexed():g0;g.deleteAttribute('uv');const col=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3)
    for(let i=0;i<n;i++)a.set([col.r,col.g,col.b],i*3)
    g.setAttribute('color',new T.BufferAttribute(a,3));g.computeVertexNormals();bits.push(g)
  }
  const cm=new T.Mesh(mergeGeometries(bits),plain);cm.position.set(sx,sy+.0202,sz-.016);cm.castShadow=cm.receiveShadow=true;root.add(cm)
  return {root,perch:tops[1],pieces:thin.length+warm.length+2}
}
