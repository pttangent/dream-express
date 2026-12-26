# python tools/webcore-site.py : her own pages, for the left wall. Drawn at the size a screen had then (7.5 mm a pixel),
# in the letters a browser had then. Out: public/webcore/site.png (three pages side by side) and paper.png (the tile behind them)
from PIL import Image,ImageDraw,ImageFont,ImageEnhance
import math,os,random
locale=globals().get('locale',0)
fonts='/System/Library/Fonts/'
def tah(size,b=False):return ImageFont.truetype(fonts+'Supplemental/Tahoma'+(' Bold' if b else '')+'.ttf',size)
def times(size,b=False):return ImageFont.truetype(fonts+'Supplemental/Times New Roman'+(' Bold' if b else '')+'.ttf',size)
def ming(size):return ImageFont.truetype(fonts+'ヒラギノ角ゴシック W4.ttc',size-1) if locale else tah(size)
def tr(en,ja):return (en,ja)[locale]
LINK,SEEN,INK,GREY='#0000ee','#551a8b','#000000','#c0c0c0'
PR='tools/webcore/prints/'
def pen(im):d=ImageDraw.Draw(im);return d
# ---- the wallpaper as a tile: the same sprigs in the same places as src/webcoreLife.js, 80 pixels to 0.6 m
def paper():
    k=8;S=80*k;im=Image.new('RGB',(S,S),'#f8eef3');d=ImageDraw.Draw(im);u=S/512
    for i in range(0,8,2):d.rectangle([i*64*u,0,(i+1)*64*u,S],fill='#f1e1ee')
    for i in range(8):d.rectangle([i*64*u-u,0,i*64*u+u,S],fill='#e3cbe3')
    def sprig(x,y,s,a):
        T=lambda p,t=0,o=(0,0):(lambda q:((x+s*(q[0]*math.cos(a)-q[1]*math.sin(a)))*u,(y+s*(q[0]*math.sin(a)+q[1]*math.cos(a)))*u))((o[0]+p[0]*math.cos(t)-p[1]*math.sin(t),o[1]+p[0]*math.sin(t)+p[1]*math.cos(t)))
        stem=[T(((1-t)**2*0+2*t*(1-t)*10+t*t*-4,(1-t)**2*8+2*t*(1-t)*50+t*t*86)) for t in [i/12 for i in range(13)]];d.line(stem,fill='#7fa07a',width=int(7*u*s))
        el=lambda rx,ry,t,o,c:d.polygon([T((rx*math.cos(q),ry*math.sin(q)),t,o) for q in [i*.2 for i in range(32)]],fill=c)
        for a0,b0,t in [(-20,66,-.8),(18,54,.7)]:el(11,20,t,(a0,b0),'#8fb58a')
        for t,l,c in [(-2,34,'#8f6fdc'),(-1.14,34,'#8f6fdc'),(.15,30,'#b195ee'),(2.99,30,'#b195ee'),(1.57,38,'#a080e4')]:el(l*.6,l*.44,t,(l*.55*math.cos(t),l*.55*math.sin(t)),c)
        el(8,8,0,(0,2),'#ffe9a0')
    sprig(128,110,.95,-.12);sprig(384,350,.95,.14)
    return im.resize((80,80),Image.BOX).quantize(14,dither=0).convert('RGB')
TILE=paper()
PALE=Image.blend(TILE,Image.new('RGB',(80,80),'#fbf4fa'),.55) # behind writing
def tiled(im,box,x0=0,y0=0):
    r=Image.new('RGB',(box[2]-box[0],box[3]-box[1]))
    for y in range(-y0%80-80,r.height,80):
        for x in range(-x0%80-80,r.width,80):r.paste(PALE,(x,y))
    im.paste(r,box[:2])
def bevel(d,b,up=True,fill=GREY):
    x0,y0,x1,y1=b;d.rectangle(b,fill=fill);a,c=('#ffffff','#808080') if up else ('#808080','#ffffff')
    d.line([x0,y1,x0,y0,x1,y0],fill=a);d.line([x0,y1,x1,y1,x1,y0],fill=c)
def gif(src,size,colors,tint=None,crop=None,flip=False,contrast=1.15):
    a=Image.open(PR+src).convert('RGBA')
    if crop:a=a.crop([int(v*s) for v,s in zip(crop,a.size*2)])
    if flip:a=a.transpose(0)
    a=a.resize(size,Image.LANCZOS);m=a.getchannel('A').point(lambda v:255 if v>120 else 0);g=ImageEnhance.Contrast(a.convert('RGB')).enhance(contrast)
    if tint:
        L=g.convert('L');lo,mid,hi=tint;g=Image.merge('RGB',[L.point([int(lo[c]+(mid[c]-lo[c])*v/128) if v<128 else int(mid[c]+(hi[c]-mid[c])*(v-128)/127) for v in range(256)]) for c in range(3)])
    return g.quantize(colors).convert('RGB').quantize(palette=g.quantize(colors),dither=1).convert('RGB'),m
def star(d,x,y,r,c):
    for i in range(r+1):
        for s in (-1,1):d.point([(x+s*i,y),(x,y+s*i)],fill=c)
    d.point([(x-1,y-1),(x+1,y-1),(x-1,y+1),(x+1,y+1)],fill=c)
def bud(d,x,y):  # the page's own little sign
    for a,b,c in [(1,0,'#8f6fdc'),(4,0,'#8f6fdc'),(0,3,'#b195ee'),(5,3,'#b195ee'),(2,5,'#a080e4')]:d.rectangle([x+a,y+b,x+a+2,y+b+2],fill=c)
    d.rectangle([x+3,y+3,x+4,y+4],fill='#ffe9a0')
# the window of a browser: grey, a title, a menu, an address, a word at the bottom. Returns what is left
def browser(im,title,addr,word,menu=True,bar=None):
    d=pen(im);w,h=im.size;bevel(d,[0,0,w-1,h-1]);
    for x in range(2,w-2):
        t=(x-2)/(w-4);d.line([x,2,x,19],fill=(int(8+100*t),int(8+90*t),int(118+108*t)))
    bud(d,6,7);d.text((18,4),title,font=ming(12),fill='#ffffff');d.text((19,4),title,font=ming(12),fill='#ffffff')
    for i in range(3):
        x=w-18-i*16-(2 if i else 0);bevel(d,[x,4,x+13,17])
        if i==0:
            for k in range(7):d.point([(x+3+k,7+k),(x+4+k,7+k),(x+9-k,7+k),(x+10-k,7+k)],fill=INK)
        elif i==1:d.rectangle([x+3,6,x+10,14],outline=INK);d.line([x+3,7,x+10,7],fill=INK)
        else:d.rectangle([x+3,13,x+8,14],fill=INK)
    y=21
    if menu:
        x=6
        for t in [tr('File','ファイル'),tr('Edit','編集'),tr('View','表示'),tr('Help','ヘルプ')]:
            if x+d.textlength(t,font=ming(12))>w-6:break
            d.text((x,y+1),t,font=ming(12),fill=INK);x+=int(d.textlength(t,font=ming(12)))+10
        y+=16
    if addr:
        d.text((6,y+3),tr('URL','URL'),font=ming(12),fill=INK);bevel(d,[34,y,w-5,y+17],False,'#ffffff');d.text((39,y+2),addr,font=ming(12),fill=INK);y+=20
    bevel(d,[3,y,w-4,h-20],False,'#ffffff');bevel(d,[3,h-17,w-4,h-4],False);d.text((8,h-17),word,font=ming(12),fill=INK)
    box=[4,y+1,w-19 if bar else w-5,h-21]
    if bar:
        x=w-18;t=y+1;b=h-21
        for q in range(t,b):
            for p in range(x,x+14):
                if (p+q)%2:d.point((p,q),fill='#ffffff')
                else:d.point((p,q),fill=GREY)
        bevel(d,[x,t,x+13,t+13]);bevel(d,[x,b-13,x+13,b]);bevel(d,[x,t+14,x+13,t+14+int((b-t-28)*bar)])
        for k in range(4):d.line([x+6-k,t+5+k,x+7+k,t+5+k],fill=INK);d.line([x+6-k,b-5-k,x+7+k,b-5-k],fill=INK)
    return d,box
def link(d,x,y,t,f,c,o=1):
    d.text((x,y),t,font=f,fill=c);b=d.textbbox((x,y),t,font=f);d.line([b[0],b[3]+o,b[2],b[3]+o],fill=c);return b[2]
def rule(d,x0,x1,y):d.line([x0,y,x1,y],fill='#808080');d.line([x0,y+1,x1,y+1],fill='#ffffff')
def mid(d,cx,y,t,f,c):w=d.textlength(t,font=f);d.text((int(cx-w/2),y),t,font=f,fill=c)
V=((24,10,60),(128,92,205),(250,240,255));B=((4,6,46),(48,92,225),(236,246,255))

# ---- 1. home
def home():
    im=Image.new('RGB',(480,320));d,(x0,y0,x1,y1)=browser(im,tr('Violet’s Homepage','すみれのホームページ'),'http://home/~viola/index.htm',tr('Done','完了'),bar=.72);tiled(im,(x0,y0,x1+1,y1+1),0,16);d=pen(im);cx=(x0+x1)//2
    t=tr('Violet’s Homepage','すみれのホームページ');f=ming(32)
    for o,c in [((2,2),'#c9aef2'),((0,0),SEEN),((1,0),SEEN)]:mid(d,cx+o[0],y0+5+o[1],t,f,c)
    # a picture of two hands, 16 colours
    bx=[cx-128,y0+44,cx+128,y0+134];d.rectangle([bx[0]-2,bx[1]-2,bx[2]+1,bx[3]+1],fill='#ffffff',outline='#808080');sky=Image.new('RGB',(256,90))
    q=ImageDraw.Draw(sky)
    for y in range(90):q.line([0,y,256,y],fill=(int(10+14*y/90),int(10+20*y/90),int(60+110*y/90)))
    random.seed(4)
    for _ in range(46):q.point((random.randrange(256),random.randrange(90)),fill=random.choice(['#8fa8ff','#ffffff','#5a6ae0']))
    sky=sky.quantize(12,dither=1).convert('RGB')
    for s,fl,at,tn in [('handm.png',True,(2,1),B),('hand.png',False,(142,2),V)]:
        g,m=gif(s,(112,92),12,tn,flip=fl);sky.paste(g,at,m)
    q=ImageDraw.Draw(sky);star(q,128,40,9,'#ffffff');star(q,140,22,4,'#cfe0ff');im.paste(sky,(bx[0],bx[1]))
    rule(d,x0+30,x1-30,y0+143)
    # what has been read is violet, what has not is still blue
    f=ming(16);x=cx-(155 if locale else 175)
    for t,c in [(tr('Diary','日記'),SEEN),(tr('Flowers','花'),SEEN),(tr('Music','音楽'),LINK),(tr('Guestbook','掲示板'),SEEN),(tr('Friends','友だち'),LINK)]:
        x=link(d,x,y0+151,t,f,c)+20
    # still being built
    y=y0+177
    for x in range(cx-84,cx+84):
        for k in range(10):d.point((x,y+k),fill='#1a2ce0' if (x+k)//9%2 else '#ffffff')
    d.rectangle([cx-56,y-2,cx+56,y+11],fill='#ffffff',outline='#1a2ce0');mid(d,cx,y-1,tr('Under construction','工事中'),ming(12),'#1a2ce0')
    y=y0+197;s=tr('Visitor No.','あなたは');e=tr('','人目のお客様です');f=ming(12);w=d.textlength(s,font=f)+66+d.textlength(e,font=f);x=int(cx-w/2);d.text((x,y+1),s,font=f,fill=INK);x+=int(d.textlength(s,font=f))+4
    for c in '000217':
        d.rectangle([x,y-1,x+8,y+13],fill='#05061e',outline='#5a6ae0');d.text((x+2,y),c,font=tah(11,True),fill='#a9d8ff');x+=9
    d.text((x+4,y+1),e,font=f,fill=INK)
    return im
# ---- 2. the flower: a page nobody gave a colour, so it is grey. The picture is still on its way
def flower():
    im=Image.new('RGB',(320,320));d,(x0,y0,x1,y1)=browser(im,tr('Flowers','花'),'http://home/~viola/flower.htm',tr('Downloading violet04.gif ... 61%','violet04.gif を受信中 ... 61%'),bar=.4);d.rectangle([x0,y0,x1,y1],fill=GREY)
    d.text((x0+10,y0+6),'Viola odorata L.',font=times(26,True),fill=INK);rule(d,x0+8,x1-8,y0+38)
    W,H=164,164;px,py=x0+10,y0+46;d.rectangle([px-1,py-1,px+W,py+H],outline=SEEN);g=Image.new('RGB',(W,H),'#efe6fa');a,m=gif('violet.png',(150,166),40,crop=(.27,.03,.88,.70));g.paste(a,(9,0),m);g=g.quantize(40,dither=1).convert('RGB')
    out=Image.new('RGB',(W,H),GREY);y=0
    for y1_,b in [(92,1),(116,4),(140,8),(164,16)]:
        q=g.resize((max(1,W//b),max(1,H//b)),Image.BOX).resize((W,H),0) if b>1 else g;out.paste(q.crop((0,y,W,y1_)),(0,y));y=y1_
    im.paste(out,(px,py))
    # the others, small. One of them never came
    crops=[(.27,.03,.88,.70),(.40,.14,.80,.56),(.30,.00,.60,.30),(.10,.45,.60,.98)]
    for i in range(4):
        tx=px+W+14+(i%2)*56;ty=py+(i//2)*62;bevel(d,[tx-3,ty-3,tx+48,ty+50],False)
        if i==2:
            d.rectangle([tx,ty,tx+45,ty+47],fill=GREY);d.line([tx,ty+47,tx,ty,tx+45,ty],fill='#808080');d.rectangle([tx+4,ty+4,tx+16,ty+18],fill='#ffffff',outline='#808080')
            for k in range(6):d.point([(tx+7+k,ty+7+k),(tx+12-k,ty+7+k),(tx+8+k,ty+7+k),(tx+13-k,ty+7+k)],fill='#d02040')
        else:
            q=Image.new('RGB',(46,48),'#efe6fa');a,m=gif('violet.png',(46,48),20,crop=crops[i]);q.paste(a,(0,0),m);im.paste(q.quantize(16,dither=1).convert('RGB'),(tx,ty))
    f=ming(12);tx=px+W+11;ty=py+130
    for t in [tr('Blooms Feb–Apr','花期 2〜4月'),tr('Fragrant','香りあり')]:d.text((tx,ty),t,font=f,fill=INK);ty+=16
    link(d,px,y1-20,tr('Home','ホーム'),ming(16),SEEN);link(d,px+68,y1-20,tr('Next','次へ'),ming(16),LINK)
    return im
# ---- 3. the book for whoever comes by
def book():
    im=Image.new('RGB',(160,400));d,(x0,y0,x1,y1)=browser(im,tr('Guestbook','掲示板'),None,tr('Done','完了'),menu=False,bar=.9);tiled(im,(x0,y0,x1+1,y1+1),0,0);d=pen(im);f=ming(12);cx=(x0+x1)//2
    mid(d,cx,y0+8,tr('Guestbook','掲示板'),ming(24),SEEN);mid(d,cx+1,y0+8,tr('Guestbook','掲示板'),ming(24),SEEN);rule(d,x0+8,x1-8,y0+38)
    d.text((x0+9,y0+47),tr('Name','名前'),font=f,fill=INK);bevel(d,[x0+45,y0+45,x1-9,y0+61],False,'#ffffff');d.text((x0+9,y0+69),tr('Message','本文'),font=f,fill=INK);bevel(d,[x0+9,y0+84,x1-9,y0+146],False,'#ffffff');d.line([x0+14,y0+89,x0+14,y0+100],fill=INK)
    for x,t in [(x0+9,tr('Send','送信')),(x0+54,tr('Clear','消去'))]:bevel(d,[x,y0+153,x+39,y0+171]);d.text((x+8,y0+156),t,font=f,fill=INK)
    rule(d,x0+8,x1-8,y0+181);[d.line([x0+12,y0+200+i*22,x1-12,y0+200+i*22],fill='#d8c4ea') for i in range(6)]
    link(d,x0+9,y0+330-0,tr('Home','ホーム'),f,SEEN) if y0+345<y1 else link(d,x0+9,y1-18,tr('Home','ホーム'),f,SEEN)
    return im
out=Image.new('RGB',(960,400),'#000');[out.paste(p,(x,0)) for p,x in [(home(),0),(flower(),480),(book(),800)]]
if __name__=='__main__':
    os.makedirs('public/webcore',exist_ok=True);out.quantize(200,dither=0).save('public/webcore/site.png',optimize=True);TILE.quantize(16,dither=0).save('public/webcore/paper.png',optimize=True)
    out.resize((1920,800),0).save('.work/wc/site.png');TILE.resize((640,640),0).save('.work/wc/tile.png');print([os.path.getsize('public/webcore/'+f) for f in ['site.png','paper.png']])
