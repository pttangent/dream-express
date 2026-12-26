import * as T from 'three'
import {random} from './plan.js'
import {turns} from './turns.js'

// What forty years do to a thing. Every material wears in its own way: aluminium clouds over and keeps
// its dirt in the corners, chrome is dulled by hands, oil paint chips down to the wood, paper goes yellow
// from the edge. All of it is worked out where it is seen, from one small block of noise, so that nothing
// has to be downloaded and nothing repeats from one object to the next.
//
//   wear(aged(new MeshStandardMaterial(...),'chrome',{much:1}))      aged() first, decorate() after it
//
// much: how far gone; seed: which piece of the noise; dust: what lies on top; own: the pattern goes where
// the object goes (for what swings); grime: where dirt collects, by name.

// r, g: clouds, coarse to fine. b: 0 on the borders of a net of cells. a: specks. One tile each way.
let block
export function field(){for(const g=kneading();!block;)g.next();return block}
// the same block a slice at a time, for whoever can wait
export async function fieldSlowly(){if(block)return;const g=kneading(),turn=turns();while(!block&&!g.next().done)await turn()}
function* kneading(){
  const N=48,n=N*N*N,out=new Uint8Array(n*4),rnd=random(1963),at=(x,y,z)=>((z%N)*N+(y%N))*N+(x%N)
  for(const c of [0,1]){
    const sum=new Float32Array(n);let lo=9,hi=-9
    for(const [L,amp] of [[3,.50],[6,.27],[12,.15],[24,.10]]){
      const g=Float32Array.from({length:L*L*L},rnd),axis=Array.from({length:N},(_,i)=>{const p=i/N*L,k=Math.floor(p),f=p-k;return [k,(k+1)%L,f*f*(3-2*f)]})
      let o=0;for(let z=0;z<N;z++){if(z%8===7)yield;const [z0,z1,w]=axis[z];for(let y=0;y<N;y++){const [y0,y1,v]=axis[y];for(let x=0;x<N;x++){const [x0,x1,u]=axis[x],m=(j,k)=>{const q=(k*L+j)*L;return g[q+x0]+(g[q+x1]-g[q+x0])*u},a=m(y0,z0),b=m(y0,z1);const p=a+(m(y1,z0)-a)*v;sum[o++]+=amp*(p+(b+(m(y1,z1)-b)*v-p)*w)}}}
    }
    for(const v of sum){if(v<lo)lo=v;if(v>hi)hi=v}
    for(let i=0;i<n;i++)out[4*i+c]=255*(sum[i]-lo)/(hi-lo)
  }
  const L=6,P=Array.from({length:L*L*L},()=>[rnd(),rnd(),rnd()]);let o=0
  for(let z=0;z<N;z++,yield)for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const p=[x/N*L,y/N*L,z/N*L],c=p.map(Math.floor);let a=9,b=9
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const q=P[(((c[2]+k+L)%L)*L+(c[1]+j+L)%L)*L+(c[0]+i+L)%L],d=(c[0]+i+q[0]-p[0])**2+(c[1]+j+q[1]-p[1])**2+(c[2]+k+q[2]-p[2])**2;if(d<a){b=a;a=d}else if(d<b)b=d}
    out[4*o+2]=255*Math.min(1,Math.sqrt(b)-Math.sqrt(a));out[4*o+3]=255*(rnd()+rnd())/2;o++
  }
  const t=new T.Data3DTexture(out,N,N,N);t.name='Weather';t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.unpackAlignment=1;t.userData.permanent=true;t.needsUpdate=true
  block??=t
}
const here=new T.Matrix4()
export const fieldUniforms=gi=>({uField:{value:field()},uCar:gi.uCar||{value:here}})
// uCar takes a place in the world into the first car: x from its middle, y up from its floor, z=0 the door one came in by
export const FIELD=`
uniform highp sampler3D uField;uniform mat4 uCar;
vec4 fld(vec3 p){return texture(uField,p);}
// a long thin scratch is where slow noise crosses its middle
float hair(vec3 p,float w){float n=fld(p).r-.5,f=max(w,fwidth(n)*.8);return (1.-smoothstep(0.,f,abs(n)))*min(1.,w/f);}
// what a buckle or a key leaves behind: straight, in a few directions, here and there. q is a place on the surface, in metres.
// The noise is read coarse, or its small waves would curl the lines up like worms.
float score(vec2 q,float turn,float w){
  float c=cos(turn),s=sin(turn);vec2 r=vec2(c*q.x+s*q.y,c*q.y-s*q.x);
  float n=textureLod(uField,vec3(r.x*.75,r.y*11.,turn),1.6).r-.5,f=max(w,fwidth(n)*.9),part=fld(vec3(r.x*2.3,r.y*3.1,turn+.4)).g;
  return (1.-smoothstep(0.,f,abs(n)))*min(1.,w/f)*smoothstep(.54,.66,part);
}
float scores(vec2 q,float w){return min(1.,score(q,.31,w)+score(q,1.17,w)+score(q,-.62,w)+.8*score(q*1.9+3.,2.05,w*1.4));}
vec3 dent(vec3 n,vec3 p,float h){vec3 a=dFdx(p),b=dFdy(p),u=cross(b,n),v=cross(n,a);float s=dot(a,u);return normalize(n-(u*dFdx(h)+v*dFdy(h))*sign(s)/max(1.e-10,abs(s)));}
vec2 flat2(vec3 p,vec3 n){vec3 a=abs(n);return a.y>max(a.z,a.x)?p.xz:(a.x>a.z?p.zy:p.xy);}
`
const HEAD=FIELD+`
uniform vec4 uAged;uniform vec4 uSheet;       // much, seed, dust, free; width, height, folds across, folds down
uniform int uKind,uGrime,uOwn;varying vec3 vOwn;
`
// inside each: wp where, wn normal, px metres to a pixel, bend how round it is there, a b c noise from coarse to fine,
// much, dust, free, grime; to be changed: col ro me h (height, in metres)
const KINDS={
  alu:`
    float rim=smoothstep(70.,320.,bend),pit=smoothstep(.60,.76,b.g)*smoothstep(.50,.74,c.r);
    col*=1.+.26*(a.r-.5)+.16*(b.r-.5)+.12*(c.a-.5);ro+=.20*(a.g-.5)+.26*(b.r-.5)+.10*(c.r-.5)-.08*rim;
    float line=scores(flat2(wp,wn),.010);
    col*=1.+.30*line*much;ro+=.16*line;col=mix(col,vec3(.24,.225,.19),.55*pit*much);me*=1.-.6*pit*much;ro+=.25*pit;h-=.00006*pit+.00003*line;
    grime+=.10*max(0.,wn.y)*b.r;`,
  chrome:`
    float touch=smoothstep(.40,.72,a.g*.45+b.r*.55),pit=smoothstep(.70,.80,b.g*.6+c.g*.25+a.r*.15);
    ro+=much*(.20*touch+.12*(c.r-.5)+.05);col*=.95-.10*touch;
    float line=hair(wp*vec3(23.,2.,23.),.02)*smoothstep(.4,.6,b.g);ro+=.10*line;
    col=mix(col,mix(vec3(.17,.08,.035),vec3(.10,.09,.075),c.r),pit*much*.85);me*=1.-pit*much*.8;ro+=.5*pit*much;h-=.00004*pit;`,
  rubber:`
    float bloom=clamp(.30+1.1*(a.r-.45)+.5*max(0.,wn.y),0.,1.),split=smoothstep(.13,.03,fld(wp*vec3(9.,13.,11.)).b)*smoothstep(.45,.62,a.g);
    col=mix(col,vec3(.105,.103,.096),bloom*.55*much);ro+=.16*bloom-.10*(b.r-.4);col*=1.-.55*split*near_;h-=.00035*split-.00008*c.r;`,
  // brushed on by hand, several times, over wood
  paint:`
    float rim=smoothstep(60.,260.,bend),wet=a.g*.42+b.r*.40+c.g*.18+.10*rim+.30*grime,chip=smoothstep(.655-.05*much,.675-.05*much,wet),lip=smoothstep(.62-.05*much,.655-.05*much,wet)-chip;
    vec3 grain=fld(wp*vec3(34.,3.4,34.)).rgb,cross_=fld(wp*vec3(3.4,36.,36.)).rgb;float brush=(wn.y*wn.y>.5?cross_.r:grain.r)-.5;
    float net=smoothstep(.10,.015,fld(wp*11.).b)*smoothstep(.40,.62,a.r);
    col*=mix(vec3(1.),vec3(.95,.87,.70),much*(.25+.6*a.r))*(1.+.10*brush+.14*(b.g-.5));col*=1.-.38*net*near_;
    vec3 wood=vec3(.155,.115,.080)*(.55+.9*grain.g);col=mix(col,col*.72+.05,lip*.5);col=mix(col,wood,chip);ro=mix(ro+.18*(b.r-.4)+.12*brush,.88,chip);
    h+=.00022*brush-.00055*chip-.00016*net;`,
  iron:`
    float rim=smoothstep(40.,240.,bend),eaten=smoothstep(.74-.28*much,.82-.24*much,a.r*.38+b.g*.34+c.r*.28+.06*rim+.18*grime);
    vec3 rust=mix(vec3(.150,.062,.027),vec3(.052,.029,.021),smoothstep(.25,.62,b.r*.45+c.g*.55));
    col*=1.+(.12+.28*much)*(b.r-.5);col=mix(col,rust,eaten);me*=1.-.92*eaten;ro=mix(ro+.16*(b.r-.5),.92,eaten);h+=.00030*(c.r-.5)*eaten+.00012*eaten;`,
  resin:`
    float rim=smoothstep(60.,260.,bend),line=scores(flat2(wp,wn),.011);
    col*=mix(vec3(1.),vec3(1.,.90,.70),much*(.22+.75*a.r));col*=1.+.10*(b.r-.5);col=mix(col,vec3(.12,.10,.075),clamp(much*line*.5*(b.g+.2),0.,1.));
    float speck=smoothstep(.72,.80,c.a)*smoothstep(.45,.6,b.r);col*=1.-.55*speck*near_;ro+=.20*(b.g-.4)+.15*line-.06*rim;h-=.00005*line;`,
  // imitation leather: a pressed grain, creased where it bends, and there it breaks
  skai:`
    float cell=fld(wp*126.).b,rim=smoothstep(30.,240.,bend),fold=1.-smoothstep(0.,.075,abs(fld(wp*vec3(9.,14.,9.)).r-.5)),mask=smoothstep(.40,.66,a.g+.12*rim),fine=1.-smoothstep(.0003,.0014,px);
    float gone=smoothstep(.66,.72,b.g*.55+c.r*.25+.20*fold*mask+.10*rim*much);
    col*=1.+.35*(a.r-.5)+.16*(b.r-.5)-.30*fold*mask-.22*(1.-smoothstep(0.,.35,cell))*fine;col=mix(col,vec3(.36,.31,.24)*(.7+.6*c.g),gone*much);
    ro+=.20*(b.g-.5)-.14*smoothstep(.45,.75,a.r);ro=mix(ro,.92,gone);h+=.00013*smoothstep(0.,.5,cell)*fine-.0006*fold*mask-.0003*gone;`,
  cloth:`
    vec2 q=flat2(wp,wn);
    #ifdef USE_MAP
      q=vMapUv*uSheet.xy;
    #endif
    float t=.00115,keep=1.-smoothstep(.22,.55,px/t);vec2 s=q/t*3.14159;float over=sin(s.x)*sin(s.y),slub=fld(vec3(q.x*150.,q.y*5.,.3)).r+fld(vec3(q.x*5.,q.y*150.,.7)).g-1.;
    col*=1.+.24*slub+.22*over*keep+.18*(a.r-.5)+.10*(c.a-.5);col*=mix(vec3(1.),vec3(.88,.78,.58),much*smoothstep(.52,.78,a.g)*.8);
    ro=max(ro,.86);h+=.00016*over*keep+.0011*(b.r-.5)+.0030*(a.r-.5)*free;`,
  // along the length of the thing itself
  wood:`
    float ring=fld(wp*vec3(47.,47.,4.1)).r,fibre=fld(wp*vec3(190.,190.,11.)).g;col*=.62+.62*ring+.24*(fibre-.5);ro+=.24*(ring-.5)+.08*(c.g-.5);h+=.00009*(fibre-.5)+.00005*ring;
    col=mix(col,col*vec3(.55,.45,.36),much*smoothstep(.55,.72,b.g));`,
  brass:`
    float dull=smoothstep(.34,.70,a.r*.45+b.r*.55);col=mix(col,vec3(.085,.055,.030),dull*.75*much);ro+=.34*dull+.10*(c.r-.5);me*=1.-.35*dull;h+=.00004*c.r;`,
  // opal glass: never quite even, with last year's dust on its shoulders
  milk:`
    float up=max(0.,wn.y),soot=up*(.35+.9*smoothstep(.3,.75,b.r))*much;col=mix(col,vec3(.22,.18,.13),soot*.55);ro+=.42*soot+.05*(b.g-.5);totalEmissiveRadiance*=(1.+.10*(a.r-.5)+.05*(b.g-.5))*(1.-.40*soot);
    float speck=smoothstep(.74,.80,c.a)*smoothstep(.5,.65,b.r);totalEmissiveRadiance*=1.-.22*speck;`,
  // ground glass; vRub.xy counts the panes
  frost:`
    vec2 cell=fract(vRub.xy),size=vRub.zw;vec2 e2=min(cell,1.-cell)*size;float e=min(e2.x,e2.y*1.25),low=cell.y*size.y,one=fract(sin(dot(floor(vRub.xy),vec2(12.99,78.23)))*43758.5);
    float dirt=smoothstep(.055,0.,e+.045*(b.r-.5))*.75+smoothstep(.12,0.,low+.10*(a.g-.4))*.55,run=smoothstep(.56,.70,fld(vec3(wp.x*7.+wp.z*7.,wp.y*.55,.2)).g)*smoothstep(0.,.2,1.-cell.y);
    float even=1.+.34*(a.r-.5)+.20*(b.g-.5)+.16*(one-.5)+.22*run*(.5-free)-.10*(c.r-.5);
    totalEmissiveRadiance*=even*mix(vec3(1.),vec3(.40,.34,.27),clamp(dirt,0.,1.)*much);col*=mix(1.,.45,clamp(dirt,0.,1.)*much);ro+=.25*dirt+.10*(c.g-.5);h+=.00030*(b.r-.5)+.00008*c.r;`,
  // fibreglass seats: polished by trousers, scored by whatever was in their pockets
  shell:`
    float up=smoothstep(.35,.9,wn.y),line=scores(flat2(wp,wn),.012)+.7*scores(flat2(wp,wn).yx*1.7+.6,.012);
    float worn=up*smoothstep(.36,.66,a.r*.5+b.g*.5),rim=smoothstep(60.,200.,bend);
    col=mix(col,col*1.32+.030,much*(.40*worn+.30*rim*c.r));col=mix(col,col*1.55+.05,much*clamp(line,0.,1.)*(.16+.36*up));
    ro+=.20*worn+.18*clamp(line,0.,1.)+.12*(b.r-.5);float speck=smoothstep(.73,.80,c.a)*smoothstep(.5,.7,b.g);col*=1.-.5*speck*near_;h-=.00005*line;`,
  // everything under a train is the colour of brake dust
  under:`
    float cake=clamp(.38+1.0*(a.r-.45)+.40*max(0.,wn.y)+.5*(b.g-.5),0.,1.);col=mix(col,vec3(.105,.076,.050)*(.75+.5*c.r),cake*much);ro=mix(ro,.95,cake);me*=1.-cake;
    float oil=smoothstep(.62,.74,fld(wp*vec3(2.6,.35,2.6)).g);col*=1.-.55*oil;ro-=.30*oil;h+=.0004*(c.r-.5);`,
  // bright where the wheels run, and nowhere else
  rail:`
    float top=smoothstep(.75,.97,wn.y)*smoothstep(.040,.026,abs(abs(dWorld.z+3.49)-.7535));col=mix(mix(vec3(.20,.082,.034),vec3(.085,.045,.028),b.r)*(.7+.6*c.g),col*1.9,top);me=mix(0.,.95,top);ro=mix(.93,.24+.14*b.r,top);h+=.0004*(c.r-.5)*(1.-top);`,
  // Letters rolled onto the side through a stencil, years ago
  stencil:`
    float gone=smoothstep(.56,.68,a.g*.30+b.r*.45+c.g*.25);diffuseColor.a*=1.-much*(.95*gone+.14*c.r);col*=mix(vec3(1.),vec3(.90,.83,.68),.6*a.r);ro+=.25;`,
  // A board, lettered with a brush, that hangs outside
  board:`
    vec2 q=vMapUv*uSheet.xy;float grain=fld(vec3(q.x*4.3,q.y*31.,.37)).r*.6+fld(vec3(q.x*11.,q.y*47.,.71)).g*.4,fine=fld(vec3(q.x*6.,q.y*120.,.11)).g,e=min(min(q.x,uSheet.x-q.x),min(q.y,uSheet.y-q.y));
    float wet=a.g*.25+b.r*.22+grain*.38+c.r*.15+.16*smoothstep(.035,0.,e),flake=smoothstep(.590,.612,wet),split=smoothstep(.045,.0,abs(grain-.5))*smoothstep(.45,.7,b.g);
    col*=mix(vec3(1.),vec3(.90,.80,.60),.30+.5*a.r)*(1.+.12*(fine-.5));
    for(int i=0;i<4;i++){vec2 n=vec2(i<2?.030:uSheet.x-.030,(i&1)==0?.035:uSheet.y-.035)-q;float run=smoothstep(.006+.02*b.r,0.,abs(n.x+.006*(b.g-.5)))*smoothstep(-.002,.004,n.y)*smoothstep(.10+.10*b.r,0.,n.y);col=mix(col,vec3(.21,.085,.030),run*.70);}
    float drip=smoothstep(.55,.72,fld(vec3(q.x*9.,q.y*.8,.6)).r)*smoothstep(uSheet.y*.2,uSheet.y,q.y);col*=1.-.26*drip;
    col*=1.-.55*split;col=mix(col,vec3(.150,.120,.095)*(.45+1.1*fine),flake);ro=mix(.62+.2*b.g,.9,flake);h+=-.0006*flake-.0007*split+.00035*(grain-.5)+.0002*(fine-.5);`,
  // Paper, pinned up and left. uSheet.zw: in how many it was folded before it was sold
  paper:`
    vec2 q=vMapUv*uSheet.xy,m=uSheet.xy,f=uSheet.zw;float sd=uAged.y;vec3 bare=vec3(.80,.735,.585);
    vec4 A=fld(vec3(q*2.3,sd)),B=fld(vec3(q*9.7,sd+.31)),C=fld(vec3(q*47.,sd+.62));float fibre=fld(vec3(q.x*90.,q.y*26.,sd)).r*.5+fld(vec3(q.x*22.,q.y*95.,sd+.2)).g*.5-.5;
    vec2 e2=min(q,m-q);float e=min(e2.x,e2.y),torn=.0007+.0022*B.r*B.r*much+.006*smoothstep(.70,.86,A.g+.25*B.g)*much;
    // a corner is missing
    vec2 k=vec2(q.x,m.y-q.y);float bite=free>.5?(k.x+k.y*.8)-.050-.030*(B.r-.5)-.010*(C.r-.5):1.;
    if(e<torn||bite<0.)discard;
    float core=max(smoothstep(torn+.0016+.002*C.r,torn,e)*.8,smoothstep(.007+.006*B.g,.0,bite));
    #ifdef DOUBLE_SIDED
      if(!gl_FrontFacing){col=bare*.92;}
    #endif
    // the sun has been at it, the red has gone first
    float grey=dot(col,vec3(.35,.5,.15));col=mix(col,mix(vec3(grey),bare*.75,.42),much*(.13+.24*A.r+.12*smoothstep(.0,1.,q.y/m.y)));
    // where it was folded the ink has come off, and the four parts never lie in one plane again
    float crease=0.,soil=0.;if(f.x>.5){vec2 u=vMapUv*f,d=abs(u-floor(u+.5))/f*m+1.e3*(step(floor(u+.5),vec2(.5))+step(f-.5,floor(u+.5)));vec2 r=abs(fract(u*.5)-.5)*2.;
      h+=.0052*(r.x*m.x/f.x+r.y*m.y/f.y)*much+.0008*(exp(-d.x/.0035)-exp(-d.y/.0035))*much;float x=min(d.x,d.y)+.0006*(C.r-.5);crease=smoothstep(.0016,.0002,x)*smoothstep(.30,.56,B.g*.6+C.g*.4);soil=smoothstep(.010,.0,x)*(.3+.6*B.r);}
    // creases nobody meant
    float kink=(1.-smoothstep(.0,.022,abs(fld(vec3(q*1.9,sd+.77)).r-.5)))*smoothstep(.52,.68,A.g);h+=.0010*kink*much;crease=max(crease,kink*.55*smoothstep(.45,.6,C.r));
    float rub=smoothstep(.60,.74,B.g*.42+A.r*.46+C.r*.12)*(.35+.65*C.g)*much;col=mix(col,bare,clamp(max(crease*much,core)+.42*rub,0.,1.));
    col*=mix(vec3(1.),vec3(.88,.74,.50),clamp(much*(.18+.45*A.g+.75*smoothstep(.055,.0,e+.03*(A.r-.5))),0.,1.));col*=1.-.20*soil*much;
    // water got in from above once, and dried from the edge
    vec2 w=vec2(m.x*(.18+.6*fract(sd*7.7)),m.y*1.02)-q;float ring=length(w*vec2(1.,.62))/(m.y*.27)+.42*(A.r-.5)+.10*(B.r-.5),tide=smoothstep(.10,.0,abs(ring-1.))*(ring<1.?.55:1.);
    col*=mix(vec3(1.),vec3(.70,.55,.34),clamp(much*dust*(.85*tide+.20*smoothstep(1.,.9,ring)),0.,1.));h+=.0016*smoothstep(1.1,.7,ring)*(A.g-.5)*dust;
    float fox=smoothstep(.66,.78,B.r*.45+A.b*.10+A.g*.33+C.g*.12);col=mix(col,vec3(.33,.19,.085),fox*.50*much);col*=1.+.10*fibre+.09*(C.a-.5)*near_;
    h+=.0034*(A.r-.5)*much+.00010*fibre+.0010*(B.r-.5)*much;ro=.80+.10*(B.g-.5)-.10*(1.-rub)*step(.1,abs(grey-.6))+.1*crease;me=0.;`,
  // Print behind a sheet of acrylic that has been wiped with everything
  plate:`
    vec2 q=vMapUv*uSheet.xy,m=uSheet.xy;float sd=uAged.y;vec2 e2=min(q,m-q);float e=min(e2.x,e2.y);vec4 A=fld(vec3(q*2.6,sd)),B=fld(vec3(q*11.,sd+.4));
    float wave=fld(vec3(q*vec2(3.4,1.6),sd+.2)).r-.5;col*=mix(vec3(1.),vec3(.95,.86,.66),much*(.34+.5*A.r+.6*smoothstep(.05,0.,e)));col*=1.+.16*wave;
    float line=hair(vec3(q*vec2(2.,8.),sd+.1),.012)+hair(vec3(q*vec2(7.,3.),sd+.5),.012)+.6*hair(vec3(q*vec2(19.,13.),sd),.02)*step(.52,A.g);float film=smoothstep(.35,.75,A.g)*.6+.4*B.r;
    float dirt=smoothstep(.012+.012*B.r,0.,e);col=mix(col,vec3(.17,.14,.095),dirt*.55*much);col+=vec3(.022,.023,.024)*(clamp(line,0.,1.)*1.3+film*.5)*much;ro=.13+.20*film*much+.25*clamp(line,0.,1.)+.4*dirt;h+=.00016*(A.r-.5)-.00003*line;`
}
// A program for the graphics card takes a third of a second to translate, so there is not one for every way of
// wearing: whatever is solid shares a single one, and a number says which part of it to use.
const SOLID=['alu','chrome','rubber','paint','iron','resin','skai','wood','brass','under','rail']
// Where dirt collects. car: along the foot of every window of the first car, where forty years of cloths have not
// reached, and just above its floor. sash: under the windows, outside. joint: where two lengths of stove pipe meet.
const GRIME={
  car:'float y=car.y,foot=smoothstep(.040,.004,y-.868)*step(.80,y)+.55*smoothstep(.020,.0,abs(y-1.295));grime+=foot*(.08+.50*smoothstep(.34,.80,b.r))+.85*smoothstep(.085,.0,y)*(.25+b.g);',
  sash:'grime+=.55*smoothstep(.034,.004,abs(dWorld.y-1.180))*(.3+1.1*b.r);',
  joint:'grime+=.5*smoothstep(.12,.0,abs(wp.y-1.44))*b.r;'
}
const choose=(name,l)=>l.map((q,i)=>`if(${name}==${i+1}){${q}}`).join('else ')
export function aged(m,kind,{much=1,seed=0,dust=.5,free=0,own=false,grime='',size=[1,1],folds=[0,0]}={}){
  if(!KINDS[kind])throw Error('Nothing wears like '+kind)
  if(grime&&!GRIME[grime])throw Error('No such dirt: '+grime)
  if(kind==='frost')(m.defines??={}).RUBBED=''
  const solid=SOLID.includes(kind)
  m.userData.patina={key:solid?'solid':kind,uniforms:{uAged:{value:new T.Vector4(much,seed,dust,free)},uSheet:{value:new T.Vector4(...size,...folds)},uKind:{value:SOLID.indexOf(kind)+1},uGrime:{value:Object.keys(GRIME).indexOf(grime)+1},uOwn:{value:own?1:0}},
    head:HEAD,
    body:`{
      vec3 wn=normalize(inverseTransformDirection(normal,viewMatrix)),wp=uOwn>0?vOwn:dWorld,car=(uCar*vec4(dWorld,1.)).xyz;
      float px=max(length(fwidth(dWorld)),1.e-6),bend=length(fwidth(wn))/px,near_=1.-smoothstep(.0008,.0050,px),much=uAged.x,dust=uAged.z,free=uAged.w,grime=0.,h=0.,ro=roughnessFactor,me=metalnessFactor;
      vec3 col=diffuseColor.rgb;vec4 a=fld(wp*1.63+uAged.y),b=fld(wp*7.1+uAged.y*1.7+a.gbr*.8),c=fld(wp*29.+uAged.y+b.gbr*1.6);
      ${solid?`${choose('uGrime',Object.values(GRIME))}
      ${choose('uKind',SOLID.map(k=>KINDS[k]))}`:KINDS[kind]}
      ${solid||kind==='shell'?`grime=clamp(grime,0.,1.);col=mix(col,vec3(.088,.064,.036),grime*.86);me*=1.-grime;ro=mix(ro,.90,grime);
      // what settles on whatever faces up
      float laid=smoothstep(.55,.95,wn.y)*dust*(.20+.95*smoothstep(.25,.75,b.r));col=mix(col,vec3(.185,.165,.135),clamp(laid,0.,.75));me*=1.-.8*laid;ro=mix(ro,.93,clamp(laid,0.,1.));`:''}
      diffuseColor.rgb=max(col,vec3(0.));roughnessFactor=clamp(ro,.06,.98);metalnessFactor=clamp(me,0.,1.);
      if(px<.02)normal=dent(normal,-vViewPosition,h*(1.-smoothstep(.004,.02,px)));
    }`}
  return m
}
