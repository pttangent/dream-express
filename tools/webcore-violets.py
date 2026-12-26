# python tools/webcore-violets.py : the picture at the top of her page before the two hands are there (webcoreViolets.js)
import math,os,random
from PIL import Image,ImageDraw
HERE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
def spark(d,x,y,s,c='#ffffff'):
    for k in range(-s,s+1):
        t=max(0,(s-abs(k))//3);d.line([x+k,y-t,x+k,y+t],fill=c);d.line([x-t,y+k,x+t,y+k],fill=c)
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
violets().save(os.path.join(HERE,'public/webcore/violets.png'),optimize=True)
