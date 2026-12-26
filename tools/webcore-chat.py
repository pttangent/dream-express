# python tools/webcore-chat.py : the windows two people wrote to each other in, each of another size: three to her and one to him. Added below what is in
# public/webcore/desk*.png already, in the three languages; its place goes into src/webcoreDesk.json. The signs in it are drawn here.
import json,math,os
from PIL import Image,ImageDraw,ImageFont,ImageOps
HERE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');P=lambda *a:os.path.join(HERE,*a)
TOP=1064
# name, width, height, how many of its lines fit, a face for each
SIZES=[('chat',336,340,True),('chat2',404,452,True),('chat3',260,268,False),('chat4',404,380,True)]
def faces_():
    a=Image.open(P('public/webcore/hers.png')).convert('RGB').crop((8,146,192,330));b=Image.open(P('tools/webcore/prints','bust.png')).convert('RGBA');g=Image.new('RGBA',b.size,(14,20,110,255));g.alpha_composite(b);return a,g.convert('RGB').crop((110,10,810,710))
WORDS={'':('mingliu.ttc',('紫羅蘭 - 對話','M - 對話'),['檔案(F)','編輯(E)','動作(A)','工具(T)','說明(H)'],['邀請','傳送檔案','視訊','語音','活動','遊戲'],'收件者：',('紫羅蘭 <viola@home>','M <m@home>'),'紫羅蘭 說：','M 說：',[([(0,'在嗎？'),(0,'花的照片收到了嗎？'),(1,'收到了。'),(1,'你那邊天亮了嗎？')],'最後一則訊息收到於 1999/12/31，下午 11:58。'),([(0,'還沒睡？'),(1,'在下載一首歌'),(1,'還要三個小時'),(0,'那我先去泡茶'),(1,'好'),(0,'回來了'),(0,'下到哪裡了？'),(1,'媽媽拿起電話，斷線了')],'紫羅蘭 正在輸入訊息。'),([(1,'妳換暱稱了'),(1,'喂？')],'紫羅蘭 似乎已離線。'),([(1,'回來了'),(1,'剛剛說什麼？'),(0,'沒什麼'),(0,'早點睡'),(1,'還在嗎？')],'最後一則訊息收到於 2000/1/1，上午 12:04。')],['字型','圖釋','背景'],'傳送(S)'),
 '-en':('tahoma.ttf',('Violet - Conversation','M - Conversation'),['File','Edit','Actions','Tools','Help'],['Invite','Files','Webcam','Audio','Activities','Games'],'To:',('Violet <viola@home>','M <m@home>'),'Violet says:','M says:',[([(0,'are you there?'),(0,'did you get the flower pictures?'),(1,'got them.'),(1,'is it light yet where you are?')],'Last message received at 11:58 PM on 12/31/1999.'),([(0,'still up?'),(1,'downloading a song'),(1,'three more hours'),(0,'going to make tea then'),(1,'ok'),(0,'back'),(0,'how far is it?'),(1,'mum picked up the phone. cut off')],'Violet is typing a message.'),([(1,'you changed your name'),(1,'hello?')],'Violet appears to be offline.'),([(1,'back'),(1,'what did you say?'),(0,'nothing'),(0,'sleep well'),(1,'still there?')],'Last message received at 12:04 AM on 1/1/2000.')],['Font','Icons','Background'],'Send'),
 '-ja':('msgothic.ttc',('すみれ - 会話','M - 会話'),['ファイル','編集','操作','ツール','ヘルプ'],['招待','送信','ビデオ','音声','アプリ','ゲーム'],'宛先:',('すみれ <viola@home>','M <m@home>'),'すみれ の発言:','M の発言:',[([(0,'いる？'),(0,'花の写真、届いた？'),(1,'届いた。'),(1,'そっちはもう朝？')],'最後のメッセージ受信: 1999/12/31 23:58'),([(0,'まだ起きてる？'),(1,'曲をダウンロード中'),(1,'あと三時間'),(0,'じゃあお茶いれてくる'),(1,'うん'),(0,'ただいま'),(0,'どこまで進んだ？'),(1,'母が受話器を取って切れた')],'すみれ がメッセージを入力しています。'),([(1,'名前変えたんだ'),(1,'もしもし？')],'すみれ はオフラインのようです。'),([(1,'ただいま'),(1,'さっき何て言った？'),(0,'なんでもない'),(0,'早く寝てね'),(1,'まだいる？')],'最後のメッセージ受信: 2000/1/1 0:04')],['フォント','絵文字','背景'],'送信(S)')}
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
def draw(w,k,W,H,faces):
    fn,title,menu,tools,to,who,her,him,talks,form,send=w;say,last=talks[k];title,who=title[k==3],who[k==3];him_first=k==3;path='C:/Windows/Fonts/'+fn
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
    R=W-92 if faces else W-9;B=H-108   # right edge of the talk, and its foot
    def panel(b,r=6,fill=(255,255,255)):d.rounded_rectangle(b,r,fill=fill,outline=(120,144,214))
    panel([8,86,R,B]);d.rounded_rectangle([8,86,R,104],6,fill=(216,226,250),outline=(120,144,214));d.rectangle([9,98,R-1,103],fill=(216,226,250));d.line([8,104,R,104],fill=(120,144,214));t(14,89,to,(80,90,130));t(14+int(d.textlength(to,font=F))+4,89,who)
    grey,violet,blue=(120,120,132),(112,56,196),(30,60,170);y=109;was=None
    for n_,line in say:
        if n_!=was:
            if was is not None:y+=3
            t(14,y,(her,him)[n_],grey);y+=15;was=n_
        t(24,y,line,(violet,blue)[n_]);y+=16
    assert y<=B+1,(k,y,B)
    d.rectangle([R-15,106,R-2,B-2],fill=(232,238,252));
    for yy,k in((106,-1),(B-15,1)):d.rounded_rectangle([R-15,yy,R-3,yy+12],2,fill=(200,214,248),outline=(140,162,222));d.polygon([(R-12,yy+6-2*k),(R-6,yy+6-2*k),(R-9,yy+6+2*k)],fill=(60,80,150))
    d.rounded_rectangle([R-15,max(120,B-62),R-3,B-18],2,fill=(200,214,248),outline=(140,162,222))
    panel([8,B+6,R,H-34]);fade(d,[10,B+8,R-2,B+23],(240,245,255),(206,219,249));d.line([9,B+24,R-1,B+24],fill=(160,180,230));x=14
    for i,s in enumerate(form):
        if i==0:t(x,B+9,'A',(200,50,40),True);x+=12
        elif i==1:face(d,x+5,B+16);x+=14
        else:d.rectangle([x,B+11,x+10,B+21],fill=(150,200,240),outline=(60,90,160));d.polygon([(x+1,B+20),(x+5,B+14),(x+9,B+20)],fill=(90,170,80));x+=14
        t(x,B+10,s);x+=int(d.textlength(s,font=F))+10
    d.line([14,B+30,14,B+43],fill=(20,20,40));d.rounded_rectangle([R-54,B+38,R-7,B+65],5,fill=(232,238,252),outline=(120,144,214));t(int(R-30-d.textlength(send,font=F)/2),B+45,send)
    # the two of them, each a small square
    def pic(y,im2):panel([R+8,y,W-9,y+84],8,(240,245,255));im.paste(im2.resize((66,66),Image.LANCZOS).quantize(48).convert('RGB'),(R+8+5,y+5));d.rectangle([R+12,y+4,R+79,y+71],outline=(120,144,214));d.polygon([(W-19,y+75),(W-13,y+75),(W-16,y+79)],fill=(60,80,150))
    if faces:pic(86,FACES[him_first]);pic(H-118,FACES[not him_first])
    t(11,H-24,last,(70,84,130));return im
at={};x=0;FACES=faces_();PINBALL=__import__('runpy').run_path(os.path.join(HERE,'tools/webcore-pinball.py'))['window']
for n,w_,h_,_ in SIZES[:3]:at[n]=[x,TOP,w_,h_];x+=w_+4
ROW=TOP+max(q[2] for q in SIZES[:3])+4;at['chat4']=[0,ROW,404,380];at['pinball']=[408,ROW,412,330];TALL=ROW+384
for lang,w in WORDS.items():
    p=P('public/webcore','desk'+lang+'.png');old=Image.open(p).convert('RGB');new=Image.new('RGB',(1024,TALL),'#c0c0c0');new.paste(old.crop((0,0,1024,TOP)),(0,0))
    for k,(n,w_,h_,faces) in enumerate(SIZES):new.paste(draw(w,k,w_,h_,faces),tuple(at[n][:2]))
    new.paste(PINBALL(lang),tuple(at['pinball'][:2]))
    (new.quantize(256,dither=Image.Dither.NONE) if lang=='' else new).save(p,optimize=True)
j=json.load(open(P('src/webcoreDesk.json')));j['size']=[1024,TALL];j['at'].update(at);json.dump(j,open(P('src/webcoreDesk.json'),'w'),separators=(',',':'))
