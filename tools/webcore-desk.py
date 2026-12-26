# python3 tools/webcore-desk.py en|ja : the small old windows that lie over each other on the walls and under the ceiling,
# the frames of the three games, and a pack of cards. All in one picture: public/webcore/desk-{lang}.png, places in src/webcoreDesk.json.
# Every sign is drawn here; there is nobody's trademark in it. The only words are those such a window has.
import json,math,random,os,sys
from PIL import Image,ImageDraw,ImageFont
# Generate the two localized atlases on macOS. Keep the original zh-Hant pixels.
lang=sys.argv[1]
locale=['en','ja'].index(lang)
import runpy
site=runpy.run_path(os.path.join(os.path.dirname(__file__),'webcore-site.py'),init_globals={'locale':locale})
ming,tah,times=site['ming'],site['tah'],site['times']
INK,GREY='#000000','#c0c0c0'
def pen(im):return ImageDraw.Draw(im)
def bevel(d,b,up=True,fill=GREY):
    x0,y0,x1,y1=b;d.rectangle(b,fill=fill);a,c=('#ffffff','#808080') if up else ('#808080','#ffffff')
    d.line([x0,y1,x0,y0,x1,y0],fill=a);d.line([x0,y1,x1,y1,x1,y0],fill=c)
words={
'錯誤':('Error','エラー'),'找不到檔案。':('File not found.','ファイルがありません。'),
'請檢查名稱後再試一次。':('Check the file name.','名前を確認してください。'),
'確定':('OK','OK'),'記憶體不足':('Out of Memory','メモリ不足'),
'沒有足夠的記憶體。':('Not enough memory.','メモリが足りません。'),
'請關閉一些視窗。':('Close some windows.','ウィンドウを閉じてね。'),
'離開':('Disconnect','切断'),'確定要中斷連線嗎？':('Disconnect now?','切断しますか？'),
'是':('Yes','はい'),'否':('No','いいえ'),'新郵件':('New Mail','新着メール'),
'您有 1 封新郵件。':('1 new message.','新着メールが1件。'),
'未命名 - 記事本':('Untitled - Notepad','無題 - メモ帳'),'未命名 - 小畫家':('Untitled - Paint','無題 - ペイント'),
'檔案':('File','ファイル'),'編輯':('Edit','編集'),'搜尋':('Search','検索'),'說明':('Help','ヘルプ'),
'檢視':('View','表示'),'影像':('Image','画像'),'色彩':('Colors','色'),
'我的文件':('My Documents','マイドキュメント'),'日記':('Diary','日記'),'相片':('Photos','写真'),
'音樂':('Music','音楽'),'作業':('Homework','宿題'),'花':('Flowers','花'),'新資料夾':('New folder','新規フォルダ'),
'正在複製...':('Copying...','コピー中...'),'連線到 56K':('56K Dial-Up','56K 接続'),
'正在撥號...':('Dialing...','ダイヤル中...'),'取消':('Cancel','取消'),
'日期和時間':('Date and Time','日付と時刻'),'一月':('January','1月'),
'朋友':('Friends','友だち'),'1 人在線上':('1 online','1人オンライン'),
'對話':('Conversation','会話'),'送出':('Send','送信'),
'遊戲(G)':('Game','ゲーム'),'說明(H)':('Help','ヘルプ'),
'紙牌':('Solitaire','ソリティア'),'彈珠檯':('Pinball','ピンボール'),'踩地雷':('Minesweeper','マインスイーパ')}
def tr(text):return text if text.isascii() else words[text][locale]
W={}
def win(name,w,h,title,a=(8,8,120),b=(110,98,226),menu=None,buttons=3):
    im=Image.new('RGB',(w,h));d=pen(im);bevel(d,[0,0,w-1,h-1])
    for x in range(2,w-2):t=(x-2)/(w-4);d.line([x,2,x,18],fill=tuple(int(p+(q-p)*t) for p,q in zip(a,b)))
    title=tr(title)
    assert d.textlength(title,font=ming(12))<w-buttons*15-10,title
    for k in (0,1):d.text((6+k,3),title,font=ming(12),fill='#ffffff')
    for i in range(buttons):
        x=w-17-i*15-(2 if i else 0);bevel(d,[x,4,x+12,16])
        if i==0:
            for k in range(6):d.point([(x+3+k,7+k),(x+4+k,7+k),(x+8-k,7+k),(x+9-k,7+k)],fill=INK)
        elif i==1:d.rectangle([x+3,6,x+9,13],outline=INK);d.line([x+3,7,x+9,7],fill=INK)
        else:d.rectangle([x+3,12,x+7,13],fill=INK)
    y=20
    if menu:
        x=6
        for t in map(tr,menu):d.text((x,y),t,font=ming(12),fill=INK);x+=int(d.textlength(t,font=ming(12)))+9
        assert x<=w+5,menu
        y+=15
    W[name]=im;return im,d,y
def button(d,x,y,t,w=52):bevel(d,[x,y,x+w,y+19]);d.rectangle([x-1,y-1,x+w+1,y+20],outline=INK) if t in('確定','是') else 0;t=tr(t);q=d.textlength(t,font=ming(12));d.text((int(x+w/2-q/2)+1,y+4),t,font=ming(12),fill=INK)
def disc(im,x,y,r,c,edge=None):ImageDraw.Draw(im).ellipse([x-r,y-r,x+r,y+r],fill=c,outline=edge)
def sign(im,k,x,y):
    d=ImageDraw.Draw(im)
    if k=='x':disc(im,x,y,15,'#e01818','#700000');[d.line([x-6+o,y-6,x+6+o,y+6],fill='#fff',width=3) or d.line([x+6+o,y-6,x-6+o,y+6],fill='#fff',width=3) for o in (0,)]
    if k=='!':d.polygon([(x,y-15),(x+16,y+14),(x-16,y+14)],fill='#ffd800',outline='#806000');d.rectangle([x-1,y-5,x+1,y+5],fill=INK);d.rectangle([x-1,y+8,x+1,y+10],fill=INK)
    if k in '?i':disc(im,x,y,15,'#ffffff','#2030c0');d.fontmode='1';d.text((x-(5 if k=='?' else 3),y-12),k,font=times(22,True),fill='#2030c0')
def ask(name,title,k,lines,keys,w=196,**o):
    im,d,y=win(name,w,42+18*len(lines)+42,title,buttons=1,**o);sign(im,k,28,y+26)
    for i,t in enumerate(map(tr,lines)):assert d.textlength(t,font=ming(12))<w-56,t;d.text((54,y+12+i*18),t,font=ming(12),fill=INK)
    x=(w-len(keys)*62+10)//2
    for t in keys:button(d,x,im.height-28,t);x+=62
ask('error','錯誤','x',['找不到檔案。','請檢查名稱後再試一次。'],['確定'])
ask('memory','記憶體不足','!',['沒有足夠的記憶體。','請關閉一些視窗。'],['確定'],a=(96,60,0),b=(255,170,40))
ask('leave','離開','?',['確定要中斷連線嗎？'],['是','否'],w=176)
ask('mail','新郵件','i',['您有 1 封新郵件。'],['確定'],w=166,a=(0,92,84),b=(70,200,170))
# notepad: nothing written yet
im,d,y=win('note',190,132,'未命名 - 記事本',menu=['檔案','編輯','搜尋','說明']);bevel(d,[3,y,186,128],False,'#ffffff');d.line([8,y+4,8,y+15],fill=INK)
# a drawing program, and a violet somebody has begun
im,d,y=win('paint',230,190,'未命名 - 小畫家',menu=['檔案','編輯','檢視','影像','色彩','說明']);bevel(d,[30,y,226,150],False,'#ffffff')
for i in range(12):
    X=4+(i%2)*13;Y=y+(i//2)*14;bevel(d,[X,Y,X+11,Y+12],i!=6)
    c=['#d02020','#2040d0','#e8b000','#208030','#8030c0','#202020'][i//2];(d.rectangle if i%3 else d.ellipse)([X+3,Y+3,X+8,Y+8],outline=c)
for a,l,c in [(-2.0,1,'#8a2be2'),(-1.14,1,'#8a2be2'),(.2,.9,'#ff50c0'),(2.95,.9,'#ff50c0'),(1.57,1.1,'#a050ff')]:
    X,Y=118+26*l*math.cos(a),82+22*l*math.sin(a);d.ellipse([X-19,Y-15,X+19,Y+15],fill=c,outline=INK)
d.ellipse([110,74,126,90],fill='#ffd800',outline=INK);d.line([118,112,112,146],fill='#109030',width=3);d.ellipse([84,122,112,134],outline='#109030')
PAL=['#000000','#808080','#800000','#808000','#008000','#008080','#000080','#800080','#ff8040','#ffffff','#c0c0c0','#ff0000','#ffff00','#00ff00','#00ffff','#0000ff','#ff00ff','#ffc0e0']
for i,c in enumerate(PAL):X=32+(i%9)*15;Y=155+(i//9)*15;d.rectangle([X,Y,X+12,Y+12],fill=c,outline='#606060')
d.rectangle([6,156,24,180],fill='#ffffff',outline='#808080');d.rectangle([9,160,17,168],fill='#ff50c0',outline=INK)
# folders
im,d,y=win('files',206,150,'我的文件',menu=['檔案','編輯','檢視','說明']);bevel(d,[3,y,202,146],False,'#ffffff')
for i,t in enumerate(['日記','相片','音樂','作業','花','新資料夾']):
    t=tr(t)
    X=16+(i%3)*62;Y=y+8+(i//3)*50;d.polygon([(X+4,Y+4),(X+15,Y+4),(X+18,Y+8),(X+36,Y+8),(X+36,Y+27),(X+4,Y+27)],fill='#ffd860',outline='#806000');d.line([X+5,Y+11,X+35,Y+11],fill='#fff6c0');q=d.textlength(t,font=ming(12))
    if i==4:d.rectangle([X+19-q/2,Y+29,X+22+q/2,Y+42],fill='#000080')
    d.text((int(X+21-q/2),Y+30),t,font=ming(12),fill='#fff' if i==4 else INK)
# copying: sheets fly from one folder to the other
im,d,y=win('copy',214,104,'正在複製...',buttons=1);f=lambda X,Y:(d.polygon([(X,Y),(X+11,Y),(X+14,Y+4),(X+32,Y+4),(X+32,Y+24),(X,Y+24)],fill='#ffd860',outline='#806000'))
f(16,y+14);f(162,y+14)
for i in range(4):X=62+i*24;Y=y+16-int(10*math.sin((i+.7)/4.6*3.14));d.rectangle([X,Y,X+11,Y+14],fill='#fff',outline=INK);[d.line([X+2,Y+3+k*3,X+8,Y+3+k*3],fill='#8080c0') for k in range(3)]
bevel(d,[10,y+48,203,y+62],False);[d.rectangle([13+i*9,y+51,19+i*9,y+59],fill='#0a1ae0') for i in range(13)];d.text((10,y+66),'violet04.gif',font=ming(12),fill=INK)
# dialling
im,d,y=win('dial',186,110,'連線到 56K',buttons=1,a=(70,0,90),b=(240,90,190))
for X in (16,130):bevel(d,[X,y+8,X+38,y+34]);d.rectangle([X+4,y+12,X+34,y+30],fill='#008080');bevel(d,[X+8,y+35,X+30,y+39])
for i in range(7):d.rectangle([60+i*10,y+22,65+i*10,y+25],fill='#ffd800' if i<5 else '#808080')
d.text((14,y+48),tr('正在撥號...'),font=ming(12),fill=INK);button(d,120,y+62,'取消')
# a player: black glass, green to red
im,d,y=win('player',214,124,'viola.mp3',a=(20,20,28),b=(90,96,120));d.rectangle([3,y,210,120],fill='#23242e');d.rectangle([8,y+4,205,y+58],fill='#04060a',outline='#5a5e70');random.seed(3)
for i in range(27):
    n=int(3+9*abs(math.sin(i*.55)*math.cos(i*.21+.6))+random.random()*3)
    for k in range(min(13,n)):d.rectangle([12+i*7,y+53-k*4,17+i*7,y+55-k*4],fill='#18e050' if k<7 else '#ffe020' if k<10 else '#ff3020')
for i in range(5):
    X=10+i*24;bevel(d,[X,y+70,X+20,y+84],True,'#8a90a8')
    t=lambda x,s:d.polygon([(x-3*s,y+73),(x+3*s,y+77),(x-3*s,y+81)],fill=INK)
    [lambda:(t(X+7,-1),t(X+13,-1)),lambda:t(X+10,1),lambda:(d.rectangle([X+6,y+73,X+8,y+81],fill=INK),d.rectangle([X+12,y+73,X+14,y+81],fill=INK)),lambda:d.rectangle([X+6,y+73,X+14,y+81],fill=INK),lambda:(t(X+7,1),t(X+13,1))][i]()
d.rectangle([136,y+75,204,y+78],fill='#04060a');d.rectangle([168,y+71,174,y+83],fill='#ffb020')
# January
im,d,y=win('days',176,150,'日期和時間',buttons=1,a=(0,80,20),b=(120,200,60));bevel(d,[8,y+4,167,y+20],False,'#fff');d.text((14,y+6),tr('一月'),font=ming(12),fill=INK);d.text((118,y+6),'2000',font=ming(12),fill=INK);bevel(d,[8,y+24,167,145],False,'#fff')
for i,t in enumerate(['SMTWTFS','日月火水木金土'][locale]):d.text((14+i*22,y+27),t,font=ming(12),fill='#808080')
for n in range(1,32):
    c=(n+5)%7;r=(n+5)//7;X=14+c*22;Y=y+42+r*13
    if n==1:d.rectangle([X-3,Y-1,X+14,Y+11],fill='#000080')
    d.text((X+(3 if n<10 else 0),Y),str(n),font=ming(12),fill='#fff' if n==1 else INK)
# friends: who is there
im,d,y=win('friends',118,172,'朋友',buttons=2,a=(0,110,40),b=(150,230,90));bevel(d,[4,y+2,113,150],False,'#ffffff')
for i in range(9):Y=y+8+i*13;on=i in(0,);disc(im,13,Y+5,4,'#20c040' if on else '#c03030' if i<4 else '#b0b0b0');d.rectangle([22,Y+2,22+[34,52,41,60,28,47,55,38,44][i],Y+7],fill='#8088b0' if on else '#c8cad8')
d.text((8,154),tr('1 人在線上'),font=ming(12),fill=INK)
# somebody was called
im,d,y=win('knock',196,128,'對話',buttons=2,a=(0,92,84),b=(70,200,170));bevel(d,[4,y+2,191,y+58],False,'#ffffff');[d.rectangle([9,y+9+i*11,9+w_,y+14+i*11],fill=c_) for i,(w_,c_) in enumerate([(46,'#7a4cff'),(88,'#7a4cff'),(30,'#7a4cff')])]
bevel(d,[4,y+62,150,y+84],False,'#ffffff');button(d,155,y+63,'送出',35);disc(im,12,y+97,4,'#909090','#606060');d.rectangle([21,y+95,70,y+99],fill='#a8a8b4')
# ---- the frames of the games: what is inside is drawn while it is played (src/webcoreGames.js)
IN={}
def frame(n,w,h,title,fill,**o):im,d,y=win(n,w+6,h+38,title,menu=['遊戲(G)','說明(H)'],**o);d.rectangle([3,y,w+2,y+h-1],fill=fill);IN[n]=[3,y,w,h]
frame('g-cards',232,176,'紙牌','#007a3a');frame('g-pinball',196,200,'彈珠檯','#1a0a38',a=(120,20,0),b=(255,150,30));frame('g-mines',140,130,'踩地雷',GREY)
# ---- cards, 28 by 38
SUIT=[('#d01020',['.##.##.','#######','#######','.#####.','..###..','...#...']),('#101018',['...#...','..###..','.#####.','#######','#######','..###..']),('#d01020',['...#...','..###..','.#####.','.#####.','..###..','...#...']),('#101018',['..###..','..###..','#######','#######','##.#.##','..###..'])]
def pip(d,s,x,y,k=1):
    c,m=SUIT[s]
    for j,r in enumerate(m):
        for i,q in enumerate(r):
            if q=='#':d.rectangle([x+i*k,y+j*k,x+i*k+k-1,y+j*k+k-1],fill=c)
def card(s,r):
    im=Image.new('RGB',(28,38),'#ffffff');d=pen(im);d.rectangle([0,0,27,37],outline='#202028');c=SUIT[s][0];t=['A','2','3','4','5','6','7','8','9','10','J','Q','K'][r];d.text((3,0),t,font=tah(10,True),fill=c);pip(d,s,18,3)
    if r<10:pip(d,s,7,17,2)
    else:
        a,b=[('#2040d0','#ffd020'),('#c030a0','#ffe070'),('#c02020','#ffd020')][r-10];d.rectangle([6,14,21,34],fill=b,outline=INK);d.polygon([(7,33),(13,22),(20,33)],fill=a);disc(im,13,21,4,'#ffdcc0',INK);d.polygon([(9,17),(9,14),(11,16),(13,13),(15,16),(17,14),(17,17)],fill='#ffb000',outline=INK)
    return im
for s_ in range(4):
    for r in range(13):W['k%d'%(s_*13+r)]=card(s_,r)
im=Image.new('RGB',(28,38),'#ffffff');d=pen(im);d.rectangle([0,0,27,37],outline='#202028');d.rectangle([2,2,25,35],fill='#6a3ad0')
for y in range(3,35):
    for x in range(3,25):
        if (x+y)%4==0 or (x-y)%4==0:d.point((x,y),fill='#d8b8ff')
W['back']=im
# ---- pack, one pixel apart
P={};x=y=1;row=0;A=1024
for n,im in sorted(W.items(),key=lambda q:(-q[1].height,-q[1].width)):
    if x+im.width+1>A:x=1;y+=row+2;row=0
    P[n]=[x,y,im.width,im.height];x+=im.width+2;row=max(row,im.height)
H=math.ceil((y+row+1)/4)*4;out=Image.new('RGB',(A,H),GREY)
for n,(x,y,w,h) in P.items():
    for o in ((-1,0),(1,0),(0,-1),(0,1)):out.paste(W[n],(x+o[0],y+o[1]))
    out.paste(W[n],(x,y))
P.update(home=[0,662,480,320],flower=[480,662,320,320],guest=[800,662,160,400])
H=1064
merged=Image.new('RGB',(A,H),GREY)
merged.paste(out);merged.paste(site['out'],(0,662))
assert json.load(open('src/webcoreDesk.json'))=={'size':[A,H],'at':P,'inside':IN}
merged.save('public/webcore/desk-'+lang+'.png',optimize=True)
