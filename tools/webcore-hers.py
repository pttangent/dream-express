# python tools/webcore-hers.py : three photographs of a woman as one had them on a computer in 2000: small, few colours, each in a
# window. The originals are black and white; the colours of skin, hair and cloth are laid over their light here. They hang before the
# wall while one is in her room (webcoreStacks.js).
import json,os
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageFilter,ImageChops
HERE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
def font(n,s):
    for p in ('C:/Windows/Fonts/','/System/Library/Fonts/Supplemental/'):
        for q in n:
            if os.path.exists(p+q):return ImageFont.truetype(p+q,s)
    return ImageFont.load_default()
BOLD=font(['tahomabd.ttf','Tahoma Bold.ttf'],15)
SKIN=[(0,(34,18,16)),(.16,(74,40,32)),(.38,(152,94,72)),(.60,(208,150,120)),(.82,(240,200,172)),(1,(255,238,220))]
HAIR=[(0,(16,9,8)),(.25,(58,33,22)),(.55,(120,76,48)),(1,(190,140,100))]
LIP=[(0,(60,18,22)),(.4,(158,74,76)),(.7,(206,122,116)),(1,(244,190,180))]
def tone(l,stops):
    lut=[]
    for c in range(3):
        for i in range(256):
            t=i/255
            for (a,p),(b,q) in zip(stops,stops[1:]):
                if t<=b:lut.append(int(p[c]+(q[c]-p[c])*(t-a)/(b-a)));break
    return Image.merge('RGB',(l,l,l)).point(lut)
def cloth(dark,mid,light):return [(0,dark),(.4,mid),(1,light)]
def paint(name,ground,layers,box,w,h,colours=40,gamma=1,smooth=0):
    l=ImageOps.autocontrast(Image.open(os.path.join(HERE,'tools/webcore/portraits',name+'.jpg')).convert('L'),cutoff=1).point([int(255*(i/255)**gamma) for i in range(256)]);k=l.width/700
    if smooth:l=l.filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(smooth))
    out=tone(l,ground)
    for stops,poly,least,soft in layers:
        m=Image.new('L',l.size);ImageDraw.Draw(m).polygon([(x*k,y*k) for x,y in poly],fill=255);m=m.filter(ImageFilter.GaussianBlur(soft))
        if least:m=ImageChops.multiply(m,l.filter(ImageFilter.GaussianBlur(2)).point([max(0,min(255,int((i/255-least)*900))) for i in range(256)]))
        out.paste(tone(l,stops),mask=m)
    out=out.crop([int(v*k) for v in box]);out=ImageOps.fit(out,(w//2,h//2),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1,70,0))
    return out.quantize(palette=out.quantize(colours,method=Image.Quantize.MEDIANCUT),dither=Image.Dither.FLOYDSTEINBERG).convert('RGB').resize((w,h),Image.NEAREST)
def bevel(d,b,up=True,fill='#c0c0c0'):
    x0,y0,x1,y1=b;d.rectangle(b,fill=fill);a,c=('#ffffff','#808080') if up else ('#808080','#ffffff');d.line([x0,y1,x0,y0,x1,y0],fill=a,width=2);d.line([x0,y1,x1,y1,x1,y0],fill=c,width=2)
def window(title,pic):
    w,h=pic.size;W,H=w+16,h+42;im=Image.new('RGB',(W,H));d=ImageDraw.Draw(im);d.fontmode='1';bevel(d,[0,0,W-1,H-1])
    for x in range(4,W-4):t=(x-4)/(W-8);d.line([x,4,x,29],fill=tuple(int(p+(q-p)*t) for p,q in zip((8,8,120),(110,98,226))))
    d.text((11,8),title,font=BOLD,fill='#ffffff')
    for i in range(3):
        x=W-28-i*22-(3 if i else 0);bevel(d,[x,7,x+19,26]);k='#000000'
        if i==0:d.line([x+6,12,x+14,20],fill=k,width=2);d.line([x+14,12,x+6,20],fill=k,width=2)
        elif i==1:d.rectangle([x+5,11,x+14,20],outline=k,width=2)
        else:d.rectangle([x+5,19,x+11,20],fill=k)
    bevel(d,[6,32,W-7,H-7],False);im.paste(pic,(8,34));return im
reach=paint('reach',cloth((22,26,32),(66,78,88),(140,150,156)),[
  (SKIN,[(0,560),(30,500),(40,455),(130,460),(165,390),(210,335),(265,380),(300,545),(275,655),(330,660),(420,690),(380,500),(310,400),(312,300),(360,215),(315,150),(330,95),(375,60),(420,60),(480,140),(530,290),(640,480),(697,680),(560,800),(440,834),(0,834)],.13,3),
  (HAIR,[(0,300),(40,268),(100,254),(170,280),(210,330),(180,375),(150,440),(128,478),(112,462),(80,452),(56,466),(44,500),(36,560),(14,610),(0,640)],0,7)],(0,30,700,834),330,380)
AUBURN=[(0,(22,12,10)),(.25,(84,44,26)),(.5,(150,88,50)),(.75,(208,146,90)),(1,(250,214,160))]
look=paint('look',cloth((20,22,34),(52,58,84),(120,124,150)),[
  (AUBURN,[(150,300),(200,180),(270,125),(340,115),(430,145),(510,230),(590,330),(650,450),(690,600),(700,700),(700,880),(430,880),(440,640),(470,470),(470,330),(330,220),(215,300),(200,470),(230,640),(160,700),(90,560)],0,9),
  (SKIN,[(208,310),(222,255),(262,232),(330,212),(395,228),(440,275),(462,330),(478,372),(466,402),(448,430),(442,480),(425,535),(412,600),(395,660),(340,700),(300,670),(268,590),(236,520),(214,430)],.02,6),
  (LIP,[(292,488),(328,478),(350,480),(382,486),(362,502),(332,508),(308,500)],0,4)],(130,95,650,664),320,350,56,.54,1.2)
hand=paint('hand',cloth((14,13,20),(50,46,70),(120,112,140)),[
  (SKIN,[(12,560),(50,505),(240,435),(415,318),(436,330),(432,392),(340,470),(570,392),(594,408),(575,445),(440,515),(485,515),(498,580),(476,625),(478,700),(400,714),(508,780),(508,816),(470,812),(290,718),(100,700),(20,640)],.10,4),
  ([(0,(40,28,20)),(.5,(140,108,76)),(1,(226,200,160))],[(220,285),(290,285),(296,350),(222,352)],.16,2),([(0,(40,28,20)),(.5,(140,108,76)),(1,(226,200,160))],[(215,742),(292,742),(294,822),(214,822)],.16,2)],(0,240,640,850),290,280)
ALL=[('reach','me_01.jpg',reach),('look','me_02.jpg',look),('hand','hand.jpg',hand)]
SIZE=(1024,428);sheet=Image.new('RGB',SIZE,'#c0c0c0');at={};x=0
for n,title,pic in ALL:im=window(title,pic);sheet.paste(im,(x,0));at[n]=[x,0,*im.size];x+=im.size[0]+8
sheet.quantize(256,dither=Image.Dither.NONE).save(os.path.join(HERE,'public/webcore/hers.png'),optimize=True)
json.dump({'size':SIZE,'at':at},open(os.path.join(HERE,'src/webcoreHers.json'),'w'));print(at,os.path.getsize(os.path.join(HERE,'public/webcore/hers.png')))
