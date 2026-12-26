// Numerical IDs 0–129 stay in the film's order even if the game's route changes.
import film from './film.json' with {type:'json'}
export const line=[
 [0,'月臺','Platform'],[11,'等待室','Waiting car'],[1,'花核','Bloomcore'],[3,'池核','Poolcore'],[2,'雲核','Cloudcore'],[4,'童核','Kidcore'],
 [5,'懷舊核','Nostalgiacore'],[6,'傷核','Traumacore'],[7,'網核','Webcore'],[9,'怪核','Weirdcore'],[8,'類比核','Analogcore'],[10,'閾限核','Liminalcore'],[12,'夢醒','Terminus']
]
const tracks=`
hearth step bite cord doors depart rails
carriage step seat paper #stamp #locked #unlock #open #slide slide
garden step chair paper lift tip patter soak back set #petal #vase #take trigger
water enter squeak lift drip tap lap fold wade
cloud pair behind his hers #petal
playroom step ball bounce rustle splash roll knock net crawl peek spring push tick #fit chime door
fan switch key tune radio VHS insert play page focus mark bell
bedroom step take card foil plush plastic light heavy soft land stir flaps seal packed
sit lid countdown launch climb float return fall breeze
school step low left right echo desk puzzle finish
tubes step sit knob snow hiss pop lever cascade dead
hall step exit tail
night approach drawn turning joint leaves time still`.trim().split(/\s+/)
if(tracks.length!==film.length)throw Error('film index')
const extra={
 0:{stove:'爐膛劈啪與水壺氣聲',wind:'月臺風穿過候車亭'},
 11:{wheels:'輪軌接縫與車體共振',hum:'電流低鳴與車頂氣流',cross:'穿入雲層，再駛出雲層'},
 1:{soil:'鬆土上的腳步',flowers:'穿行花叢，花莖擦過褲腳',collect:'初次抵達，收下沿途印章'},
 3:{tile:'乾磁磚上的鞋跟',shallow:'淺水踩底',deep:'深水推波與抬腳',run:'快步濺水',wet:'上岸後的濕鞋逐步變乾'},
 2:{flower:'拾起花朵',vase:'拱廊盡頭的花瓶',fit:'花莖放入瓶口'},
 4:{scatter:'塑膠球互相碰撞',sort:'彩球落入收納槽'},
 5:{drop:'放下手中的物件',wink:'發射燈閃爍',locked5:'尚未準備好的發射鍵',pip:'倒數短響',pips:'倒數結束的長響'},
 6:{piece:'拾起厚紙拼圖',fit:'紙片嵌入拼板',whole:'拼圖完成的共鳴'},
 7:{web:'電腦風扇與室內底噪',step:'光滑地板上的腳步',online:'電腦連線',message:'即時訊息',folderOpen:'展開資料夾',folderClose:'收起資料夾',handheld:'掌機啟動',camera:'相機快門與回捲',disk:'磁碟讀取',player:'隨身聽裡的海浪與鳥鳴',key:'按鍵回彈',tune:'調整裝置',anyone:'敲玻璃三下',nudge:'桌面震動兩次',chime:'陽臺風鈴',ding:'提示鈴聲',piece:'小遊戲啟動',whole:'小遊戲過關',alert:'出口警示',pop:'視窗彈出',shut:'關閉視窗',
 steel:'鋼製紙簍落地',chrome:'鍍鉻件碰撞',acrylic:'壓克力光碟碰撞',abs:'塑膠硬殼碰撞',candy:'扭蛋殼彈跳',polish:'亮面硬殼落地',vinyl:'軟膠碰撞',rubber:'橡膠緩衝',card:'紙盒倒下',crease:'揉皺的紙團落地',wood:'木件碰撞'},
 9:{weird:'迷宮草葉與風聲',path:'走在踩平的小徑',grass:'茂密草地，葉片回彈',pressed:'折返踩過已壓低的草',turn:'翻向天花板',land:'翻面後著地',marble:'大理石腳步與反射',stare:'眼睛一起轉過來',release:'移開視線'},
 8:{dark:'最後一台映像管斷電'},
 12:{rubber:'橡膠球輕落',switch:'下車前的開關'}
}
export const materials=['steel','chrome','acrylic','abs','candy','polish','vinyl','rubber','card','crease','wood']
const beds='hearth stove wind carriage wheels hum cross garden water cloud playroom fan bedroom breeze school desk web weird tubes dead hall night'.split(' ')
const steps='step soil flowers tile shallow deep run wet enter pair behind his hers wade path grass pressed marble'.split(' ')
const story='doors depart rails trigger countdown launch climb float return fall low echo puzzle finish cascade exit tail approach drawn turning time still dark stare release turn'.split(' ')
const durations={hearth:6,wind:5,stove:5,cross:7,depart:5.5,rails:5,enter:4.5,fold:6,pair:4,behind:3.8,radio:16.5,player:16.5,fan:6,chime:4.7,packed:4.5,countdown:5.8,launch:6,climb:5,float:5,return:5,fall:4,low:4,echo:3.7,puzzle:3.8,finish:3.8,cascade:5,exit:6,tail:4,turn:3.5,drawn:4.7,turning:4.5,time:4,still:4.5,wet:4,approach:4}
export const cues=[]
for(const [room] of line){
 const add=(key,name,id,src={})=>{
   const material=room===7&&materials.includes(key)
   const kind=material?'碰撞':beds.includes(key)?'環境':steps.includes(key)?'腳步':story.includes(key)?'敘事':key.startsWith('#')||key==='slide'||key==='collect'?'提示':'物件'
   const duration=durations[key]||(kind==='環境'?5:kind==='腳步'?3.4:room===3?3.3:room===4?2.65:2.25)
   cues.push({id,room,key,name,kind,duration,...src})
 }
 film.forEach(([r,sec,frame,real,name],i)=>{if(r===room)add(tracks[i],name,i,{sec,frame,real})})
 for(const [key,name] of Object.entries(extra[room]||{}))add(key,name,room+'-'+key)
}
