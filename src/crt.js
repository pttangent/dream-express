import * as T from 'three'
import {ORDER} from './tape.js'
import {wave} from './signal.js'
// All the pictures are one mesh. Every corner knows which set it belongs to, and what that set shows.
export function screens(list,{atlas,feeds,glass,mobile}){
  const P=[],N=[],U=[],A=[],B=[],D=[],I=[],nx=12,ny=9,v=new T.Vector3(),q=new T.Matrix3()
  list.forEach((s,k)=>{
    const [x,y,z0,w0,h0]=s.screen,z=z0-.004,w=w0+.016,h=h0+.016,base=P.length/3;q.getNormalMatrix(s.at)
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const a=i/nx*2-1,b=j/ny*2-1;v.set(x+a*w/2,y+b*h/2,z+s.bulge*(1-.55*a*a-.45*b*b)).applyMatrix4(s.at);P.push(v.x,v.y,v.z)
      v.set(a*.20,b*.16,1).normalize().applyMatrix3(q).normalize();N.push(v.x,v.y,v.z);U.push(i/nx,j/ny);A.push(k,s.group,s.show,s.kind==='pvm'?1:0);B.push(s.seed,s.feed||0);D.push(w*s.size)
    }
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const o=base+j*(nx+1)+i;I.push(o,o+1,o+nx+2,o,o+nx+2,o+nx+1)}
  })
  const g=new T.BufferGeometry();for(const [n,l,c] of [['position',P,3],['normal',N,3],['uv',U,2],['aSet',A,4],['aMore',B,2],['aWide',D,1]])g.setAttribute(n,new T.Float32BufferAttribute(l,c));g.setIndex(I)
  const life=new T.DataTexture(new Float32Array(list.length*4).fill(0).map((_,i)=>i%4?0:1),list.length,1,T.RGBAFormat,T.FloatType);life.needsUpdate=true
  const sheet=new T.CanvasTexture(atlas.canvas);sheet.colorSpace=T.SRGBColorSpace;sheet.generateMipmaps=false;sheet.minFilter=T.LinearFilter
  const u={sheet:{value:sheet},life:{value:life},t:{value:0},still:{value:0},tune:{value:new T.Vector3(1,1,0)},live:{value:feeds.live},late:{value:feeds.late},fond:{value:feeds.fond||null},back:{value:0},lateOn:{value:0},gain:{value:1},jolt:{value:0},room:{value:glass.front},rear:{value:glass.back},shine:{value:new T.Vector2(1,1)}}
  const m=new T.ShaderMaterial({name:'all the pictures',uniforms:u,defines:mobile?{TAPS:5,STEP:'.3333'}:{TAPS:8,STEP:'.25'},
    vertexShader:`attribute vec4 aSet;attribute vec2 aMore;attribute float aWide;varying vec2 v;varying vec4 s;varying vec3 more;varying vec3 at,n;void main(){v=uv;s=aSet;more=vec3(aMore,aWide);vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`precision highp float;float sq(float x){return x*x;}varying vec2 v;varying vec4 s;varying vec3 more;varying vec3 at,n;uniform sampler2D sheet,life,live,late,fond;uniform float back;uniform samplerCube room,rear;uniform float t,still,lateOn,gain,jolt;uniform vec3 tune;uniform vec2 shine;
      float mode,hold,moment,since;vec3 pic(vec2 q);
      ${wave}
      vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
      // a set that has nothing of one's own to show has something else on; no two alike
      vec3 other(vec2 q,float k,float d,float t){
        float w=mod(k,9.);vec2 c=q*2.-1.;
        if(w<1.){float b=floor(q.x*7.);vec3 a=b<1.?vec3(.75):b<2.?vec3(.75,.7,.02):b<3.?vec3(.02,.7,.7):b<4.?vec3(.03,.65,.05):b<5.?vec3(.65,.03,.6):b<6.?vec3(.65,.02,.02):vec3(.03,.04,.6);return q.y<.28?vec3(floor(q.x*9.)/11.):a;}
        if(w<6.){float o=length(c*vec2(1.33,1.)),a=fract(atan(c.x,c.y)/6.2832-t*.12+d);vec3 z=vec3(.50,.49,.44)*(.55+.45*step(a,.5));z*=1.-.85*smoothstep(.02,.0,abs(o-.72));z*=1.-.85*smoothstep(.02,.0,abs(o-.58));z*=1.-.85*step(min(abs(c.x),abs(c.y)),.008);return z;}
        return vec3(.60,.66,.72)*pow(rnd(floor(q*vec2(300.,220.))+floor(t*30.)*vec2(17.,31.)),1.7)*1.6;}
      bool snow(){return more.y<.5&&(mode>.5&&mode<1.5||more.x>.955||since<.15&&mode>1.5);}   // between two pictures there is a little snow
      vec3 pic(vec2 q){
        if(more.y>2.5)return texture2D(fond,clamp(q,.004,.996)).rgb;
        if(more.y>1.5)return lateOn>.5?texture2D(late,clamp(q,.004,.996)).rgb*1.6:vec3(.02,.03,.05);
        // the one with the camera: its three knobs
        if(more.y>.5){float y=fract(q.y+tune.z);vec3 a=texture2D(live,vec2(q.x,y)).rgb*.95*tune.x;a=mix(vec3(dot(a,vec3(.3,.6,.1))),a,tune.y);return a*(1.-smoothstep(.035,.02,abs(y))*step(.001,abs(tune.z)))+vec3(.02)*(tune.x-1.);}
        if(snow())return other(q,8.,.5,t);
        float line=s.y+(mode>2.5?${ORDER.length}.:mode>1.5?${2*ORDER.length}.:0.);vec2 p=(vec2(moment,${3*ORDER.length-1}.-line)+clamp(q,.004,.996))/vec2(16.,${3*ORDER.length}.);return texture2D(sheet,p).rgb;}
      void main(){
        vec4 l=texture2D(life,vec2((s.x+.5)/${list.length}.,.5));float on=l.r;mode=l.g;since=t-l.b;float ill=step(.86,more.x)*step(more.x,.955)*step(more.y,.5);
        // each keeps to its own moment, and now and then to the one after it; one that has been turned stays where it is
        hold=(t-still)*.22+more.x*9.;moment=mod(s.z+(mode<.5&&rnd(vec2(floor(hold),s.x))<.30?1.:0.),16.);float cut=mode<.5?fract(hold)/.22:since;   // seconds since it last changed
        // when it is switched off the picture falls in to a line, and the line to a point
        vec2 c=v*2.-1.,fit=vec2(mix(.012,1.,smoothstep(.0,.42,on)),mix(.007,1.,smoothstep(.34,1.,on)));vec2 k=c/fit;float inside=step(abs(k.x),1.)*step(abs(k.y),1.)*step(.001,on);
        // tape, or aerial, or a good line: what sort of trouble it has
        float f=floor(t*29.97),sort=more.y>.5?2.:rnd(vec2(s.x,9.)),tape_=step(sort,.62),air=step(.62,sort)*step(sort,.90),rows=s.w>.5?288.:240.;rows*=clamp(more.z/.62,.62,1.);
        // the glass is round, and the picture on it is a little larger than the opening
        vec2 q=k*(1.+.030*dot(k.yx,k.yx)*.6)*.965*.5+.5;float row=floor(q.y*rows),from=1.-q.y;
        // no two lines begin at quite the same place. At the top the picture leans, at the foot the heads change over
        float roll=fract(from+t*(.045+.08*more.x)+more.x),band=exp(-sq((roll-.86)*30.))*step(.45,more.x)*tape_,foot=smoothstep(.040,.026,q.y)*tape_,shake=step(more.y,2.5)*jolt*(.5+rnd(vec2(floor(row/6.),f)))+smoothstep(.22,.0,cut)*.35*tape_;
        q.x+=(rnd(vec2(f,row))-.5)*(.0016+.0030*tape_+.040*band+.030*foot+.16*shake)+.0022*tape_*sin(row*.11+t*2.7)+.020*tape_*exp(-from*42.)*(.6+.4*sin(t*1.7+s.x))+.05*foot*(.6+.4*sin(t*31.));
        q.x+=ill*(rnd(vec2(f,floor(row/3.)))-.5)*.10*step(.55,fract(v.y*3.+t*.31))+ill*.05*sin(v.y*9.+t*3.);q.y=mix(q.y,fract(q.y+ill*t*.13),ill);q.y=fract(q.y+smoothstep(.12,.0,cut)*.09*tape_);
        // one of them comes in better than all the others; only while it is wound back does it tear
        float good=step(2.5,more.y),torn=good*back*exp(-sq((fract(from*1.5+t*1.9)-.5)*7.));q.x+=torn*(.05+.09*(rnd(vec2(f,row))-.5));
        bool plain=snow();Way way=Way(plain?0.:good>.5?.006+.5*torn:.035+.10*air+.045*tape_+.9*band+.8*foot+.30*ill,air*(.16+.14*sin(t*.4+s.x)),tape_>.5?1.15:.45,tape_*.85+.25);
        vec3 a=receive(q,rows,s.w>.5?190.:tape_>.5?118.:150.,f,way,fwidth(v.x));
        // where the tape has lost its coat
        float drop=step(.9988,rnd(vec2(row,f+s.x)))*tape_*step(rnd(vec2(row,f+3.)),q.x)*step(q.x,rnd(vec2(row,f+3.))+.10);a=mix(a,vec3(.85),drop*float(!plain));
        // tubes age: some have gone blue, some brown, one or two have lost their colour
        float old=rnd(vec2(s.x,3.));vec3 warm=old<.16?vec3(.72,.95,1.25):old<.28?vec3(1.2,.98,.70):old<.35?vec3(.80,1.12,.86):vec3(.94,1.,1.10);if(good>.5)warm=vec3(1.10,1.,.90);a*=warm;if(old>.93&&more.y<.5)a=vec3(dot(a,vec3(.3,.6,.1)))*vec3(.85,1.,1.1);
        a=max(a,0.)*1.12+vec3(.008,.010,.014);a*=.965+.035*sin(6.2832*(from*.9+t*.37+more.x));   // the mains, going slowly through it
        a=drawn(a,v,rows,more.z*(s.w>.5?620.:430.),s.w>.5?0.:1.,f);
        float rim=length(pow(abs(c)*1.022,vec2(8.))),soft_=max(.05,fwidth(rim)*1.6),edge=sqrt(smoothstep(1.-soft_,1.,rim));vec3 glow=a*(1.-.30*dot(c,c))*(1.32+4.*sq(1.-on))*mix(gain,1.,good)*inside+vec3(.6,.8,1.)*8.*inside*step(on,.36)*step(.001,on);
        // it is behind a finger of grey glass, and the glass has the room in it
        vec3 e=normalize(cameraPosition-at),nn=normalize(n),rf=reflect(-e,nn);float F=.040+.85*pow(1.-max(0.,dot(e,nn)),5.);vec3 back=mix(textureCube(room,vec3(-rf.x,rf.yz)).rgb*shine.x,textureCube(rear,vec3(-rf.x,rf.yz)).rgb*shine.y,step(at.z,-5.));
        vec3 dust=vec3(.0024,.0025,.0026)*(.4+.6*soft(v*vec2(7.,5.)+s.x));
        gl_FragColor=vec4(mix(glow*(1.-F),vec3(.0016),edge)+back*F+dust*gain,1.);}`})
  const mesh=new T.Mesh(g,m);mesh.name='pictures';mesh.frustumCulled=false
  return {mesh,u,life,set(k,x,m,since=-9){life.image.data[4*k]=x;life.image.data[4*k+1]=m;life.image.data[4*k+2]=since;life.needsUpdate=true}}
}
// The great one. What is on it is drawn small, as it would have come over the air, and then shown like all the others
export function great({w,h,y,z,bulge,glass,mobile}){
  const small=new T.WebGLRenderTarget(320,240,{depthBuffer:false,type:T.HalfFloatType}),flat=new T.OrthographicCamera(-1,1,1,-1,0,1),stage=new T.Scene()
  const u={t:{value:0},on:{value:1},near:{value:0},roll:{value:0},after:{value:0},gain:{value:1},sky:{value:small.texture},room:{value:glass.front},shine:{value:1}}
  stage.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({name:'sky',uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 v;uniform float t;
      float r(vec2 q){vec3 p=fract(q.xyx*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 q=v;float a=0.,z=.5;vec2 p=vec2(q.x*3.1+t*.028,q.y*(3.2+2.2*(1.-q.y))+1.7);for(int i=0;i<6;i++){a+=soft(p)*z;p=mat2(.8,.6,-.6,.8)*p*2.03+11.;z*=.52;}
        vec3 c=mix(vec3(.46,.62,.80),vec3(.09,.23,.55),smoothstep(.0,1.,q.y));float k=smoothstep(.44,.66,a+.10*(.5-q.y));gl_FragColor=vec4(mix(c,mix(vec3(.42,.47,.56),vec3(.95,.92,.88),smoothstep(.45,.75,a)),k),1.);}`})))
  const m=new T.ShaderMaterial({name:'the great screen',uniforms:u,defines:mobile?{TAPS:5,STEP:'.3333'}:{TAPS:8,STEP:'.25'},
    vertexShader:'varying vec2 v;varying vec3 at,n;void main(){v=uv;vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`precision highp float;float sq(float x){return x*x;}varying vec2 v;varying vec3 at,n;uniform float t,near,on,roll,after,gain,shine;uniform sampler2D sky;uniform samplerCube room;
      vec3 pic(vec2 q){float y=fract(q.y);return texture2D(sky,vec2(clamp(q.x,.002,.998),y)).rgb*(1.-smoothstep(.030,.018,abs(fract(q.y+.5)-.5))*step(.001,abs(roll)));}
      ${wave}
      void main(){vec2 c=v*2.-1.;
        vec2 fit=vec2(mix(.010,1.,smoothstep(0.,.42,on)),mix(.005,1.,smoothstep(.34,1.,on))),k=c/fit;float inside=step(abs(k.x),1.)*step(abs(k.y),1.)*step(.001,on),rows=168.;
        float f=floor(t*29.97);vec2 q=k*(1.+.018*dot(k.yx,k.yx))*.975*.5+.5;float row=floor(q.y*rows),beat=fract(t*.137),slip=step(.86,beat)*step(beat,.872);
        // every so often it goes back a moment
        q.x+=slip*.05*(.4+.6*rnd(vec2(floor(row/9.),f)))+(rnd(vec2(f,row))-.5)*.0016+.0012*sin(row*.13+t*2.1)+.012*exp(-(1.-q.y)*46.);q.y+=slip*.16+roll;
        float band=exp(-sq((fract(1.-v.y+t*.061)-.86)*34.));q.x+=(rnd(vec2(f+9.,row))-.5)*.02*band;
        vec3 a=receive(q,rows,150.,f,Way(.055+.55*band,.10,.8,.55),fwidth(v.x));
        a=a*1.06*vec3(.96,1.,1.07)+vec3(.010,.013,.018);a*=.96+.04*sin(6.2832*((1.-v.y)*.9+t*.29));a=drawn(a,v,rows,330.,1.,f);
        float rim=length(pow(abs(c)*1.02,vec2(8.))),soft_=max(.04,fwidth(rim)*1.6),edge=sqrt(smoothstep(1.-soft_,1.,rim));
        vec3 glow=a*(1.-.22*dot(c,c))*1.5*gain*inside+vec3(.7,.85,1.)*7.*inside*step(on,.36)*step(.001,on);
        vec3 e=normalize(cameraPosition-at),nn=normalize(n),rf=reflect(-e,nn);float F=.042+.85*pow(1.-max(0.,dot(e,nn)),5.);vec3 back=textureCube(room,vec3(-rf.x,rf.yz)).rgb*shine;
        // under it is grey glass; when the sky has gone it goes on shining a little
        vec3 dark=vec3(.0020,.0024,.0027)+after*vec3(.030,.052,.060)*(1.-.5*dot(c,c));
        gl_FragColor=vec4(mix(glow+dark,vec3(.0012),edge)+back*F,1.);}`})
  const g=new T.PlaneGeometry(w,h,36,28),p=g.attributes.position,q=g.attributes.normal;for(let i=0;i<p.count;i++){const a=p.getX(i)/(w/2),b=p.getY(i)/(h/2);p.setZ(i,bulge*(1-.55*a*a-.45*b*b));const l=Math.hypot(a*.13,b*.12,1);q.setXYZ(i,a*.13/l,b*.12/l,1/l)}
  const mesh=new T.Mesh(g,m);mesh.position.set(0,y,z);mesh.rotation.y=Math.PI;mesh.name='the great screen'
  return {mesh,u,draw(r){const o=r.getRenderTarget();r.setRenderTarget(small);r.render(stage,flat);r.setRenderTarget(o)},dispose(){small.dispose()}}
}
