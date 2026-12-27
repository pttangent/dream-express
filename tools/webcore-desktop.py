# python tools/webcore-desktop.py : what the computer on the desk shows, in three languages -> public/webcore/desktop*.webp
# It is one of the see-through all-in-one machines of 1999, so the desktop is of that kind: menus along the top, icons down the right side,
# grey windows with lines in their title, a strip of small switches at the foot. Everything is drawn here, and there is no maker's sign.
import math,os
import numpy as np
from PIL import Image,ImageDraw,ImageFont
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public/webcore');W,H=800,620
# the backdrop: broad folds of blue, as if of cloth under water
Y,X=np.mgrid[0:H,0:W];u,v=X/W,Y/H;q=u*1.5+.55*np.sin(v*2.6+.5)+.16*np.sin(u*5.2+v*3.1);f=.5+.5*np.sin(q*5.4+1.2*np.sin(v*3.3+u*1.7));g=.5+.5*np.sin(q*11.+v*4.2);k=np.clip(.16+.52*f**1.5+.16*g*f+.14*(1-v),0,1)[...,None]
S=[np.array(c,float) for c in((30,48,116),(62,98,178),(112,152,216),(176,204,240))];t=k*3;i=np.clip(t.astype(int),0,2);C=np.array(S);base=C[i[...,0]]+(C[i[...,0]+1]-C[i[...,0]])*(t-i);base+=((np.random.default_rng(3).random((H,W,1))-.5)*3);base=Image.fromarray(np.clip(base,0,255).astype('uint8'))
T={'':('mingliu.ttc',1,12,['檔案','編輯','顯示','視窗','特別','輔助說明'],'上午 12:04','桌面',['硬碟','紫羅蘭','文件','垃圾桶'],['照片','音樂','信件','字體','遊戲','系統檔案夾'],'6 個項目，可用空間 1.2 GB'),
   '-en':('tahoma.ttf',0,11,['File','Edit','View','Window','Special','Help'],'12:04 AM','Desktop',['Hard Disk','Violets','Documents','Trash'],['Pictures','Music','Letters','Fonts','Games','System'],'6 items, 1.2 GB available'),
   '-ja':('msgothic.ttc',0,12,['ファイル','編集','表示','ウインドウ','特別','ヘルプ'],'0:04','デスクトップ',['ハードディスク','すみれ','書類','ゴミ箱'],['写真','音楽','手紙','フォント','ゲーム','システムフォルダ'],'6 項目、1.2 GB 空き')}
K=6;O=(24,24,40,255)
def icon(k,s=36):   # 40 by 40, drawn large and brought down
    i=Image.new('RGBA',(40*K,)*2);d=ImageDraw.Draw(i);P=lambda *p:[(a*K,b*K) for a,b in p]
    def poly(p,c,o=O,q=6):d.polygon(P(*p),fill=c);d.line(P(*p,p[0]),fill=o,width=q,joint='curve')
    if k=='disk':poly([(3,17),(10,11),(37,11),(37,23),(30,30),(3,30)],(120,124,140,255));poly([(3,17),(10,11),(37,11),(30,17)],(226,228,236,255));poly([(3,17),(30,17),(30,30),(3,30)],(196,199,210,255));poly([(30,17),(37,11),(37,23),(30,30)],(150,153,168,255));d.line(P((6,26),(20,26)),fill=(90,94,110,255),width=7);d.ellipse([25*K,24.6*K,27.4*K,27*K],fill=(80,210,90,255))
    elif k=='trash':
        poly([(10,12),(30,12),(28,37),(12,37)],(190,194,206,255));poly([(8,8),(32,8),(32,12),(8,12)],(220,222,232,255));poly([(16,5),(24,5),(24,8),(16,8)],(220,222,232,255));[d.line(P((14.6+j*3.6,15),(15.4+j*3.1,34)),fill=(116,120,138,255),width=8) for j in range(4)];d.line(P((11.5,13.5),(13,36)),fill=(244,245,250,255),width=6)
    elif k=='violet':
        for j,(a,q) in enumerate(((-.62,1),(math.pi+.62,1),(.42,1),(math.pi-.42,1),(math.pi/2,1.15))):cx,cy=20+9*math.cos(a),19+9*math.sin(a);r=8.6*q;d.ellipse([(cx-r)*K,(cy-r)*K,(cx+r)*K,(cy+r)*K],fill=((122,76,220,255),(122,76,220,255),(150,104,240,255),(150,104,240,255),(168,124,255,255))[j],outline=(40,20,90,255),width=6)
        d.ellipse([17*K,16*K,23*K,22*K],fill=(255,206,60,255),outline=(150,90,10,255),width=4)
    else:   # a folder, seen from a little above
        poly([(4,12),(6,9),(15,9),(17,12),(36,12),(36,32),(4,32)],(116,140,214,255));poly([(3,16),(35,16),(35,33),(3,33)],(168,190,244,255));d.line(P((4.4,17.6),(33.6,17.6)),fill=(226,234,255,255),width=7);d.line(P((34,18),(34,32),(5,32)),fill=(116,140,214,255),width=6)
        if k=='pic':poly([(11,20),(27,20),(27,30),(11,30)],(250,250,255,255),q=4);d.polygon(P((12,29),(17,23),(20,27),(23,25),(26,29)),fill=(80,150,90,255));d.ellipse([22*K,21*K,25*K,24*K],fill=(250,200,60,255))
        elif k=='note':d.ellipse([12*K,26*K,17*K,30*K],fill=O);d.ellipse([20*K,25*K,25*K,29*K],fill=O);d.line(P((16.6,28),(16.6,20.4),(24.6,19.2),(24.6,27)),fill=O,width=9)
        elif k=='mail':poly([(11,20),(27,20),(27,30),(11,30)],(255,255,255,255),q=4);d.line(P((11,20),(19,26),(27,20)),fill=O,width=5)
        elif k=='font':f=ImageFont.truetype('C:/Windows/Fonts/timesbd.ttf',14*K);d.text((14.4*K,16.6*K),'A',font=f,fill=O)
        elif k=='game':poly([(11,22),(27,22),(29,29),(25,30),(23,27),(15,27),(13,30),(9,29)],(240,240,248,255),q=4);d.line(P((13,24.6),(17,24.6)),fill=O,width=6);d.line(P((15,22.8),(15,26.4)),fill=O,width=6);d.ellipse([22*K,23.4*K,24.6*K,26*K],fill=(220,60,90,255))
        elif k=='sys':poly([(12,19),(26,19),(26,29),(12,29)],(232,234,242,255),q=4);d.rectangle([14*K,21*K,24*K,26.4*K],fill=(60,100,200,255));d.line(P((16,31),(22,31)),fill=O,width=8)
    return i.resize((s,s),Image.LANCZOS)
G=lambda v:(v,v,v)
TIME={}
for lang,(fn,ix,size,menu,clock,app,desk,names,foot) in T.items():
    im=base.copy();d=ImageDraw.Draw(im);d.fontmode='1';F=ImageFont.truetype('C:/Windows/Fonts/'+fn,size,index=ix);L=lambda s:int(d.textlength(s,font=F))
    bold=lambda x,y,s,c:[d.text((x+e,y),s,font=F,fill=c) for e in(0,1)]
    def put(ic,x,y):im.paste(ic,(x,y),ic)
    # along the top
    d.rectangle([0,0,W,21],fill=G(221));d.line([0,0,W,0],fill='white');d.line([0,20,W,20],fill=G(153));d.line([0,21,W,21],fill='black');put(icon('violet',17),12,2);x=42
    for m in menu:bold(x,5,m,'black');x+=L(m)+22
    x=W-24-L(app);put(icon('violet',15),x-20,3);bold(x,5,app,'black');d.line([x-30,3,x-30,18],fill=G(150));d.line([x-29,3,x-29,18],fill='white');# the time is put there by the page (src/clock.js); here only its letters are cut, a row of bits to a line, and where it ends
    cut={}
    for ch in sorted(set({'':'上下午','-en':'APM','-ja':''}[lang]+'0123456789: ')):
        q=Image.new('1',(L(ch)+2,16));e=ImageDraw.Draw(q);e.fontmode='1';[e.text((z,2),ch,font=F,fill=1) for z in(0,1)];cut[ch]=[L(ch),[sum(1<<z for z in range(q.width) if q.getpixel((z,r))) for r in range(16)]]
    TIME[lang[1:] or 'zh-Hant']={'end':x-44,'y':3,'glyphs':cut}
    # icons down the right side; a name stands on a plain ground
    for j,(ic,n) in enumerate(zip(('disk','violet','folder','trash'),desk)):
        cx=W-58;y=36+j*78 if j<3 else H-84;put(icon(ic,40),cx-20,y);w=L(n);d.rectangle([cx-w//2-3,y+42,cx-w//2+w+3,y+56],fill=(206,218,240));d.text((cx-w//2,y+43),n,font=F,fill='black')
    # one window, open
    x0,y0,x1,y1=70,74,560,404;d.rectangle([x0+2,y0+2,x1+2,y1+2],fill=(20,30,70));d.rectangle([x0,y0,x1,y1],fill=G(204),outline='black');d.line([x0+1,y1-1,x0+1,y0+1,x1-1,y0+1],fill='white');d.line([x0+2,y1-1,x1-1,y1-1,x1-1,y0+2],fill=G(140))
    title=desk[0];w=L(title)
    for q in range(6):y=y0+6+q*2;d.line([x0+24,y,x1-42,y],fill='white');d.line([x0+25,y+1,x1-41,y+1],fill=G(128))
    m=(x0+x1)//2;d.rectangle([m-w//2-26,y0+4,m+w//2+10,y0+19],fill=G(204));put(icon('disk',17),m-w//2-20,y0+3);bold(m-w//2+2,y0+6,title,'black')
    for a in(x0+7,x1-36,x1-19):
        d.rectangle([a,y0+5,a+12,y0+17],fill=G(210),outline=G(40));d.line([a+1,y0+16,a+1,y0+6,a+11,y0+6],fill='white');d.line([a+2,y0+16,a+11,y0+16,a+11,y0+7],fill=G(130))
        if a==x1-36:d.rectangle([a+1,y0+6,a+7,y0+12],outline=G(40))
        if a==x1-19:d.line([a+1,y0+10,a+11,y0+10],fill=G(40));d.line([a+1,y0+12,a+11,y0+12],fill=G(40))
    d.rectangle([x0+6,y0+23,x1-6,y0+41],fill=G(221),outline=G(120));d.text((m-L(foot)//2,y0+26),foot,font=F,fill='black');b=[x0+6,y0+42,x1-22,y1-22];d.rectangle(b,fill='white',outline='black')
    for j,(ic,n) in enumerate(zip(('pic','note','mail','font','game','sys'),names)):cx=b[0]+84+(j%3)*146;y=b[1]+26+(j//3)*112;put(icon(ic,46),cx-23,y);d.text((cx-L(n)//2,y+49),n,font=F,fill='black')
    def bar(x,y,X,Y,up):   # a bar to scroll with, and its blue thumb
        d.rectangle([x,y,X,Y],fill=G(238),outline='black')
        ends=[(x,y,x+15,y+15,0),(X-15,Y-15,X,Y,1)]
        for a,c,e,h_,s in ends:
            d.rectangle([a,c,e,h_],fill=G(214),outline='black');d.line([a+1,h_-1,a+1,c+1,e-1,c+1],fill='white');q,r=(a+e)//2,(c+h_)//2;k=1 if s else -1
            d.polygon([(q-4,r-2*k),(q+4,r-2*k),(q,r+3*k)] if up else [(r_x,r_y) for r_x,r_y in((q-2*k,r-4),(q-2*k,r+4),(q+3*k,r))],fill='black')
        t=(x,y+15,X,y+110) if up else (x+15,y,x+190,Y);d.rectangle(t,fill=(148,160,224),outline='black');d.line([t[0]+1,t[3]-1,t[0]+1,t[1]+1,t[2]-1,t[1]+1],fill=(212,218,255));d.line([t[0]+2,t[3]-1,t[2]-1,t[3]-1,t[2]-1,t[1]+2],fill=(90,100,170))
        for q in range(4):
            a,c=((t[0]+4,(t[1]+t[3])//2-6+q*3) if up else ((t[0]+t[2])//2-6+q*3,t[1]+4));e=(a+7,c) if up else (a,c+7);d.line([a,c,*e],fill=(212,218,255));d.line([a+(0 if up else 1),c+(1 if up else 0),e[0]+(0 if up else 1),e[1]+(1 if up else 0)],fill=(90,100,170))
    bar(x1-22,y0+42,x1-6,y1-22,True);bar(x0+6,y1-22,x1-22,y1-6,False);[d.line([x1-18+q*4,y1-9,x1-9,y1-18+q*4],fill=G(110)) for q in range(3)]
    # the strip of switches
    y=H-40;d.rectangle([0,y,250,y+24],fill=G(204),outline='black');d.line([1,y+1,249,y+1],fill='white')
    for j in range(7):
        a=6+j*32;d.rectangle([a,y+3,a+28,y+21],fill=G(216),outline=G(120));d.line([a+1,y+20,a+1,y+4,a+27,y+4],fill='white');c=a+10;z=y+12;d.polygon([(a+20,z-3),(a+25,z),(a+20,z+3)],fill='black')
        if j==0:d.polygon([(c-5,z-2),(c-2,z-2),(c+2,z-6),(c+2,z+6),(c-2,z+2),(c-5,z+2)],fill='black');d.arc([c,z-5,c+7,z+5],-60,60,fill='black')
        elif j==1:d.ellipse([c-5,z-5,c+5,z+5],outline='black');d.pieslice([c-5,z-5,c+5,z+5],-90,90,fill='black')
        elif j==2:d.rectangle([c-6,z-5,c+6,z+3],outline='black');d.rectangle([c-4,z-3,c+4,z+1],fill=(80,120,220));d.line([c-3,z+5,c+3,z+5],fill='black')
        elif j==3:d.ellipse([c-6,z-6,c+6,z+6],outline='black',fill=(210,220,245));d.ellipse([c-1,z-1,c+1,z+1],fill='black')
        elif j==4:d.rectangle([c-6,z-4,c+4,z+4],outline='black');d.rectangle([c+5,z-2,c+6,z+2],fill='black');d.rectangle([c-4,z-2,c+1,z+2],fill=(60,180,80))
        elif j==5:d.rectangle([c-6,z-1,c+6,z+5],outline='black',fill='white');d.rectangle([c-4,z-5,c+4,z-1],outline='black',fill='white')
        else:d.line([c-6,z+4,c-2,z-4,c+2,z+4,c+6,z-4],fill='black',width=2)
    d.polygon([(250,y),(262,y+5),(262,y+19),(250,y+24)],fill=G(190),outline='black')
    # the arrow
    A=[(0,0),(0,16),(4,12),(7,18),(9,17),(6,11),(12,11)];d.polygon([(430+a,470+b) for a,b in A],fill='black',outline='white')
    q=os.path.join(OUT,'desktop'+lang+'.webp');im.save(q,quality=92,method=6);print(lang,os.path.getsize(q))
Image.open(os.path.join(OUT,'desktop.webp')).save('.work/platform/desktop.png')
import json;json.dump(TIME,open(os.path.join(OUT,'../../src/webcoreTime.json'),'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
