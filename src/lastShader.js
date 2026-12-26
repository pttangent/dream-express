// The last carriage, as one long formula: P = (x, y, z, t), a day in a railway car. Time is measured in metres
// (1.2 m to the second, the pace of somebody walking), so that it can be exchanged for x. What one sees is a cut
// through it. After tx-transform, Martin Reinhart and Virgil Widrich, 1998, who did it to the picture; this is the room.
//
// It is the waiting car over again, to the measure (foyerPlan.js): x runs forward from the middle of the door one boarded
// by, z to the platform side. v is how far the nearest door is; between two doors everything is the same both ways round.
import {B,CELL,DAY,FIRST,LAST,ASIDE,SPOT,BALL_SIDE,SEAT,PACE,STOP,T1,DONE,LATE,BOARD,STAND,OPEN,SHUT,GOES,HALT} from './lastLine.js'
import {FLOOR,AXIS,SKIN,EDGE,BACK,EAST,HUT,ROOF,FENCE,STOVE,pitch} from './stationPlan.js'
const f=x=>{const s=Number(x).toFixed(4);return s[0]==='-'?'('+s+')':s}
export const day=`#define PI 3.14159265
const float B=${f(B)},CELL=${f(CELL)},DAY=${f(DAY)},LONG=${f(DAY/B)},W=1.36,H=2.24;
uniform vec4 me;       // where in the film one stands: x, y, z, t
uniform vec2 turn;     // how much of a step along the carriage is x, and how much is t
uniform float bounce;
uniform float sway;   // how much everything that hangs still swings
uniform float gone;   // nobody is there any more
uniform float ends;   // the car has two ends
uniform sampler2D print; // the bills and the line, as they hang in the waiting car
uniform highp sampler3D cloth,skull,mist; // the clothes, the shape under the hat, and what fills it
uniform sampler2D paint,folds,platform;            // the clothes from four sides: their paint, and how they lie
uniform vec2 days;       // in the rooms the days are shorter, so that one can see from one night to the next
uniform float where;     // which part of the train one is cut through at: a car, the way between two, the room with the water
uniform float base;      // how far this car is from the last one
uniform float ill;       // how badly the light holds
uniform sampler2D strip,radii,hours,skies;uniform float cut,shake,lean,looks; // a room one came through, seen at right angles to the way: all round, place after place; and how far away
uniform int zero;        // always nought; keeps the compiler from writing every loop out
float stretch,grainy;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.5+noise(p*2.03+7.)*.27+noise(p*4.1+3.)*.15+noise(p*8.3)*.08;}
float ring(float x,float per){return mod(x+per*.5,per)-per*.5;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float box2(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cap(vec3 p,vec3 a,vec3 b,float r0,float r1){vec3 q=p-a,d=b-a;float h=sat(dot(q,d)/dot(d,d));return length(q-d*h)-mix(r0,r1,h);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float apart(float x){return abs(ring(x,CELL));}
// windows: two wide ones, one in two halves, and a slim one by the bench
float hole(float x,float y){float v=apart(x);return min(box2(vec2(abs(v-2.33)-.42,y-1.275),vec2(.345,.365))-.035,box2(vec2(v-1.07,y-1.275),vec2(.14,.31))-.09);}
// the door on the right: when it stands open, and what of the wall one can see through (less than nothing: through)
float ajar(float w){float t=mod(w,DAY)/B;return smoothstep(${f(OPEN[0])},${f(OPEN[1])},t)-smoothstep(${f(SHUT[0])},${f(SHUT[1])},t);}
float frame_(float x,float y){return max(apart(x)-.65,y-1.85);}
float through(float x,float y,float z,float w){float v=apart(x);if(v>.66)return hole(x,y);float o=z>0.?.63*ajar(w):0.;return max(frame_(x,y),min(v-o,box2(vec2(v-.325-o,y-1.335),vec2(.11,.31))-.09));}
// somebody, facing +x: a hat, a coat, and nobody in them. They were painted first, then modelled, and are kept here as the
// distance to the cloth. q: to his left, up, forward. The step is taken out of q before one looks it up
const vec3 CL=vec3(-.36,-.015,-.21),CN=vec3(97.,245.,56.);
vec3 unstep(vec3 p,float step,float swing){
  vec3 q=vec3(-p.z,p.y-.014*abs(cos(step))*swing,p.x);if(swing<.002)return q;
  float a=sin(step)*swing,sd=clamp(q.x/.085,-1.,1.),f=max(0.,.94-q.y)/.94;
  float arm=smoothstep(.198,.232,abs(q.x))*smoothstep(.62,.70,q.y);
  q.z-=mix(.30*a*sd*f*mix(.30,1.,smoothstep(.66,.46,q.y)),-.26*a*sign(q.x)*max(0.,1.38-q.y),arm);
  q.y-=.075*max(0.,cos(step)*sd)*swing*smoothstep(.50,.05,q.y);return q;}
float suit(vec3 q){vec3 u=(q-CL)/.0075,c=clamp(u,vec3(1.),CN-2.);return texture(cloth,(c+.5)/CN).r*.12-.03+length(u-c)*.0075;}
vec2 body(vec3 p,float step,float swing){float r=max(length(p.xz)-.34,p.y-1.80);return vec2(r>.14?r:suit(unstep(p,step,swing)),6.);}
// where he is: x, z, which way he faces, and whether he walks. In the morning he gets on by the first door; all day he goes
// through the train to the back of it; at night he stands there. So there is one hour for every place. Once, among the clouds,
// he stops to look out: there he has many hours, and is as long as they are
const float FIRST=${f(FIRST)},LASTX=${f(LAST)},PACE=${f(PACE)},SEAT=${f(SEAT)},T1=${f(T1)},S1=${f(STOP.stays)},DONE=${f(DONE)},BOARD=${f(BOARD)};
// he goes through once. The days come round, and he is not in them
float clock_(float w){return w/B;}
float hourAt(float x){return SEAT+(x-FIRST)/PACE+S1*step(${f(STOP.x)},x);}
const float YARD=4.9; // where he comes from, across the platform: just inside the hut
float pause(float t,float a,float l){return smoothstep(a-.3,a+.8,t)*(1.-smoothstep(a+l-.8,a+l+.3,t));}
vec4 him(float t){
  float x=clamp(FIRST+(t-SEAT-clamp(t-T1,0.,S1))*PACE,FIRST,LASTX),k=smoothstep(BOARD,SEAT-.2,t),a=pause(t,T1,S1),e=smoothstep(DONE-.1,DONE+1.5,t),to=smoothstep(DONE-1.5,DONE+.6,t);   // at night he goes to the window in the door, and stays there
  return vec4(x-base,mix(YARD,.05,k)+${f(ASIDE-.05)}*to+${f(STOP.aside)}*a,PI*.5*(1.-smoothstep(SEAT-1.,SEAT+.3,t)+a+e),max(smoothstep(SEAT,SEAT+.4,t)*(1.-smoothstep(DONE+.6,DONE+1.4,t))*(1.-a),smoothstep(BOARD,BOARD+.5,t)*(1.-smoothstep(SEAT-.9,SEAT-.4,t))));}
// the platform is a step lower than the car
float low(float z){return ${f(-FLOOR)}*smoothstep(1.42,1.70,z);}
// how far from him, and when there is no him yet, how far to when there is
vec2 person(vec4 P,float X){
  float tt=clock_(P.w),S=stretch;if(gone>.5)return vec2(1e3,0.);if(tt<=BOARD)return vec2(S>.01?(BOARD-tt)*B/S+.02:1e3,0.);
  vec4 m=him(tt);vec2 q=vec2(X-m.x,P.z-m.y);float c=cos(m.z),n=sin(m.z);
  vec2 b=body(vec3(c*q.x+n*q.y,P.y-low(m.y),c*q.y-n*q.x),2.*PI*(m.x-m.y)/1.40,m.w);b.x/=sqrt(1.+.30*m.w+S*S*(.02+4.5*m.w));return b;}
#define ADD(D,I) {float dd=D;if(dd<o.x)o=vec2(dd,I);}
// things: everything that is not the shell of the car
vec2 things(vec4 P){
  float X=P.x,y=P.y,z=P.z,t=P.w/B,az=abs(z),S=stretch,sg=z>0.?1.:-1.,v=apart(X);vec2 o=vec2(1e3,0.);
  // seats in fours, backs together in the middle, boards at the ends; and the benches by the doors
  if(where<.5){
  if(y<1.35){
    if(az>.30&&v>1.35){float b=.84-abs(v-2.36);bool board=v<2.36;vec3 q=vec3(b,y,az-.90);float k=(board?.140:.10)-(y-.43)*.118;
      float s=box(vec3(q.x-.325,y-.385,q.z),vec3(.22,.0625,.446),.045);s=min(s,min(box(vec3(q.x-k,y-.605,q.z),vec3(.039,.1675,.446),.034),box(vec3(q.x-k,y-.955,q.z),vec3(.045,.175,.446),.040)));ADD(s*.98,3.);
      vec2 e=vec2(b,y);float f=min(box2(e-vec2(.018,.69),vec2(.024,.465)),min(box2(e-vec2(.31,.578),vec2(.175,.018)),min(box2(e-vec2(.12,.42),vec2(.125,.20)),box2(e-vec2(.25,.27),vec2(.25,.045)))));f=max(f,abs(az-.438)-.014);
      f=min(f,box(vec3(b-.13,y-.118,q.z),vec3(.13,.118,.42),.006));ADD(f,13.);
      ADD(box(vec3(b-.325,y-.613,az-.44),vec3(.168,.019,.032),.017),4.);
      if(board){ADD(box(vec3(b+.010,y-.70,az-.89),vec3(.010,.465,.466),.004),13.);ADD(box(vec3(b-.007,y-1.164,az-.89),vec3(.033,.014,.468),.006),14.);}else ADD(box(vec3(b-.026,y-1.143,az-.89),vec3(.027,.015,.466),.006),14.);
      {vec3 h=vec3(b-.02,y-1.15,az-.436);float d=length(vec2(box2(h.xy,vec2(.050,.10))+.0,h.z))-.0095;ADD(max(d,-1.),5.);}}
    else o.x=min(o.x,max(1.40-v,.36-az)+.03);
    if(az>.75&&v<1.60&&v>.45){float l=abs(v-1.095)-.383;float s=box(vec3(v-1.095,y-.385,az-1.098),vec3(.383,.0625,.215),.045);float k=1.288+(y-.655)*.14;s=min(s,box(vec3(v-1.095,y-.655,az-k),vec3(.383,.205,.042),.036));ADD(s*.98,3.);ADD(max(max(l+.02,y-.315),max(.94+(.262-min(y,.262))*.55-az,-1.)),13.);}
    else o.x=min(o.x,max(max(.80-az,.50-v),v-1.62)*.9+.05);
    // a shelf under the window, for a drink
    ADD(box(vec3(v-2.36,y-.811,az-1.283),vec3(.165,.011,.073),.010),4.);}
  else o.x=min(o.x,y-1.26);
  // poles at the open end of the benches
  {vec3 q=vec3(v-.70,y,az);float d=min(cap(q,vec3(0,.33,.86),vec3(0,1.76,.86),.0165,.0165),min(cap(q,vec3(0,1.76,.86),vec3(0,2.02,.80),.0165,.0165),cap(q,vec3(0,2.02,.80),vec3(0,2.24,.745),.0165,.0165)));
    d=min(d,min(cap(q,vec3(0,.69,.86),vec3(0,.69,1.34),.0135,.0135),cap(q,vec3(0,.318,.86),vec3(0,.318,1.34),.0135,.0135)));d=min(d,cap(q,vec3(-.055,.82,1.335),vec3(-.055,1.40,1.335),.011,.011));ADD(d,5.);}
  if(y>1.45){
    // racks
    if(v>.62){float d=min(length(vec2(az-.985,y-1.767))-.0125,length(vec2(az-.988,y-1.83))-.0085);float k=az-1.20;k-=.11*clamp(floor(k/.11+.5),-1.,1.);d=min(d,length(vec2(k,y-1.755))-.0085);ADD(max(d,.75-v),5.);
      ADD(max(box(vec3(ring(v-.80,.8),y-1.745,az-1.17),vec3(.006,.05,.20),.002),y-1.70-(1.36-az)*.28-.06),13.);}
    // the rail over bench and door, with its straps; all of them give way to the same bend
    {float d=max(length(vec2(az-.84,y-1.862))-.0125,v-1.40);d=min(d,cap(vec3(abs(v-.925)-.455,y,az),vec3(0,1.862,.84),vec3(0,2.21,.93),.009,.009));ADD(d,5.);
      float k=v-.1444;k-=.2889*clamp(floor(k/.2889+.5),0.,4.);float f=sway*(.13*sin(2.*PI*t/3.2)+.05*sin(2.*PI*t/1.2+1.))*sg;vec3 q=vec3(k,y-1.862,az-.84);q.yz=rot(f)*q.yz;
      ADD(box(q-vec3(0,-.0695,0),vec3(.0125,.0855,.0022),.001)*.95,15.);vec2 e=vec2(length(q.xy-vec2(0,-.205))-.052,q.z);ADD((length(e)-.0085)*.9,10.);}
    // the lid over every door, with the line on it
    {float d=max(dot(vec2(az-1.1915,y-1.98),vec2(.711,.702))*-1.,max(v-.76,1.862-y));ADD(d,19.);}
    // bills
    {float f=sway*(.075*sin(2.*PI*t/4.8)+.03*sin(2.*PI*t/1.6)),k=2.199-y;ADD(box(vec3(ring(X-3.2,CELL)+sin(f)*k,y-2.017,z),vec3(.0035,.182,.515),.001)*.9,9.);ADD(box(vec3(v-1.53+sin(f*.9)*k,y-2.017,z),vec3(.0035,.182,.515),.001)*.9,9.);}
    // tubes
    {float k=abs(ring(X,1.28))-.59;ADD(length(vec3(max(k,0.),y-2.185,az-.70))-.0155,11.);ADD(box(vec3(0,y-2.228,az-.70),vec3(1.,.012,.055),.005),22.);ADD(box(vec3(abs(ring(X,1.28))-.602,y-2.193,az-.70),vec3(.012,.026,.018),.004),22.);}
  }else o.x=min(o.x,1.62-y);
  }
  // Intersect one bouncing ball in spacetime. P.w changes along the
  // viewing ray, even when the longitudinal position is fully frozen.
  if(where<.5&&base>-1.&&gone<.5){
    float phase=fract(bounce+(P.w-me.w)/(.96*B));
    float height=.115+4.52*phase*(1.-phase);
    float slope=4.52*(1.-2.*phase)*S/(.96*B);
    float dx=max(0.,abs(X-${f(SPOT)})-.96*S*S);
    float dz=z-${f(BALL_SIDE)},dy=y-height;
    float bound=length(vec2(dx,dz))-.115;
    float tube=length(vec3(dx,dy/sqrt(1.+slope*slope),dz))-.115;
    ADD(max(bound,tube*.55),12.);
  }
  // one person
  {vec2 b=person(P,X);ADD(b.x,b.y);}
  return o;
}
// between two cars: just wide enough
vec2 between(vec3 p){float f=.012*sin(p.x*70.),d=min(min(.40+f-abs(p.z),1.86+f-p.y),p.y);return vec2(d,p.y<.004?31.:30.);}
float lamps(float w){float t=w/B,n=noise(vec2(t*.85,3.)),f=smoothstep(.45,.57,n)*(.72+.28*noise(vec2(t*1.6,9.)));t=clock_(w);f=max(f,smoothstep(${f(102+LATE)},${f(103+LATE)},t)*(.84+.16*noise(vec2(t*5.,1.)))*(1.-.92*smoothstep(.86,.90,noise(vec2(t*1.7,5.)))));   // over him it holds, all but
  return mix(1.,.03+.97*f,ill);}
// A room is only known from the middle of the way through it. Cut at one place it is a line that closes; drawn out along the
// hours it is a corridor. What cannot be seen from the middle stays unknown
// how much of the picture falls into one dot of the screen, that far away: with the finer cuts there is more to be seen close by
float sharp(float s){return clamp(log2(s*float(textureSize(strip,0).y)*(.20/2048.)),0.,8.);}
float coarse(){return log2(float(textureSize(strip,0).y)/2048.);}
// Cut straight across, the whole way ahead is one place drawn out along its hours, and all one sees of it are lines. Lean the
// cut a little, and farther ahead it is another place: then there are things again, only very long
float place_(float ahead){return clamp(cut-lean*ahead,.002,.998);}
float round_(vec2 p,float c){return texture(radii,vec2(c,atan(p.y,p.x)/(2.*PI))).r;}
float tube(vec3 o,vec3 d,out float turn_){
  vec2 p=vec2(o.z,o.y-1.5),l=d.zy;float k=max(length(l),.012),g=d.x/k,q=.01,a=0.,r=0.;l/=max(length(l),1e-5);
  // the thinnest things in there are slats and cords: near them the steps are as fine as the cut itself
  for(int i=zero;i<96;i++){vec2 e=p+l*q;r=round_(e,place_(g*q))-length(e);if(r<.0015||q>14.)break;a=q;q+=max(r*.5,.003+.0035*q);}
  if(r<.0015){float b=q;for(int i=zero;i<9;i++){float m=(a+b)*.5;vec2 e=p+l*m;if(round_(e,place_(g*m))<length(e))b=m;else a=m;}q=b;}
  vec2 e=p+l*q;turn_=atan(e.y,e.x)/(2.*PI);return q/k;}
// what was on the screen, back to what must have been in the room
vec3 developed(vec3 c){
  c=mat3(.643038,.059269,.005962,.311187,.931436,.063929,.045775,.009295,.930118)*c;c=clamp(c,0.,.985);
  vec3 a=c*.983729-1.,b=c*.432951-.0245786,k=c*.238081+.000090537,x=(-b-sqrt(max(b*b-4.*a*k,0.)))/(2.*a);
  return max(mat3(1.764741,-.147028,-.036337,-.675778,1.160251,-.162436,-.088963,-.013224,1.198773)*x,0.)*.47;}
// what hour it is does three things: to the dark of a room, to what is bright in it, and to the side the low light falls on,
// which goes round with the day. Far away the hours run into each other
vec3 sky_(float part,float a,float soft){return textureLod(hours,vec2(a,(part*4.+.5+soft)/12.),0.).rgb;}
// what is out of doors has a day of its own: the sun goes over from the right to the left, and the stars after it. Seen along
// the hours they are bands and threads that wind round the way
vec3 outdoors(vec3 c,float w,float aim,float s){
  float a=fract((w*days.x+days.y-27.)/DAY),soft=clamp(log(max(s*.04*days.x/DAY,.018)/.018)/.89,0.,1.6)/12.,el=sin(2.*PI*aim),up=pow(sat(el*1.25+.04),.6),day_=sin(2.*PI*a),d=.5+.5*cos(2.*PI*(aim-a));
  vec3 z=textureLod(skies,vec2(a,.5/12.+soft),0.).rgb,h=textureLod(skies,vec2(a,4.5/12.+soft),0.).rgb,k=mix(h,z,up),was=mix(vec3(.60,.70,.88),vec3(.34,.45,.68),up);
  float n=noise(vec2(w*.35,2.))*.5+noise(vec2(cos(2.*PI*aim),sin(2.*PI*aim))*5.+w*.22)*.5;
  c=mix(c*k/was,k*(.62+.62*n)*mix(vec3(1.),vec3(.80,.95,1.16),smoothstep(.35,.95,day_)),.62);
  float sun=smoothstep(-.10,.12,day_),night=smoothstep(.04,-.34,day_);
  c+=mix(vec3(1.,.40,.14),vec3(1.,.90,.72),smoothstep(.05,.7,day_))*sun*(pow(d,10.)*.55+pow(d,160.)*3.2);
  for(int i=zero;i<2;i++){float m=i==0?150.:340.,q=(aim-a)*m,id=mod(floor(q),m),r=hash(vec2(id,float(i)+3.));c+=night*step(.885,r)*smoothstep(.34,.0,abs(fract(q)-.5))*(.25+.75*noise(vec2(w*.22,id)))*mix(vec3(.55,.70,1.),vec3(1.,.86,.70),hash(vec2(id,9.)))*.42*exp(-s*.05);}
  return c;}
vec3 hourOf(vec3 c,float w,float aim,float s){
  float a=fract((w*days.x+days.y-27.)/DAY),wide=s*.10*days.x/DAY,soft=clamp(log(max(wide,.018)/.018)/.89,0.,3.),l=dot(c,vec3(.3,.59,.11)),g=.31;
  if(aim>=0.){g=.5+.5*cos(2.*PI*(aim+a));g=mix(g*g*g,.31,sat(wide*5.));}
  vec3 k=mix(sky_(0.,a,soft),sky_(1.,a,soft),l/(l+.38))+sky_(2.,a,soft)*g*1.6;float hi=max(k.r,max(k.g,k.b)),lo=min(k.r,min(k.g,k.b));
  // the more colour there is in the light, the less is left of a room's own
  return mix(c,vec3(l),.62*sat((hi-lo)/hi*1.15-.12))*k;}
vec2 map(vec4 P){
  if(where>.5){vec2 o=where<1.5?between(P.xyz):vec2(1e3,0.),q=things(P);return q.x<o.x?q:o;}
  float X=P.x,y=P.y,z=P.z,az=abs(z),v=apart(X);bool door=v<.66;float fr=frame_(X,y),ho=door?fr:hole(X,y),st=door&&z>0.?1./sqrt(1.+stretch*stretch*2.2):1.;
  float wall=-min(az-W,max(fr,az-W-.05));
  vec2 o=vec2(max(wall,-through(X,y,z,P.w))*st,1.);ADD(y,2.);
  {float r=y>1.88&&az>.78?(1.-length(vec2((az-.78)/.58,(y-1.88)/.34)))*.34:H-y;ADD(r,16.);}
  // sashes of aluminium, rubber round what is slim
  if(!door){bool slim=v<1.4;ADD(max(abs(ho+.004)-.022,abs(az-W)-.014),slim?18.:14.);if(!slim)ADD(max(box2(vec2(y-1.275,az-W-.034),vec2(.018,.012)),ho),14.);ADD(max(box2(vec2(y-.835,az-W),vec2(.010,.026)),-1.),14.);}
  else ADD(max(abs(fr)-.022,abs(az-W-.01)-.036),14.);
  ADD(box2(vec2(az-W,y-.045),vec2(.012,.045))-.0,14.);
  if(ends>.5){
    float endDist=min(X+1.33,16.05-X);
    ADD(endDist,1.);
    ADD(box(vec3(endDist,y-.915,z),vec3(.02,.915,.37),.004),17.);
    ADD(box(vec3(endDist,y-1.968,z),vec3(.05,.088,.41),.008),22.);
  }
  vec2 q=things(P);return q.x<o.x?q:o;
}
// Length does not turn into time everywhere at once. It begins at him, and goes out from there
uniform vec4 him_;   // in which direction he stands, and how far along the car
uniform vec2 wave;   // how far it has turned there, and how wide it has spread
vec4 bend(vec3 d,out vec2 tr){tr=turn;
  if(wave.y>0.){float a=atan(-turn.y,turn.x),k=smoothstep(wave.y,wave.y*.45,acos(clamp(dot(d,him_.xyz),-1.,1.)));a=mix(a,max(a,wave.x),k);tr=vec2(cos(a),-sin(a));}
  return vec4(me.x+him_.w*(1.-tr.x),0,0,me.w-him_.w*tr.y);}
vec4 at(vec3 o,vec3 d,float s,vec4 from,vec2 tr){vec3 p=o+d*s;return vec4(from.x+tr.x*p.x,p.y,p.z,from.w+tr.y*p.x);}
// ---- what the day is like ----
struct Day{float phase,sun,night;vec3 L,light,sky,low;};
Day day(float w){Day q;float a=fract((w*days.x+days.y-27.)/DAY);q.phase=a;float up=sin(2.*PI*a);q.sun=smoothstep(-.02,.22,up);q.night=smoothstep(.10,-.28,up);
  float g=PI*sat(a*2.);q.L=normalize(vec3(-cos(g)*.95,.16+.50*max(up,0.),.80));
  vec3 warm=vec3(1.,.50,.22),noon=vec3(1.,.93,.77);q.light=mix(warm,noon,smoothstep(.05,.75,up))*q.sun;
  float soft=clamp(log(max(abs(w-me.w)*.035*days.x/DAY,.018)/.018)/.89,0.,2.)/12.;q.sky=textureLod(skies,vec2(a,.5/12.+soft),0.).rgb;q.low=textureLod(skies,vec2(a,4.5/12.+soft),0.).rgb;return q;}
// how far the train has come: twice as fast as somebody walks, but for the stop
float eased(float w,float a,float b){float u=sat((w-a)/(b-a));return (b-a)*(u*u*u-.5*u*u*u*u)+max(w-b,0.);}
uniform float land;  // so far it has come while one let him stand
float gone_by(float w){w=mod(w,DAY);return 2.1453*(w-eased(w,${f(B*STAND[0])},${f(B*STAND[1])})+eased(w,${f(B*GOES[0])},${f(B*GOES[1])}))+land;}
const float HALT=${f(HALT)};
// Outside is cut like the car: one place, and all its hours. How far the train had come at each of them must not be seen as
// distance, or the land lies there whole again, seen from a train that goes by. So the more length has turned into time, the
// less the way it went counts, and in the end it stands at one place. By the platform that is where it stopped
uniform float held;
float went(float w,float S){return base<-1.?HALT:mix(gone_by(mix(w,me.w,S)),held,S);}
float hills(float g,float k){float p=DAY*2.;return noise(vec2(mod(g,p)/p*k,k))*(1.-smoothstep(p*.86,p,mod(g,p)))+noise(vec2(0.,k))*smoothstep(p*.86,p,mod(g,p));}
// The platform he got on from, and where all this began. tools/last-platform.mjs walked along the real one and looked straight
// across it, place after place. So of every place on it one knows what it looks like, once one knows how far away it is: the
// ground, the front of the hut, its back wall, the fence. That is worked out here, and then it may be cut and drawn out along
// the hours like everything else, and when length is length again it stands there as it did.
const float EX=1.5,ZC=${f(SKIN+.095-AXIS)},GROUND=${f(-FLOOR)},SILL_=${f(EDGE-AXIS)},WALL=${f(HUT.z0-HUT.wall-AXIS)},IN=${f(HUT.z1-AXIS)},EAVE=${f(ROOF.front-AXIS)},RAIL=${f(FENCE.z-AXIS)},END=${f(EAST)};
const vec2 WIDE=vec2(${f(HUT.x0-HUT.wall)},${f(HUT.x1+HUT.wall)}),OPEN_=vec2(${f(HUT.open[0])},${f(HUT.open[1])}),TIN=vec2(${f(HUT.x0-HUT.wall-ROOF.over-.02)},${f(HUT.x1+HUT.wall+ROOF.over+.02)});
const float LINTEL=${f(HUT.lintel-FLOOR)},TOP=${f(pitch(ROOF.front)-FLOOR+.02)};
vec3 taken(float g,float y,float z,float s){return developed(textureLod(platform,vec2(.5+g/24.,.5+.5*(y-EX)/(z-ZC)),clamp(log2(s*.11),0.,5.)).rgb);}
// what lies too close to the sill was never seen: slabs like it lie farther along, past the shadow of the hut
vec3 slabs(float g,float z,float s){
  vec3 c=taken(g,GROUND,max(z,3.40),s);float k=smoothstep(3.75,3.45,z);
  if(k>0.){float far=z<3.45?z+2.:z;c=mix(c,taken(clamp(abs(g-2.)+2.+(g<2.?.5:0.),2.,11.9),GROUND,far,s),k);
    c=mix(c,vec3(.40,.37,.33),.75*smoothstep(.055,.045,abs(z-${f(-.93-AXIS)}))*smoothstep(.25,.45,noise(vec2(g*7.,z*40.))));
    c*=1.-.75*smoothstep(SILL_+.05,SILL_,z);}
  return c;}
// The pictures of it were taken at one hour, the one it all ends at. What another hour makes of them
vec3 hue(float w){Day q=day(w);return q.sky*.55+q.low*.45+q.light*.30+vec3(.045,.055,.085);}
vec3 station(vec3 o,vec3 d,vec4 from,vec2 tr,vec3 sky,Day q){
  d.z=max(d.z,.02);float S_=abs(tr.y),when=from.w;
  #define ZS(Z) (((Z)-o.z)/d.z)
  #define GS(S) (st_=at(o,d,S,from,tr),ring(st_.x+went(st_.w,S_)-HALT,2.*DAY))
  vec4 st_;float down=d.y<0.?(GROUND-o.y)/d.y:1e3,zg=o.z+d.z*down,s=ZS(RAIL),g=GS(s),y=o.y+d.y*s;
  float s0=ZS(1.40),g0=GS(s0);if(min(abs(g),abs(g0))>END+1.&&g*g0>0.)return sky;
  vec3 c=vec3(0.);float lit=.62+.38*q.sun,on=0.,a=0.;
  #define SEEN(C) {c=C;a=1.;when=st_.w;}
  // over the fence there is the sky of that morning; along the hours there is the sky of each
  {float e=d.y/length(vec2(d.x*(1.-S_),d.z)),far=clamp(EX+e*(RAIL-ZC),GROUND,3.6),near_=smoothstep(END+7.,END-1.,abs(g));c=taken(7.6+3.*sin(g*.21+e*3.),far,RAIL,s)*lit;a=.70*near_*(1.-S_);when=st_.w;}
  GS(s);if(abs(g)<END&&y<.90&&y>GROUND){vec3 k=taken(clamp(g,-11.95,11.95),y,RAIL,s)*lit;
    // between the rails of the fence there is the sky of the hour, not of the picture
    float rail=smoothstep(.62,.40,dot(k,vec3(.3,.59,.11)));c=mix(mix(k,c,S_),k,rail);a=max(a,mix(1.,rail,S_));}
  if(zg<${f(BACK-AXIS)}){float gd=GS(down);if(abs(gd)<END&&zg>SILL_)SEEN(slabs(gd,zg,down)*lit)else if(zg<=SILL_&&abs(gd)<END)SEEN(vec3(.012,.012,.014))}
  float sw=ZS(WALL),gw=GS(sw),yw=o.y+d.y*sw;
  if(zg>WALL){
    if(gw>WIDE.x&&gw<WIDE.y){
      if(yw<LINTEL&&gw>OPEN_.x&&gw<OPEN_.y){
        // in there: the floor, the wall at the back, and before it the stove
        float si=ZS(IN),gi,yi;vec3 at_=vec3(0.,o.y+d.y*si,IN);if(zg<IN){si=down;at_=vec3(0.,GROUND+.004,zg);}
        gi=GS(si);float by=gi-${f(STOVE[0])};if(abs(by)<.36&&at_.z>${f(STOVE[1]-AXIS+.15)})gi+=(by<0.?-1.:1.)*(.72-2.*abs(by));SEEN(taken(clamp(gi,OPEN_.x+.12,OPEN_.y-.12),at_.y,at_.z,si))
        float st=ZS(${f(STOVE[1]-AXIS)}),gs=GS(st),ys=o.y+d.y*st;if(zg>${f(STOVE[1]-AXIS-.3)}&&abs(gs-${f(STOVE[0])})<.24&&ys<1.05)SEEN(taken(gs,max(ys,GROUND),${f(STOVE[1]-AXIS)},st))
        on=1.;
      }else {gw=GS(sw);SEEN(taken(gw,yw,WALL,sw)*lit)}
    }else{
      // past the front of it one sees its side
      float a_=sw,b=min(min(ZS(IN),down),60.),ga=gw,gb=GS(b),edge=gw>WIDE.y?WIDE.y:WIDE.x;
      if((ga-edge)*(gb-edge)<0.){for(int i=zero;i<9;i++){float m=(a_+b)*.5;if((GS(m)-edge)*(ga-edge)>0.)a_=m;else b=m;}
        float z=o.z+d.z*b,h=o.y+d.y*b,roof=TOP-(z-EAVE)*${f((ROOF.y0-ROOF.y1)/(ROOF.back-ROOF.front))};
        if(h<roof&&h>GROUND){float u=fract((z-WALL)/1.36);SEEN((h>roof-.15?vec3(.20,.185,.18)*lit:taken(.62+.56*abs(2.*u-1.),min(h,2.2),WALL,b)*lit*(edge>0.?1.35:.9)))}}
    }
    // the eaves come out over the way in
    float se=ZS(EAVE),ge=GS(se),ye=o.y+d.y*se;
    if(ye<TOP&&ye>TOP-.16&&ge>TIN.x&&ge<TIN.y){SEEN(taken(ge,ye,EAVE,se)*lit)on=0.;}
    else if(d.y>0.){float under=(TOP-.155-o.y)/d.y,zu=o.z+d.z*under,gu=GS(under);if(zu>EAVE&&zu<WALL&&gu>TIN.x&&gu<TIN.y&&ye<TOP){SEEN(taken(clamp(gu,WIDE.x+.05,WIDE.y-.05),TOP-.17,zu,under)*lit)on=0.;}}
  }
  // the lamp in there burns at any hour
  if(S_>.001){vec3 k=min(hue(when)/hue(${f(B*24.05)}),vec3(1.7));c*=mix(vec3(1.),mix(k,vec3(1.),on*.85),S_);}
  return mix(sky,c,a);
}
// When length is length again it is no picture any more, but the platform itself, drawn from where one stands
uniform sampler2D there;uniform float real;
// outside: the land goes past at two walking speeds, so that when it is changed for time it is still land
vec3 outside(vec3 o,vec3 d,vec4 from,vec2 tr){
  float sg=d.z>0.?1.:-1.,S=abs(tr.y),L_=1.-S;d.z=sg*max(abs(d.z),.02);float s0=(sg*W-o.z)/d.z;vec4 P=at(o,d,s0,from,tr);Day q=day(P.w);
  float e=d.y/length(vec2(d.x*L_,d.z));vec3 c=mix(q.low,q.sky,pow(sat(e*2.2+.06),.6));
  float cl=fbm(vec2(P.x*.10+d.x/abs(d.z)*.5*L_+(sg>0.?0.:9.),e*5.+P.w*.05));c+=q.low*smoothstep(.48,.78,cl)*.45*sat(e*6.);
  if(sg>0.){float m=max(dot(normalize(vec3(d.x*.5*L_,d.y,d.z)),normalize(vec3(q.L.x*.5,q.L.y,q.L.z))),0.);c+=q.light*(pow(m,60.)*1.6+pow(m,900.)*22.);}
  if(q.night>.05){vec2 g=vec2(d.x/abs(d.z)*22.*(1.-.97*S)+P.x*3.,e*mix(26.,60.,S));c+=q.night*step(.965,hash(floor(g)))*smoothstep(.13,.03,length(fract(g)-.5))*(.3+1.2*hash(floor(g)+7.));}
  float dz=abs(d.z);q.light*=mix(1.,.55,sat((days.x-1.)*.5));
  for(int i=zero;i<3;i++){float D=i==0?70.:i==1?26.:10.,s=(D-sg*o.z)/dz;vec4 R=at(o,d,min(s,80.),from,tr);float g=R.x+went(R.w,S)+(sg>0.?0.:21.),y=o.y+d.y*s;
    float n=noise(vec2(mod(g,115.2)*(i==0?.45:i==1?.9:1.7),y*(i==0?.35:.8)+float(i)*7.)),h=i==0?-1.2+6.*hills(g,9.)*hills(g+31.,17.)+1.6*n:i==1?-2.6+3.4*hills(g+7.,31.)+1.3*n:-3.4+2.0*hills(g+3.,53.)+.9*n;
    float up=sat((y-h)/(i==0?-7.:i==1?-3.:-1.6)),w=i==0?1.1:i==1?.55:.35;vec3 top=q.low*1.05+q.light*.55,deep=mix(q.sky,q.low,.45)*.72;
    c=mix(c,mix(top,deep,sat(up*.85+.35*(n-.5))),smoothstep(w,-w,y-h)*(i==0?.85:.95));}
  // poles, one after the other
  bool by=sg>0.&&(base< -1.||gone>.5);
  if(!by){float D=6.4,s=(D-sg*o.z)/dz;vec4 R=at(o,d,min(s,80.),from,tr);float g=R.x+went(R.w,S)+(sg>0.?6.:21.),y=o.y+d.y*s,po=ring(g,14.4);vec3 k=mix(q.low,q.sky,.5)*.42;
    c=mix(c,k,smoothstep(.13,.09,abs(po))*(1.-.8*S));c=mix(c,k,smoothstep(.95,.90,abs(po))*smoothstep(.07,.04,abs(abs(y-3.0)-.35)));c=mix(c,k,.8*smoothstep(.035,.012,abs(y-3.36+.45*cos(po/7.2*PI*.5))));}
  if(by)c=real<1.?mix(station(o,d,from,tr,c,q),texelFetch(there,ivec2(gl_FragCoord.xy),0).rgb,real):texelFetch(there,ivec2(gl_FragCoord.xy),0).rgb;
  return c;
}`
export const eye=`layout(location=0) out vec4 frag;float reach=60.;
uniform vec2 size;uniform mat3 view;uniform float lens;uniform float fine;uniform float frame;
// how much sun gets through the windows on the right to a place in the film
float beam(vec3 p,Day q,float when){if(where>.5)return 0.;if(p.z>W+.1)return 1.;float s=(W-p.z)/q.L.z;vec3 w=p+q.L*s;if(ends>.5&&w.x<-1.33)return 0.;float soft=.012+.014*s,v=apart(w.x);return smoothstep(soft,-soft,through(w.x,w.y,1.,when))*(v<1.4?1.:smoothstep(-soft,soft,abs(w.y-1.275)-.018));}
float shade(vec3 p,float t,vec3 L){
  // shadows fall in the world as it was: there nothing is stretched
  stretch=0.;float s=.03+.05*grainy,r=1.;for(int i=zero;i<18;i++){vec3 q=p+L*s;if(q.z>W-.03||r<.02)break;float d=things(vec4(q,t)).x;r=min(r,d*13./s);if(d<.0015){r=0.;break;}s+=clamp(d*.9,.02+.03*grainy,.35);}r=sat(r);return r*r*(3.-2.*r);}
vec3 wood(vec2 p,vec3 a,vec3 b){float g=fbm(vec2(p.x*1.6,p.y*26.)),h=fbm(vec2(p.x*7.,p.y*120.));return mix(a,b,sat(g*1.25-.12))*(.80+.40*h);}
// how far apart two dots of the screen are
vec3 dotX,dotY;
vec3 lining(vec3 o,vec3 d,float s,float aim,vec4 P){
  // nothing in there keeps quite still
  float cut_=place_(d.x*s);vec2 ro=vec2(cos(2.*PI*aim),sin(2.*PI*aim));float n=noise(vec2(P.w*.9,0.)+ro*6.)+.5*noise(vec2(P.w*3.1,0.)+ro*14.)-.75;vec3 c=hourOf(developed(textureLod(strip,vec2(cut_+n*shake,aim),sharp(s)).rgb),P.w,fract(aim),s);float open=textureLod(radii,vec2(cut_,aim),0.).g;if(open>.01)c=mix(c,outdoors(developed(textureLod(strip,vec2(cut_,aim),sharp(s)).rgb),P.w,aim,s),open);
  if(P.y<.06){vec4 k=him(clock_(P.w));if(gone<.5)c*=1.-.62*smoothstep(.46,.08,length(vec2(P.x-k.x,P.z-k.y)))*step(BOARD,clock_(P.w));}
  return c;}
vec3 render(vec3 o,vec3 d,vec4 from,vec2 tr,float dither,int most){
  float s=.02+.05*dither,far=46.;vec2 m=vec2(0);bool hit=false,back=false;float s1=s,d1=1.,aim=0.;vec4 P;stretch=abs(tr.y);grainy=dither;if(where>1.5)far=min(tube(o,d,aim),90.);
  for(int i=zero;i<150;i++){if(i>=most)break;P=at(o,d,s,from,tr);
    // outside there is only one thing that can be in the way: he, on the platform
    if(where<.5&&abs(P.z)>W+(apart(P.x)<.66?.11:.052)){if(P.z<0.||base>-1.||gone>.5||P.z>YARD+.5||clock_(P.w)>SEAT)break;m=person(P,P.x);m.x=min(m.x,.45);}
    else m=map(P);
    // by the hut he is hardly there any more
    if(m.y>5.5&&m.y<8.5&&P.z>2.6&&m.x<.02&&hash(floor(P.yz*90.)+floor(P.xw*90.))<smoothstep(3.0,YARD-.3,P.z)){s+=.03;continue;}
    // what comes too close to the eye falls apart
    if(m.y>5.5&&m.y<8.5&&s<.40&&m.x<.02&&hash(floor(P.yz*70.)+floor(P.xw*70.))>smoothstep(.10,.40,s)){s+=.03;continue;}
    if(back&&abs(m.x)<.012){hit=true;break;}
    if(m.x<-.003&&s>s1){s=s1+(s-s1)*d1/(d1-m.x);back=true;continue;}
    if(m.x<.0006*(1.+s)){hit=true;break;}
    // past what one only just brushes against one has to press on; a step too far is taken back
    s1=s;d1=m.x;back=false;s+=max(m.x*.92,i>56?.02+.007*float(i-56):0.);if(s>far)break;}
  vec3 c;Day q=day(P.w);
  if(!hit&&where<.5&&abs(P.z)>W)c=outside(o,d,from,tr);
  else if(!hit&&where>1.5){s=far;P=at(o,d,s,from,tr);q=day(P.w);
    // slats, cords and frames are thinner than a dot of the screen: there one looks four times, a little to the side each time
    // (one loop, and the first look in it, too: what stands there twice takes twice as long to be made ready)
    {float sum=0.;vec3 e=d;float s_=s,a_=aim;c=vec3(0.);
      for(int i=zero;i<4;i++){if(float(i)>looks)break;
        if(i>0){vec2 k=i==1?vec2(.31,-.13):i==2?vec2(-.13,-.37):vec2(-.29,.33);e=normalize(d+(dotX*k.x+dotY*k.y));s_=min(tube(o,e,a_),90.);}
        vec3 h=lining(o,e,s_,a_,at(o,e,s_,from,tr));float w=1./(1.+max(h.r,max(h.g,h.b)));c+=h*w;sum+=w;}c/=sum;}
    c*=mix(1.,.55,smoothstep(20.,80.,s));}
  else{
    // four slopes: one for the shape it has now, one for the shape it had
    float e=.0012*(1.+s*.5),d0=m.x,ao=0.;vec4 g=vec4(0);vec3 now=-d;
    for(int i=zero;i<8;i++){vec4 Q;float h=0.;if(i<4)Q=P+e*vec4(i==0,i==1,i==2,i==3);
      else{if(i==4)now=normalize(vec3(tr.x*g.x+tr.y*g.w,g.yz)+1e-9);float k=float(i-3);h=.045*k*k*.62;Q=vec4(P.x+tr.x*now.x*h,P.yz+now.yz*h,P.w+tr.y*now.x*h);}
      float v=map(Q).x;if(i<4)g[i]=v-d0;else ao+=max(h-v,0.)/h*pow(.62,float(i-4));}
    vec3 n=length(g.xyz)>.35*length(g)?normalize(g.xyz+1e-9):now;
    float id=m.y;
    vec3 x=P.xyz;float ay=x.y,az=abs(x.z),v=apart(x.x),gloss=0.,metal=0.;vec3 a=vec3(.5),glow=vec3(0);float many=sat((days.x-1.)*.5),on=mix(smoothstep(.02,.40,q.night),smoothstep(.45,1.,q.night)*.42,many)*lamps(P.w)*(where>.5?0.:1.);
    float worn=.90+.16*fbm(vec2(x.x+x.z,ay)*2.6);
    if(id==1.){a=vec3(.337,.392,.352)*worn;gloss=.16;
      if(az>W+.02&&v<.66){float o=x.z>0.?.63*ajar(P.w):0.,u=v-o,g=box2(vec2(u-.325,ay-1.335),vec2(.11,.31))-.09;a=vec3(.292,.337,.296)*worn;a*=.3+.7*smoothstep(.003,.010,min(abs(u),abs(u-.65)));a=mix(a,vec3(.007),smoothstep(.030,.026,g));a=mix(a,vec3(.55),smoothstep(.022,.018,abs(u-.068))*smoothstep(.10,.095,abs(ay-.885)));gloss=.25;}}
    else if(id==2.){a=vec3(.112,.112,.080)*(.78+.30*fbm(x.xz*1.7)+.10*noise(x.xz*60.));a*=.55+.45*smoothstep(0.,.005,abs(ring(x.x-1.1,1.6)));a*=1.-.25*smoothstep(.45,.1,az)*fbm(x.xz*vec2(.7,3.));gloss=.34;}
    else if(id==3.){a=vec3(.200,.062,.034);float k=ay<.45?x.x:ay;a*=.55+.62*smoothstep(.15,.75,abs(fract(k/.0125)-.5)*2.);a*=.85+.3*noise(x.xy*90.+x.z*70.);float ri=pow(1.-sat(dot(now,-d)),2.5);a+=vec3(.10,.035,.020)*ri;gloss=.02;}
    else if(id==4.){a=vec3(.694,.651,.527);gloss=.22;}
    else if(id==5.){a=vec3(.60,.61,.60);metal=1.;gloss=.9;}
    else if(id==9.){float k=ring(x.x,CELL),side=n.x>0.?1.:-1.;float row=v>2.4?1.:k>0.?0.:2.;vec2 u=vec2(.5-side*x.z/1.03,(2.199-ay)/.364);a=n.x*n.x>.3?texture(print,vec2(u.x,(row+clamp(u.y,.004,.996))/4.)).rgb:vec3(.68,.64,.54);glow=a*.05*(q.sky+q.low);gloss=.03;}
    else if(id==19.){a=vec3(.337,.392,.352)*worn;vec2 u=vec2(.5-ring(x.x,CELL)*(x.z>0.?1.:-1.)/1.36,.5-(dot(vec2(az-1.1915,ay-1.98),vec2(-.702,.711))+.012)/.235);if(v<.68&&u.y>0.&&u.y<1.&&dot(n.yz,vec2(-.702,-.711*sign(x.z)))>.7){a=texture(print,vec2(u.x,(3.+u.y)/4.)).rgb;glow=a*.05*(q.sky+q.low);}gloss=.12;}
    else if(id==10.){a=vec3(.686,.672,.578);gloss=.28;}
    else if(id==11.){a=vec3(.24,.25,.33);glow=vec3(1.,.90,.74)*7.*on;gloss=.3;}
    else if(id==12.){a=mix(vec3(.72,.055,.030),vec3(.86,.78,.62),smoothstep(.036,.032,abs(x.z-${f(BALL_SIDE)})));gloss=.35;}
    else if(id==13.){a=vec3(.36,.45,.34)*worn;if(ay<.236){vec2 g=vec2(x.z/.10+.5*floor(ay/.026),ay/.026);a*=1.-.85*smoothstep(.36,.32,abs(fract(g.x)-.5))*smoothstep(.27,.22,abs(fract(g.y)-.5));}gloss=.22;}
    else if(id==14.){a=vec3(.46,.48,.47);metal=.6;gloss=.45;}
    else if(id==15.){a=vec3(.030,.034,.030);gloss=.05;}
    else if(id==16.){a=vec3(.135,.134,.190)*(.94+.10*fbm(x.xz*2.));a*=.45+.55*smoothstep(.0,.006,abs(ring(x.x-.2,1.6))+step(.62,az));float k=box2(vec2(ring(x.x-1.,1.6),x.z),vec2(.10,.32));if(k<0.)a=mix(vec3(.36),vec3(.012),smoothstep(-.012,-.016,k)*step(.012,abs(x.z))*step(.35,fract(x.x/.034)));gloss=.10;}
    else if(id==17.){a=vec3(.060,.200,.130)*worn;float g=box2(x.zy-vec2(0.,1.45),vec2(.15,.17))-.04;a=mix(a,vec3(.007),smoothstep(.03,.026,g));if(g<0.)glow=q.low*.9;gloss=.25;}
    else if(id==18.){a=vec3(.0075);gloss=.18;}
    else if(id==22.){a=vec3(.423,.434,.497);gloss=.14;}
    else if(id==30.){a=vec3(.085,.088,.095)*(.7+.5*sin(x.x*70.));}
    else if(id==31.){a=vec3(.060,.060,.058);gloss=.2;}
    else{ // somebody
      float t=clock_(P.w);vec4 k=him(t);vec2 u=vec2(x.x-k.x,x.z-k.y),cs=vec2(cos(k.z),sin(k.z));vec3 q=unstep(vec3(cs.x*u.x+cs.y*u.y,ay-low(k.y),cs.x*u.y-cs.y*u.x),2.*PI*(k.x-k.y)/1.40,k.w),f=vec3(0);
      for(int i=zero;i<6;i++){vec3 h=vec3(i/2==0,i/2==1,i/2==2)*(i%2==0?.007:-.007);f+=h*suit(q+h);}f=normalize(f+1e-9);
      // seen from in front or behind, and from the side
      float w=smoothstep(.36,.60,abs(f.z)/(abs(f.x)+abs(f.z)+1e-4)),v=(q.y-.895)/1.85+.5;vec2 fu=vec2(f.z>0.?0.:1.,.5+clamp(q.x*(f.z>0.?1.:-1.)/.925,-.498,.498)),su=vec2(f.x>0.?2.:3.,.5+clamp(q.z*(f.x>0.?-1.:1.)/.925,-.498,.498));
      vec2 A=vec2((fu.x+fu.y)/4.,v),C=vec2((su.x+su.y)/4.,v);a=mix(texture(paint,C).rgb,texture(paint,A).rgb,w)*1.9;
      vec3 l=normalize(mix(texture(folds,C).xyz,texture(folds,A).xyz,w)*2.-1.);l=normalize(mix(f,l,smoothstep(.05,.45,dot(l,f))));
      now=vec3(cs.x*l.z+cs.y*l.x,l.y,cs.y*l.z-cs.x*l.x);n=now;gloss=.0;}
    // light, as it fell then
    ao=sat(1.-ao*.40)*mix(.75,1.,sat(ay*1.5));
    vec3 li=vec3(0);float nl=max(dot(n,q.L),0.);
    if(nl>0.&&q.sun>.01){float b=beam(x,q,P.w);if(b>.003)b*=shade(x+n*.022,P.w,q.L);li+=q.light*b*nl*(id==6.?2.6:7.5);}
    if(where>1.5){float v=atan(now.y,now.z)/(2.*PI);li+=hourOf(developed(textureLod(strip,vec2(cut,v),6.+coarse()).rgb)*1.5+developed(textureLod(strip,vec2(cut,v),9.+coarse()).rgb)*.8,P.w,fract(v),0.)*ao*(.65+.35*now.y);}
    else if(where>.5)li+=(q.sky*1.1+q.low*.7+q.light*.35+vec3(.02,.024,.034))*ao*.42*(.5+.3*n.y);
    else for(int i=zero;i<2;i++){vec2 u=vec2(1.275-ay,(i==0?W:-W)-x.z);float r=length(u);float f=sat(dot(n.yz,u/r)*.72+.28);li+=(q.sky*1.05+q.low*.50)*f*.56/(1.+r*r*.95)*ao;}
    li+=(q.sky*.10+q.light*.07+vec3(.002,.003,.007))*ao*(.7+.3*n.y);li+=q.light*vec3(.34,.24,.17)*.24*sat(.6-n.y*.5)*ao*exp(-ay*.6);
    // drawn out along its hours the whole car takes the colour of each, and the light goes round it, from wall to wall
    if(where<.5&&many>0.){float g=.5+.5*cos(atan(ay-1.15,x.z)+2.*PI*q.phase);vec3 h=mix(q.low,q.sky,.45+.25*n.y);
      li+=many*ao*(h*.62*(.55+.45*g)+q.low*g*g*g*1.05*(1.-q.night)+vec3(.016,.030,.082)*q.night);}
    if(on>0.)for(int i=zero;i<2;i++){vec2 u=vec2(2.185-ay,(i==0?.70:-.70)-x.z);float r=max(length(u),.03);li+=vec3(1.,.90,.74)*on*sat(dot(n.yz,u/r)*.85+.15)*.34/(.05+r)*mix(ao,1.,.25);}
    c=a*li+glow;
    // the windows in whatever shines
    if(gloss>.03){vec3 r=reflect(d,now);float fr=metal>0.?mix(.35,.85,gloss):gloss*(.10+.90*pow(1.-sat(dot(now,-d)),5.));float k=((r.z>0.?W:-W)-x.z)/(abs(r.z)<.02?.02*sign(r.z+1e-5):r.z);vec4 Q=vec4(P.x+tr.x*r.x*k,ay+r.y*k,0.,P.w+tr.y*r.x*k);Day u=day(Q.w);float rough=.04+(metal>0.?.34:0.)+k*.05*(1.2-gloss);
      vec3 rc=mix(li*.22+u.sky*.03,(u.low*.85+u.sky*.5)*1.25,where>.5?.5:smoothstep(rough,-rough,through(Q.x,Q.y,r.z,Q.w))*step(k,14.));if(on>0.&&r.y>0.){float h=(2.185-ay)/r.y,zz=x.z+r.z*h;rc+=vec3(1.,.90,.74)*on*(id==2.?.75:2.2)*smoothstep(id==2.?.42:.10+.12*(1.-gloss),.0,abs(abs(zz)-.70));}
      c=mix(c,rc*(metal>0.?a*1.15:vec3(1.)),sat(fr)*mix(.4,1.,ao));if(nl>0.)c+=q.light*pow(max(dot(r,q.L),0.),metal>0.?24.:20.+200.*gloss)*gloss*(metal>0.?.35:1.)*beam(x,q,P.w)*3.;}
  }
  reach=min(s,far);
  // dust in the sun
  if(fine>.5&&where<.5){float n=0.;vec3 v=vec3(0);float len=min(s,11.);for(int i=zero;i<12;i++){float k=(float(i)+dither)/12.;k=k*k*len;vec4 Q=at(o,d,k,from,tr);if(abs(Q.z)<W){Day u=day(Q.w);if(u.sun>.01)v+=u.light*beam(Q.xyz,u,Q.w)*(2.*sqrt(k/len)*len/12.)*(.75+.5*noise(Q.xy*3.+Q.w));}}
    c+=v*.040;}
  c=mix(c,(q.sky*.25+q.low*.18),(1.-exp(-max(s-4.,0.)*.014))*(where>1.5?.12:.6));
  return max(c,0.);
}
void main(){
  float di=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*mod(frame,64.),vec2(.06711056,.00583715))));
  vec2 p=(gl_FragCoord.xy*2.-size)/size.y;vec3 d=view*normalize(vec3(p*lens,-1.));dotX=view*vec3(2.*lens/size.y,0.,0.);dotY=view*vec3(0.,2.*lens/size.y,0.);
  vec2 tr;vec4 from=bend(d,tr);frag=vec4(render(vec3(0,me.yz),d,from,tr,di,150),1.);frag.a=reach;
}`
// The cloud is laid over it by a second one, which only has to know how far one can see. Two short ones are ready sooner than one long one
export const air=`layout(location=0) out vec4 frag;
uniform vec2 size;uniform mat3 view;uniform float lens;uniform float fine;uniform float frame;uniform sampler2D seen;
// how much sun gets through the windows on the right to a place in the film
float beam(vec3 p,Day q,float when){if(where>.5)return 0.;float s=(W-p.z)/q.L.z;vec3 w=p+q.L*s;if(ends>.5&&w.x<-1.33)return 0.;float soft=.012+.014*s,v=apart(w.x);return smoothstep(soft,-soft,through(w.x,w.y,1.,when))*(v<1.4?1.:smoothstep(-soft,soft,abs(w.y-1.275)-.018));}
// Under the hat: cloud, as in the garden of arches. It climbs out of the collar, turns about the upright, keeps to the shape
// of a head and goes in under the brim. It never quite fills it, and it never leaves
float under(vec3 p){vec3 q=(p-vec3(-.16,1.36,-.13))/vec3(.32,.44,.36),c=clamp(q,.02,.98);return texture(skull,c).r*.20-.10+length((q-c)*vec3(.32,.44,.36));}
vec4 drift(vec3 p,float t,float k){
  float r=length(p.xz-vec2(0.,.03));vec3 v=vec3(-(p.z-.03),0.,p.x)*(.55/(r*9.+.35))+vec3(0.,.075+.05*smoothstep(1.52,1.42,p.y),0.)+(texture(mist,p*1.3+vec3(0.,-t*.010,t*.004)).xyz-.5)*.16;
  float a=fract(t/5.5),b=fract(t/5.5+.5),w=1.-abs(2.*a-1.);
  return (mix(texture(mist,(p-v*b*5.5)*k+vec3(.37,.11,.71)),texture(mist,(p-v*a*5.5)*k),w)-.5)/sqrt(w*w+(1.-w)*(1.-w))+.5;}
float thick(vec3 p,float t,bool near){
  float d=max(under(p),(length(p.xz-vec2(0.,.005))-mix(.046,.16,smoothstep(1.492,1.560,p.y)))*.8);if(d>.06)return 0.;
  vec4 n=drift(p,t,2.6),m=vec4(.5);float e=d-.002+(n.r-.5)*.046+(n.g-.5)*.024;
  if(near){m=drift(p+(n.rgb-.5)*vec3(.075,.12,.075),t,6.1);e+=(m.g-.5)*.024+(m.b-.5)*.012;}
  float keep=smoothstep(.44,.66,texture(mist,vec3(p.x*1.25,p.y-t*.030,p.z*1.25+t*.012)).a*.72+n.b*.28+.11);
  float in_=smoothstep(.008,-.012,e)*mix(.34,1.,smoothstep(-.055,-.010,e))*mix(.25,1.,keep)*mix(.22,1.,smoothstep(.34,.66,n.r*.6+m.r*.4));
  float out_=smoothstep(.55,.82,n.b*.7+m.g*.4)*exp(-max(d,0.)/.018)*.16*keep*smoothstep(1.49,1.55,p.y);
  return max(in_,out_)*smoothstep(1.674,1.650,p.y)*smoothstep(1.37,1.40,p.y);}
const float STAYS=11.;
vec4 nobody(vec3 o,vec3 d,vec4 from,vec2 tr,float end,float dither){
  vec4 sum=vec4(0.,0.,0.,1.);if(gone>.5)return sum;
  float iy=1./(abs(d.y)<1e-4?1e-4:d.y),a=(1.28-o.y)*iy,b=(2.02-o.y)*iy,s=max(.05,min(a,b));end=min(end,max(a,b));if(s>=end)return sum;
  float S=abs(tr.y),across=mix(1.,max(length(d.yz),.05),S);s+=.010*dither/across;
  for(int i=zero;i<72;i++){if(s>end||sum.a<.02)break;
    vec4 P=at(o,d,s,from,tr);float t=clock_(P.w);if(t<BOARD){s+=max(.04,(BOARD-t)*B*.9);continue;}
    vec4 m=him(t);vec2 q=vec2(P.x-m.x,P.z-m.y),cs=vec2(cos(m.z),sin(m.z));vec3 p=vec3(cs.y*q.x-cs.x*q.y,P.y-low(m.y),cs.x*q.x+cs.y*q.y+.055);
    float far=length(p.xz-vec2(0.,.03))-.145,ds=.0095*(1.+s*.22)/across;
    // the thread
    float X=P.x+base,age=t-hourAt(X),lane=.05+.16*sin(age*.50+X*.3)*sat(age*.22),R=.070+.007*age,rise=min(1.55+.085*age,where>.5&&where<1.5?1.72:where>1.5?min(1.93,1.38+textureLod(radii,vec2(cut,.25),0.).r):1.93)+.03*sin(age*1.1),q2=length(vec2(P.y-rise,P.z-lane))-R,ago=max(.25-age,age-STAYS);
    if(X<FIRST+.02||X>LASTX||S<.02)ago=max(ago,9.);
    float skip=min(max(far,0.)/sqrt(1.+S*S*4.5*m.w),max(q2,ago*mix(PACE*.7,B*.9,S)));
    if(skip>.004){s+=max(skip*.9,ds);continue;}
    Day u=day(P.w);vec3 L=u.sun>.05?u.L:normalize(vec3(.15,.60,.62));L=vec3(cs.y*L.x-cs.x*L.z,L.y,cs.x*L.x+cs.y*L.z);
    float r=0.,tau=0.,brim=1.;bool head=far<=.004;
    if(head){for(int j=zero;j<3;j++){float h=thick(p+L*(j==0?0.:j==1?.022:.070),t,j==0);if(j==0){r=h;if(h<.004)break;}else tau+=h*(j==1?1.7:3.2);}brim=mix(.42,1.,smoothstep(1.655,1.565,p.y+.35*p.x));}
    if(r<.004&&q2<0.&&ago<0.){head=false;ds*=2.2;vec3 v=vec3(X*1.4,P.y*1.9-t*.05,P.z*1.9);vec4 n=texture(mist,v),k=texture(mist,v*2.7+n.rgb*.10);float f=n.r*.5+n.g*.3+k.b*.3;
      r=smoothstep(0.,-.09,q2)*smoothstep(.44,.72,f)*exp(-max(age,0.)*.16)*sat((age-.25)*3.)*.15*S;tau=.45*(1.-f);}
    if(r>=.003){float on=smoothstep(.02,.40,u.night)*lamps(P.w)*(where>.5?.25:1.),li=exp(-tau*1.15)*.75+exp(-tau*.30)*.25;li=mix(li,smoothstep(.10,.72,li),.6);
      vec3 c=(u.sky*1.05+u.low*.55)*(.34+.30*li)*brim+vec3(1.,.90,.74)*on*(.10+.62*li)*brim+vec3(.012,.014,.020);if(where>1.5)c=hourOf(developed(textureLod(strip,vec2(cut,.25),8.+coarse()).rgb),P.w,-1.,0.)*(.55+1.6*li)*brim+vec3(.010,.012,.018);else if(u.sun>.01)c+=u.light*(where>.5?.30:beam(P.xyz,u,P.w))*li*brim*4.2;
      float al=1.-exp(-r*ds*100.*across*smoothstep(.10,.55,s));sum.rgb+=sum.a*al*c*vec3(.88,.87,.84);sum.a*=1.-al;}
    s+=ds;}
  return sum;}
void main(){
  float di=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*mod(frame,64.),vec2(.06711056,.00583715))));
  vec2 p=(gl_FragCoord.xy*2.-size)/size.y;vec3 d=view*normalize(vec3(p*lens,-1.));vec2 tr;vec4 from=bend(d,tr);vec4 c=texelFetch(seen,ivec2(gl_FragCoord.xy),0),v=nobody(vec3(0,me.yz),d,from,tr,c.a,di);
  frag=vec4(c.rgb*v.a+v.rgb,1.);
}`
