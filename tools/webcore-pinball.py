# python tools/webcore-pinball.py : the table of the pinball game, one pixel for one pixel, in forty colours -> public/webcore/pinball.png
# What moves or lights up is drawn while it is played (src/webcoreGames.js); the rails here lie where that file has its walls.
import math,os
import numpy as np
from PIL import Image
W,H=196,200;OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public/webcore/pinball.png')
hx=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],float)
im=np.zeros((H,W,3));Y,X=np.mgrid[0:H,0:W];B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16+1/32;BAY=B[Y%4,X%4];rng=np.random.default_rng(7)
def ramp(v,cols,mask=None):   # a run of colours with a woven edge between two of them
    v=np.clip(v,0,.9999)*(len(cols)-1);i=v.astype(int);i=i+((v-i)>BAY);C=np.array([hx(c) for c in cols])[np.clip(i,0,len(cols)-1)]
    if mask is None:im[:]=C
    else:im[mask]=C[mask]
def px(x,y,c):
    x,y=int(round(x)),int(round(y))
    if 0<=x<W and 0<=y<H:im[y,x]=hx(c)
def fill(m,c):im[m]=hx(c)
def sprite(rows,x,y,pal):
    for j,r in enumerate(rows):
        for i,ch in enumerate(r):
            if ch in pal:px(x+i,y+j,pal[ch])
def seg(a,b):   # how far each pixel is from a line
    ax,ay,bx,by=*a,*b;dx,dy=bx-ax,by-ay;t=np.clip(((X-ax)*dx+(Y-ay)*dy)/(dx*dx+dy*dy+1e-9),0,1);return np.hypot(X-ax-t*dx,Y-ay-t*dy)
way=lambda pts:np.min([seg(p,q) for p,q in zip(pts,pts[1:])],0)
inside=((Y>=66)&(X>=3)&(X<=127))|((Y<66)&(np.hypot(X-65,Y-66)<=62))
# ---- the sky, from deep night to the last light over the clouds
ramp(Y/150,['#0b0726','#140c3c','#24125c','#3e1a7c','#6a2a94','#a83e98','#e8688c','#ffa878'])
for _ in range(120):
    x,y=rng.integers(3,128),int(110*rng.random()**1.5)+3;px(x,y,['#8a78d8','#c8bcff','#5a48a8'][rng.integers(3)])
for x,y in((24,40),(104,30),(66,22),(30,84),(94,96),(18,64),(108,70)):
    px(x,y,'#ffffff');[px(x+a,y+b,'#a898f0') for a,b in((1,0),(-1,0),(0,1),(0,-1))]
# a moon with a face of craters
r=np.hypot(X-98,Y-108);m=r<11;ramp(.5+((98-X)+(108-Y))/30,['#7a4ea8','#c88ac8','#ffd0c0','#fff4dc'],m)
for x,y,q in((101,111,2.2),(95,113,1.4),(102,104,1.5)):fill((np.hypot(X-x,Y-y)<q)&m,'#d89cc0')
# the sea of clouds: three banks, each a row of heaps, lit from the moon's side
for base,amp,seed,cols in((134,7,3,['#5a2a8c','#8a4aa8','#c878b8','#f0a8b8']),(150,9,5,['#46207c','#7440a4','#b46cc0','#e8a4cc']),(170,11,8,['#2c1460','#543090','#8c58bc','#c89ae0'])):
    g=np.random.default_rng(seed);top=np.full((H,W),999.);shade=np.zeros((H,W));x=-4
    while x<134:
        q=g.uniform(.55,1)*amp;y=base+g.uniform(-2,3);d=np.hypot(X-x,(Y-y)*1.1);n=d<q;v=.55+((x-X)*-.35+(y-Y)*1.)/(2*q);shade[n]=np.maximum(shade[n],v[n]);top[n]=0;x+=q*.95
    m=((top==0)|(Y>base+2))&(X<129);shade[(top!=0)]=.35-.02*(Y[(top!=0)]-base);ramp(shade,cols,m)
    if base==150:   # the train goes between them, windows lit
        y0=151
        for c in range(4):
            x0=16+c*25;fill((X>=x0)&(X<x0+23)&(Y>=y0)&(Y<y0+10),'#1c1040');fill((X>=x0+1)&(X<x0+22)&(Y==y0),'#8a68c8');fill((X>=x0)&(X<x0+23)&(Y==y0+7),'#e85a90')
            for k in range(4):fill((X>=x0+2+k*5)&(X<x0+6+k*5)&(Y>=y0+2)&(Y<y0+6),'#ffd880');fill((X==x0+2+k*5)&(Y>=y0+2)&(Y<y0+6),'#fff6d0')
            fill((X>=x0+23)&(X<x0+25)&(Y>=y0+5)&(Y<y0+8),'#0c0620')
        fill((X>=116)&(X<119)&(Y>=y0+3)&(Y<y0+9),'#1c1040');px(118,y0+5,'#ffffff');[px(119+i,y0+5,'#ffe8a0') for i in range(0,6,2)]
# ---- printed on the wood: a ring of lamps round a violet, and arrows
cx,cy=59,116;r=np.hypot(X-cx,Y-cy);fill((r<21.5)&(r>=20.2),'#8a78f0');fill(r<20.2,'#160c44');fill((r<20.2)&((X+Y)%4==0)&(r>13),'#241466')
for i in range(12):
    a=i*math.pi/6;x,y=cx+17*math.cos(a),cy+17*math.sin(a);fill(np.hypot(X-x,Y-y)<1.9,'#4a3aa0' if i%2 else '#8a3a78');px(x,y,'#b8a8ff' if i%2 else '#ff9ac8')
for i,(a,k) in enumerate(((-.62,6.6),(math.pi+.62,6.6),(.45,6.2),(math.pi-.45,6.2),(math.pi/2,7.2))):
    x,y=cx+k*math.cos(a),cy+k*math.sin(a);d=np.hypot(X-x,Y-y)/(5.6 if i<4 else 6.2);fill(d<1.14,'#2c1070');ramp(.95-d*.55+((x-X)+(y-Y))*.02,['#5a2ac0','#7e48e8','#a87aff','#d8c0ff'],d<1)
fill(np.hypot(X-cx,Y-cy)<2.4,'#ffb020');px(cx-1,cy-1,'#fff2a0');px(cx,cy-1,'#fff2a0')
for dx in(-3,0,3):px(cx+dx,cy+4+(dx==0),'#2c1070')
def arrow(x,y,c,l):sprite(['...#...','..#o#..','.#ooo#.','#ooooo#','###o###','..#o#..','..###..'],x-3,y-3,{'#':'#1a0c40','o':c});px(x-1,y-1,l)
for x,y,c,l in((28,64,'#ff5a8c','#ffd0e0'),(61,64,'#ffc840','#fff4c0'),(96,64,'#48d8d0','#d8fff8'),(20,112,'#48d8d0','#d8fff8'),(99,132,'#ff5a8c','#ffd0e0')):arrow(x,y,c,l)
# lights in the lanes under the arch
for x,y in((22,30),(47,16),(66,12),(85,17),(104,27)):fill(np.hypot(X-x,Y-y)<2.6,'#1a0c40');fill(np.hypot(X-x,Y-y)<1.8,'#ffc840');px(x-1,y-1,'#ffffff')
# the way to the drain
for k,c in enumerate(['#ff5a8c','#ff8a4a','#ffc840']):
    d=np.abs(X-59.5)*.62+(199-Y);m=(d<24-k*7)&(d>=20-k*7)&(X<118);fill(m,c);fill(m&((X+Y)%2==0)&(d<21.4-k*7),'#a02868')
# ---- outside the table: dark wood, with grain and screws
o=~inside|(X<3)|(X>127);v=.45+.35*np.sin(Y*.9+np.sin(X*.33)*2.4)*np.cos(X*.21);ramp(v,['#1c0a20','#34122c','#54203a','#7a3444'],o&(X<131))
for x,y in((7,6),(123,6)):fill(np.hypot(X-x,Y-y)<3,'#120616');fill(np.hypot(X-x,Y-y)<2.2,'#c8c8dc');fill((np.hypot(X-x,Y-y)<2.2)&(X-x==y-Y),'#50506c')
# rails: a dark edge, steel, and a line of light on the upper left
def rail(pts,cols=('#0a0418','#6a70a0','#c4cce8','#ffffff'),w=1.6):
    d=way(pts);fill(way([(x+1.6,y+2.2) for x,y in pts])<w+.4,'#0c0626');fill(d<w+1,cols[0]);fill(d<w,cols[1]);fill(way([(x-.5,y-.5) for x,y in pts])<w-.7,cols[2]);fill(way([(x-.8,y-.8) for x,y in pts])<.45,cols[3])
arch=[(65+62*math.cos(math.pi+i/44*math.pi),66+62*math.sin(math.pi+i/44*math.pi)) for i in range(45)]
rail([(3,148),(3,66)]+arch+[(127,199)]);rail([(3,148),(36,172)]);rail([(116,199),(116,73)]);rail([(116,148),(83,172)]);rail([(41,8),(37,21)])
# slings: rubber round a coloured plate
for p in([(14,122),(14,140),(30,152)],[(105,122),(105,140),(89,152)]):
    (ax,ay),(bx,by),(qx,qy)=p;s=lambda x0,y0,x1,y1:(x1-x0)*(Y-y0)-(y1-y0)*(X-x0);a,b,c=s(ax,ay,bx,by),s(bx,by,qx,qy),s(qx,qy,ax,ay);m=((a>=0)&(b>=0)&(c>=0))|((a<=0)&(b<=0)&(c<=0))
    ramp((Y-122)/32,['#ffd860','#ff9a3a','#f0503a','#a82850'],m);d=way(p+[p[0]]);fill(d<1.9,'#1a0820');fill(d<1.2,'#f4f0ff');[(fill(np.hypot(X-x,Y-y)<2.3,'#1a0820'),fill(np.hypot(X-x,Y-y)<1.5,'#c4cce8')) for x,y in p]
# the plunger's lane
fill((X>=119)&(X<=124)&(Y>74),'#120830');fill((X>=119)&(X<=124)&(Y>74)&(Y%6==0),'#2c1a5c')
for y in range(190,199,2):fill((X>=120)&(X<=123)&(Y==y),'#c4cce8')
# ---- the board beside it
fill(X>=131,'#0a0418')
def frame(x0,y0,x1,y1,c='#07030f'):
    m=(X>=x0)&(X<=x1)&(Y>=y0)&(Y<=y1);fill(m,'#4a4a78');fill(m&((X==x0)|(Y==y0)),'#d0d0f0');fill(m&((X==x1)|(Y==y1)),'#20203c');fill((X>x0+1)&(X<x1-1)&(Y>y0+1)&(Y<y1-1),c)
frame(133,2,193,64);q=(X>134)&(X<192)&(Y>3)&(Y<63);ramp((Y-4)/62,['#0b0726','#24125c','#6a2a94','#e8688c','#ffc890'],q)
for _ in range(26):px(rng.integers(136,191),rng.integers(5,34),'#d8ccff')
r=np.hypot(X-178,Y-17);ramp(.6+((178-X)+(17-Y))/18,['#c88ac8','#ffd0c0','#fff4dc'],(r<7)&q)
for x,y,k in((138,56,7),(149,58,9),(162,57,8),(175,58,9),(188,56,7)):d=np.hypot(X-x,(Y-y)*1.1);ramp(.5+(y-Y)/(2*k),['#7440a4','#b46cc0','#f0a8c8','#ffe4e4'],(d<k)&q)
# an engine that comes towards one, small round face, one lamp
t=lambda c,x0,y0,x1,y1:fill((X>=x0)&(X<=x1)&(Y>=y0)&(Y<=y1),c)
t('#120830',147,24,171,52);t('#5a34a8',148,25,170,51);t('#7e54d0',148,25,170,28);t('#3a1c78',167,25,170,51);t('#120830',151,30,158,38);t('#120830',160,30,167,38);t('#ffe08a',152,31,157,37);t('#ffe08a',161,31,166,37);t('#fff8d8',152,31,153,37);t('#fff8d8',161,31,162,37);t('#e85a90',148,41,170,43);t('#120830',155,45,163,50);t('#ffffff',157,46,161,49);t('#120830',150,52,168,54);t('#120830',152,22,166,23)
fill((np.abs(X-159)<3+(Y-51)*.0)&(Y==55),'#120830')
frame(133,67,193,95);frame(133,98,193,112);frame(133,115,193,197,'#120830');fill((X>135)&(X<191)&(Y>117)&(Y<195)&((X+Y)%6==0),'#1e1048')
Image.fromarray(im.astype('uint8')).quantize(64,dither=Image.Dither.NONE).save(OUT,optimize=True);print(os.path.getsize(OUT))
