"""Everything written, printed or crossed out in room 6, rendered once to images
so that every visitor sees the same handwriting. macOS fonts.
usage: python3 tools/trauma-prints.py <folder with the original artwork>"""
import sys,glob,math,random,os
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
SRC=sys.argv[1] if len(sys.argv)>1 else None
OUT='public/trauma/';os.makedirs(OUT,exist_ok=True)
A='/System/Library/AssetsV2/com_apple_MobileAsset_Font7/*/AssetData/'
def font(name,size,index):return ImageFont.truetype(glob.glob(A+name)[0],size,index=index)
pen=lambda s,b=0:font('Hanzipen.ttc',s,3 if b else 1)
note=lambda s,b=0:font('Hannotate.ttc',s,3 if b else 1)
kai=lambda s:font('BiauKai.ttc',s,1)
latin=lambda s:ImageFont.truetype('/System/Library/Fonts/Supplemental/Bradley Hand Bold.ttf',s)
serif=lambda s,i=0:ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia.ttf',s)
R=random.Random(181)
INK=(38,32,38);PINK=(214,62,110);CHALK=(236,236,226)
def layer(w,h,c=None):return Image.new('RGBA',(w,h),c or (255,255,255,0))
def write(im,xy,text,f,color,alpha=255,angle=0,anchor='mm'):
    b=f.getbbox(text);W,H=b[2]+40,b[3]+40;t=Image.new('L',(W,H),0)
    ImageDraw.Draw(t).text((20,12),text,font=f,fill=alpha);t=t.rotate(angle,Image.BICUBIC,expand=True)
    x,y=xy;x-=t.width/2 if anchor[0]=='m' else 20;y-=t.height/2
    im.alpha_composite(Image.composite(Image.new('RGBA',t.size,(*color,255)),Image.new('RGBA',t.size,(*color,0)),t),(max(0,int(x)),max(0,int(y))))
def stroke(im,pts,width,color,alpha=235,dry=0):
    """One pull of a pen: slightly uneven, tapering, optionally dry."""
    S=2;t=Image.new('L',(im.width*S,im.height*S),0);d=ImageDraw.Draw(t);n=max(10,int(sum(math.dist(a,b) for a,b in zip(pts,pts[1:]))/max(.7,width*.16)))
    ph=R.random()*9
    for i in range(n+1):
        u=i/n;k=u*(len(pts)-1);j=min(int(k),len(pts)-2);f=k-j
        x=pts[j][0]*(1-f)+pts[j+1][0]*f;y=pts[j][1]*(1-f)+pts[j+1][1]*f+math.sin(u*7+ph)*width*.12
        w=width*(.86+.14*math.sin(u*11+ph))*min(1,.55+u*14,.35+(1-u)*10)
        d.ellipse([(x-w/2)*S,(y-w/2)*S,(x+w/2)*S,(y+w/2)*S],fill=alpha)
    t=t.resize(im.size,Image.LANCZOS)
    if dry:
        g=Image.effect_noise((im.width//2,im.height),90).resize(im.size).point(lambda v:255 if v>dry*2.0 else 70);t=ImageChops.multiply(t,g)
    im.alpha_composite(Image.merge('RGBA',[Image.new('L',im.size,c) for c in color]+[t]))
def heart(im,x,y,s,color):
    d=ImageDraw.Draw(im);p=[(x+s*.052*16*math.sin(a)**3,y-s*.052*(13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a))) for a in [i*.1 for i in range(63)]]
    d.line(p+[p[0]],fill=(*color,235),width=max(2,int(s*.09)),joint='curve')

def tangle(im,cx,cy,w,h,color=(216,84,128)):
    """A thin pen going back and forth over a name: you can see there was one, not which."""
    for x in range(int(cx-w/2)+5,int(cx+w/2)-4,9):stroke(im,[(x,cy-h*R.uniform(.2,.42)),(x+R.uniform(-3,5),cy),(x+R.uniform(-2,5),cy+h*R.uniform(.2,.42))],1.7,(110,102,114),150)
    for c,al in ((color,205),(tuple(int(v*.9) for v in color),185)):
        p=[];n=26
        for i in range(n+1):p.append((cx-w/2+w*i/n+R.uniform(-3,3),cy+(h*.46 if i%2 else -h*.46)*R.uniform(.55,1.05)))
        stroke(im,p,1.7,c,al)
    for k in range(3):y=cy+R.uniform(-.3,.3)*h;stroke(im,[(cx-w/2-4,y),(cx+w/2+5,y+R.uniform(-4,4))],1.8,color,205)

# 1. the height sticker, 60 to 180 cm, .52 x 1.24 m, and the pencil marks round it.
# The sheet covers .80 m of wall, y .56 to 1.94. The sticker stops at 180.
K=760;im=layer(int(.80*K),int(1.38*K));Y=lambda m:int((1.94-m)*K)
if SRC and os.path.exists(SRC+'/giraffe.png'):
    g=Image.open(SRC+'/giraffe.png').convert('RGB');lum=g.convert('L');sat=g.convert('HSV').split()[1]
    m=ImageChops.lighter(lum.point(lambda v:255 if v<232 else 0),sat.point(lambda v:255 if v>26 else 0)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
    q=Image.new('L',m.size,0);ImageDraw.floodfill(m2:=m.point(lambda v:255 if v>90 else 0),(2,2),128);m=m2.point(lambda v:0 if v==128 else 255).filter(ImageFilter.GaussianBlur(1))
    b=m.getbbox();g=g.crop(b);m=m.crop(b);h=int(1.19*K);w=int(g.width*h/g.height);w=min(w,int(.36*K));g=g.resize((w,h),Image.LANCZOS);m=m.resize((w,h),Image.LANCZOS)
    im.paste(g,(int(.05*K),Y(1.795)),m)
rx=int(.40*K);rw=int(.075*K);d=ImageDraw.Draw(im);d.rounded_rectangle([rx,Y(1.80)-6,rx+rw,Y(.60)+10],10,fill=(250,240,214,255),outline=(206,140,96,255),width=3)
for c in range(60,181):
    y=Y(c/100);l=.9 if c%10==0 else .5 if c%5==0 else .28;d.line([(rx+3,y),(rx+3+int(rw*l*.62),y)],fill=(120,70,50,255),width=3 if c%10==0 else 2)
    if c%10==0:write(im,(rx+rw-15,y-(0 if c<180 else -9)),str(c),ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf',15),(176,84,60),255)
for i in range(31):
    m=max(1.49,min(1.735,1.605+R.gauss(0,.052)));x=rx+rw+R.randint(8,64);stroke(im,[(x,Y(m)),(x+R.randint(30,58),Y(m)+R.uniform(-1.5,1.5))],2.7,(64,60,66),R.randint(130,205))
x=rx+rw+10;stroke(im,[(rx+10,Y(1.81)),(x+58,Y(1.81)-1)],2.6,(92,84,96),225);tangle(im,x+44,Y(1.81)-24,66,19)
im.save(OUT+'heights.png')

# 2. blackboard. 2.6 x 1.0 m
im=Image.open('/dev/null') if 0 else Image.new('RGBA',(1664,640),(47,84,73,255))
g=Image.effect_noise((416,160),40).resize(im.size,Image.BICUBIC).filter(ImageFilter.GaussianBlur(5));im=Image.blend(im,Image.merge('RGBA',[g,g,g,Image.new('L',im.size,255)]),.10)
for _ in range(16):
    x,y=R.randint(0,1500),R.randint(60,600);t=layer(*im.size);ImageDraw.Draw(t).line([(x,y),(x+R.randint(160,420),y+R.randint(-70,70))],fill=(225,230,220,12),width=R.randint(40,80));im.alpha_composite(t.filter(ImageFilter.GaussianBlur(14)))
write(im,(150,92),'值日生',note(62,1),CHALK,225,1.5)
t=layer(*im.size);q=ImageDraw.Draw(t)
for k in range(9):q.line([(318+R.randint(-16,10),166+k*8),(520+R.randint(-14,24),166+k*8+R.randint(-9,9))],fill=(232,234,226,46),width=15)
im.alpha_composite(t.filter(ImageFilter.GaussianBlur(5)))
for x,y,l in ((300,330,330),(330,392,250),(960,250,470),(940,330,420)):
    t=layer(*im.size);q=ImageDraw.Draw(t)
    for k in range(5):q.line([(x+R.randint(-14,14),y+k*13),(x+l+R.randint(-40,40),y+k*13+R.randint(-12,12))],fill=(228,232,222,26),width=22)
    im.alpha_composite(t.filter(ImageFilter.GaussianBlur(7)))
write(im,(1380,560),'十二月廿一日　星期五',kai(40),CHALK,190)
# five girls holding hands, coloured chalk. The fifth does not fit on the board
CH=[(246,170,192),(250,226,150),(236,236,228),(170,214,226),(246,170,192)]
def girl(x,foot,h,c):
    hd=foot-h;r=26;w=4.6;ch=lambda p,k=w:stroke(im,p,k,c,225,dry=34)
    ch([(x+r*math.cos(a*.35),hd+r*math.sin(a*.35)) for a in range(19)]);
    for k in (-1,1):ch([(x+k*4,hd-r-2),(x+k*26,hd-r-18),(x+k*27,hd-r+8),(x+k*4,hd-r-2)],3.6);ch([(x+k*9,hd-3),(x+k*9,hd+3)],4.4);ch([(x+k*12,foot-h*.30),(x+k*12,foot)]);ch([(x,hd+r+16),(x+k*46,hd+r+54)])
    ch([(x-8,hd+10),(x,hd+14),(x+8,hd+10)],3.2);ch([(x,hd+r),(x,hd+r+22)]);ch([(x,hd+r+14),(x-36,foot-h*.30),(x+36,foot-h*.30),(x,hd+r+14)])
for k,(h,c) in enumerate(zip((214,226,208,220,610),CH)):girl(690+k*94,600,h,c)
for x,y,z in ((610,420,30),(1190,470,34),(655,300,22)):heart(im,x,y,z,(246,170,192))
im.convert('RGB').save(OUT+'board.jpg',quality=90)

# 3. class lists. seven days, 2.38 x .74 m. The second line is the one the marker takes.
im=layer(1904,592)
for i in range(7):
    x=8+i*272;d=ImageDraw.Draw(im);d.rectangle([x,6,x+250,586],fill=(238+R.randint(-4,2),233,220,255));d.rectangle([x,6,x+250,586],outline=(200,190,175,255),width=2)
    write(im,(x+125,44),'高一仁班　點名單',kai(25),INK,225);write(im,(x+125,76),'十二月'+('十日','十一日','十二日','十三日','十四日','十七日','十八日','十九日')[i],kai(19),INK,190)
    for k in range(10):
        y=116+k*45;d.line([(x+14,y+22),(x+236,y+22)],fill=(170,160,150,170),width=1)
        write(im,(x+52,y),f'{k+27:02d}',serif(24),INK,215)
        if k==1:
            t=layer(222,40);e=ImageDraw.Draw(t);e.polygon([(5,5),(9,3),(214,6),(217,10),(214,35),(6,33)],fill=(250,250,248,255));e.line([(6,33),(214,35)],fill=(206,200,194,255),width=1)
            for _ in range(5):u=R.randint(14,205);e.line([(u,7),(u+R.randint(-3,3),32)],fill=(232,230,226,255),width=1)
            im.alpha_composite(t.rotate(R.uniform(-1.2,1.2),Image.BICUBIC),(x+16,int(y)-21))
        if k!=1:stroke(im,[(x+126,y+2),(x+134,y+9),(x+152,y-10)],3,(170,40,50),200)
im.save(OUT+'lists.png')

# 5. name labels. 8 x 4, each .24 x .11 m. First 16: hers. Then the class, all clean.
w,h=264,121;im=layer(w*8,h*4)
def label(i,text=''):
    x,y=(i%8)*w,(i//8)*h;t=layer(w,h);d=ImageDraw.Draw(t)
    if text:
        d.rounded_rectangle([3,3,w-4,h-4],16,fill=(255,250,247,255),outline=(240,150,176,255),width=5);write(t,(w/2,h/2+3),text,note(62,1),(120,70,86),240)
        heart(t,30,28,13,(240,140,168))
    else:
        # peeled off, more than once: gum, a torn corner, nail marks
        g=layer(w,h);e=ImageDraw.Draw(g);e.rounded_rectangle([6,6,w-7,h-7],14,fill=(222,196,178,84));t.alpha_composite(g.filter(ImageFilter.GaussianBlur(2)))
        pts=[(6,h-8)];u=6
        while u<w*R.uniform(.35,.8):u+=R.randint(7,18);pts.append((u,h-8-R.randint(8,46)*(1-u/w)))
        pts.append((u+6,h-8));d.polygon(pts,fill=(250,240,236,255));d.line([(6,h-8),(u+6,h-8)],fill=(236,160,182,255),width=4)
        for _ in range(9):u=R.randint(20,w-40);v=R.randint(20,h-20);stroke(t,[(u,v),(u+R.randint(14,46),v+R.randint(-8,8))],1.5,(250,236,226),150)
    im.paste(t,(x,y))
# thirty-one numbers and one that has been torn off: hers
for i in range(32):label(i,'' if i==3 else f'{((i-(i>3))*7)%31+1:02d}')
im.save(OUT+'labels.png')

# 7. the open book: What Katy Did (1872), with her pencil in the margins
im=Image.new('RGBA',(1200,820),(236,226,203,255));d=ImageDraw.Draw(im)
g=Image.effect_noise((300,205),26).resize(im.size,Image.BICUBIC);im=Image.blend(im,Image.merge('RGBA',[g,g,g,Image.new('L',im.size,255)]),.05)
d=ImageDraw.Draw(im)
def para(x,y,wd,text,f,color=INK,alpha=225,lead=1.42):
    line='';words=text.split(' ')
    for q in words+[None]:
        if q is None or f.getlength((line+' '+q).strip())>wd:
            t=Image.new('L',im.size,0);ImageDraw.Draw(t).text((x,y),line,font=f,fill=alpha);im.paste(Image.new('RGBA',im.size,(*color,255)),(0,0),t);y+=int(f.size*lead);line=q or ''
        else:line=(line+' '+q).strip()
    return y
f=serif(23);write(im,(300,58),'WHAT KATY DID',serif(20),INK,170);write(im,(900,58),'THE SPINE',serif(20),INK,170) if 0 else write(im,(900,58),'WHAT KATY DID',serif(20),INK,170)
para(82,104,440,"Katy was the longest girl that was ever seen. What she did to make herself grow so, nobody could tell; but there she was—up above Papa’s ear, and half a head taller than poor Aunt Izzie. Whenever she stopped to think about her height she became very awkward, and felt as if she were all legs and elbows, and angles and joints.",f)
para(680,104,300,"“Well—did you know that you had a long bone down your back, called a spine?” “I thought that was a disease,” said Katy. “No—the spine is a bone. It is made up of a row of smaller bones—or knobs—and in the middle of it is a sort of rope of nerves called the spinal cord.”",f)
for i in range(24):
    t=i/23;x=1078+24*math.sin(t*6.6+.4);y=110+t*560;s=20+16*t;d.rounded_rectangle([x-s,y-8,x+s,y+7],5,outline=(122,116,112,255),width=2)
sh=layer(1200,820);sd=ImageDraw.Draw(sh)
for i in range(90):sd.line([(600-i,0),(600-i,820)],fill=(92,70,48,int(96*(1-i/90)**2)));sd.line([(600+i,0),(600+i,820)],fill=(92,70,48,int(96*(1-i/90)**2)))
im.alpha_composite(sh);im.convert('RGB').save(OUT+'book.jpg',quality=90)

# 8. the borrowing card
im=layer(324,512);d=ImageDraw.Draw(im)
d.rounded_rectangle([4,4,320,508],10,fill=(238,224,190,255),outline=(170,140,100,255),width=3);write(im,(162,38),'借　書　卡',kai(34),(120,50,50),235);write(im,(162,78),'What Katy Did',serif(20),INK,215)
for k in range(9):d.line([(20,120+k*42),(304,120+k*42)],fill=(150,120,90,190),width=2)
d.line([(200,100),(200,480)],fill=(150,120,90,190),width=2)
for k,t in enumerate(('74.10.03','78.4.21','87.3.09','90.4.12','90.6.01','90.9.14','90.10.26','90.12.07')):write(im,(104+R.randint(-10,10),143+k*42),t,ImageFont.truetype('/System/Library/Fonts/Supplemental/Courier New Bold.ttf',24),(96,52,120) if k>2 else (70,70,110),R.randint(150,225),R.uniform(-4,4))
im.save(OUT+'cards.png')

# 11. spines worth reading. 20 across, each 56 x 512
B=[('WHAT KATY DID',(150,62,58)),('WHAT KATY DID',(196,150,80)),('WHAT KATY DID',(86,104,92)),('WHAT KATY DID AT SCHOOL',(172,96,110)),('WHAT KATY DID NEXT',(110,78,70)),('LITTLE WOMEN',(120,48,54)),('ANNE OF GREEN GABLES',(74,110,82)),("ALICE’S ADVENTURES",(60,88,120)),('THE UGLY DUCKLING',(196,186,160)),('FRANKENSTEIN',(44,42,50)),
('GULLIVER’S TRAVELS',(140,110,64)),('THE SELFISH GIANT',(104,120,84)),('THE BFG',(210,140,70)),('RAINY WEEK',(98,112,130)),('A GAME OF THRONES',(52,58,72)),('高中生物（上）',(70,120,140)),('高中生物（下）',(80,132,112)),('人體解剖學',(208,204,190)),('骨骼與生長',(58,82,112)),('長頸鹿',(200,164,92))]
im=layer(56*20,512)
for i,(n,c) in enumerate(B):
    t=layer(512,56,(*c,255));d=ImageDraw.Draw(t);L=sum(c)>420;k=(40,32,30) if L else (238,222,186)
    for x in (18,26,470,478):d.line([(x,0),(x,56)],fill=(*k,150),width=2)
    f=kai(34) if ord(n[0])>999 else serif(26 if len(n)<16 else 21);write(t,(236,27),n,f,k,235);d.rectangle([414,8,460,48],fill=(240,234,218,255))
    q=layer(512,56);e=ImageDraw.Draw(q)
    for y in range(56):e.line([(0,y),(512,y)],fill=(0,0,0,int(80*(abs(y-28)/28)**3)))
    t.alpha_composite(q)
    im.paste(t.rotate(-90,expand=True),(i*56,0))
im.save(OUT+'spines.png')

# 9. the sticker sheet, 4 x 4, .032 m each; and the lace, .24 x .03 m repeat; and a tin
S=192;im=layer(S*4,S*4)
def cut(t):
    m=t.split()[3].filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1.4)).point(lambda v:min(255,v*2));o=Image.new('RGBA',t.size,(255,255,255,0));o.paste(Image.new('RGBA',t.size,(255,252,250,255)),(0,0),m);o.alpha_composite(t);return o
PK,RO,BK,CR,LV=(248,166,190,255),(232,92,136,255),(44,34,42,255),(255,240,236,255),(206,186,236,255)
def hrt(d,x,y,s,c):d.polygon([(x+s*.0625*16*math.sin(a*.1)**3,y-s*.0625*(13*math.cos(a*.1)-5*math.cos(a*.2)-2*math.cos(a*.3)-math.cos(a*.4))) for a in range(63)],fill=c)
def bow(d,x,y,s,c,k):
    for q in (-1,1):d.polygon([(x,y),(x+q*s,y-s*.62),(x+q*s*1.12,y),(x+q*s,y+s*.62)],fill=c);d.polygon([(x,y),(x+q*s*.30,y+s*1.05),(x+q*s*.72,y+s*.92)],fill=c);d.line([(x+q*s*.25,y),(x+q*s*.8,y-s*.18)],fill=k,width=4)
    d.ellipse([x-s*.24,y-s*.26,x+s*.24,y+s*.26],fill=k)
def rab(d,x,y,s,c,patch=0):
    for q in (-1,1):d.ellipse([x+q*s*.42-s*.24,y-s*1.75,x+q*s*.42+s*.24,y-s*.2],fill=c);d.ellipse([x+q*s*.42-s*.11,y-s*1.5,x+q*s*.42+s*.11,y-s*.5],fill=RO if c!=BK else PK)
    d.ellipse([x-s,y-s*.82,x+s,y+s*.82],fill=c);e=BK if c!=BK else CR
    for q in (-1,1):d.ellipse([x+q*s*.42-s*.1,y-s*.14,x+q*s*.42+s*.1,y+s*.1],fill=e)
    d.line([(x-s*.1,y+s*.26),(x,y+s*.36),(x+s*.1,y+s*.26)],fill=e,width=4)
    if patch:d.rounded_rectangle([x+s*.16,y-s*.34,x+s*.72,y+s*.24],8,fill=(255,255,255,255),outline=(226,206,212,255),width=3);d.line([(x+s*.16,y-s*.2),(x-s*.8,y-s*.5)],fill=(255,255,255,255),width=5)
for i in range(16):
    t=layer(S,S);d=ImageDraw.Draw(t);c=S/2
    k=i%8
    if k==0:hrt(d,c,c,68 if i<8 else 50,RO if i<8 else BK)
    if k==1:rab(d,c,c+28,46,CR if i<8 else BK,i<8)
    if k==2:bow(d,c,c-8,58,PK if i<8 else BK,RO if i<8 else PK)
    if k==3:d.polygon([(c+(72 if j%2==0 else 32)*math.sin(j*math.pi/5),c-(72 if j%2==0 else 32)*math.cos(j*math.pi/5)) for j in range(10)],fill=LV if i<8 else (252,222,140,255))
    if k==4:
        q=layer(S,S);e=ImageDraw.Draw(q);e.rounded_rectangle([18,66,174,126],30,fill=PK);e.rectangle([68,66,124,126],fill=(255,206,220,255));hrt(e,96,95,18,RO)
        for u in (34,46,146,158):e.ellipse([u-3,82,u+3,88],fill=(226,120,152,255));e.ellipse([u-3,104,u+3,110],fill=(226,120,152,255))
        t=q.rotate(28 if i<8 else -20,Image.BICUBIC)
    if k==5:
        for u,v in ((66,120),(124,128)):d.ellipse([u-28,v-28,u+28,v+28],fill=RO);d.ellipse([u-14,v-16,u-4,v-6],fill=(255,220,230,255));d.line([(u,v-26),(104,44)],fill=(108,150,96,255),width=7)
    if k==6:
        for a in range(5):x,y=c+36*math.cos(a*1.257-1.57),c+36*math.sin(a*1.257-1.57);d.ellipse([x-27,y-27,x+27,y+27],fill=CR if i<8 else PK)
        d.ellipse([c-17,c-17,c+17,c+17],fill=(252,214,120,255))
    if k==7:d.ellipse([30,30,162,162],fill=PK);d.ellipse([58,26,186,154],fill=(0,0,0,0));hrt(d,122,84,20,RO)
    im.paste(cut(t),((i%4)*S,(i//4)*S))
im.save(OUT+'stickers.png')
W,H=1024,128;m=Image.new('L',(W,H),0);d=ImageDraw.Draw(m);d.rectangle([0,0,W,40],fill=255)
for k in range(9):
    x=k*128;d.ellipse([x-66,-18,x+66,118],fill=255)
for k in range(9):
    x=k*128
    for a in range(9):t=a/8*math.pi;d.ellipse([x+48*math.cos(t)-6,52+48*math.sin(t)-6,x+48*math.cos(t)+6,52+48*math.sin(t)+6],fill=0)
    for a in range(6):t=a/6*6.283;d.ellipse([x+19*math.cos(t)-8,54+19*math.sin(t)-8,x+19*math.cos(t)+8,54+19*math.sin(t)+8],fill=0)
    d.ellipse([x+56,12,x+72,28],fill=0)
im=Image.merge('RGBA',[Image.new('L',(W,H),v) for v in (255,248,247)]+[m]);im.save(OUT+'lace.png')
im=Image.new('RGBA',(512,384),(246,150,180,255));d=ImageDraw.Draw(im)
for x in (0,256):hrt(d,x+128,190,96,(38,28,36,255));bow(d,x+128,186,40,PK,RO);d.rectangle([x,300,x+256,318],fill=(255,240,244,255));d.rectangle([x,326,x+256,330],fill=(38,28,36,255))
im.convert('RGB').save(OUT+'tin.jpg',quality=90)

# the plate on the door. no words: a figure in a skirt
im=layer(384,384);d=ImageDraw.Draw(im);d.rounded_rectangle([6,6,378,378],58,fill=(255,250,250,255),outline=(240,150,176,255),width=12);c=(236,104,142,255);d.ellipse([158,52,226,120],fill=c)
d.polygon([(168,130),(216,130),(268,262),(116,262)],fill=c);d.rounded_rectangle([152,250,184,336],14,fill=c);d.rounded_rectangle([200,250,232,336],14,fill=c)
for q in (-1,1):d.line([(192+q*22,140),(192+q*78,226)],fill=c,width=22);d.ellipse([192+q*78-11,215,192+q*78+11,237],fill=c)
im.save(OUT+'sign.png')

# 10. film posters, pictures and the jigsaw
if SRC:
    for n,s in (('katy',(900,1200)),('alice',(768,1024)),('duckling',(768,1024)),('engraving',(768,1024)),('longneck',(480,640)),('poppy',(480,640)),('knight',(360,480)),('puzzle',(1152,1536))):
        Image.open(f'{SRC}/{n}.png').convert('RGB').resize(s,Image.LANCZOS).save(OUT+n+'.jpg',quality=86)
print({os.path.basename(f):os.path.getsize(f)//1024 for f in sorted(glob.glob(OUT+'*'))})
