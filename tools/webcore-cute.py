# python tools/webcore-cute.py : three small pictures one kept in those days, each in a window of its own, two frames to a picture as
# a moving one had. They take the place of three of the old windows on the wall while one is in her room (webcoreStacks.js). And the picture that stands at the top of her page before the hands do. All drawn here, nobody's figures among them.
# One sheet for every language: public/webcore/cute.png, places in src/webcoreCute.json.
import json,math,os,random
from PIL import Image,ImageDraw,ImageFont
HERE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
INK,DARK='#2a1438','#000000'
def font(n,s):
    for p in ('C:/Windows/Fonts/','/System/Library/Fonts/Supplemental/'):
        for q in n:
            if os.path.exists(p+q):return ImageFont.truetype(p+q,s)
    return ImageFont.load_default()
BOLD=font(['timesbd.ttf','Times New Roman Bold.ttf'],12)
def bevel(d,b,up=True,fill='#c0c0c0'):
    x0,y0,x1,y1=b;d.rectangle(b,fill=fill);a,c=('#ffffff','#808080') if up else ('#808080','#ffffff')
    d.line([x0,y1,x0,y0,x1,y0],fill=a);d.line([x0,y1,x1,y1,x1,y0],fill=c)
def window(w,h,title,a,b,paint,frame):
    W,H=w+8,h+27;im=Image.new('RGB',(W,H));d=ImageDraw.Draw(im);d.fontmode='1';bevel(d,[0,0,W-1,H-1])
    for x in range(3,W-3):t=(x-3)/(W-6);d.line([x,3,x,20],fill=tuple(int(p+(q-p)*t) for p,q in zip(a,b)))
    d.text((7,5),title,font=BOLD,fill='#ffffff')
    for i in range(2):
        x=W-18-i*16;bevel(d,[x,5,x+13,18])
        if i==0:
            for k in range(7):d.point([(x+3+k,8+k),(x+4+k,8+k),(x+9-k,8+k),(x+10-k,8+k)],fill=DARK)
        else:d.rectangle([x+3,14,x+8,15],fill=DARK)
    bevel(d,[3,22,W-4,H-4],False);p=Image.new('RGB',(w,h));q=ImageDraw.Draw(p);q.fontmode='1';paint(p,q,w,h,frame);im.paste(p,(4,23));return im
# ---- strokes: everything has a dark edge two pixels wide, as things drawn with a mouse had
def el(d,x,y,rx,ry,c,e=INK,w=2):d.ellipse([x-rx,y-ry,x+rx,y+ry],fill=c,outline=e,width=w)
def po(d,p,c,e=INK,w=2):
    d.polygon(p,fill=c)
    if e:d.line(p+[p[0],p[1]],fill=e,width=w,joint='curve')
def rot(p,x,y,a,s=1):c,q=math.cos(a)*s,math.sin(a)*s;return [(x+u*c-v*q,y+u*q+v*c) for u,v in p]
def spark(d,x,y,s,c='#ffffff'):
    for k in range(-s,s+1):
        t=max(0,(s-abs(k))//3);d.line([x+k,y-t,x+k,y+t],fill=c);d.line([x-t,y+k,x+t,y+k],fill=c)
def bow(d,x,y,s,c,a=0):
    for k in (-1,1):po(d,rot([(0,0),(k*.5,-.55),(k*1.15,-.62),(k*1.25,0),(k*1.15,.62),(k*.5,.55)],x,y,a,s),c)
    el(d,x,y,s*.30,s*.32,c)
def face(d,x,y,s,shut,smile='w',blush='#ff9cc0',gap=1):
    for k in (-1,1):
        X=x+k*s*.62*gap
        if shut:d.arc([X-s*.17,y-s*.12,X+s*.17,y+s*.16],180,360,fill=INK,width=2)
        else:
            d.ellipse([X-s*.13,y-s*.19,X+s*.13,y+s*.17],fill=INK);d.ellipse([X-s*.07,y-s*.14,X+s*.02,y-s*.03],fill='#ffffff')
        d.ellipse([x+k*s*.98*gap-s*.17,y+s*.18,x+k*s*.98*gap+s*.17,y+s*.36],fill=blush)
    m=y+s*.22
    if smile=='w':
        d.ellipse([x-s*.07,m-s*.10,x+s*.07,m],fill=INK)
        for k in (-1,1):d.arc([x+(k-1)*s*.12,m-s*.08,x+(k+1)*s*.12,m+s*.16],20,160,fill=INK,width=2)
    else:d.chord([x-s*.18,m-s*.18,x+s*.18,m+s*.20],0,180,fill='#e0466e',outline=INK,width=2)
def dots(d,w,h,a,b,s=16,r=3):
    d.rectangle([0,0,w,h],fill=a)
    for j in range(h//s+2):
        for i in range(w//s+2):x=i*s+(j%2)*s//2;y=j*s;d.ellipse([x-r,y-r,x+r,y+r],fill=b)
def check(d,w,h,a,b,s=12):
    d.rectangle([0,0,w,h],fill=a)
    for j in range(h//s+1):
        for i in range(w//s+1):
            if (i+j)%2:d.rectangle([i*s,j*s,i*s+s-1,j*s+s-1],fill=b)
# ---- the pictures
def neko(p,d,w,h,f):
    dots(d,w,h,'#ffc6dd','#ffe3ef');x,y=w//2,h//2+10
    for k in (-1,1):
        po(d,[(x+k*44,y-6),(x+k*(42+2*f),y-50),(x+k*12,y-32)],'#ffffff');po(d,[(x+k*37,y-22),(x+k*(37+2*f),y-40),(x+k*22,y-31)],'#ffb0cd',None)
    el(d,x,y,48,37,'#ffffff');d.ellipse([x+14,y-34,x+40,y-12],fill='#f6d7a8');d.arc([x-48,y-37,x+48,y+37],0,360,fill=INK,width=2)
    face(d,x,y+2,30,f)
    for k in (-1,1):
        for q in (-1,1):d.line([x+k*38,y+10+q*3,x+k*58,y+9+q*7],fill=INK,width=1)
    bow(d,x-27,y-33,14,'#ff5f98',-.35)
def usagi(p,d,w,h,f):
    check(d,w,h,'#e3d4ff','#f1e9ff');x,y=w//2,h//2+24
    for k in (-1,1):
        t=k*(.16+.10*(f if k>0 else 0));e=rot([(math.sin(i/24*6.283)*13,-36+math.cos(i/24*6.283)*34) for i in range(24)],x+k*19,y-22,t);po(d,e,'#ffffff');po(d,rot([(math.sin(i/20*6.283)*6,-36+math.cos(i/20*6.283)*24) for i in range(20)],x+k*19,y-22,t),'#ffb7d3',None)
    el(d,x,y,43,34,'#ffffff');face(d,x,y,27,f);el(d,x-52,y+22,9,9,'#a67cf0');el(d,x-60,y+30,9,9,'#a67cf0');el(d,x-46,y+31,9,9,'#a67cf0');el(d,x-53,y+28,5,5,'#ffd84a',None,0)
def kuma(p,d,w,h,f):
    dots(d,w,h,'#fff0c4','#ffe08c',20,4);x,y=w//2,h//2+8
    for k in (-1,1):el(d,x+k*34,y-32,16,16,'#c98a56');el(d,x+k*34,y-31,8,8,'#f6c79a',None,0)
    el(d,x,y,47,40,'#c98a56');el(d,x,y+15,20,15,'#f8dcb8',None,0);face(d,x,y+2,30,f);bow(d,x,y+44,17,'#7b5cf0')
PINK,LILAC,BLUE,GOLD=((214,60,132),(255,170,208)),((92,52,190),(196,166,255)),((40,92,200),(150,208,255)),((206,118,24),(255,214,112))
ALL=[('neko','neko.gif',150,124,PINK,neko),('usagi','usagi.gif',140,144,LILAC,usagi),('kuma','kuma.gif',140,126,GOLD,kuma)]
# ---- the head of her page as it was first: violets, taken from her own photographs, on the same night sky as the hands
def violets():
    s=Image.open(os.path.join(HERE,'public/webcore/desk.png')).convert('RGB');W,H=256,90;im=Image.new('RGB',(W,H));d=ImageDraw.Draw(im)
    for j in range(H):t=j/H;d.line([0,j,W,j],fill=(int(8+26*t),int(8+14*t),int(52+74*t)))
    r=random.Random(3)
    for i in range(46):x,y=r.randrange(W),r.randrange(H);d.point((x,y),fill='#8c86d8')
    # five petals each: two up, two to the sides, one down with the lines a bee follows
    def one(x,y,s,a,c):
        hi,mid,lo=c;P=lambda t,l,b,q:[(x+s*(math.cos(t+a)*(l*u)-math.sin(t+a)*(b*v)),y+s*(math.sin(t+a)*(l*u)+math.cos(t+a)*(b*v))) for u,v in q]
        leaf=[(0,0)]+[(.12+.88*(.5-.5*math.cos(i/14*math.pi)),math.sin(i/14*math.pi)**.8) for i in range(1,14)]+[(1,0)]+[(.12+.88*(.5-.5*math.cos(i/14*math.pi)),-math.sin(i/14*math.pi)**.8) for i in range(13,0,-1)]
        for t,l,b,k in ((-2.05,1.05,.40,lo),(-1.09,1.05,.40,lo),(2.85,.96,.36,mid),(.29,.96,.36,mid),(1.57,1.10,.50,hi)):
            d.polygon(P(t,l,b,leaf),fill=k,outline='#2c1660');d.polygon(P(t,l*.80,b*.62,leaf),fill=tuple(min(255,int(v*1.13+10)) for v in k))
        for q in (-.30,0,.30):t=1.57+q+a;d.line([x+s*.18*math.cos(t),y+s*.18*math.sin(t),x+s*.62*math.cos(t),y+s*.62*math.sin(t)],fill='#40207c')
        d.ellipse([x-s*.17,y-s*.13,x+s*.17,y+s*.19],fill='#fff4d8');d.ellipse([x-s*.09,y-s*.04,x+s*.09,y+s*.13],fill='#ffc83a')
    A,B,C=((186,140,255),(158,104,240),(116,66,206)),((222,186,255),(198,150,250),(160,108,232)),((140,104,250),(112,72,226),(78,42,176))
    for x,y,t in ((40,96,-1.9),(84,98,-1.4),(128,98,-1.57),(176,98,-1.7),(220,96,-1.2)):
        X,Y=x+46*math.cos(t),y+46*math.sin(t);d.line([x,y,X,Y],fill='#3f8f56',width=3);d.line([x+1,y,X+1,Y],fill='#69bd76',width=1)
    for x,y,s in ((16,84,17),(62,88,18),(108,87,17),(152,88,18),(199,87,18),(243,84,16)):
        d.pieslice([x-s,y-s,x+s,y+s],200,340,fill='#2f7a4a',outline='#1c5236');d.line([x,y,x,y-s+2],fill='#5fb070')
    for q in ((34,46,25,-.20,A),(82,36,22,.22,B),(130,42,28,0,A),(178,35,22,-.20,C),(222,46,25,.18,B)):one(*q)
    for x,y,s in ((58,14,5),(106,12,4),(154,74,3),(203,12,6),(12,16,4),(246,18,4)):spark(d,x,y,s)
    return im
size=(1024,1024);sheet=Image.new('RGB',size,'#c0c0c0');at={};x=y=row=0
for n,title,w,h,(a,b),paint in ALL:
    fr=[window(w,h,title,a,b,paint,f) for f in (0,1)];W,H=fr[0].size
    if x+W*2+6>size[0]:x=0;y+=row+4;row=0
    for f in (0,1):sheet.paste(fr[f],(x+f*(W+3),y))
    at[n]=[x,y,W,H];x+=W*2+8;row=max(row,H)
y+=row+4;v=violets();sheet.paste(v,(0,y));at['violets']=[0,y,*v.size];y+=v.size[1];H=(y+7)//4*4;sheet=sheet.crop((0,0,1024,H))
sheet.quantize(255,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE).save(os.path.join(HERE,'public/webcore/cute.png'),optimize=True)
json.dump({'size':[1024,H],'at':at},open(os.path.join(HERE,'src/webcoreCute.json'),'w'));print(H,os.path.getsize(os.path.join(HERE,'public/webcore/cute.png')))
