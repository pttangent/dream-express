# window(lang) : a pinball table as came with a computer then: a night sky, lights, a board beside it. Used by tools/webcore-chat.py.
# The table, the picture on the board and all signs are drawn here.
import math,os,random
from PIL import Image,ImageDraw,ImageFont,ImageFilter
HERE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
WORDS={'':('mingliu.ttc','彈珠檯',['遊戲(G)','選項(O)','說明(H)'],'第 1 球',['紅利','1066000'],['任務確定！','30000']),'-en':('tahoma.ttf','Pinball',['Game','Options','Help'],'BALL 1',['Bonus','1066000'],['Mission accepted!','30000']),'-ja':('msgothic.ttc','ピンボール',['ゲーム','オプション','ヘルプ'],'ボール 1',['ボーナス','1066000'],['ミッション確定！','30000'])}
S=4
def table(w,h):
    im=Image.new('RGB',(w*S,h*S));d=ImageDraw.Draw(im);r=random.Random(5)
    # the table lies away from one: u across 0..1, v from the far end 0 to the near 1
    def P(u,v):k=.62+.38*v**.92;y=10+(h-18)*(v*(.62+.38*v));return ((w/2+(u-.5)*(w-10)*k)*S,y*S)
    def K(v):return (.62+.38*v**.92)*S
    def poly(p,f,o=None,wd=0):q=[P(*a) for a in p];d.polygon(q,fill=f);o and d.line(q+[q[0]],fill=o,width=wd or S,joint='curve')
    def run(p,f,wd):
        q=[]
        for i in range(len(p)-1):
            a,b,c,e=p[max(0,i-1)],p[i],p[i+1],p[min(len(p)-1,i+2)]
            for t in [j/14 for j in range(15)]:q.append(P(*[.5*(2*b[n]+(c[n]-a[n])*t+(2*a[n]-5*b[n]+4*c[n]-e[n])*t*t+(3*b[n]-a[n]-3*c[n]+e[n])*t**3) for n in(0,1)]))
        d.line(q,fill=f,width=int(wd*S),joint='curve')
    def ell(u,v,a,f,o=None,wd=1,flat=.78):x,y=P(u,v);a*=K(v);d.ellipse([x-a,y-a*flat,x+a,y+a*flat],fill=f,outline=o,width=int(wd*S))
    def lamp(u,v,c,a=2.0,on=True):
        if on:halo.append((u,v,c,a))
        ell(u,v,a,c if on else tuple(x//4 for x in c),(20,14,30),.4);x,y=P(u,v);a*=K(v);on and d.ellipse([x-a*.45,y-a*.5,x+a*.1,y],fill=(255,255,255))
    halo=[];poly([(0,0),(1,0),(1,1),(0,1)],(86,44,50),(196,120,104),3*S//2);poly([(.035,.02),(.965,.02),(.965,.99),(.035,.99)],(9,8,30))
    for _ in range(420):u,v=.05+.9*r.random(),.03+.94*r.random();x,y=P(u,v);c=r.choice([(120,110,190),(70,60,130),(200,190,255)]);d.rectangle([x,y,x+r.choice([2,3,4]),y+3],fill=c)
    # clouds of gas
    fog=Image.new('RGB',im.size);f=ImageDraw.Draw(fog)
    for u,v,a,c in ((.32,.50,46,(70,24,120)),(.70,.34,40,(24,40,130)),(.55,.75,50,(50,20,110)),(.2,.2,30,(110,30,90))):x,y=P(u,v);a*=S;f.ellipse([x-a,y-a,x+a,y+a],fill=c)
    from PIL import ImageChops
    mask=Image.new('L',im.size);ImageDraw.Draw(mask).polygon([P(*a) for a in ((.035,.02),(.965,.02),(.965,.99),(.035,.99))],fill=255);im.paste(ImageChops.add(im,Image.composite(fog.filter(ImageFilter.GaussianBlur(20*S)),Image.new('RGB',im.size),mask)));d=ImageDraw.Draw(im)
    # rays round the wheel of lights
    for i in range(24):a=i/24*2*math.pi;d.line([P(.5+.13*math.cos(a),.60+.09*math.sin(a)),P(.5+.21*math.cos(a),.60+.145*math.sin(a))],fill=(46,40,110),width=S)
    ell(.5,.60,30,(16,30,74),(110,170,240),1.4);ell(.5,.60,20,(10,14,44),(60,110,200),1)
    for i in range(16):a=i/16*2*math.pi;lamp(.5+.128*math.cos(a),.60+.088*math.sin(a),(90,200,255) if i%2 else (250,240,150),1.9,i%4!=3)
    # in the middle a violet, five lamps
    for i in range(5):a=-math.pi/2+i*2*math.pi/5;ell(.5+.040*math.cos(a),.60+.030*math.sin(a),6.2,(150,96,236),(70,36,140),.6)
    lamp(.5,.60,(255,214,90),2.6)
    # lanes at the far end
    run([(.10,.42),(.055,.22),(.13,.075),(.36,.050),(.62,.050),(.86,.075),(.945,.22),(.945,.95)],(150,150,170),2.4);run([(.10,.42),(.055,.22),(.13,.075),(.36,.050),(.62,.050),(.86,.075),(.945,.22),(.945,.95)],(235,236,250),.8)
    run([(.885,.95),(.885,.30),(.84,.17)],(150,96,110),2.6);run([(.885,.95),(.885,.30),(.84,.17)],(230,170,170),.8)
    for u in(.36,.46,.56,.66):run([(u,.10),(u,.155)],(230,90,70),2.6);lamp(u+.05,.13,(255,220,90),1.7,u!=.56) if u<.66 else None
    # bumpers
    def bumper(u,v,a=11):
        ell(u,v+.012,a*1.05,(20,10,26));ell(u,v,a,(214,208,226),(250,250,255),1);ell(u,v-.007,a*.74,(196,60,86),(120,24,50),.8);ell(u,v-.012,a*.44,(255,236,190));halo.append((u,v-.01,(255,150,120),a*.5))
        for i in range(8):q=i/8*2*math.pi;x,y=P(u,v);k=K(v)*a*.88;d.ellipse([x+k*math.cos(q)-S,y+k*.78*math.sin(q)-S,x+k*math.cos(q)+S,y+k*.78*math.sin(q)+S],fill=(90,60,130))
    for b in((.40,.235),(.60,.225),(.505,.315)):bumper(*b)
    # a ramp in a big curl on the left, striped
    path=[(.30,.50),(.36,.40),(.31,.29),(.19,.27),(.12,.37),(.13,.52),(.17,.62)];run(path,(56,30,110),17);run(path,(150,110,232),14)
    for i in range(1,len(path)):
        a,b=path[i-1],path[i]
        for t in(.25,.75):
            u,v=a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t;x,y=P(u,v);p,q=P(*a),P(*b);l=math.hypot(q[0]-p[0],q[1]-p[1]);n=(-(q[1]-p[1])/l,(q[0]-p[0])/l);k=6.2*S;d.line([x-n[0]*k,y-n[1]*k,x+n[0]*k,y+n[1]*k],fill=(236,228,255),width=int(2.2*S))
    run(path,(210,190,255),1)
    for u,v in((.13,.66),(.19,.70)):bumper(u,v,6.5)
    # targets on the right, three and three
    for i in range(3):
        poly([(.80,.36+i*.055),(.835,.35+i*.055),(.835,.385+i*.055),(.80,.395+i*.055)],(250,206,70),(120,80,10),S//2);lamp(.765,.38+i*.055,(120,240,140),1.7,i!=1)
        poly([(.30+i*.055,.415),(.34+i*.055,.41),(.34+i*.055,.43),(.30+i*.055,.435)],(236,90,70),(110,20,20),S//2)
    # arrows of light towards the ramp and the wheel
    for i in range(4):lamp(.62+.035*i,.50-.030*i,(255,120,90),1.8,i!=2);lamp(.37-.012*i,.74-.028*i,(255,220,90),1.7,i%2==0)
    for i in range(3):lamp(.44+.06*i,.745,(120,200,255),1.8,i!=0)
    # slings and flippers
    for m in(0,1):
        X=(lambda u:u) if not m else (lambda u:.92-u)
        poly([(X(.20),.735),(X(.215),.845),(X(.315),.895)],(116,72,200),(236,220,255),S);poly([(X(.222),.785),(X(.230),.838),(X(.278),.862)],(70,36,140));lamp(X(.238),.83,(255,110,150),2)
        run([(X(.105),.74),(X(.108),.88),(X(.31),.955)],(150,150,170),2.4);run([(X(.105),.74),(X(.108),.88),(X(.31),.955)],(240,240,252),.8)
        a,b=(X(.325),.925),(X(.435),.962);p,q=P(*a),P(*b);d.line([p,q],fill=(60,20,30),width=9*S);d.line([p,q],fill=(238,232,244),width=6*S);d.line([p,q],fill=(220,60,80),width=2*S);ell(*a,4.2,(238,232,244),(120,60,80),.8)
    # a star at the drain, and the ball in its lane and one on the way
    for i in range(9):a=math.pi+i/8*math.pi;d.polygon([P(.46+.016*math.cos(a-1.2),.985),P(.46+.14*math.cos(a),.985+.085*math.sin(a)),P(.46+.016*math.cos(a+1.2),.985)],fill=(120,70,214) if i%2 else (170,120,250))
    for u,v in((.66,.63),):ell(u+.006,v+.012,4,(4,4,14));ell(u,v,4,(190,194,208),(90,94,112),.6);x,y=P(u,v);d.ellipse([x-2*S,y-2.4*S,x,y-.6*S],fill=(255,255,255))
    run([(.915,.90),(.915,.98)],(180,184,200),3.2)
    glow=Image.new('RGB',im.size);f=ImageDraw.Draw(glow)
    for u,v,c,a in halo:x,y=P(u,v);a=a*K(v)*1.7;f.ellipse([x-a,y-a,x+a,y+a],fill=tuple(int(q*.8) for q in c))
    im=ImageChops.add(im,glow.filter(ImageFilter.GaussianBlur(4*S)));return im.resize((w,h),Image.LANCZOS)
def poster(w,h):
    im=Image.new('RGB',(w*S,h*S),(8,8,30));d=ImageDraw.Draw(im);r=random.Random(9)
    for _ in range(90):x,y=r.randrange(w*S),r.randrange(h*S);d.rectangle([x,y,x+3,y+3],fill=r.choice([(255,255,255),(150,140,230)]))
    d.ellipse([-20*S,h*S-34*S,46*S,h*S+32*S],fill=(74,40,150));d.ellipse([-14*S,h*S-32*S,40*S,h*S+20*S],fill=(112,70,206));d.arc([-34*S,h*S-22*S,62*S,h*S+14*S],180,20,fill=(214,190,255),width=2*S)
    # a violet flies past the stars, with a tail
    x,y=w*S*.62,h*S*.50
    for i in range(26):t=i/26;d.ellipse([x-t*62*S-(1-t)*9*S,y+t*24*S-(1-t)*7*S,x-t*62*S+(1-t)*9*S,y+t*24*S+(1-t)*7*S],fill=(int(255-150*t),int(170-130*t),int(110+60*t)))
    for i in range(5):a=-math.pi/2+i*2*math.pi/5;u,v=x+12*S*math.cos(a),y+12*S*math.sin(a);d.ellipse([u-10*S,v-10*S,u+10*S,v+10*S],fill=((186,140,255),(150,98,236))[i%2],outline=(60,26,130),width=S)
    d.ellipse([x-6*S,y-6*S,x+6*S,y+6*S],fill=(255,214,90),outline=(150,90,10),width=S);return im.resize((w,h),Image.LANCZOS)
SEG={'0':'abcdef','1':'bc','2':'abged','3':'abgcd','4':'fgbc','5':'afgcd','6':'afgedc','7':'abc','8':'abcdefg','9':'abcdfg'}
def digit(d,x,y,n,c):
    for k,(a,b,e,f) in dict(a=(1,0,6,1),b=(6,1,7,6),c=(6,8,7,13),d=(1,13,6,14),e=(0,8,1,13),f=(0,1,1,6),g=(1,6,6,8)).items():d.rectangle([x+a,y+b,x+e,y+f],fill=c if k in SEG[n] else (26,18,50))
def window(lang):
    fn,title,menu,ball,one,two=WORDS[lang];F=ImageFont.truetype('C:/Windows/Fonts/'+fn,11 if fn=='tahoma.ttf' else 12,index=1 if fn=='mingliu.ttc' else 0);W,H=412,330
    im=Image.new('RGB',(W,H),'#c0c0c0');d=ImageDraw.Draw(im);d.fontmode='1'
    d.line([0,H-1,0,0,W-1,0],fill='#ffffff');d.line([0,H-1,W-1,H-1,W-1,0],fill='#606060')
    for x in range(3,W-3):t=(x-3)/(W-6);d.line([x,3,x,20],fill=tuple(int(p+(q-p)*t) for p,q in zip((8,8,120),(110,98,226))))
    d.text((8,6),title,font=F,fill='white');d.text((9,6),title,font=F,fill='white')
    for i in range(3):
        x=W-19-i*16-(2 if i else 0);d.rectangle([x,5,x+13,18],fill='#c0c0c0');d.line([x,18,x,5,x+13,5],fill='white');d.line([x,18,x+13,18,x+13,5],fill='#606060')
        if i==0:d.line([x+4,8,x+9,14],fill='black',width=2);d.line([x+9,8,x+4,14],fill='black',width=2)
        elif i==1:d.rectangle([x+3,7,x+10,15],outline='black');d.line([x+3,8,x+10,8],fill='black')
        else:d.line([x+3,15,x+8,15],fill='black',width=2)
    x=8
    for m in menu:d.text((x,24),m,font=F,fill='black');x+=int(d.textlength(m,font=F))+10
    d.rectangle([4,39,W-5,H-5],fill='black');im.paste(table(252,282),(6,41))
    def frame(b):d.rectangle(b,fill='#8c8ca0');d.line([b[0],b[3],b[0],b[1],b[2],b[1]],fill='#d8d8e8',width=2);d.line([b[0],b[3],b[2],b[3],b[2],b[1]],fill='#4a4a5c',width=2)
    X=264;frame([X,44,W-10,H-10]);im.paste(poster(126,92),(X+6,50));d.text((X+12,126),ball,font=F,fill=(255,90,90))
    d.rectangle([X+6,148,X+24,170],fill='black');digit(d,X+11,152,'1',(176,130,255));d.rectangle([X+28,148,X+131,170],fill='black')
    for i,n in enumerate('13842500'):digit(d,X+33+i*12,152,n,(176,130,255))
    for y,q in((176,one),(248,two)):
        d.rectangle([X+6,y,X+131,y+66],fill='black');d.text((X+12,y+6),q[0],font=F,fill=(110,220,255));d.text((X+12,y+22),q[1],font=F,fill=(110,220,255))
    return im
