# 網核的製作筆記

設計上的理由在 [design.md](design.md)。這裡寫怎麼做、踩過什麼坑、怎麼自己跑。

> 這裡只寫做法，前提寫在設計思路裡。

![網核](../screenshots/webcore.jpg)

一間 5.4 × 3.6 × 24 公尺的房間，要下載約 13 MB。

## 檔案

| 檔案 | 做什麼 |
|---|---|
| `src/webcorePlan.js` | 尺寸，唯一的來源。建模、烘焙、碰撞都讀它 |
| `src/webcoreLayout.js` | 哪張海報掛哪裡。一個字母是一張，一個字元是 0.6 公尺 |
| `src/webcore.js` | 把整間房間組起來，還有天花板的水管 |
| `src/webcorePage.js` | 平的東西：海報、地板、沒有牆的地方，以及故障和碰到時的像素 |
| `src/webcoreLive.js` | 會動的海報 |
| `src/webcorePopups.js`、`webcoreReader.js` | 走近時彈出的視窗；點了會凸出來的海報 |
| `src/webcoreStacks.js` | 浮在牆前面的舊視窗：掛哪裡、什麼時候跳出來、影子，還有跳出來的那些牌 |
| `src/webcoreEntry.js` | 跨出她房間那一步：開門聲，和變色的時間 |
| `src/webcoreTint.js` | 整間房間現在是紫還是藍，只有這裡決定 |
| `src/webcoreDoor.js` | 出口前的五個視窗，和門鎖 |
| `src/webcoreCloth.js` | 曬的衣服：點和線組成的布，有重量、有風；襯衫、牛仔褲、毛巾都貼在同一種布上 |
| `src/webcorePlanter.js` | 陽臺上破掉的螢幕：外殼、按鈕、破玻璃、電線，花從前面和頂上長出來 |
| `src/webcoreViolets.js`、`tools/webcore-hers.py`、`webcore-violets.py` | 紫色時才有的圖：左牆前的兩張照片，和個人網頁上的紫羅蘭 |
| `src/webcoreWalls.js`、`webcoreMaze.js` | 留在牆上的彈珠檯和迷宮，點了飛到眼前玩；電腦的桌面 |
| `src/webcoreTalk.js` | 可以寫字的對話窗。文字只存在這個瀏覽器，不送出去。手把有虛擬鍵盤 |
| `src/webcoreCards.js` | 接龍贏了以後，一副牌一張一張跳出來，散在地上 |
| `src/webcorePhone.js`、`webcorePhonePlan.js` | 可以拿起來玩的手機；按鍵的位置模型和程式共用 |
| `src/webcorePad.js` | 可以拿起來的手把，搖桿和鍵跟著真的手把動 |
| `tools/webcore-pinball.py`、`webcore-desktop.py` | 彈珠檯的像素畫、電腦的桌面 |
| `tools/games-walk.mjs`、`pads-walk.mjs`、`blocks-walk.mjs` | 用滑鼠鍵盤、手把、觸控把每個遊戲玩一遍 |
| `tools/webcore-chat.py` | 對話窗的圖，加在 `desk*.png` 下半部。重跑 `webcore-desk.py` 之後要再跑一次 |
| `src/webcoreGames.js`、`webcorePixel.js` | 紙牌、彈珠檯、踩地雷；放舊視窗的那張圖 |
| `src/webcoreSky.js` | 天窗的彎框 |
| `src/webcoreShell.js`、`webcoreGoods.js` | 看得穿的塑膠；電腦和房間的電子小物 |
| `src/webcoreChrome.js`、`webcoreBust.js` | 流動的鉻；眼鼻壞掉的人頭 |
| `src/webcoreMatter.js`、`webcoreBody.js` | 每種材料長什麼樣、有多重；東西怎麼掉、怎麼滾 |
| `src/webcoreRuin.js`、`webcoreGarden.js`、`webcoreBalcony.js` | 破牆；草、紫羅蘭和常春藤；陽臺 |
| `src/webcoreLight.js`、`webcoreVoxel.js` | 會動的光、角落的暗；把房間切成 7.5 公分的方塊 |
| `src/webcoreMirror.js`、`webcoreDog.js`、`webcoreArcade.js`、`webcoreBell.js` | 鏡子、機械狗、兩個遊戲、鈴鐺 |
| `src/webcoreTurns.js` | 排班：一格只做一件重活 |
| `tools/webcore/`、`tools/webcore-*` | 海報的畫法、透明小物的建模、烘焙和檢查 |
| `blender/webcore_*.py` | 家具、布料模擬、減面、機械狗的關節 |

## 會動的海報

![同一張海報，每隔一秒半](posters.jpg)

用影片會很大，走近也會糊。做法是把它拆成兩層：

1. **不動的**：書名、年份、邊框、標題列。先畫好，存成一張圖。
2. **會動的**：顯示卡即時算。會轉的人頭只有 32 張 128 像素的灰階小圖。

**網點固定不動，圖像在底下轉。** 每個點只決定自己要多大。所以小圖再粗，點的邊緣永遠是銳利的，走多近都清楚。

只重畫看得見的那幾張，一秒最多二十次。

## 浮在牆前的舊視窗

視窗全部畫在一張 1024×1064 的圖裡（`public/webcore/desk.png`，41 KB），一疊只是同一批方塊換位置，所以幾十個視窗只要畫一次。

- 位置寫在 `HEAPS`：哪面牆、多遠、多高、每一張錯開多少。只放在海報之間。
- 突然的感覺來自**沒有中間格**：第一瞬間大一點點，下一格就定位，一張隔 0.085 秒。
- 臉湊得太近時，視窗碎成像素，不會穿過人。
- 影子是另一塊柔邊的暗面，跟著視窗離牆的距離移動。沒有它，視窗看起來像貼紙。
- 門前的五個是獨立的物件，才能一個一個點掉。人被擋在 80 公分外，推門時它們會閃，像要先回答的視窗。

## 看得穿的塑膠

第一版用生成的模型。它是一個實心殼，藍色只是印在表面的圖，怎麼調都不會透。所以電腦和電子小物改成用程式建（[`tools/webcore/goods.js`](../../tools/webcore/goods.js)），每件分成兩份：裡面的實心零件，和外面的殼。

光穿過有色塑膠是**相乘**，不是混進灰色。殼因此畫兩次：

1. **乘上顏色。** 前後兩面牆都乘一次。斜著看時光在塑膠裡走得比較遠，顏色也比較深。
2. **加上反光**，和一點點自己顏色的霧。

最後沿著太陽的方向壓平，再乘一次，就是染色的影子。

[早期集中放在床上的版本](bed.jpg)

電腦裡面有映像管、線圈、排線、主機板和開孔的金屬罩。踩地雷的畫面貼著玻璃的弧度，螢幕的光也照亮裡面。

電子小物的模型加電腦，壓縮後 1.2 MB。

## 故障

平常什麼都不做。輪到它壞的時候，持續半秒，每秒換十二次，每次都是一張凍住的錯畫面：

- 一條一條的橫帶錯開，有的整條變成雪花
- 三個色版各自偏移
- 某一塊畫面跑到別的地方
- 一整列只重複最後一行

「凍住」是關鍵。用正弦波推來推去，看起來就像果凍。

人頭的故障是同一套，只是發生在立體的表面上：把臉的高度切成十六片，每片自己跳，跳完就停。

## 虛實碰在一起

房間先切成 7.5 公分的方塊，記下哪裡是實心的。海報和網格的著色器查這份資料：附近有實心的東西，就把畫面換成像素塊，越近換得越多。

![窗和書桌插進網格的地方](contact.jpg)

同一份方塊還有三個用途：給烘焙當作會擋光的東西、讓會動的燈投出影子、讓角落暗下來。

## 光

- 太陽從天花板的方窗、側牆的窗和破口進來。直射光即時算，反彈光預先烘焙。
- 每張海報切成 30 公分一格，各自用自己的顏色去照地板和對面的牆。
- 光照貼圖用「有東西的房間」算，光照探針用「空房間」算。探針如果剛好落在椅子裡，就是一個黑點，旁邊的東西會跟著變黑。

## 液態鉻

每秒算三十次的真流體，不是做好的模型，所以沒有兩秒是一樣的。中間的畫面靠整體旋轉補平，每個像素的反光另外精算，才不會有稜角。

它照的是這間房間：從它站的位置拍六個方向，輪流更新，一格只拍一面。

靠近以後反射會變柔。彎成這樣的鏡子，貼著走過去一定會閃。

## 一張材質表，同時決定外觀和重量

`src/webcoreMatter.js` 的每一列是一種材料：貼圖、粗糙度、金屬度，加上密度、摩擦、彈性。一件東西說自己是紙板，就同時長得像紙板、重得像紙板、滑得像紙板。

路錐、軟體盒和扭蛋照這張表掉落和滾動。

房間裡的 11 件電子小物分放在書桌、花地毯和梳妝櫃。位置在 `webcoreY2K.js`，拿取和手柄線在 `webcoreCollection.js`。左鍵或手柄 A 拿近，移動視角就能轉動物件，右鍵或手柄 B 放回原處。觸控用「放下」。

## 破牆、草和磚

![重做前後](wall.jpg)

- **牆**：由一張「離破口多遠」的圖決定形狀。先掉灰泥，再掉磚，所以灰泥的邊緣退得比磚遠。磚有兩層，每隔一排錯開半塊，斷口自然就是鋸齒。
- **草**：以前是一萬多根各自受光的長草，看起來像針。現在是六萬多根短草，全部用朝上的方向受光，讀起來才是一整片。從車廂另一頭看時只畫四分之一。
- **磚**：地板的著色器和種草的程式用同一條公式，所以草只長在缺磚的地方和磚縫裡。
- **常春藤**：整片垂下來的生成模型，減面後使用。

### 掌機、隨身聽、扭蛋

- 掌機裡是一片沒有邊的草地（`src/webcoreMeadow.js`），每一格由座標算出來，走回去還是同一個樣子。高草裡會遇到東西，可以打、可以裝進扭蛋、可以逃。照 1998 年前後能做到的畫：160×144 點、四階灰、8 點一格、16 點的字、一次兩行。八隻小東西在 `src/webcoreCritters.js`，文字在 `src/webcoreMeadow.json`。改了文字要重跑 `node tools/webcore-font.mjs <unifont 的 hex 檔>`，把用到的字收進 `src/webcoreFont.json`
- 隨身聽（`src/webcoreStereo.js`）可以暫停、換上一首下一首，放下之後繼續播
- 扭蛋機（`src/webcoreEggs.js`）有 70 顆，轉出來的都留在地上
- 檢查：`node tools/held-walk.mjs`

## 不能閃

走過高對比的圖案，畫面就會閃。[WCAG](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html) 的上限是一秒三次。我們用程式走十二條路線，近似地數每一塊畫面每秒變亮變暗幾次。

目前最高 2.5 次。這是近似的量法，不是正式認證。開了「減少動態」，海報和故障會停住。

## 從紫變成藍

房間和陽台那一端都是紫色。從任一端走進中段，會聽見門把轉動和輕微的鎖舌聲。那裡沒有門。

- **沒有做兩套房間。** 光只算過一次，是藍的。每一種材料在最後一步問同一個地方「藍色走到哪裡了」，還沒走到，就把藍換成一樣亮的紫。木頭、紙、皮膚本來就不藍，所以不會變。
- **從腳下鋪開。** 藍色只留在 `NET_END < z < ROOM.z0`。離開時反向收回，轉身折返會接著上一格走。開啟減少動態效果後直接換色。
- **紅心牌。** 接龍留在前面的電腦旁。賽博區末端的左牆掛著一個視窗，裡面只有一張牌，紫色時是 Q，藍色時是 K；影子和其他視窗共用 `windowShadow`。換牌時印刷層短暫水平錯位、分色，減少動態效果時直接換牌。見 `webcoreCard.js`。烘焙的光照圖在這塊牆上有一塊亮斑，`webcoreRuin.js` 改用旁邊的光；重新烘焙之後可以拿掉。接龍牌面是傳統英式花色（`public/webcore/deck.webp`，Adrian Kennard 重繪，CC0；`tools/webcore-deck.mjs`、`webcore-deck.py`）。
- 量這間房間的環境反光時，要先把顏色設回藍色，不然天花板會永遠帶一點紫。

## 踩過的坑

- **平均值會騙人。** 平均每秒六十幾格，走起來卻一頓一頓。改量每一格的時間才看到，有四分之一的畫格超過 20 毫秒：流體、倒影、影子常擠在同一格。改成一格只做一件重活，最久沒做的先做。
- **不執行的程式也要錢。** 每個材質都帶著一段「從這裡走到燈」的程式，就算條件不成立，也多花 10 毫秒。改成整間房統一算一次，材質只查表。
- **色版錯位不是搬顏色。** 一開始把藍色搬到綠色上，整條背景變亮，閃爍變成一秒 4.5 次。改成真的移動各個色版，降到 2 次。
- **欄杆也會閃。** 直的欄杆每 12 公分一根，走路時一秒剛好經過七根半，量到的閃爍也剛好是七次半。改成橫桿就好了，雲也看得更完整。
- **太小的燈不能直接烘焙。** 霓虹管會在牆上留下彩色雜點。用同一個位置的面光代替。
- **布料模擬要親眼看。** 有一次被子擰成一條，還被床柱戳穿，數字上一切正常。
- **東西越少，越看得見。** 視窗從一百多扇減到九張海報，反而更熱鬧，因為終於知道要看哪裡。

## 自己跑

```bash
npm run dev                          # 打開 /?study&room=7
node tools/webcore-walk.mjs          # 走過視窗、玩三個遊戲；URL=網址
node tools/doors-walk.mjs 7          # 出口的五個視窗；HOST=網址
python tools/webcore-small.py        # 貼圖縮到看得見的大小（先從 git 拿原檔）
node tools/webcore-goods.mjs         # 重做電腦和電子小物，幾秒鐘
node tools/webcore-pages.mjs         # 重畫海報不動的那一層
```

重新烘焙光照要先編譯烘焙器，並且讓網站跑在 5177：

```bash
bash tools/compile.sh
npx vite --port 5177 --strictPort
node tools/webcore-bake.mjs 1024 --blocks   # 另開一個終端機；M4 約一分半
```

Windows 上用環境變數 `BAKE` 指定烘焙器、`HOST` 指定網站。搬動或更換東西以後要加 `--blocks`，否則像素會碎在舊的位置。

家具由 Blender 產生，尺寸讀自 `webcorePlan.js`：

```bash
node tools/webcore-measure.mjs
Blender -b -P blender/webcore_things.py -- bake 40
```

這一步要用到生成模型的原始檔，它們太大，沒有放進儲存庫。只改家具、不重新輸出的話，用現成的 `public/webcore/things.glb` 就可以。

走路和閃爍的測試在 [`study/`](study/)。[`room.mp4`](study/room.mp4) 是走一遍的影片。

## 還沒做好的

- 沒有在真的手機上測過，只在電腦上用手機尺寸走過。
- 桌機（Mac mini M4，約 250 萬像素）鎖在 60 fps，最慢的 1% 約 20 毫秒。其他機器沒有量過。
- 海報、視窗和小物沒有鍵盤或螢幕閱讀器的操作方式。
- 劇本的逐幕細節還要對一次原文。

## 素材

- 左牆兩張照片（`tools/webcore/portraits/`）改自芝加哥藝術博物館藏的公有領域照片：Alfred Stieglitz 拍的 Georgia O'Keeffe（[66472](https://www.artic.edu/artworks/66472)、[66427](https://www.artic.edu/artworks/66427)）。重新上很淡的顏色、裁切，再縮成當年的低解析。
- 對話窗裡的點陣頭貼（`portraits/him.jpg`、`me.jpg`）改自兩張公有領域的照片：[Robert Cornelius 1839 年的自拍](https://commons.wikimedia.org/wiki/File:1839_Self-portrait_by_Robert_Cornelius_(cropped).jpg)，和 Julia Margaret Cameron 1867 年拍的 Julia Jackson（芝加哥藝術博物館 [29230](https://www.artic.edu/artworks/29230)）。

- 牆上的紅心 Q 和 K（`public/webcore/queen.webp`、`king.webp`）以接龍的 CC0 紅心牌為參考，用 ImageGen 分別重繪。

- 掌機的字取自 [GNU Unifont](https://unifoundry.com/unifont/) 17.0.03（SIL OFL 1.1），只收用到的字。
- 隨身聽的三首曲子都是 OpenGameArt 上的 CC0 作品，統一音量、轉成 AAC：[Final Hour](https://opengameart.org/content/final-hour)（isaiah658）、[Technomania 101](https://opengameart.org/content/technomania101-2000s-europop-electronic-dance-music)（fupi）、[Hypnotic Chill](https://opengameart.org/content/hypnotic-chill-extended-4-minute-mix)（cynicmusic）。按下播放才下載。

- `public/webcore/latch.wav` 從 Sound 生成的門把音效剪出鎖舌聲，濾掉低頻並淡出。

- 由 [Tripo Studio](https://studio.tripo3d.ai) 生成、再自己減面和重烘法線的：人頭、手、機械狗、手機、襯衫、牛仔褲、校服、布偶兔、行李箱、紫羅蘭、常春藤。
- 木紋、布、紙、金屬等表面沿用[傷核](../traumacore/README.md#13-素材來源)的貼圖。
- 其他模型、海報和圖示都由程式產生。沒有使用任何廠牌的商標。
- `concept/` 是討論方向用的生成圖，不是遊戲畫面。
