# python tools/webcore-chat.py : the windows people wrote to each other in. Two talks are drawn twice, word for word the same: to her, and with his name
# and face. The three others are small, grey and without a face. Added below what is in public/webcore/desk*.png already, in the three languages; the
# places go into src/webcoreDesk.json. The signs in it are drawn here.
import json,math,os
from PIL import Image,ImageDraw,ImageFont,ImageOps
HERE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');P=lambda *a:os.path.join(HERE,*a)
TOP=1064
# name, at, width, height, who is at the other end, which talk
SIZES=[('her',0,0,460,452,0,0),('him',464,0,460,452,1,0),('her2',0,456,404,380,0,1),('him2',408,456,404,380,1,1),('mate',0,840,260,268,2,2),('room',264,840,260,268,3,3),('work',528,840,260,268,4,4)]
# her photograph; him and the one who writes in dots, as the posters are printed
def dots(name,size,n,ground,ink,gamma):
    im=ImageOps.autocontrast(Image.open(P('tools/webcore/portraits',name)).convert('L'),cutoff=1).resize((n,n),Image.LANCZOS);K=8;c=size*K/n;o=Image.new('RGB',(size*K,)*2,ground);d=ImageDraw.Draw(o)
    for i in range(n*n):
        x,y=i%n,i//n;v=(im.getpixel((x,y))/255)**gamma;r=c*.62*v**.5;X,Y=(x+.5)*c,(y+.5)*c
        if v>.05:d.ellipse([X-r,Y-r,X+r,Y+r],fill=ink)
    return o.resize((size,size),Image.LANCZOS)
def faces_():return Image.open(P('public/webcore/hers.png')).convert('RGB').crop((8,100,238,330)),dots('him.jpg',112,37,(16,18,96),(214,226,255),1.7),dots('me.jpg',66,33,(46,14,96),(236,220,255),.85)
# font, names, me, title, says, menu, tools, to, talks, foot of each, form, send
WORDS={'':('mingliu.ttc',['她','他','同學','室友','同事'],'我','{} - 對話','{} 說：',['檔案(F)','編輯(E)','動作(A)','工具(T)','說明(H)'],['邀請','傳送檔案','視訊','語音','活動','遊戲'],'收件者：',[[(0,'到家了嗎？'),(0,'外面在下雨'),(1,'到了'),(0,'吃過沒有？'),(1,'還沒'),(0,'先吃一點'),(0,'我在這裡等你'),(1,'好')],[(0,'還醒著嗎？'),(0,'我也睡不著'),(1,'嗯'),(0,'那再聊一下'),(1,'好')],[(0,'明天幾點？'),(0,'老地方？')],[(0,'鑰匙放在桌上'),(0,'我先出門了')],[(0,'檔案收到了'),(0,'謝謝')]],['{} 正在輸入訊息。','{} 正在輸入訊息。']+['最後一則訊息收到於 下午 9:40。']*3,['表情符號','圖片'],'傳送(S)'),
 '-en':('tahoma.ttf',['Her','Him','Classmate','Roommate','Colleague'],'Me','{} - Conversation','{}:',['File','Edit','Actions','Tools','Help'],['Invite','Files','Webcam','Audio','Activities','Games'],'To:',[[(0,'are you home?'),(0,"it's raining outside"),(1,'yes'),(0,'have you eaten?'),(1,'not yet'),(0,'eat something first'),(0,"I'll wait here for you"),(1,'ok')],[(0,'still awake?'),(0,"I can't sleep either"),(1,'mm'),(0,"let's talk a bit more"),(1,'ok')],[(0,'what time tomorrow?'),(0,'same place?')],[(0,'the key is on the table'),(0,"I'm off")],[(0,'got the file'),(0,'thanks')]],['Typing a message.','Typing a message.']+['Last message received at 9:40 PM.']*3,['Emoticons','Pictures'],'Send'),
 '-ja':('msgothic.ttc',['彼女','彼','同級生','ルームメイト','同僚'],'わたし','{} - 会話','{} の発言:',['ファイル','編集','操作','ツール','ヘルプ'],['招待','送信','ビデオ','音声','アプリ','ゲーム'],'宛先:',[[(0,'家に着いた？'),(0,'外は雨だよ'),(1,'着いた'),(0,'ごはん食べた？'),(1,'まだ'),(0,'先に少し食べて'),(0,'ここで待ってるから'),(1,'うん')],[(0,'まだ起きてる？'),(0,'わたしも眠れない'),(1,'うん'),(0,'もう少し話そう'),(1,'うん')],[(0,'明日何時？'),(0,'いつもの所？')],[(0,'鍵は机の上'),(0,'先に出るね')],[(0,'ファイル届きました'),(0,'ありがとう')]],['{} がメッセージを入力しています。']*2+['最後のメッセージ受信: 21:40']*3,['絵文字','画像'],'送信(S)')}
def mix(a,b,t):return tuple(int(p+(q-p)*t) for p,q in zip(a,b))
def fade(d,b,p,q):
    for y in range(b[1],b[3]+1):d.line([b[0],y,b[2],y],fill=mix(p,q,(y-b[1])/max(1,b[3]-b[1])))
def person(d,x,y,c,e,s=1):d.ellipse([x-3*s,y-7*s,x+3*s,y-1*s],fill=c,outline=e);d.pieslice([x-6*s,y-1*s,x+6*s,y+11*s],180,360,fill=c,outline=e)
def icon(d,k,x,y):
    e=(40,60,120)
    if k==0:person(d,x-3,y+3,(120,190,90),(50,100,40));person(d,x+5,y+4,(110,150,230),e)
    elif k==1:d.polygon([(x-7,y-7),(x+3,y-7),(x+7,y-3),(x+7,y+8),(x-7,y+8)],fill=(255,255,255),outline=e);[d.line([x-4,y-2+i*3,x+4,y-2+i*3],fill=(140,160,210)) for i in range(3)];d.polygon([(x,y+2),(x+9,y+6),(x,y+10)],fill=(90,180,70),outline=(40,100,30))
    elif k==2:d.ellipse([x-8,y-8,x+8,y+6],fill=(210,218,235),outline=e);d.ellipse([x-4,y-5,x+4,y+3],fill=(40,60,130),outline=e);d.ellipse([x-2,y-3,x,y-1],fill=(255,255,255));d.line([x-6,y+9,x+6,y+9],fill=e,width=2)
    elif k==3:d.rectangle([x-3,y-9,x+3,y+2],fill=(200,208,225),outline=e);d.arc([x-7,y-5,x+7,y+6],0,180,fill=e,width=2);d.line([x,y+6,x,y+9],fill=e,width=2)
    elif k==4:d.ellipse([x-8,y-8,x+8,y+8],fill=(120,180,245),outline=e);d.ellipse([x-3,y-8,x+3,y+8],outline=(230,244,255));d.line([x-8,y,x+8,y],fill=(230,244,255))
    else:d.rounded_rectangle([x-9,y-5,x+9,y+6],5,fill=(180,150,230),outline=(80,50,140));d.line([x-7,y,x-1,y],fill=(60,30,110),width=2);d.line([x-4,y-3,x-4,y+3],fill=(60,30,110),width=2);d.ellipse([x+2,y-2,x+6,y+2],fill=(250,210,70))
def face(d,x,y):d.ellipse([x-5,y-5,x+5,y+5],fill=(255,216,60),outline=(150,100,10));d.point([(x-2,y-1),(x-2,y-2),(x+2,y-1),(x+2,y-2)],fill=(60,40,0));d.arc([x-3,y-3,x+3,y+3],20,160,fill=(60,40,0))
def draw(w,W,H,other,k):
    fn,names,me,title,says,menu,tools,to,talks,foot,form,send=w;faces=other<2;who=names[other];title=title.format(who);say=talks[k];last=foot[k].format(who);labels=(says.format(who),says.format(me));path='C:/Windows/Fonts/'+fn
    f=lambda s=12:ImageFont.truetype(path,s,index=1 if fn=='mingliu.ttc' else 0)
    F=f(11 if fn=='tahoma.ttf' else 12);im=Image.new('RGB',(W,H),(214,223,247));d=ImageDraw.Draw(im);d.fontmode='1'
    def t(x,y,s,c=(20,30,70),b=False):
        d.text((x,y),s,font=F,fill=c)
        if b:d.text((x+1,y),s,font=F,fill=c)
    # the blue frame, round at the top
    d.rectangle([0,0,W-1,H-1],fill=(38,92,210));fade(d,[1,1,W-2,11],(110,160,250),(30,88,214));fade(d,[1,12,W-2,23],(30,88,214),(60,120,240));person(d,13,14,(190,230,150),(50,100,40),.9);t(24,6,title,(255,255,255),True)
    for i,c in enumerate(((226,90,60),(70,120,235),(70,120,235))):
        x=W-22-i*19;d.rounded_rectangle([x,4,x+16,20],3,fill=c,outline=(235,242,255))
        if i==0:d.line([x+5,9,x+11,15],fill='white',width=2);d.line([x+11,9,x+5,15],fill='white',width=2)
        elif i==1:d.rectangle([x+4,8,x+12,16],outline='white');d.line([x+4,9,x+12,9],fill='white')
        else:d.line([x+4,15,x+9,15],fill='white',width=2)
    d.rectangle([3,24,W-4,38],fill=(236,240,252));x=8
    for m in menu:
        if x+d.textlength(m,font=F)>W-8:break
        t(x,25,m);x+=int(d.textlength(m,font=F))+9
    fade(d,[3,39,W-4,80],(250,252,255),(160,186,240));d.line([3,80,W-4,80],fill=(110,140,215));tools=tools[:len(tools) if W>300 else 4];n=len(tools);step=(W-60)/n
    for i,s in enumerate(tools):cx=int(8+step*(i+.5));icon(d,i,cx,53);t(int(cx-d.textlength(s,font=F)/2),65,s)
    # a mark for the network: four people in a ring, nobody's sign
    cx,cy=W-28,60;d.ellipse([cx-17,cy-17,cx+17,cy+17],fill=(236,244,255),outline=(110,140,215))
    for i,c in enumerate(((240,120,90),(120,190,90),(90,150,240),(250,205,80))):a=i*math.pi/2+math.pi/4;d.ellipse([cx+8*math.cos(a)-5,cy+8*math.sin(a)-5,cx+8*math.cos(a)+5,cy+8*math.sin(a)+5],fill=c,outline=(70,90,150))
    fade(d,[3,81,W-4,H-4],(226,234,252),(182,200,244))
    BIG=112;R=W-26-BIG if faces else W-9;B=H-108   # right edge of the talk, and its foot
    def panel(b,r=6,fill=(255,255,255)):d.rounded_rectangle(b,r,fill=fill,outline=(120,144,214))
    panel([8,86,R,B]);d.rounded_rectangle([8,86,R,104],6,fill=(216,226,250),outline=(120,144,214));d.rectangle([9,98,R-1,103],fill=(216,226,250));d.line([8,104,R,104],fill=(120,144,214));t(14,89,to,(80,90,130));t(14+int(d.textlength(to,font=F))+4,89,who)
    grey,violet,blue=(120,120,132),(112,56,196),(30,60,170);y=109;was=None
    for n_,line in say:
        if n_!=was:
            if was is not None:y+=3
            t(14,y,labels[n_],grey);y+=15;was=n_
        t(24,y,line,(violet,blue)[n_]);y+=16
    assert y<=B+1,(k,y,B)
    d.rectangle([R-15,106,R-2,B-2],fill=(232,238,252));
    for yy,k in((106,-1),(B-15,1)):d.rounded_rectangle([R-15,yy,R-3,yy+12],2,fill=(200,214,248),outline=(140,162,222));d.polygon([(R-12,yy+6-2*k),(R-6,yy+6-2*k),(R-9,yy+6+2*k)],fill=(60,80,150))
    d.rounded_rectangle([R-15,max(120,B-62),R-3,B-18],2,fill=(200,214,248),outline=(140,162,222))
    panel([8,B+6,R,H-34]);fade(d,[10,B+8,R-2,B+23],(240,245,255),(206,219,249));d.line([9,B+24,R-1,B+24],fill=(160,180,230));x=14
    for i,s in enumerate(form):
        if i==0:face(d,x+5,B+16);x+=14
        else:d.rectangle([x,B+11,x+10,B+21],fill=(150,200,240),outline=(60,90,160));d.polygon([(x+1,B+20),(x+5,B+14),(x+9,B+20)],fill=(90,170,80));x+=14
        t(x,B+10,s);x+=int(d.textlength(s,font=F))+10
    d.line([14,B+30,14,B+43],fill=(20,20,40));d.rounded_rectangle([R-54,B+38,R-7,B+65],5,fill=(232,238,252),outline=(120,144,214));t(int(R-30-d.textlength(send,font=F)/2),B+45,send)
    # the two of them, each a small square
    def pic(y,im2,q):x=W-9-q-18;panel([x,y,W-9,y+q+18],8,(240,245,255));im.paste(im2.resize((q,q),Image.LANCZOS),(x+9,y+5));d.rectangle([x+8,y+4,x+9+q,y+5+q],outline=(120,144,214));d.polygon([(W-19,y+q+9),(W-13,y+q+9),(W-16,y+q+13)],fill=(60,80,150))
    if faces:pic(86,FACES[other],BIG);pic(H-118,FACES[2],66)
    t(11,H-24,last,(70,84,130))
    # nobody looks at this one: the window is not the one in front
    if not faces:g=ImageOps.grayscale(im).convert('RGB');im=Image.blend(Image.blend(im,g,.85),Image.new('RGB',(W,H),(150,152,160)),.30)
    return im
at={q[0]:[q[1],TOP+q[2],q[3],q[4]] for q in SIZES};FACES=faces_();TALL=TOP+840+272;at['g-maze']=[800,TOP+840,177,238];MAZE={'':'迷宮','-en':'Maze','-ja':'迷路'}
j=json.load(open(P('src/webcoreDesk.json')));PIN=j['at']['g-pinball']
for lang,w in WORDS.items():
    p=P('public/webcore','desk'+lang+'.png');old=Image.open(p).convert('RGB');new=Image.new('RGB',(1024,TALL),'#c0c0c0');new.paste(old.crop((0,0,1024,TOP)),(0,0))
    for n,_,_,W,H,other,k in SIZES:new.paste(draw(w,W,H,other,k),tuple(at[n][:2]))
    # a frame for the maze: the one of the pinball, narrower, with its own name
    x,y,w1,h1=PIN;src=old.crop((x,y,x+w1,y+h1));fr=Image.new('RGB',(177,h1));fr.paste(src.crop((0,0,112,h1)),(0,0));fr.paste(src.crop((w1-65,0,w1,h1)),(112,0));d=ImageDraw.Draw(fr);d.fontmode='1'
    for X in range(3,177-58):k=X/177;d.line([X,3,X,19],fill=(int(150+90*k),int(60+90*k),int(10+30*k)))
    f=ImageFont.truetype('C:/Windows/Fonts/'+w[0],11 if w[0]=='tahoma.ttf' else 12,index=1 if w[0]=='mingliu.ttc' else 0);n=MAZE[lang];[d.text((7+i,6),n,font=f,fill='white') for i in(0,1)];new.paste(fr,tuple(at['g-maze'][:2]))
    new.save(p,optimize=True)
# the same words for the windows in which one can write (src/webcoreTalk.js)
json.dump({k or 'zh-Hant':dict(names=w[1][:2],me=w[2],says=w[4],form=w[10],talks=w[8][:2]) for k,w in ((k.strip('-'),w) for k,w in WORDS.items())},open(P('src/webcoreTalk.json'),'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
j['inside']['g-maze']=[3,35,171,200];j['size']=[1024,TALL];j['at']={k:v for k,v in j['at'].items() if v[1]<TOP}|at;json.dump(j,open(P('src/webcoreDesk.json'),'w'),separators=(',',':'))
