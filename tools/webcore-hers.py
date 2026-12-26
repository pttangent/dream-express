# python tools/webcore-hers.py : three windows of a woman, in the dots and the frames of the posters on the wall (webcore-pages.mjs).
# They hang before the wall while one is in her room (webcoreStacks.js); like everything that is blue here they are violet until then.
import json,math,os
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageFilter
HERE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
def font(n,s):
    for p in ('C:/Windows/Fonts/','/System/Library/Fonts/Supplemental/'):
        for q in n:
            if os.path.exists(p+q):return ImageFont.truetype(p+q,s)
    return ImageFont.load_default()
BOLD,MENU,MONO=font(['verdanab.ttf','Verdana Bold.ttf'],17),font(['verdana.ttf','Verdana.ttf'],13),font(['consola.ttf','Courier New.ttf'],14)
S=2
# ---- the ground the posters have: deep blue, brighter behind the figure, a net to the horizon or a grid
def ground(w,h,at,net):
    im=Image.new('RGB',(w*S,h*S));px=im.load();cx,cy=at[0]*w*S,at[1]*h*S;R=.72*w*S
    for y in range(0,h*S,4):
        for x in range(0,w*S,4):
            k=math.exp(-((x-cx)**2+(y-cy)**2)/(R*R)*1.7);c=(int(5+6*k),int(8+16*k),int(48+150*k))
            for v in range(4):
                for u in range(4):
                    if x+u<w*S and y+v<h*S:px[x+u,y+v]=c
    d=ImageDraw.Draw(im)
    if net:
        y0=.70*h*S
        for i in range(-16,17):d.line([w*S/2+i*w*S*.045,y0,w*S/2+i*w*S*.26,h*S],fill=(34,62,206),width=1)
        for i in range(9):y=y0+(h*S-y0)*(i/8)**1.9;d.line([0,y,w*S,y],fill=(34,62,206),width=1)
    else:
        for i in range(1,9):d.line([i*w*S/9,0,i*w*S/9,h*S],fill=(20,38,150),width=1)
        for i in range(1,8):d.line([0,i*h*S/8,w*S,i*h*S/8],fill=(20,38,150),width=1)
    return im
def globe(d,x,y,r,c,w=2):
    for i in range(7):
        a=r*math.cos(i*math.pi/7)
        d.ellipse([x-abs(a),y-r,x+abs(a),y+r],outline=c,width=w)
    for i in range(1,8):
        t=-math.pi/2+i*math.pi/8;q=r*math.cos(t);v=y+r*math.sin(t);d.ellipse([x-q,v-q*.16,x+q,v+q*.16],outline=c,width=w)
def star(d,x,y,r,c=(240,248,255)):
    p=[]
    for i in range(48):
        a=i/48*2*math.pi;k=(abs(math.cos(a))**.5+abs(math.sin(a))**.5)**-2;p.append((x+r*k*math.cos(a)*(.78),y+r*k*math.sin(a)))
    p=[]
    for q in range(4):
        for i in range(12):
            t=i/12;u,v=(1-t)**2.6,t**2.6
            for _ in range(q):u,v=-v,u
            p.append((x+r*.80*u,y+r*v))
    d.polygon(p,fill=c)
# the figure in dots; keep: how much of the light counts, bent so that what is lit is nearly white and what is not is gone
def dots(im,name,box,lo,hi,gamma,pitch=6.6,turn=.36,fade=None,lift=1):
    w,h=im.size;w//=S;h//=S;g=Image.open(os.path.join(HERE,'tools/webcore/portraits',name+'.jpg')).convert('L');a,b=g.size;g=g.crop([int(box[0]*a),int(box[1]*b),int(box[2]*a),int(box[3]*b)]);g=ImageOps.fit(ImageOps.autocontrast(g,cutoff=1).point([int(255*(i/255)**lift) for i in range(256)]) if lift!=1 else g,(w,h),Image.LANCZOS)
    g=Image.blend(g,g.filter(ImageFilter.GaussianBlur(22)),-.55).filter(ImageFilter.GaussianBlur(1.3));px=g.load();d=ImageDraw.Draw(im);c,s=math.cos(turn),math.sin(turn);n=int((w+h)/pitch)
    for j in range(-n,n):
        for i in range(-n,n):
            x,y=(i*c-j*s)*pitch+w/2,(i*s+j*c)*pitch+h/2
            if not(-4<x<w+4 and -4<y<h+4):continue
            v=max(0,min(1,(px[min(w-1,max(0,int(x))),min(h-1,max(0,int(y)))]/255-lo)/(hi-lo)))**gamma
            if fade:v*=fade(x/w,y/h)
            if v<.035:continue
            r=pitch*S*(.16+.56*math.sqrt(v));t=v**.7;k=tuple(int(p+(q-p)*t) for p,q in zip((74,86,232),(240,246,255)));d.ellipse([x*S-r,y*S-r,x*S+r,y*S+r],fill=k)
def window(title,pic):
    pic=pic.resize((pic.size[0]//S,pic.size[1]//S),Image.LANCZOS);w,h=pic.size;W,H=w+8,h+60;im=Image.new('RGB',(W,H),(8,14,70));d=ImageDraw.Draw(im);d.rectangle([0,0,W-1,H-1],outline=(92,140,255),width=2)
    for x in range(3,W-3):t=(x-3)/(W-6);d.line([x,3,x,32],fill=tuple(int(p+(q-p)*t) for p,q in zip((24,40,235),(150,196,255))))
    for k,(x,y) in enumerate(((10,11),(19,9),(10,20),(19,18))):d.polygon([(x,y+1),(x+7,y),(x+7,y+7),(x,y+8)],fill=((220,232,255),(150,186,255),(120,160,255),(200,218,255))[k])
    d.text((34,7),title,font=BOLD,fill='#ffffff')
    for i in range(3):
        x=W-30-i*25;d.rectangle([x,8,x+21,27],fill=(214,230,255),outline=(250,253,255));k=(10,16,60)
        if i==0:d.line([x+6,13,x+15,22],fill=k,width=3);d.line([x+15,13,x+6,22],fill=k,width=3)
        elif i==1:d.rectangle([x+5,12,x+16,23],outline=k,width=2)
        else:d.rectangle([x+6,20,x+14,22],fill=k)
    for x,t in ((10,'File'),(48,'Edit'),(88,'View'),(134,'?')):d.text((x,35),t,font=MENU,fill=(214,226,255))
    im.paste(pic,(4,56));return im
def reach():
    im=ground(470,400,(.45,.42),True);d=ImageDraw.Draw(im);globe(d,470*S*.60,400*S*.40,400*S*.33,(60,100,240));dots(im,'reach',(0,.02,1,.735),.10,.62,.95);d=ImageDraw.Draw(im);star(d,470*S*.45,400*S*.16,62*S*.62);star(d,470*S*.13,400*S*.22,17*S);star(d,470*S*.90,400*S*.72,20*S);d.text((14*S,10*S),'1999-12-31',font=font(['consola.ttf'],15*S),fill=(196,216,255));return im
def look():
    im=ground(400,350,(.5,.45),False);dots(im,'look',(.19,.13,.93,.655),.17,.86,1.0,5.4,lift=.55);d=ImageDraw.Draw(im);w,h=im.size
    for x,y,a,b in ((.05,.07,1,1),(.95,.07,-1,1),(.05,.93,1,-1),(.95,.93,-1,-1)):d.line([x*w+a*26*S,y*h,x*w,y*h,x*w,y*h+b*26*S],fill=(196,220,255),width=2*S)
    return im
def hand():
    im=ground(330,370,(.55,.55),False);d=ImageDraw.Draw(im);globe(d,330*S*.70,370*S*.27,54*S,(120,168,255));dots(im,'hand',(.0,.30,.90,.98),.20,.62,1.0,6.2,fade=lambda x,y:1);d=ImageDraw.Draw(im);star(d,330*S*.83,370*S*.36,34*S);star(d,330*S*.20,370*S*.18,15*S);return im
ALL=[('reach','reach.tif',reach()),('look','look_02.bmp',look()),('hand','hand.cur',hand())]
sheet=Image.new('RGB',(1280,464),'#08104a');at={};x=0
for n,title,pic in ALL:im=window(title,pic);sheet.paste(im,(x,0));at[n]=[x,0,*im.size];x+=im.size[0]+8
sheet.save(os.path.join(HERE,'public/webcore/hers.webp'),quality=90,method=6);json.dump({'size':[1280,464],'at':at},open(os.path.join(HERE,'src/webcoreHers.json'),'w'));print(at)
