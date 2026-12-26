import * as T from 'three'
import {random} from './plan.js'

// A rattan armchair, made the way one is made: canes bent into a frame, the joints
// bound with peel, and then every strand of the back and the seat laid in by itself,
// over one stake and under the next. Nothing here is a pattern on a surface.
const V=(x,y,z)=>new T.Vector3(x,y,z),{sin,cos,PI,max,min,abs}=Math
const curve=p=>new T.CatmullRomCurve3(p.map(q=>V(...q)),false,'centripetal')
const mirrored=p=>[...p,...p.slice(0,-1).reverse().map(([x,y,z])=>[-x,y,z])]   // the last point is the middle

export function rattan(mobile){
  // Every strand up close; farther off the same strands, drawn with fewer corners.
  const chair=new T.LOD(),seat=weave(1,mobile?.7:1,chair,0);weave(5,.5,chair,mobile?2.6:4.2)
  chair.name='藤椅'
  return {mesh:chair,seat}
}
function weave(stride,round,chair,from){
  const rng=random(4127),pos=[],nor=[],col=[],cane=[],idx=[]
  const honey=new T.Color(0x7c5b40),dark=new T.Color(0x4c3526),pale=new T.Color(0xa58863)
  const tint=(k=1)=>{const r=rng(),c=honey.clone().lerp(r<.5?dark:pale,Math.pow(abs(r-.5)*2,2.2)*.75*k);return c}
  // One strand. at(i) gives the centre, face(i) the way its flat side looks, shade(i) how
  // deep it lies between the others.
  function strand(n,at,face,a,b,sides,{every=1,c=tint(),shade=()=>1,kind=0,taper=false}={}){
    const first=pos.length/3,seed=rng()*9,p=[],from=n
    if(every>1){const [A,F,S]=[at,face,shade],m=Math.ceil((n-1)/every),to=i=>min(from-1,i*every);n=m+1;at=i=>A(to(i));face=i=>F(to(i));shade=i=>S(to(i))}
    sides=max(3,Math.round(sides*round))
    for(let i=0;i<n;i++)p.push(at(i))
    const t=V(),f=V(),s=V(),v=V(),m=V();let run=0
    for(let i=0;i<n;i++){
      if(i)run+=p[i].distanceTo(p[i-1])
      t.subVectors(p[min(n-1,i+1)],p[max(0,i-1)]).normalize()
      f.copy(face(i));f.addScaledVector(t,-f.dot(t)).normalize();s.crossVectors(t,f)
      const q=shade(i),k=taper&&(i<1||i>n-2)?.35:1
      for(let j=0;j<sides;j++){
        const w=2*PI*j/sides,x=cos(w),y=sin(w)
        v.copy(p[i]).addScaledVector(s,x*a*k).addScaledVector(f,y*b*k)
        m.set(0,0,0).addScaledVector(s,x/a).addScaledVector(f,y/b).normalize()
        // the side turned away from the light sits in its neighbours' shade
        const d=q*(.62+.38*(y*.5+.5))
        pos.push(v.x,v.y,v.z);nor.push(m.x,m.y,m.z);col.push(c.r*d,c.g*d,c.b*d);cane.push(run,j/sides,kind,seed)
      }
    }
    for(let i=0;i<n-1;i++)for(let j=0;j<sides;j++){const A=first+i*sides+j,B=first+i*sides+(j+1)%sides;idx.push(A,A+sides,B+sides,A,B+sides,B)}
    for(const [i,o] of [[0,1],[n-1,0]])for(let j=1;j<sides-1;j++){const A=first+i*sides;o?idx.push(A,A+j,A+j+1):idx.push(A,A+j+1,A+j)}
  }
  const UP=V(0,1,0)
  function pole(points,r,n=56){
    const c=points.getPointAt?points:curve(points),f=c.computeFrenetFrames(n-1),k=rng()*6
    // a bent cane is never quite one thickness
    const p=c.getSpacedPoints(n-1)
    strand(n,i=>p[i],i=>f.normals[i],r*(1+.03*sin(k)),r,14,{kind:1,c:tint(.5)})
    return c
  }
  // Peel wound round a joint. Each turn is its own, and lies a little askew.
  function bind(c,from,to,r,{squash=1,face=null,wide=.0026}={}){
    const len=c.getLength()*abs(to-from),turns=Math.round(len/.0049),t=V(),u=V(),w=V(),o=V()
    for(let k=0;k<turns;k++){
      const q=from+(to-from)*(k+.5)/turns
      c.getPointAt(q,o);c.getTangentAt(q,t)
      const ref=face||(abs(t.y)>.8?V(0,0,1):UP);u.crossVectors(t,ref).normalize();w.crossVectors(u,t)
      const O=o.clone(),U=u.clone(),W=w.clone(),X=t.clone(),lean=(rng()-.5)*.0011,R=r*(1+.012*(rng()-.5)),N=stride>1?10:21
      const at=i=>{const a=2*PI*i/(N-1);return O.clone().addScaledVector(U,cos(a)*R).addScaledVector(W,sin(a)*R*squash).addScaledVector(X,(i/(N-1)-.5)*.0049+lean*sin(a))}
      strand(N,at,i=>{const a=2*PI*i/(N-1);return U.clone().multiplyScalar(cos(a)).addScaledVector(W,sin(a)/squash)},wide,.0010,6,{c:tint(.6).lerp(pale,.18)})
    }
  }

  // ---- the frame
  const JOINT=[.285,.622,.222]
  const rail=curve(mirrored([JOINT,[.304,.640,.145],[.309,.664,.04],[.296,.700,-.09],[.226,.752,-.232],[0,.786,-.318]]))
  // both ends stop short of the corner; the binding closes it
  pole(new T.CatmullRomCurve3(Array.from({length:60},(_,i)=>rail.getPointAt(.022+.956*i/59)),false,'centripetal'),.0168,110)
  const low=curve(mirrored([[.303,.652,.062],[.292,.592,.004],[.262,.535,-.085],[.212,.505,-.196],[0,.497,-.268]]))
  pole(low,.0125,90)
  const legs=[]
  for(const s of [1,-1]){
    const front=pole([[s*JOINT[0],JOINT[1]-.042,JOINT[2]+.001],[s*.281,.5,.226],[s*.272,.25,.232],[s*.268,0,.240]],.0172,40)
    const rear=pole([[s*.222,.522,-.176],[s*.219,.45,-.206],[s*.221,.36,-.220],[s*.229,.18,-.236],[s*.240,0,-.256]],.0166,44)
    legs.push([front,rear])
    // round the corner of the arm in one go
    const near=rail.getPointAt(s>0?.052:.948),turn=rail.getPointAt(s>0?.017:.983),drop=front.getPointAt(.035),knee=V(s*(JOINT[0]-.001),JOINT[1]-.020,JOINT[2]-.001)
    const elbow=new T.CatmullRomCurve3([drop,knee,turn,near],false,'centripetal')
    strand(18,i=>elbow.getPointAt(i/17),()=>V(s,0,0),.0184,.0184,12,{c:pale.clone().multiplyScalar(.62)});bind(elbow,0,1,.0190,{wide:.0036})
    bind(rear,.0,.10,.0192)
    bind(rail,s>0?.165:.795,s>0?.205:.835,.0205,{squash:1.12})
  }
  // seat rails, and the arches that carry them
  const S=.392,fx=.262,fz=.222,bx=.214,bz=-.214
  pole([[-fx,S,fz],[0,S-.004,fz+.006],[fx,S,fz]],.0125,30);pole([[-bx,S,bz],[bx,S,bz]],.0125,24)
  for(const s of [1,-1])pole([[s*fx,S,fz],[s*bx,S,bz]],.0125,24)
  const arch=(a,b,top,mid,r=.0118)=>pole([[...a],[a[0]+(mid[0]-a[0])*.33,a[1]+(top-a[1])*.62,a[2]+(mid[2]-a[2])*.33],[mid[0]+(a[0]-mid[0])*.34,top-.004,mid[2]+(a[2]-mid[2])*.34],[mid[0],top,mid[2]],[mid[0]+(b[0]-mid[0])*.34,top-.004,mid[2]+(b[2]-mid[2])*.34],[b[0]+(mid[0]-b[0])*.33,b[1]+(top-b[1])*.62,b[2]+(mid[2]-b[2])*.33],[...b]],r,54)
  arch([-.258,.165,.236],[.258,.165,.236],.366,[0,0,.232]);arch([-.222,.165,-.238],[.222,.165,-.238],.366,[0,0,-.222])
  for(const s of [1,-1])arch([s*.262,.165,.222],[s*.226,.165,-.224],.366,[s*.238,0,0])
  // crossed stretchers
  pole([[-.262,.158,.226],[0,.166,0],[.226,.158,-.226]],.0098,30);pole([[.262,.148,.226],[0,.146,0],[-.226,.148,-.226]],.0098,30)
  for(const [front,rear] of legs){bind(front,.70,.835,.0232,{squash:1.05});bind(rear,.62,.765,.0222,{squash:1.05});bind(front,.335,.40,.0205);bind(rear,.255,.325,.0202)}
  {const c=curve([[-.02,.156,.017],[.02,.156,-.017]]);bind(c,0,1,.0158,{squash:1.25})}

  // ---- the back
  const A0=.232,A1=1-A0,stakes=64,a=V(),b=V(),t=V(),down=V()
  const top=[],bottom=[],out=[],M=stakes*5
  for(let i=0;i<=M;i++){
    const u=i/M
    rail.getPointAt(A0+(A1-A0)*u,a);low.getPointAt(.018+.964*u,b);rail.getTangentAt(A0+(A1-A0)*u,t)
    down.subVectors(b,a);const f=V().crossVectors(t,down).normalize();if(f.dot(V(a.x,0,a.z+.12))<0)f.negate()
    top.push(a.clone());bottom.push(b.clone());out.push(f)
  }
  const deep=top.map((p,i)=>p.distanceTo(bottom[i]))
  const face=(i,d,lift)=>{ // a point of the back, d below the rail, lifted off the middle of the cloth
    const q=d/deep[i];return top[i].clone().lerp(bottom[i],q).addScaledVector(out[i],lift+.014*sin(PI*min(1,q))*min(1,deep[i]/.2))
  }
  const Rw=.0027,Rs=.0029,over=Rw*.62+Rs*.62
  for(let k=0;k<=stakes;k++){
    const i=k*5,n=max(4,Math.ceil(deep[i]/.022)),c=tint(.6)
    strand(n,j=>face(i,deep[i]*j/(n-1),0),()=>out[i],Rs,Rs,6,{c,shade:()=>.72})
  }
  const pitch=.00505,first=.026
  for(let r=0,d=first;d<.32;r++,d+=pitch*(.97+.06*rng())){
    // a row runs as far as there is back to fill, and is tucked in behind the frame
    let i0=-1,i1=-1;for(let i=0;i<=M;i++)if(deep[i]>d+.004){if(i0<0)i0=i;i1=i}
    if(i1-i0<8)continue
    const c=tint(),wob=rng()*9,n=i1-i0+1
    const w=i=>cos(PI*(i/5+r))
    strand(n,j=>{const i=i0+j;return face(i,d+.00055*sin(i*.09+wob),over*w(i))},j=>out[i0+j],Rw,Rw*.8,5,{every:stride,c,shade:j=>.70+.30*w(i0+j)})
  }
  // a three-strand plait hides where the stakes go over the rail
  for(const [edge,dir] of [[0,1],[1,-1]])for(let s=0;s<3;s++){
    const n=M*2+1,ph=s*2*PI/3
    strand(n,j=>{const i=min(M,j>>1),i2=min(M,(j+1)>>1),x=j/2*.62+ph,base=edge?max(.004,deep[i]-.0145):.0165
      const p=face(i,base+.0052*sin(x),.0042+.0024*sin(2*x)).add(face(i2,(edge?max(.004,deep[i2]-.0145):.0165)+.0052*sin(x),.0042+.0024*sin(2*x)));return p.multiplyScalar(.5)
    },j=>out[min(M,j>>1)],.0031,.0021,5,{every:stride>1?2:1,c:tint(.8).lerp(pale,.12),shade:j=>.84+.16*sin(2*(j/2*.62+ph))})
  }

  // ---- the seat: thick stakes from front to back, thin peel across them, packed tight
  const ribs=15,rs=.0052,rw=.0030,sag=(x,z)=>-.011*(1-(x/.25)**2)*(1-(z/.22)**2)
  const half=z=>{const q=(z-bz)/(fz-bz);return bx+(fx-bx)*q}
  const TOP=S+.0125+.004
  for(let k=0;k<ribs;k++){
    const q=(k+.5)/ribs*2-1
    for(const e of [-.0082,0,.0082]){
      const n=26
      strand(n,j=>{const z=bz-.006+(fz-bz+.012)*j/(n-1),x=q*half(z)+e;return V(x,TOP-.004+sag(x,z),z)},()=>UP,rs*.8,rs*.7,6,{c:tint(.5),shade:()=>.6})
    }
  }
  const step=.00475
  for(let r=0,z=bz-.012;z<fz+.013;r++,z+=step*(.97+.06*rng())){
    const h=half(z),N=ribs*6,edge=.0155,c=tint(),wob=rng()*9
    const total=N+1+12
    strand(total,j=>{
      if(j<6||j>total-7){ // round the side rail and out of sight below
        const s=j<6?-1:1,q=(j<6?5-j:j-(total-6))/5,an=PI*.5-q*PI*1.05
        return V(s*(h+edge*cos(an)*1.02),S+edge*sin(an)+(q<.01?.0008:0),z)
      }
      const i=j-6,u=i/N,x=(u*2-1)*h
      // over one rib, under the next
      const w=cos(PI*(u*ribs-.5+r)),rim=min(1,min(i,N-i)/3)
      return V(x,TOP+sag(x,z)+rim*(.0052*w-.0008)+.0004*sin(x*40+wob),z+.0005*sin(x*28+wob))
    },j=>{if(j<6||j>total-7){const s=j<6?-1:1,q=(j<6?5-j:j-(total-6))/5,an=PI*.5-q*PI*1.05;return V(s*cos(an),sin(an),0)}return UP},rw,rw*.62,5,
    {every:stride>1?3:1,c,shade:j=>{if(j<6||j>total-7)return .92;const u=(j-6)/N;return .72+.28*cos(PI*(u*ribs-.5+r))}})
  }
  // front and back edge: the last strands go down over the rail
  for(const [z0,s,h] of [[fz+.006,1,fx],[bz-.0005,-1,bx]])for(let k=0,x=-h+.004;x<h-.002;k++,x+=.0051){
    const n=9;strand(n,j=>{const an=PI*.62-PI*1.15*j/(n-1);return V(x+.0006*sin(k*2.3),S+.0150*sin(an)-(s>0?.003*(1-(x/h)**2):0),z0+s*.0150*cos(an))},j=>{const an=PI*.62-PI*1.15*j/(n-1);return V(0,sin(an),s*cos(an))},.0026,.0013,5,{c:tint(),shade:()=>.95})
  }
  for(const s of [1,-1]){ // seat corners, where everything meets
    const f=curve([[s*.2765,S+.034,.2285],[s*.2745,S-.030,.2305]]);bind(f,0,1,.0225)
    const g=curve([[s*.219,S+.030,-.2125],[s*.220,S-.030,-.220]]);bind(g,0,1,.0218)
  }
  // it has been sat in for a long time
  for(const [x,y,z,dx,dy,dz] of [[-.17,.413,.236,-.012,.020,.026],[.236,.62,-.155,.020,.018,-.006],[.09,.414,.238,.016,.013,.022]])
    strand(7,j=>{const q=j/6;return V(x+dx*q,y+dy*q*(1.4-q*.8),z+dz*q*q)},()=>UP,.0014,.0009,5,{c:pale.clone()})

  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(Int8Array.from(nor,x=>Math.round(x*127)),3,true))
  g.setAttribute('color',new T.BufferAttribute(Uint8Array.from(col,x=>Math.round(min(1,x)*255)),3,true));g.setAttribute('aCane',new T.Float32BufferAttribute(cane,4));g.setIndex(idx)
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.46,shadowSide:T.DoubleSide})
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute vec4 aCane;varying vec4 vCane;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCane=aCane;')
    s.fragmentShader=`varying vec4 vCane;
      float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+1.),f.x),f.y);}
      float cane;\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {
        float along=vCane.x,turn=abs(vCane.y*2.-1.),big=vCane.z;
        float fibre=rn(vec2(turn*(big>.5?34.:9.)+vCane.w*7.,along*(big>.5?9.:26.)+vCane.w));
        float stain=rn(vec2(along*(big>.5?5.:13.)+vCane.w*3.,vCane.w));
        diffuseColor.rgb*=.80+.26*fibre+.22*(stain-.35);
        cane=fibre;
        if(big>.5){
          // the joints of the cane: a dark line, a pale shoulder
          float q=fract(along/.235+vCane.w*.37)-.5,l=q*.235;
          float line=exp(-pow2(l/.0011)),scar=exp(-pow2((l-.004)/.0032));
          diffuseColor.rgb*=1.-.55*line;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.35,.19),.30*scar);
        }
      }`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.22*(cane-.5),.25,.8);')
  }
  m.customProgramCacheKey=()=>'rattan'
  const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true
  chair.addLevel(o,from)
  return TOP+.0048
}
