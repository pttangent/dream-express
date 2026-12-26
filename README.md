# 夢遊列車　Dream Express

**繁體中文**　|　[English](README.en.md)

一列可以步行參觀的夢核（Dreamcore）展覽列車。從月臺上車，每一節車廂是一種網路美學「核」的沉浸式場景，以 three.js 在瀏覽器即時渲染，搭配預先烘焙的間接光。

**線上 Demo：** https://drmexp.aifree.win/

線上目前開到 05 懷舊核，後面還在策展中。這裡的程式是十節全開的，想先走完就在自己的電腦上跑，見[開發](#開發)。

怎麼用空間和物件說故事，寫在[敘事原則](docs/narrative.md)。想知道怎麼想的，讀[這班車是怎麼做出來的](docs/making.md)；想自己做一節，跟著[做一節自己的車廂](docs/new-carriage.md)走；要叫 agent 幫忙，先給它看 [AGENTS.md](AGENTS.md)。

**先坐一趟，再讀這裡。** 有些東西看過答案就回不去了。

## 月臺與等待室

### 00 月臺 Platform
一列剛進站的橘綠色電車，一間爐子還燒著的候車亭。拉一下燈繩，就上車。

![月臺](docs/platform/start.jpg)

![候車亭](docs/screenshots/platform.jpg)

- 📓 [製作筆記](docs/platform/README.md)：把五百萬面的模型放進網頁、燈的軟陰影、爐火和煙、會擺動的燈，以及踩過的坑。
- 🧭 [設計思路](docs/platform/design.md)：為什麼是這輛車、一半真實一半夢，以及否決過的版本。

### 等待室 Waiting car
走進車門，門在身後關上，車才開動。這是一節空的電車。展覽的說明，就是車上的吊掛海報、路線圖和告示。

![等待室](docs/screenshots/waiting-car.jpg)

- 📓 [製作筆記](docs/waiting-car/README.md)：會動的光、地板的倒影、程式排版的海報，以及踩過的坑。
- 🧭 [設計思路](docs/waiting-car/design.md)：為什麼把說明放在車上，以及它為什麼不算一站。

## 開放中的車廂

### 01 花核 Bloomcore
一棟老房子的長廊，花園自己走了進來。茶還是熱的，書裡夾著一張紙。窗邊有一把澆水壺，可以拿起來。

![花核 Bloomcore](docs/screenshots/bloomcore.jpg)

- 📓 [製作筆記](docs/bloomcore/README.md)：用公式長花、花瓣透光、擦過的地板、水落在不同東西上，以及踩過的坑。
- 🧭 [設計思路](docs/bloomcore/design.md)：為什麼不是廢墟、為什麼可以澆水，以及否決過的版本（會透露前提）。

### 02 池核 Poolcore
一間幾乎什麼都沒有的泳池。說話的是光、水，和每塊磚各自映出的一小片窗。漂著的小鴨可以跟著走。

![池核 Poolcore](docs/screenshots/poolcore.jpg)

- 📓 [製作筆記](docs/poolcore/README.md)：焦散、水面、會反光的瓷磚、逐根編的藤椅，以及踩過的坑。
- 🧭 [設計思路](docs/poolcore/design.md)：留白怎麼承接、顏色怎麼放，以及否決過的版本（會透露前提）。

### 03 雲核 Cloudcore
一座立在雲海上的拱廊，雲從柱子之間流過。剛從池核走出來，入口有兩排濕腳印。請開聲音。

![雲核 Cloudcore](docs/screenshots/cloudcore.jpg)

- 📓 [製作筆記](docs/cloudcore/README.md)：把雲當成很薄的水來算、雲裡的光、身後的腳步聲，以及踩過的坑。
- 🧭 [設計思路](docs/cloudcore/design.md)：建築怎麼替雲工作、兩個結尾為什麼都不是答案，以及否決過的版本（會透露前提）。

### 04 童核 Kidcore
九〇年代的室內遊樂場，快要打烊了。往黃色滑梯那邊丟一顆球看看。旋轉木馬可以坐，請開聲音。

![童核 Kidcore](docs/screenshots/kidcore.jpg)

- 📓 [製作筆記](docs/kidcore/README.md)：看不見的人怎麼推開球、會彈的座位和攀爬網，以及踩過的坑。
- 🧭 [設計思路](docs/kidcore/design.md)：為什麼改、每一段怎麼接，以及沒有照做的部分（會透露前提）。

### 05 懷舊核 Nostalgiacore
1996 年暑假的最後一天，一個想當太空人的十歲孩子的房間。地上有一艘紙箱做的太空船，可以坐進去。請開聲音。

![懷舊核 Nostalgiacore](docs/screenshots/nostalgiacore.jpg)

- 📓 [製作筆記](docs/nostalgia/README.md)：失重的物理、整間房的碰撞、會自己打勾的清單，以及踩過的坑。
- 🧭 [設計思路](docs/nostalgia/design.md)：這是誰的房間、為什麼這樣改，以及否決過的版本（會透露前提）。

### 06 傷核 Traumacore
一間粉紅色的高中教室，天花板會低下來，也會再升高。散落的拼圖可以撿回去拼好。

> 內容提示：本節涉及校園霸凌。沒有血腥或自傷畫面。

![傷核 Traumacore](docs/screenshots/traumacore.jpg)

- 📓 [學習筆記](docs/traumacore/README.md)：用程式建模、烘焙光照、比對材質、抓穿模，以及踩過的坑。
- 🧭 [設計思路](docs/traumacore/design.md)：視覺參考、典故、空間怎麼想，以及否決過的版本（會透露前提）。

### 07 網核 Webcore
2000 年前後，一個女孩的房間，走幾步就走進了藍色的網路。牆上的海報會動，舊視窗浮在牆前面，走近會突然彈出來；紙牌、彈珠台、踩地雷和電腦裡的遊戲都真的能玩。盡頭的牆破了，外面是陽臺和雲。

![網核 Webcore](docs/screenshots/webcore.jpg)

- 📓 [製作筆記](docs/webcore/README.md)：會動的網點海報、浮在牆前的舊視窗、看得穿的塑膠、流動的鉻，以及踩過的坑。
- 🧭 [設計思路](docs/webcore/design.md)：真的和假的怎麼分、三幕劇怎麼變成一節車廂，以及否決過的版本（會透露前提）。

### 08 怪核 Weirdcore
草地上立著藍色的牆，有開口、有箭頭、有踩出來的路。屋頂是棋盤，天窗外面有一顆很大的眼睛。

![怪核 Weirdcore](docs/screenshots/weirdcore.jpg)

- 📓 [製作筆記](docs/weirdcore/README.md)：兩面都能走的房間、會看人的眼睛、瞳孔裡的倒影，以及怎麼自己烘焙。
- 🧭 [設計思路](docs/weirdcore/design.md)：為什麼是 L 形、為什麼要兩次，以及否決過的版本（會透露怎麼走）。

### 09 類比核 Analogcore
一百多台映像管電視堆成一座山，前面有一張椅子。可以坐下來，也可以轉旋鈕。請開聲音。

> 提示：有雪花螢幕、低頻的電流聲，以及從全黑突然變亮的畫面。

![類比核 Analogcore](docs/screenshots/analoghorror.jpg)

- 📓 [製作筆記](docs/analogcore/README.md)：電視播什麼、山怎麼疊、電線怎麼自己找路。

### 10 閾限核 Liminalcore
一間空的水泥房間，只有光。直接走過去就好。

![閾限核 Liminalcore](docs/screenshots/liminalcore.jpg)

- 📓 [製作筆記](docs/liminalcore/README.md)：一間正式的車廂最少需要什麼。

最後一節的筆記在 [`docs/last`](docs/last/README.md)。沒走到終點的人先不要讀。

## 車廂

| # | 車廂 | 狀態 |
|---|------|------|
| 01 | 花核 Bloomcore | ✅ 開放 — 可以拿水壺澆水，椅子可以坐，桌上的紙可以讀 |
| 02 | 池核 Poolcore | ✅ 開放 — 走進水裡，水、漂浮物和小鴨都會回應 |
| 03 | 雲核 Cloudcore | ✅ 開放 — 要用聽的，請開聲音 |
| 04 | 童核 Kidcore | ✅ 開放 — 可以拋球，旋轉木馬可以坐，請開聲音 |
| 05 | 懷舊核 Nostalgiacore | ✅ 開放 — 1996 年暑假的房間，可以拿東西、坐進紙箱太空船，請開聲音 |
| 06 | 傷核 Traumacore | ✅ 開放 — 一間高中教室，電視播著默片，少了幾片的拼圖可以撿回來拼好 |
| 07 | 網核 Webcore | ✅ 開放 — 舊視窗會彈出來，牆上和電腦裡的遊戲能玩，陽臺可以走出去，請開聲音 |
| 08 | 怪核 Weirdcore | ✅ 開放 — 看起來有路，走進去再說；有很多眼睛 |
| 09 | 類比核 Analogcore | ✅ 開放 — 一百多台映像管電視，坐下來轉旋鈕，請開聲音 |
| 10 | 閾限核 Liminalcore | ✅ 開放 — 一間空的水泥房間 |

開放中的車廂和列車的順序都在 [`src/curation.js`](src/curation.js)。網址裡的 `?room=` 用的是車廂自己的編號，不隨順序改變（池核是 3，雲核是 2；怪核是 9，類比核是 8）。直接進某一節要加 `study` 或 `free`，例如 `?study&room=3`；單獨的 `?room=` 只對這趟已經走到那裡的人有效。

## 操作

| | 鍵盤滑鼠 | 手把 | 手機、平板 |
| --- | --- | --- | --- |
| 走路 | `W A S D`，`Shift` 快走 | 左搖桿，按下快走 | 左下搖桿 |
| 環視 | 點一下畫面鎖定滑鼠 | 右搖桿 | 拖曳，或點右上角改用轉動手機 |
| 點、拿起 | 左鍵 | `A` | 點一下 |
| 放下、站起來 | 右鍵 | `B` | 「放下」按鈕 |
| 亮起可以碰的東西 | `Q` | `Y` | 右側按鈕 |
| 切換空間音效 | `E` | `X` | 右上角耳機圖示 |
| 開關聲音 | `M` | 左側選單鍵（`View`／`Back`） | 票根的「聲音」 |
| 解說牌 | `I` | `LB` | 車廂名稱旁的 ⓘ |
| 沿途印章 | `Esc`，同時放開滑鼠 | `Start` | 右上角 |
| 換車廂（去過的） | `1`–`0` 按兩次 | 十字鍵選，`A` 前往，`B` 返回 | 點路線圖 |
| 全螢幕 | `F` | `RB` | 右上角（支援的瀏覽器） |

解說牌裡可以關掉滑鼠鎖定、調環視快慢、上下相反。另外 `H` 隱藏介面、`P` 存圖、`G` 比較間接光。
- 上車後向左看，沿著走道到盡頭。在門左下方蓋紀念章，或走到門前點門蓋章，再往前走進花核。
- 票根上的三個核取方塊由左至右是「聲音」、「空間音效」、「全螢幕」。前兩項預設開啟，瀏覽器會分別記住選擇。
- 戴上耳機，走進池核或轉身聽風扇，按 `E` 或 `X` 比較兩種聲場。金色耳機與聲波表示空間音效，白色耳機表示一般立體聲。[混音與試聽指南](docs/sounds.md)
- 過門用走的。門不一定一推就開，看看它附近；走過的車廂會記在瀏覽器裡，之後從路線圖直接進得去（從類比核到夢醒要一次走完）。想法和做法見[過門與弱引導](docs/doors.md)
- 布展用：網址加 `?free` 會打開所有的門
- 需要支援 WebGL 2 的瀏覽器

## 開發

```bash
npm install
npm run dev     # 本機開發
npm run build   # 輸出到 dist/
npm run bake 4  # 重新烘焙某節車廂的間接光（需先編譯 bake.cpp；月臺是 0，等待室是 11）
```

下載中斷會自動重試：完全沒有資料進來 12 秒才重新要一次，慢但還在動的不會打斷（`src/download.js`，測試是 `node tools/download-test.mjs`，要先 build）。

要放到自己的 GitHub Pages：在倉庫設定打開 Pages（來源選 GitHub Actions），再到 Actions 手動執行 `Deploy demo to GitHub Pages`。人次計數和回報只在作者自己的網站上有作用。

## 一起做

想加一間自己的房間，讀 [CONTRIBUTING](CONTRIBUTING.md)。

## 授權

- **程式碼**：[MIT](LICENSE)
- **作品內容**（場景與車廂設計、策展文字、截圖、概念圖、影片等）：[CC BY-NC 4.0](LICENSE-CONTENT)。可分享與改作，需標註出處，不得商用。
- 第三方素材（例如 NASA 公有領域照片、材質貼圖）依其原始授權。
- 懷舊核的行星貼圖來自 [Solar System Scope](https://www.solarsystemscope.com/textures/)（CC BY 4.0，縮小並調過色），其他素材見[懷舊核的製作筆記](docs/nostalgia/README.md#素材來源)。
- 候車亭的十個模型、五張表面照片，以及花核的七個模型，由 [Tripo Studio](https://studio.tripo3d.ai) 生成，見[月臺的製作筆記](docs/platform/README.md#素材)。

© 2026 pttangent

另外，還有一些[沒寫進製作筆記裡的事](docs/afterword.md)。
