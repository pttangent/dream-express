import * as T from 'three'
import {ATLAS,HIGH,PAGES,HOLES} from './webcoreAtlas.js'
import {frame} from './webcorePage.js'
import {prepare} from './prepare.js'
import {breath} from './webcoreTurns.js'

// The posters move. What stands still on them (type, frames, title bars) is one drawn picture, over.webp;
// everything else is worked out here, by the same measures as tools/webcore/prints.js. A turning head is 32
// grey thumbnails (blender/webcore_turns.py): the dots stand where they stand and only grow and shrink
// while the head goes round behind them, so it stays sharp however close one comes.
// All pages live in one picture; only those somebody can see are drawn again, some fifteen times a second.
const LIB=`precision highp float;uniform float t,A,px,near;uniform sampler2D turns,over;uniform vec4 at,hole;varying vec2 q;
const vec3 INK=vec3(.008,.012,.051),DEEP=vec3(.024,.043,.227),ULT=vec3(.086,.133,1.),BLU=vec3(.184,.42,1.),ICE=vec3(.663,.847,1.),WHI=vec3(.933,.973,1.);
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
// one of 32 pictures of model s, u from the middle, 1 across; f turns
vec2 turned(float s,float f,vec2 u){vec2 w=u+.5;if(w.x<.01||w.y<.01||w.x>.99||w.y>.99)return vec2(0.);f=fract(f)*32.;float a=floor(f),b=mod(a+1.,32.);
  vec2 ca=vec2(mod(a,16.),s*2.+floor(a/16.)),cb=vec2(mod(b,16.),s*2.+floor(b/16.));vec2 x=textureLod(turns,(ca+w)/16.,0.).rg,y=textureLod(turns,(cb+w)/16.,0.).rg;return mix(x,y,f-a);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
// a printing screen: the middle of the dot this point belongs to, and how far off it is
vec2 screen(vec2 P,float c,float ang,out float d){mat2 r=rot(ang);vec2 g=P*r/c,m=floor(g)+.5;d=length(g-m)*c;return (r*m)*c;}
float spot(float d,float v,float c){float R=.70*c*sqrt(max(v,0.));return v<.004?0.:1.-ss(R-px,R+px,d);}
vec3 ink(float v){return mix(ULT,WHI,min(1.,v*v*.55+v*.50));}
void printed(inout vec3 col,float d,vec2 la,float c,float g,float least){if(la.y<.12)return;float v=max(pow(la.x,g),least)*min(1.,la.y*1.4);col=mix(col,ink(v),spot(d,v,c));}
vec3 back(vec2 P,vec3 deep,vec2 m){return mix(deep,INK,min(1.,length(P-vec2(m.x*A,m.y))/(length(vec2(A,1.))*.7)));}
float line(float x,float w){return 1.-ss(w*.5,w*.5+px*1.4,abs(x));}
// a floor of lines that runs towards the reader
void ground(inout vec3 col,vec2 P,float y0,float vx,vec3 c,float a,float v){float y=(P.y-y0)/(1.-y0);if(y<=.004)return;float z=1./y,x=(P.x-vx*A)*z/(A*.16);float wx=fwidth(x),wz=fwidth(z*2.4);float k=max((1.-ss(.02,.02+wx*1.3,abs(fract(x+.5)-.5)))*min(1.,.5/max(wx*3.,.001)),(1.-ss(.03,.03+wz*1.3,abs(fract(z*2.4+t*v)-.5)))*min(1.,.5/max(wz*3.,.001)));col=mix(col,c,k*a*ss(0.,.10,y));}
// a globe of wire, near side bright, far side showing through
void globe(inout vec3 col,vec2 P,vec2 m,float R,float n,float tilt,float turn,vec3 c,float w){vec2 u=(P-m)/R;float rr=dot(u,u);float ring=line((sqrt(rr)-1.)*R,w*1.2);if(rr<1.){float z=sqrt(1.-rr);for(int s=0;s<2;s++){vec3 v=vec3(u.x,-u.y,s==0?z:-z);v.yz=vec2(v.y*cos(tilt)+v.z*sin(tilt),v.z*cos(tilt)-v.y*sin(tilt));float la=asin(clamp(v.y,-1.,1.)),lo=atan(v.x,v.z)-turn;
    float dla=abs(fract(la/3.14159*n+.5*0.+.5)-.5)/n*3.14159,dlo=abs(fract(lo/3.14159*n+.5)-.5)/n*3.14159*cos(la),k=mix(1.,z,.75);float W=w/R*.5,p=px/R*1.3;float g=max(1.-ss(W,W+p,dla*k),1.-ss(W,W+p,dlo*mix(1.,max(z,.2),.6)));col=mix(col,c,g*(s==0?1.:.20));}}col=mix(col,c,ring);}
void star(inout vec3 col,vec2 P,vec2 m,float r,float ph){float k=.72+.28*sin(t*1.7+ph),s=sin(t*.5+ph)*.10;vec2 u=(P-m)*rot(s)/(r*k);u=abs(u);float d=pow(u.x,.55)+pow(u.y,.55);col=mix(col,WHI,1.-ss(1.-px/r*2.,1.+px/r*2.,d));col+=BLU*.7*k*exp(-dot(u,u)*3.2);}
float seg(vec2 p,vec2 a,vec2 b){vec2 e=b-a,w=p-a;return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.));}
// poured chrome, always pouring
float liquid(vec2 p,float T){p*=2.6;float a=vn(p+vec2(4.,9.)+T*.10)*2.6,b=vn(p+vec2(31.+a,2.-a)-T*.07);p+=vec2(a+b*1.6,b*1.9-a*.6);float n=vn(p*.8+T*.05);return pow(.5+.5*sin(n*17.+b*4.+T*.35),2.4)*.88+.12*pow(.5+.5*sin(n*41.),6.);}
float cdlight(vec2 u,float s){float a=atan(u.y,u.x)+s;return pow(.5+.5*sin(a*2.+.6),5.)*.9+pow(.5+.5*sin(a*2.+2.4),14.)*.6+.10;}
void disc(inout vec3 col,vec2 P,vec2 m,float R,float c,float s){float d;vec2 C=screen(P,c,.2,d),u=(C-m)/R;float r=length(u);if(r<1.&&r>.125){float v=cdlight(u,s);v*=ss(.004,.03,abs(r-.32))*ss(.0,.02,abs(r-.965));col=mix(col,ink(v),spot(d,pow(v,.75),c));}}
vec3 scopegrid(vec2 P,vec2 n){vec2 g=P/vec2(A,1.)*n,f=abs(fract(g+.5)-.5)*vec2(A,1.)/n;vec3 c=vec3(.008,.02,.12);c=mix(c,vec3(.08,.15,.56),max(line(f.x,.004),line(f.y,.004)));return mix(c,vec3(.165,.314,.91),max(line(P.x-A*.5,.006),line(P.y-.5,.006)));}
vec3 beam(vec3 c,float d,float w){return c+vec3(.25,.55,1.)*exp(-d*d/(w*w*18.))*.9+vec3(.85,.95,1.)*(1.-ss(w*.5,w*.5+px*1.5,d));}
`
// P: right and down, 1 is the height of the page. A: its width in that measure
const P={
hands:`vec3 c=back(P,vec3(.043,.086,.72),vec2(.5,.55));ground(c,P,.62,.5,BLU,.6,.35);globe(c,P,vec2(A*.5,.46),.33,11.,.35,t*.12,vec3(.184,.333,1.),.0024);
  float k=.5+.5*sin(t*.42),d;k=k*k*(3.-2.*k);vec2 go=vec2(.035*k-.012,.012*sin(t*.31));vec2 C=screen(P,.0135,.5,d);printed(c,d,turned(4.,t*.055,(C-vec2(A*.795,.50)+go)/.86),.0135,1.05,.10);C=screen(P,.0118,.2,d);vec2 u=(C-vec2(A*.205,.45)-go)/.86;printed(c,d,turned(5.,t*.055+.25,vec2(-u.x,u.y)),.0118,1.45,.10);
  star(c,P,vec2(A*.502,.43),.085+.055*k,0.);star(c,P,vec2(A*.575,.29),.035,2.);`,
violets:`vec3 c=back(P,vec3(.05,.094,.66),vec2(.5,.42));globe(c,P,vec2(A*.5,.40),.36,13.,.1,-t*.07,vec3(.122,.212,.85),.0018);float d;vec2 C=screen(P,.0125,.5,d);printed(c,d,turned(3.,t*.045,(C-vec2(A*.5,.43))/.78),.0125,.95,.12);
  {float s=A*.112,x=(P.x-A*.05)/(s+A*.0195),i=floor(x);vec2 o=vec2(A*.05+i*(s+A*.0195),.835);if(i>=0.&&i<7.&&P.x-o.x<s&&P.y>o.y&&P.y<o.y+s){c=vec3(.02,.04,.25);float n=mod(i+floor(t*.5),7.),cc=.0185-n*.0022;C=screen(P-o,cc,0.,d);printed(c,d,turned(3.,t*.045+i/7.,(C-vec2(s*.5,s*.62))/(s*1.9)),cc,.9,.10);}}`,
stream:`vec3 c=back(P,vec3(.04,.08,.82),vec2(.5,.3));{float r=.0265,y=P.y+t*.045,j=floor(y/r),i=floor((A-P.x-.03)/.0145),n=3.+floor(h1(vec2(j,1.))*9.),o=mod(j,5.)*1.6;if(i>=o&&i<o+n&&i>=0.&&P.x>.02){vec2 f=vec2(1.-fract((A-P.x-.03)/.0145),fract(y/r)),g=floor(f*vec2(6.,8.));float on=step(.45,h1(g+vec2(i,j)*7.3+floor(t*2.+h1(vec2(i,j))*9.)*3.1*step(.8,h1(vec2(j,i)))))*step(g.x,4.)*step(1.,g.y)*step(g.y,6.),k=max(0.,1.-abs(P.y-.32)*1.6);c=mix(c,mix(vec3(.10,.17,.88),WHI,k*k),on);}}
  float d;vec2 C=screen(P,.0098,.5,d);printed(c,d,turned(0.,.25-t*.05,(C-vec2(A*.52,.66))/.56),.0098,1.25,.07);`,
mm:`vec3 c=back(P,vec3(.078,.125,.86),vec2(.62,.45));ground(c,P,.60,.62,vec3(.227,.424,1.),.85,.6);globe(c,P,vec2(A*.24,.29),.20,10.,.35,t*.35,ICE,.0030);float d;vec2 C=screen(P,.0112,.3,d);printed(c,d,turned(1.,t*.07,(C-vec2(A*.26,.66))/.44),.0112,1.05,.08);C=screen(P,.0125,.5,d);printed(c,d,turned(0.,t*.06+.06,(C-vec2(A*.68,.45))/.90),.0125,1.30,.08);
  star(c,P,vec2(A*.44,.15),.075,0.);star(c,P,vec2(A*.90,.62),.05,2.1);star(c,P,vec2(A*.09,.50),.032,4.);`,
player:`vec3 c=vec3(0.);if(P.y<.70){float d;vec2 C=screen(P,.0135,.5,d);float v=liquid(C,t);c=mix(INK,ink(v),spot(d,pow(v,.9),.0135));}
  else{c=vec3(.039,.063,.282);float y=P.y-.745,i=floor((P.x/A-.03)/.0147);if(i>=0.&&i<64.){float f=fract((P.x/A-.03)/.0147),v=pow(abs(sin(i*.37+t*2.1)*cos(i*.13+1.-t*1.3)),.8)*(.65+.35*sin(t*3.7+i));if(f<.68&&y<.07&&y>.07*(1.-v)-.004)c=mix(ULT,ICE,v);}
    float b=.10,x0=A*.03+b*6.1,L=A*.94-b*6.1,yy=.865,u=(P.x-x0)/L,run=fract(t/46.);if(P.y>yy+b*.32&&P.y<yy+b*.48&&u>0.&&u<run)c=ICE;if(P.y>yy+b*.1&&P.y<yy+b*.7&&abs(P.x-x0-L*run)<b*.1)c=WHI;}`,
discs:`vec3 c=back(P,vec3(.063,.094,.66),vec2(.5));disc(c,P,vec2(A*.44,.45),.40,.0118,t*.35);float d;vec2 C=screen(P,.0118,.7,d);printed(c,d,turned(2.,t*.10,(C-vec2(A*.74,.70))/.46),.0118,1.,.08);globe(c,P,vec2(A*.84,.19),.10,8.,.35,t*.5,ICE,.0024);star(c,P,vec2(A*.17,.16),.06,1.);star(c,P,vec2(A*.60,.33),.04,3.);`,
// somebody still turns the two knobs. From afar the mouth hangs; from near it does not
scope:`vec3 c=scopegrid(P,vec2(10.,8.));vec2 m=vec2(A*.5,.5),u=P-m;u.x+=.006*sin(u.y*30.+t*3.);float D=9.,R=abs(length(u/vec2(.33*A,.33))-1.)*.33*mix(1.,A,.4);float blink=step(.965,fract(t*.23))*.9;D=min(D,R);for(float s=-1.;s<2.;s+=2.){vec2 e=u-vec2(s*.115*A,-.08);D=min(D,abs(length(e/vec2(.030*A,.055*(1.-blink)+.004))-1.)*.04);}
  float bend=mix(-1.,.75,near);vec2 w=u-vec2(0.,.19);float x=clamp(w.x,-.13*A,.13*A);D=min(D,length(w-vec2(x,bend*.075*(1.-pow(x/(.13*A),2.)*2.)*1.-bend*.02)));
  float go=fract(atan(u.y,u.x)/6.2832-t*.8);c=beam(c,D,.011*(.55+.75*pow(go,3.)));`,
worlds:`vec3 c=back(P,vec3(.05,.094,.78),vec2(.5,.55));ground(c,P,.74,.5,BLU,.75,.5);globe(c,P,vec2(A*.5,.44),.34,14.,.45,t*.16,vec3(.5,.72,1.),.0030);globe(c,P,vec2(A*.80,.20),.11,9.,.3,-t*.3,ICE,.0022);globe(c,P,vec2(A*.17,.24),.065,7.,.3,t*.45,ICE,.0020);
  for(float i=0.;i<3.;i++){vec2 u=(P-vec2(A*.5,.44))*rot(-.5+i*.5);float e=abs(length(u/vec2(.43,.10))-1.)*.10;c=mix(c,mix(ULT,ICE,.4+i*.2),line(e,.004)*.9);float a=t*(.5+i*.13)+i*2.;star(c,P,vec2(A*.5,.44)+rot(-.5+i*.5)*vec2(.43*cos(a),.10*sin(a)),.034,i);}`,
// the light looks for somebody
acts:`float s=A*.5+A*.15*sin(t*.33)+A*.06*sin(t*.71),d;vec2 C=screen(P,.0118,.5,d);float v=0.,x=C.x/A+.012*sin(C.y*5.+t*.4);if(C.y<.80){for(float i=0.;i<6.;i++)v+=(.3+.7*h1(vec2(i,4.)))*sin(x*(2.+15.*h1(vec2(i,9.)))*6.28+h1(vec2(i,2.))*7.+.4*sin(C.y*3.+i)+.25*sin(t*.5+i));v=.5+.5*v/3.9;v=pow(max(0.,v),2.6)*1.6*(1.-.35*C.y)*exp(-pow(length((C-vec2(s,.55))/vec2(.62,.75)),2.)*1.7);}
  vec3 c=mix(INK,ink(v),spot(d,pow(v,.9),.0118));float w=mix(A*.03,A*.32,P.y/.86);if(P.y<.86)c+=vec3(.42,.66,1.)*.30*(1.-ss(w*.75,w,abs(P.x-mix(A*.5,s,P.y/.86))))*(1.-P.y*.6);
  {float r=length((C-vec2(s,.86))/vec2(A*.36,.065));v=1.-ss(.72,1.,r);c=mix(c,ink(v),spot(d,v,.0118));}`,
'c-violet':`vec3 c=back(P,vec3(.078,.125,.82),vec2(.5));float d;vec2 C=screen(P,.014,.5,d);printed(c,d,turned(3.,t*.05,(C-vec2(A*.5,.72))/1.5),.014,.95,.12);`,
'c-eyes':`vec3 c=back(P,vec3(.05,.094,.72),vec2(.5));float d,go=fract(t*.17);vec2 C=screen(P,.013,.5,d);float o=abs(P.y-go)<.04?.05*sin(t*40.):0.;printed(c,d,turned(0.,.02+.045*sin(t*.4),(C-vec2(A*.5+o,.78))/2.1),.013,.85,.12);c+=ICE*.7*exp(-pow((P.y-go)/.012,2.));c*=1.-.7*step(.93,fract(P.y*6.));`,
'c-hand':`vec3 c=scopegrid(P,vec2(14.,8.));float d;vec2 C=screen(P,.013,.2,d),u=(C-vec2(A*.52,.52)-vec2(.05*sin(t*.7),.03*sin(t*1.1)))/1.2;printed(c,d,turned(5.,t*.09,vec2(-u.x,u.y)),.013,.9,.16);`,
'c-disc':`vec3 c=back(P,vec3(.05,.094,.72),vec2(.5));disc(c,P,vec2(A*.5,.98),.86,.013,t*.9);`,
'c-wave':`vec3 c=scopegrid(P,vec2(10.,8.));float D=9.;for(float i=-3.;i<=3.;i++){float x=P.x/A+i*.0022,u=fract(x*.5+t*.09)*2.,k=u<.5?.35*sin(u*150.):u<1.?.55*sin(u*90.)*sin(u*400.):.75*(sin(u*733.)*sin(u*291.+1.)+.3*sin(u*1711.));float y=.5-k*.45,u2=fract((x+.0022)*.5+t*.09)*2.,k2=u2<.5?.35*sin(u2*150.):u2<1.?.55*sin(u2*90.)*sin(u2*400.):.75*(sin(u2*733.)*sin(u2*291.+1.)+.3*sin(u2*1711.));D=min(D,seg(P,vec2(x*A,y),vec2((x+.0022)*A,.5-k2*.45)));}c=beam(c,D,.010);`,
'c-globe':`vec3 c=back(P,vec3(.063,.094,.75),vec2(.5));globe(c,P,vec2(A*.5,.5),.40,12.,.35,t*.5,ICE,.006);star(c,P,vec2(A*.80,.24),.10,0.);`,
'c-load':`vec3 c=vec3(.039,.063,.282);float d;vec2 C=screen(P,.011,.5,d);printed(c,d,turned(2.,t*.16,(C-vec2(A*.5,.34))/.62),.011,.95,.10);vec2 b=P-vec2(A*.07,.68);if(b.x>0.&&b.x<A*.86&&b.y>0.&&b.y<.15){c=vec3(.008,.012,.10);float i=floor((b.x-.012)/(A*.86-.024)*24.),f=fract((b.x-.012)/(A*.86-.024)*24.),n=min(23.,floor(fract(t/19.)*1.7*24.));if(i>=0.&&i<n&&f<.76&&b.y>.016&&b.y<.134)c=mix(ULT,ICE,i/23.);}`,
'c-lost':`float r=floor(P.y*26.),T=floor(t*9.),b=step(.62,h1(vec2(floor(t*.7),3.))),o=b*step(.80,h1(vec2(r,T)))*(h1(vec2(T,r))-.5)*.5;vec2 p=vec2(P.x+o,P.y);float i=floor(clamp(p.x/A,0.,.999)*7.);vec3 c=i<1.?WHI:i<2.?ICE:i<3.?vec3(.42,.69,1.):i<4.?vec3(.23,.47,1.):i<5.?vec3(.14,.25,1.):i<6.?vec3(.063,.094,.78):vec3(.024,.043,.42);c*=.72;
  if(P.y>.70&&P.y<.78)c=mod(i,2.)<1.?vec3(.01,.02,.1):vec3(.3,.5,.95);if(P.y>=.78){float n=h1(floor(P*70.)+floor(t*10.)*3.7);c=mix(vec3(.008,.012,.10),vec3(.72,.86,1.),n*n);}`,
'c-game':`vec3 c=INK;ground(c,P,.35,.5,BLU,.8,.5);float d;vec2 C=screen(P,.012,.5,d);printed(c,d,turned(6.,t*.08,(C-vec2(A*.32,.5))/1.0),.012,1.,.08);C=screen(P,.012,.2,d);printed(c,d,turned(1.,.4-t*.08,(C-vec2(A*.72,.55))/.86),.012,1.,.08);`,
'c-phone':`vec3 c=back(P,vec3(.063,.11,.84),vec2(.5));float ring=step(fract(t*.28),.42),r=length(P-vec2(A*.5,.45))/.12;c=mix(c,mix(vec3(.41,.66,1.),vec3(.04,.07,.56),r/7.),line((fract(r-t*1.6*1.)-.5)*.12,.009)*ss(7.,3.,r)*(.25+.75*ring));float d;vec2 C=screen(P,.011,.5,d);float a=ring*.05*sin(t*62.);printed(c,d,turned(7.,.96+.06*sin(t*.6),((C-vec2(A*.5,.52))*rot(.12+a))/1.02),.011,1.,.10);`}
// the small windows that opened beside a poster are not hung any more (webcoreStacks.js)
const NAMES=Object.keys(P).filter(id=>!id.startsWith('c-'))
// the pages one can walk up to: where they hang decides who is drawn. open(): the windows that are up
export async function live(renderer,p,{mobile,still,base}){
  // unpacked beside the page, not in front of it
  const load=(f,o,k)=>fetch(base+f).then(r=>r.blob()).then(b=>createImageBitmap(b,k)).then(i=>Object.assign(new T.Texture(i),o,{flipY:false,needsUpdate:true}))
  const [turns,over]=await Promise.all([load('webcore/turns.webp',{generateMipmaps:false,minFilter:T.LinearFilter,wrapS:T.ClampToEdgeWrapping},{premultiplyAlpha:'none',colorSpaceConversion:'none'}),load(mobile?'webcore/over-small.webp':'webcore/over.webp',{colorSpace:T.SRGBColorSpace,anisotropy:4,minFilter:T.LinearMipmapLinearFilter},{imageOrientation:'flipY',premultiplyAlpha:'premultiply'})])
  const K=mobile?.42:.75,out=new T.WebGLRenderTarget(Math.round(ATLAS*K),Math.round(HIGH*K),{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:mobile?2:8});out.texture.colorSpace=T.SRGBColorSpace;out.texture.name='live pages'
  const scene=new T.Scene(),cam=new T.OrthographicCamera(0,1,1,0,-1,1),t={value:0},near={value:0},all=NAMES.map(id=>{
    const [x,y,w,h]=PAGES[id],r=frame(id),g=new T.PlaneGeometry(r[2],r[3]).translate(r[0]+r[2]/2,r[1]+r[3]/2,0),o=HOLES[id]||[0,0,1,1]
    // type that is poured metal: a light runs over it now and then
    const m=new T.Mesh(g,new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t,near,turns:{value:turns},over:{value:over},at:{value:new T.Vector4(...r)},hole:{value:new T.Vector4(...o)},A:{value:w*o[2]/(h*o[3])},px:{value:.6/(h*o[3]*K)}},
      vertexShader:'varying vec2 q;void main(){q=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:LIB+`void main(){vec2 w=(q-hole.xy)/hole.zw;vec3 col=vec3(0.);if(w.x>=0.&&w.y>=0.&&w.x<=1.&&w.y<=1.){vec2 P=vec2(w.x*A,w.y);${P[id]}col=pow(clamp(c,0.,1.),vec3(2.2));}
        vec4 o=texture2D(over,at.xy+vec2(q.x,1.-q.y)*at.zw);float go=fract(t*.075+${(NAMES.indexOf(id)*.37%1).toFixed(2)})*3.2-.6,s=exp(-pow((q.x+q.y*.35-go)*11.,2.));o.rgb+=${HOLES[id]?'vec3(0.)':'o.rgb*s*1.6+vec3(.5,.75,1.)*s*o.a*.30'};
        gl_FragColor=vec4(col*(1.-o.a)+o.rgb,1.);}`}))
    m.frustumCulled=false;m.visible=true;scene.add(m);return m})
  const hangs=p.windows.map(w=>({i:NAMES.indexOf(w.page),at:new T.Vector3(...w.center),n:new T.Vector3(...{L:[1,0,0],R:[-1,0,0],F:[0,0,1],B:[0,0,-1]}[w.wall]),r:Math.hypot(w.w,w.h)/2}))
  const draw=()=>{const old=renderer.getRenderTarget(),auto=renderer.autoClear,tm=renderer.toneMapping;renderer.autoClear=false;renderer.toneMapping=T.NoToneMapping;renderer.setRenderTarget(out);renderer.render(scene,cam);renderer.setRenderTarget(old);renderer.autoClear=auto;renderer.toneMapping=tm}
  // one thing after the other: programs, pictures, and then the pages one by one
  {const old=renderer.getRenderTarget(),tm=renderer.toneMapping;renderer.setRenderTarget(out);renderer.toneMapping=T.NoToneMapping;const ready=prepare(renderer,[scene,cam]);renderer.setRenderTarget(old);renderer.toneMapping=tm;await ready}
  for(const x of [over,turns]){renderer.initTexture(x);await breath()}
  t.value=12;for(const m of all)m.visible=false;for(const m of all){m.visible=true;draw();m.visible=false;await breath()}const d=new T.Vector3(),f=new T.Vector3();let beat=-1
  const tick=(time,eye,open=[])=>{const b=Math.floor(time*(mobile?12:20));if(still||b===beat)return;beat=b;t.value=time+12;eye.getWorldDirection(f);let any=false
    for(const m of all)m.visible=false
    for(const h of hangs){d.subVectors(h.at,eye.position);const l=d.length();if(l>11||d.dot(h.n)>0||d.dot(f)<-h.r||l>5&&(b+h.i)%2)continue;all[h.i].visible=any=true;if(NAMES[h.i]==='scope')near.value=T.MathUtils.smoothstep(-l,-4.2,-1.6)}
    for(const id of open)if(P[id]){all[NAMES.indexOf(id)].visible=any=true}
    if(any)draw()}
  return {texture:out.texture,tick,dispose(){out.dispose();turns.dispose();over.dispose();for(const m of all){m.geometry.dispose();m.material.dispose()}}}
}
