// What a picture goes through before one sees it on a set. It is made into one wave, as it was sent: brightness, and the colour
// riding on it at a fixed beat, turned half way round from line to line. The wave is disturbed, and only then taken apart again.
// What is wrong with old pictures is what is left over: dots that crawl along the edges of colours, colours that come late and run,
// rainbows in fine cloth, an echo to the right of everything.
export const wave=`
  float rnd(vec2 q){vec3 p=fract(q.xyx*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
  float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1,1)),f.x),f.y);}
  vec3 split(vec3 c){c=pow(max(c,0.),vec3(.4545));return vec3(dot(c,vec3(.299,.587,.114)),dot(c,vec3(.596,-.274,-.322)),dot(c,vec3(.211,-.523,.312)));}
  vec3 join(vec3 q){vec3 c=vec3(q.x+.956*q.y+.621*q.z,q.x-.272*q.y-.647*q.z,q.x-1.106*q.y+1.703*q.z);return pow(max(c,0.),vec3(2.35));}
  // how it came: bad = noise on the wave, echo = how much arrives twice, late = by how many beats the colour lags, crisp = the recorder's sharpening
  struct Way{float bad,echo,late,crisp;};
  // -> the picture at q. BEATS to a line, ROWS lines; px is how much of the picture one pixel covers
  vec3 receive(vec2 q,float ROWS,float BEATS,float f,Way w,float px){
    float row=floor(q.y*ROWS),y=(row+.5)/ROWS,X=q.x*BEATS;
    if(px*BEATS>1.1){            // too far away for that: the colour is only soft, and late
      vec3 a=split(pic(vec2(q.x,q.y))),b=split(pic(vec2(q.x-(w.late+.9)/BEATS,q.y))),c=split(pic(vec2(q.x-(w.late-.9)/BEATS,q.y)));
      a.yz=(b.yz+c.yz)*.5;a.x+=w.echo*(b.x-.4)*.5+(rnd(vec2(floor(q.x*260.),row+f*7.))-.5)*w.bad*.8;return join(a);}
    float turn=3.14159265*(row+f),Y=0.,W=0.,N=0.,M=0.;vec2 C=vec2(0.);float S=0.;
    for(int k=-TAPS;k<=TAPS;k++){
      float o=float(k)*STEP,x=(X+o)/BEATS,a=6.2831853*(X+o)+turn;vec3 c=split(pic(vec2(x,y)));
      float s=c.x+(c.y*cos(a)+c.z*sin(a));
      if(w.echo>0.)s+=w.echo*(split(pic(vec2(x-.034,y))).x-.42);
      s+=(rnd(vec2(floor((X+o)*3.),row*1.7+f*13.))-.5)*w.bad;
      float wy=max(0.,1.-abs(o)*1.05),wide=exp(-o*o*.9),wc=exp(-(o+w.late)*(o+w.late)*.55);
      Y+=s*wy;W+=wy;M+=s*wide;N+=wide;C+=s*vec2(cos(a),sin(a))*wc;S+=wc;}
    Y/=W;M/=N;return join(vec3(Y+w.crisp*(Y-M),2.*C/S));}
  // How the beam draws it: rows of light, thicker where it is bright, and stripes of three colours on the glass. From further off
  // than one could tell the rows apart one still sees that there are some, as in a photograph of a set
  vec3 drawn(vec3 c,vec2 v,float ROWS,float stripes,float slot,float f){
    float p=fwidth(v.y)*ROWS,o=max(0.,log2(p*3.1)),a=floor(o),k=o-a,l=clamp(dot(c,vec3(.3,.6,.1)),0.,1.);float g=0.;
    for(int i=0;i<2;i++){float n=ROWS/exp2(a+float(i)),d=fract(v.y*n+(i==0?.0:.0)+.25*mod(f,2.)*step(o,.01))-.5,s=mix(.20,.36,l);float r=exp(-d*d/(2.*s*s))/(s*2.5066);r=mix(1.,r,smoothstep(14.,34.,n)*(a+float(i)<.5?.80:.52));g+=r*(i==0?1.-k:k);}
    c*=g;
    float t=fwidth(v.x)*stripes,near=1.-smoothstep(.22,.5,t);if(near>0.){vec3 h=.5+.5*cos(6.2831853*(v.x*stripes-vec3(0.,.3333,.6667)));h=h*h*1.55+.24;float gap=slot>0.?smoothstep(.02,.16,abs(fract(v.y*ROWS*.75+.5*mod(floor(v.x*stripes),2.))-.5)*1.1):1.;c*=mix(vec3(1.),h*mix(1.,gap,.55),near);}
    return c;}
`
