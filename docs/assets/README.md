# 資產目錄

這本目錄列出列車裡可以再拿去用的東西：217 件物件、43 種材質、15 組聲音。每一件都是從車廂裡單獨取出來、放在灰底上拍的，左下角的橫線是比例尺。

想用找的，用瀏覽器打開 [`index.html`](index.html)，可以搜尋和篩選。給程式讀的是 [`catalogue.json`](catalogue.json)。

## 怎麼拿來用

**一、匯出成 .glb。** 想放進 Blender 或別的專案，最快是這樣：

```bash
node tools/catalogue.mjs --glb stove            # 存成 stove.glb
node tools/catalogue.mjs --glb stove --out /tmp/a.glb
```

東西會站在原點、單位是公尺。形狀、顏色、貼圖都在；用著色器畫的磨損、織紋、木紋不會跟著走，要自己補。花草和玻璃的 .glb 只有形狀和底色。

**二、在這個專案裡直接呼叫。** 看「在哪裡」那一欄的檔案和函式。標「沒有匯出」的要先加 `export`。多數小東西是用 `src/objects.js` 的 `objects()` 收成少數幾個 mesh，函式收的是 `batch`：

```js
import {objects} from './objects.js'
import {dieCast} from './toys.js'
const b=objects(scene,'我的車');dieCast(b,[0,0,0],0xc0392b,1,0,1);b.finish()
```

**光要注意。** 每一件都寫了它的光是哪一種：

- **讀房間的光場**：材質要經過 `decorate(material,gi)`。搬到別的房間，給那個房間的 `gi` 就好。
- **烤好的光**（每個角、頂點、或光照圖）：光是照原來的位置算的，換地方就不對。要重烤，或用 .glb 拿形狀。
- **不用烤的光**：直接放就好。

## 依種類找

**家具**（24）：[塑膠候車椅（藍、橘）](#platform-seat)、[一排候車椅](#platform-bench)、[靠窗的長椅](#long-seat)、[木頭小凳](#milk-stool)、[庭園椅](#cane-chair)、[圓邊小桌](#side-table)、[藤編扶手椅](#rattan-chair)、[鞋架](#shoe-shelf)、[靠窗軟墊](#window-cushion)、[木床與星星拼布被](#star-quilt-bed)、[書桌（有抽屜）](#oak-desk)、[鋼管椅](#school-chair-steel)、[靠牆大書櫃](#bookcase)、[電視矮櫃](#tv-cabinet)、[課桌（有抽屜）](#school-desk)、[課椅](#school-chair)、[木講桌](#lectern)、[黑板](#blackboard)、[歪斜書架](#tilted-bookcase)、[長書桌](#reading-table)、[小木凳](#wood-stool)、[矮櫃](#class-cupboard)、[電腦椅](#office-chair)、[木扶手椅](#armchair)

**燈具**（12）：[乳白玻璃吊燈（有拉繩）](#enamel-lamp)、[車廂日光燈座](#ceiling-lamp-car)、[百褶罩檯燈](#pleated-lamp)、[碗形吸頂燈](#ceiling-bowl)、[鍍鎳平衡臂檯燈](#work-lamp-nickel)、[綠罩銀行燈](#banker-lamp)、[蘑菇燈](#mushroom-lamp)、[鬱金香壁燈](#tulip-sconce)、[馬車燈壁燈](#carriage-sconce)、[綠色斜罩壁燈](#oval-sconce)、[琺瑯吊燈](#pendant-lamp)、[門楣燈](#door-lamp)

**電器**（30）：[鑄鐵火爐](#stove)、[車站掛鐘](#station-clock)、[立扇（會擺頭）](#floor-fan)、[大型落地電視](#big-tv)、[紅色手提電視](#red-tv)、[木殼小電視](#wood-tv)、[雙卡手提音響](#boombox)、[486 電腦主機和螢幕](#home-pc)、[101 鍵鍵盤](#pc-keyboard)、[桌上喇叭](#pc-speaker)、[錄影機](#video-recorder)、[卡帶遊戲機](#game-console)、[遊戲手把](#game-pad)、[掌上型遊戲機](#handheld-game)、[遊戲卡帶](#game-cartridge)、[電子鬧鐘](#radio-clock)、[錄音帶](#cassette)、[卡式錄音機](#tape-recorder)、[吊掛電視](#classroom-tv)、[米色電腦桌一組](#web-computer)、[木殼落地電視](#console-tv)、[有旋鈕的電視](#front-tv)、[小型電視](#small-tv)、[方形電視](#box-tv)、[專業監視器](#studio-monitor)、[錄影機（堆疊用）](#tape-deck)、[後蓋打開的電視](#open-back-tv)、[後蓋打開的方形電視](#open-back-box)、[後蓋打開的監視器](#open-back-monitor)、[三公尺高的大電視](#great-tv)

**日用品**（20）：[爐盤與撥火棒](#stove-tray)、[煤桶](#coal)、[掃帚](#straw-broom)、[紀念章台](#stamp-desk)、[木柄印章](#rubber-stamp)、[鐵盒印台](#ink-pad)、[白鐵澆水壺](#watering-can)、[金屬框眼鏡](#spectacles)、[素燒花盆](#flower-pot)、[裂開的花盆](#burst-pot)、[畚箕](#dustpan)、[老式門鑰匙](#door-key)、[地球儀](#globe)、[收藏紙盒](#keepsake-box)、[手電筒](#pocket-torch)、[貼了清單的紙箱](#toy-box)、[洗衣籃](#laundry-basket)、[鐵網籃與球](#ball-basket)、[傘桶與兩把傘](#umbrella)、[鉛筆盒](#pencil-case)

**食器**（9）：[搪瓷水壺](#kettle)、[木片便當](#bento)、[三角飯糰](#onigiri)、[木便當盒和飯糰](#lunch-box)、[保溫瓶](#flask)、[琺瑯茶杯](#enamel-mug)、[白瓷茶杯](#teacup)、[餅乾和盤子](#biscuits)、[白瓷細頸瓶](#porcelain-vase)

**衣物布料**（15）：[格紋包巾](#gingham)、[園藝手套](#garden-gloves)、[紅緞帶](#ribbon)、[藍白拖](#pool-slippers)、[疊好的衣服](#folded-clothes)、[小孩的紅鞋](#kids-shoes)、[星星拼布被](#star-quilt)、[拼布枕頭](#pillow)、[掛著的格紋襯衫](#flannel-shirt)、[帆布書包](#backpack)、[舊背包](#duffel-bag)、[帆布鞋](#canvas-shoes)、[室內鞋](#mary-janes)、[掛在桌邊的書包](#satchel)、[大衣與帽子（距離場）](#coat-figure)

**紙品**（11）：[手寫告示（會翹的紙）](#paper-notice)、[木站牌](#station-sign)、[車廂吊掛海報](#hanging-notice)、[鋁框告示](#framed-notice)、[攤開的書](#open-book)、[漫畫書](#comic-book)、[一排舊書](#book-row)、[立在地上的升空清單板](#liftoff-board)、[紙鶴串](#paper-cranes)、[愛心彩旗](#heart-garland)、[拼圖](#jigsaw)

**玩具**（18）：[橡皮小鴨](#rubber-duck)、[吊掛的雲](#moulded-cloud)、[三個洞的分球牆板](#ball-sorter)、[關節泰迪熊](#jointed-bear)、[吊掛雙翼機](#toy-biplane)、[木頭小火車](#toy-train)、[圓形軌道](#toy-railway)、[鐵皮機器人](#tin-robot)、[玩具校車](#school-bus)、[木頭火箭](#shelf-rocket)、[合金小汽車](#toy-car)、[魔術方塊](#puzzle-cube)、[紙箱太空船](#card-spaceship)、[鋁箔頭盔](#foil-helmet)、[鋁箔頭盔的內側（戴上時看到的框）](#helmet-inside)、[紙板機翼](#card-wing)、[夜光星星](#glow-star)、[粉紅兔布偶](#plush-bunny)

**遊具**（7）：[螺旋滑梯](#spiral-slide)、[空中透明隧道](#play-tube)、[爬網平台](#climbing-net)、[軟墊小城堡](#castle)、[螺旋攀爬桿](#climbing-spiral)、[小旋轉木馬](#merry-go-round)、[EVA 拼接墊](#eva-mat)

**太空模型**（12）：[農神五號與發射台](#saturn-v)、[小號農神五號](#small-saturn-v)、[哥倫比亞號太空梭](#space-shuttle)、[小太空梭](#little-orbiter)、[登月艇鷹號](#lunar-module)、[月面沙盤](#moon-diorama)、[太空人與科學儀器](#moon-crew)、[維京號登陸器](#viking-lander)、[火星沙盤推車](#mars-trolley)、[旅居者號探測車](#mars-rover)、[行星吊飾](#planet-mobile)、[紙糊土星](#paper-saturn)

**植物**（14）：[雛菊](#daisy)、[波斯菊](#cosmos)、[罌粟](#poppy)、[矢車菊](#cornflower)、[毛茛](#buttercup)、[野胡蘿蔔花](#queen-annes-lace)、[飛燕草](#delphinium)、[草叢](#grass-tuft)、[三葉草](#clover)、[蔓性玫瑰（一枝）](#rose)、[白頭翁（一朵）](#windflower)、[白花與花瓶](#desk-vase)、[窗邊盆栽](#potted-ivy)、[草地（四種草葉）](#meadow-grass)

**門窗**（18）：[車門（對開的一扇）](#car-door)、[上拉窗與捲簾](#roller-window)、[車廂連通門](#gangway-door)、[白漆線板對開門](#panelled-door-white)、[黃銅門把（橢圓底板）](#door-lever)、[拱形大窗](#round-window)、[長拉門把](#door-pull)、[波浪板對開門](#pool-door)、[方格線板對開門](#bronze-door)、[圓角大窗](#porthole-window)、[彩色對開門](#kids-door)、[木百葉窗與薄紗簾](#venetian-blind)、[深色木對開門](#nostalgia-doors)、[粉紅對開門](#trauma-doors)、[視窗造型對開門](#web-doors)、[黃把手對開門](#weird-doors)、[鋼製對開門](#steel-door)、[鍍鋅鋼對開門](#zinc-door)

**建築構件**（8）：[木造候車亭](#shelter)、[車廂之間的蛇腹通道](#bellows-passage)、[石灰岩方柱與柱頭](#limestone-pier)、[交叉拱頂（一間）](#vault-bay)、[商場天花板的管線與燈](#mall-ceiling)、[隔間](#toilet-stall)、[會看人的大眼睛](#wall-eye)、[清水模牆（一段）](#board-formed-wall)

**泳池用品**（3）：[透明泳圈](#swim-ring)、[充氣浮床](#air-bed)、[池邊扶手](#pool-rail)

**車與戶外**（6）：[地方線車廂（駕駛頭）](#railcar-cab)、[地方線車廂（有集電弓）](#railcar)、[車輪](#wheelset)、[水泥柱欄杆](#concrete-fence)、[水泥電桿與橫臂](#catenary-pole)、[鐵軌與枕木](#track)

**器材**（10）：[吊環](#strap-hanger)、[行李架](#luggage-rack)、[折射望遠鏡](#telescope)、[脊椎骨模型](#spine-model)、[身高計](#height-scale)、[手持攝影機](#camcorder)、[線架](#cable-rack)、[閘刀開關箱](#knife-switch)、[幻燈機與木桌](#film-projector)、[木框毛玻璃](#ground-glass)

## 依車廂找

[月臺與候車亭](#room-0)（25） · [等待室](#room-11)（12） · [花核 Bloomcore](#room-1)（27） · [池核 Poolcore](#room-3)（9） · [雲核 Cloudcore](#room-2)（5） · [童核 Kidcore](#room-4)（15） · [懷舊核 Nostalgiacore](#room-5)（72） · [傷核 Traumacore](#room-6)（24） · [網核 Webcore](#room-7)（3） · [怪核 Weirdcore](#room-9)（3） · [類比核 Analogcore](#room-8)（18） · [閾限核 Liminalcore](#room-10)（3） · [夢醒（最後一節）](#room-12)（1） · [材質](#materials)（43） · [聲音](#sounds)（15）

<a id="room-0"></a>

### 月臺與候車亭

除非另外寫明：光是「讀房間的光場（換地方要換 illumination）」；需要 src/surface.js 的 decorate、src/patina.js 的 aged；授權是「自己建模。程式 MIT；造型 CC BY-NC 4.0」。想法見 [docs/platform](../platform/)。

| 樣子 | 名稱 | 大小（長 × 高 × 深） | 三角形 | 在哪裡 | 備註 |
|---|---|---|--:|---|---|
| <a id="stove"></a><img src="thumbs/stove.webp" width="130" alt="鑄鐵火爐"> | **鑄鐵火爐**<br>`stove` | 53 × 92 × 50 cm | 12,000 | [`waiting.js:10`](../../src/waiting.js#L10) | 資料：`public/platform/stove.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0<br>`const {geometry,maps}=await one('platform/stove.glb')   // src/things.js` |
| <a id="kettle"></a><img src="thumbs/kettle.webp" width="130" alt="搪瓷水壺"> | **搪瓷水壺**<br>`kettle` | 25 × 30 × 22 cm | 7,000 | [`waiting.js:149`](../../src/waiting.js#L149) | 資料：`public/platform/kettle.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0<br>`const {geometry,maps}=await one('platform/kettle.glb')` |
| <a id="stove-tray"></a><img src="thumbs/stove-tray.webp" width="130" alt="爐盤與撥火棒"> | **爐盤與撥火棒**<br>`stove-tray` | 84 × 49 × 84 cm | 3,372 | [`waiting.js:140`](../../src/waiting.js#L140) |  |
| <a id="coal"></a><img src="thumbs/coal.webp" width="130" alt="煤桶"> | **煤桶**<br>`coal` | 26 × 29 × 26 cm | 4,199 | [`waiting.js:145`](../../src/waiting.js#L145) | 資料：`public/platform/coal.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="platform-seat"></a><img src="thumbs/platform-seat.webp" width="130" alt="塑膠候車椅（藍、橘）"> | **塑膠候車椅（藍、橘）**<br>`platform-seat` | 49 × 40 × 44 cm | 2,600 | [`waiting.js:111`](../../src/waiting.js#L111) | 資料：`public/platform/seat.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="platform-bench"></a><img src="thumbs/platform-bench.webp" width="130" alt="一排候車椅"> | **一排候車椅**<br>`platform-bench` | 2.44 × 0.79 × 0.49 m | 16,444 | [`waiting.js:104`](../../src/waiting.js#L104) | 資料：`public/platform/seat.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="bento"></a><img src="thumbs/bento.webp" width="130" alt="木片便當"> | **木片便當**<br>`bento` | 15 × 6.4 × 13 cm | 8,000 | [`waiting.js:126`](../../src/waiting.js#L126) | 資料：`public/platform/bento.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="onigiri"></a><img src="thumbs/onigiri.webp" width="130" alt="三角飯糰"> | **三角飯糰**<br>`onigiri` | 6 × 4.4 × 4 cm | 4,708 | [`waiting.js:130`](../../src/waiting.js#L130) | 資料：`public/platform/onigiri.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="lunch-box"></a><img src="thumbs/lunch-box.webp" width="130" alt="木便當盒和飯糰"> | **木便當盒和飯糰**<br>`lunch-box` | 6 × 4.4 × 4 cm | 4,708 | [`waiting.js:41`](../../src/waiting.js#L41)<br>`lunchBox`（沒有匯出） |  |
| <a id="gingham"></a><img src="thumbs/gingham.webp" width="130" alt="格紋包巾"> | **格紋包巾**<br>`gingham` | 36 × 6.6 × 36 cm | 2,888 | [`waiting.js:26`](../../src/waiting.js#L26)<br>`gingham`（沒有匯出） | 需要：src/things.js 的 drape |
| <a id="flask"></a><img src="thumbs/flask.webp" width="130" alt="保溫瓶"> | **保溫瓶**<br>`flask` | 6.6 × 25 × 6.6 cm | 1,800 | [`waiting.js:134`](../../src/waiting.js#L134) | 資料：`public/platform/flask.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="enamel-mug"></a><img src="thumbs/enamel-mug.webp" width="130" alt="琺瑯茶杯"> | **琺瑯茶杯**<br>`enamel-mug` | 7.9 × 7 × 7.4 cm | 1,500 | [`waiting.js:134`](../../src/waiting.js#L134) | 資料：`public/platform/cup.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="station-clock"></a><img src="thumbs/station-clock.webp" width="130" alt="車站掛鐘"> | **車站掛鐘**<br>`station-clock` | 31 × 32 × 3.3 cm | 3,266 | [`waiting.js:153`](../../src/waiting.js#L153) | 資料：`public/platform/clock.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="straw-broom"></a><img src="thumbs/straw-broom.webp" width="130" alt="掃帚"> | **掃帚**<br>`straw-broom` | 40 × 118 × 21 cm | 2,998 | [`waiting.js:156`](../../src/waiting.js#L156) | 資料：`public/platform/broom.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="enamel-lamp"></a><img src="thumbs/enamel-lamp.webp" width="130" alt="乳白玻璃吊燈（有拉繩）"> | **乳白玻璃吊燈（有拉繩）**<br>`enamel-lamp` | 37 × 80 × 37 cm | 8,376 | [`station.js:221`](../../src/station.js#L221) |  |
| <a id="shelter"></a><img src="thumbs/shelter.webp" width="130" alt="木造候車亭"> | **木造候車亭**<br>`shelter` | 5.1 × 3.78 × 4.46 m | 28,046 | [`shelter.js:32`](../../src/shelter.js#L32)<br>`shelter` |  |
| <a id="paper-notice"></a><img src="thumbs/paper-notice.webp" width="130" alt="手寫告示（會翹的紙）"> | **手寫告示（會翹的紙）**<br>`paper-notice` | 54 × 77 × 8.3 cm | 5,918 | [`shelter.js:99`](../../src/shelter.js#L99) |  |
| <a id="station-sign"></a><img src="thumbs/station-sign.webp" width="130" alt="木站牌"> | **木站牌**<br>`station-sign` | 116 × 26 × 4.1 cm | 1,068 | [`shelter.js:115`](../../src/shelter.js#L115) |  |
| <a id="railcar-cab"></a><img src="thumbs/railcar-cab.webp" width="130" alt="地方線車廂（駕駛頭）"> | **地方線車廂（駕駛頭）**<br>`railcar-cab` | 20.24 × 3.79 × 3.04 m | 267,883 | [`railcar.js:228`](../../src/railcar.js#L228)<br>`railcar` | 需要：src/station.js 的 lampLayer（漆和玻璃）<br>`railcar({cab:true,open:true,motor:false})   // 每種漆一個幾何` |
| <a id="railcar"></a><img src="thumbs/railcar.webp" width="130" alt="地方線車廂（有集電弓）"> | **地方線車廂（有集電弓）**<br>`railcar` | 20.01 × 4.78 × 2.94 m | 205,454 | [`railcar.js:228`](../../src/railcar.js#L228)<br>`railcar` | `railcar({motor:true})` |
| <a id="wheelset"></a><img src="thumbs/wheelset.webp" width="130" alt="車輪"> | **車輪**<br>`wheelset` | 79 × 79 × 5.4 cm | 400 | [`railcar.js:112`](../../src/railcar.js#L112)<br>`disc` |  |
| <a id="car-door"></a><img src="thumbs/car-door.webp" width="130" alt="車門（對開的一扇）"> | **車門（對開的一扇）**<br>`car-door` | 0.68 × 1.97 × 0.05 m | 3,669 | [`railcar.js:237`](../../src/railcar.js#L237)<br>`leaf` |  |
| <a id="concrete-fence"></a><img src="thumbs/concrete-fence.webp" width="130" alt="水泥柱欄杆"> | **水泥柱欄杆**<br>`concrete-fence` | 4.6 × 1.22 × 0.13 m | 1,312 | [`station.js:134`](../../src/station.js#L134) |  |
| <a id="catenary-pole"></a><img src="thumbs/catenary-pole.webp" width="130" alt="水泥電桿與橫臂"> | **水泥電桿與橫臂**<br>`catenary-pole` | 21.9 × 9 × 4.22 m | 4,504 | [`station.js:152`](../../src/station.js#L152) |  |
| <a id="track"></a><img src="thumbs/track.webp" width="130" alt="鐵軌與枕木"> | **鐵軌與枕木**<br>`track` | 4 × 0.32 × 2.5 m | 198 | [`station.js:121`](../../src/station.js#L121) |  |

<a id="room-11"></a>

### 等待室

除非另外寫明：光是「讀房間的光場（換地方要換 illumination）」；需要 src/surface.js 的 decorate、src/patina.js 的 aged；授權是「自己建模。程式 MIT；造型 CC BY-NC 4.0」。想法見 [docs/waiting-car](../waiting-car/)。

| 樣子 | 名稱 | 大小（長 × 高 × 深） | 三角形 | 在哪裡 | 備註 |
|---|---|---|--:|---|---|
| <a id="long-seat"></a><img src="thumbs/long-seat.webp" width="130" alt="靠窗的長椅"> | **靠窗的長椅**<br>`long-seat` | 1.85 × 1.17 × 0.95 m | 31,537 | [`interior.js:21`](../../src/interior.js#L21)<br>`cushion`（沒有匯出） |  |
| <a id="strap-hanger"></a><img src="thumbs/strap-hanger.webp" width="130" alt="吊環"> | **吊環**<br>`strap-hanger` | 12 × 28 × 2.5 cm | 1,692 | [`interior.js:248`](../../src/interior.js#L248)<br>`strap` |  |
| <a id="luggage-rack"></a><img src="thumbs/luggage-rack.webp" width="130" alt="行李架"> | **行李架**<br>`luggage-rack` | 1.7 × 0.29 × 0.45 m | 2,106 | [`interior.js:7`](../../src/interior.js#L7) |  |
| <a id="roller-window"></a><img src="thumbs/roller-window.webp" width="130" alt="上拉窗與捲簾"> | **上拉窗與捲簾**<br>`roller-window` | 86 × 83 × 13 cm | 3,570 | [`railcar.js:136`](../../src/railcar.js#L136)<br>`window`（沒有匯出） |  |
| <a id="gangway-door"></a><img src="thumbs/gangway-door.webp" width="130" alt="車廂連通門"> | **車廂連通門**<br>`gangway-door` | 0.77 × 1.85 × 0.08 m | 4,390 | [`interior.js:242`](../../src/interior.js#L242)<br>`exitDoor` |  |
| <a id="ceiling-lamp-car"></a><img src="thumbs/ceiling-lamp-car.webp" width="130" alt="車廂日光燈座"> | **車廂日光燈座**<br>`ceiling-lamp-car` | 1.44 × 0.09 × 0.11 m | 2,996 | [`interior.js:104`](../../src/interior.js#L104) |  |
| <a id="hanging-notice"></a><img src="thumbs/hanging-notice.webp" width="130" alt="車廂吊掛海報"> | **車廂吊掛海報**<br>`hanging-notice` | 103 × 36 × 5.1 cm | 2,816 | [`foyer.js:244`](../../src/foyer.js#L244)<br>`hanging`（沒有匯出） |  |
| <a id="framed-notice"></a><img src="thumbs/framed-notice.webp" width="130" alt="鋁框告示"> | **鋁框告示**<br>`framed-notice` | 36 × 52 × 0 cm | 2 | [`foyer.js:16`](../../src/foyer.js#L16) |  |
| <a id="bellows-passage"></a><img src="thumbs/bellows-passage.webp" width="130" alt="車廂之間的蛇腹通道"> | **車廂之間的蛇腹通道**<br>`bellows-passage` | 6.2 × 2.38 × 1.24 m | 21,638 | [`passage.js:56`](../../src/passage.js#L56)<br>`passage` | 光：不用烤的光（門口那道光在著色器裡自己算）<br>`passage(scene,p)   // 尺寸在 WAY` |
| <a id="stamp-desk"></a><img src="thumbs/stamp-desk.webp" width="130" alt="紀念章台"> | **紀念章台**<br>`stamp-desk` | 31 × 21 × 15 cm | 6,992 | [`stampDesk.js:23`](../../src/stampDesk.js#L23)<br>`stampDesk` |  |
| <a id="rubber-stamp"></a><img src="thumbs/rubber-stamp.webp" width="130" alt="木柄印章"> | **木柄印章**<br>`rubber-stamp` | 3.5 × 8.9 × 3.5 cm | 1,520 | [`stampDesk.js:25`](../../src/stampDesk.js#L25) |  |
| <a id="ink-pad"></a><img src="thumbs/ink-pad.webp" width="130" alt="鐵盒印台"> | **鐵盒印台**<br>`ink-pad` | 11 × 7.9 × 7.4 cm | 3,028 | [`stampDesk.js:7`](../../src/stampDesk.js#L7) |  |

<a id="room-1"></a>

### 花核 Bloomcore

除非另外寫明：光是「讀房間的光場（換地方要換 illumination）」；需要 src/surface.js 的 decorate（家裡的東西）或 src/mason.js 的 lay（牆上的線板）；授權是「自己建模。程式 MIT；造型 CC BY-NC 4.0」。想法見 [docs/bloomcore](../bloomcore/)。

| 樣子 | 名稱 | 大小（長 × 高 × 深） | 三角形 | 在哪裡 | 備註 |
|---|---|---|--:|---|---|
| <a id="watering-can"></a><img src="thumbs/watering-can.webp" width="130" alt="白鐵澆水壺"> | **白鐵澆水壺**<br>`watering-can` | 41 × 31 × 18 cm | 7,000 | [`bloomThings.js:98`](../../src/bloomThings.js#L98)<br>`household` | 資料：`public/bloom/can.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="milk-stool"></a><img src="thumbs/milk-stool.webp" width="130" alt="木頭小凳"> | **木頭小凳**<br>`milk-stool` | 32 × 41 × 32 cm | 656 | [`bloomRoom.js:25`](../../src/bloomRoom.js#L25) |  |
| <a id="cane-chair"></a><img src="thumbs/cane-chair.webp" width="130" alt="庭園椅"> | **庭園椅**<br>`cane-chair` | 49 × 92 × 44 cm | 6,000 | [`bloomThings.js:19`](../../src/bloomThings.js#L19) | 資料：`public/bloom/chair.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="side-table"></a><img src="thumbs/side-table.webp" width="130" alt="圓邊小桌"> | **圓邊小桌**<br>`side-table` | 60 × 70 × 60 cm | 2,400 | [`bloomRoom.js:25`](../../src/bloomRoom.js#L25) |  |
| <a id="teacup"></a><img src="thumbs/teacup.webp" width="130" alt="白瓷茶杯"> | **白瓷茶杯**<br>`teacup` | 15 × 7.3 × 15 cm | 4,500 | [`bloomThings.js:99`](../../src/bloomThings.js#L99) | 資料：`public/bloom/teacup.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="open-book"></a><img src="thumbs/open-book.webp" width="130" alt="攤開的書"> | **攤開的書**<br>`open-book` | 27 × 2.1 × 20 cm | 1,408 | [`bloomThings.js:69`](../../src/bloomThings.js#L69)<br>`book`（沒有匯出） |  |
| <a id="spectacles"></a><img src="thumbs/spectacles.webp" width="130" alt="金屬框眼鏡"> | **金屬框眼鏡**<br>`spectacles` | 12 × 14 × 3.7 cm | 3,056 | [`bloomThings.js:81`](../../src/bloomThings.js#L81)<br>`glasses`（沒有匯出） |  |
| <a id="biscuits"></a><img src="thumbs/biscuits.webp" width="130" alt="餅乾和盤子"> | **餅乾和盤子**<br>`biscuits` | 13 × 1.3 × 13 cm | 4,324 | [`bloomRoom.js:51`](../../src/bloomRoom.js#L51) |  |
| <a id="flower-pot"></a><img src="thumbs/flower-pot.webp" width="130" alt="素燒花盆"> | **素燒花盆**<br>`flower-pot` | 21 × 19 × 20 cm | 2,692 | [`bloomThings.js:15`](../../src/bloomThings.js#L15) | 資料：`public/bloom/pot.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="burst-pot"></a><img src="thumbs/burst-pot.webp" width="130" alt="裂開的花盆"> | **裂開的花盆**<br>`burst-pot` | 27 × 20 × 26 cm | 11,000 | [`bloomThings.js:99`](../../src/bloomThings.js#L99) | 資料：`public/bloom/burst.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="dustpan"></a><img src="thumbs/dustpan.webp" width="130" alt="畚箕"> | **畚箕**<br>`dustpan` | 36 × 6.1 × 22 cm | 2,600 | [`bloomThings.js:99`](../../src/bloomThings.js#L99) | 資料：`public/bloom/dustpan.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="garden-gloves"></a><img src="thumbs/garden-gloves.webp" width="130" alt="園藝手套"> | **園藝手套**<br>`garden-gloves` | 30 × 13 × 25 cm | 6,000 | [`bloomThings.js:99`](../../src/bloomThings.js#L99) | 資料：`public/bloom/gloves.glb`<br>Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <a id="door-key"></a><img src="thumbs/door-key.webp" width="130" alt="老式門鑰匙"> | **老式門鑰匙**<br>`door-key` | 8.1 × 1 × 3.2 cm | 2,628 | [`doorkey.js:6`](../../src/doorkey.js#L6)<br>`keyGeometry` | `new Mesh(keyGeometry(),brass)` |
| <a id="ribbon"></a><img src="thumbs/ribbon.webp" width="130" alt="紅緞帶"> | **紅緞帶**<br>`ribbon` | 14 × 27 × 1.5 cm | 176 | [`doorkey.js:50`](../../src/doorkey.js#L50)<br>`ribbon` | `new Mesh(ribbon(points,.0085),satin)` |
| <a id="panelled-door-white"></a><img src="thumbs/panelled-door-white.webp" width="130" alt="白漆線板對開門"> | **白漆線板對開門**<br>`panelled-door-white` | 1.44 × 2.49 × 0.11 m | 23,034 | [`joinery.js:5`](../../src/joinery.js#L5)<br>`doorPair` | 光：每個角各自烤好的光（public/gi/1-stone.bin）<br>`doorPair(p,{z,width,height,rails,hex,bronze,wall})` |
| <a id="door-lever"></a><img src="thumbs/door-lever.webp" width="130" alt="黃銅門把（橢圓底板）"> | **黃銅門把（橢圓底板）**<br>`door-lever` | 13 × 18 × 6 cm | 7,528 | [`handles.js:28`](../../src/handles.js#L28)<br>`lever` | 需要：src/patina.js 的 aged、src/interior.js<br>`new Mesh(lever(1),brass)   // 1 朝右、-1 朝左；levers(doors) 掛上一對` |
| <a id="round-window"></a><img src="thumbs/round-window.webp" width="130" alt="拱形大窗"> | **拱形大窗**<br>`round-window` | 2.12 × 3.63 × 0.12 m | 1,840 | [`bloom.js:28`](../../src/bloom.js#L28) | 光：每個角各自烤好的光（public/gi/1-stone.bin） |
| <a id="daisy"></a><img src="thumbs/daisy.webp" width="130" alt="雛菊"> | **雛菊**<br>`daisy` | 16 × 45 × 16 cm | 9,512 | [`floraPlants.js:29`](../../src/floraPlants.js#L29)<br>`daisy` | 資料：`public/flora/skin.webp、form.webp、thin.webp`<br>需要：src/flora.js、src/floraShade.js<br>`flora(scene,{field,seed})   // 一片；單株：daisy(seed,stage).cut(0)` |
| <a id="cosmos"></a><img src="thumbs/cosmos.webp" width="130" alt="波斯菊"> | **波斯菊**<br>`cosmos` | 28 × 94 × 25 cm | 9,764 | [`floraPlants.js:82`](../../src/floraPlants.js#L82)<br>`cosmos` | 資料：`public/flora/`<br>需要：src/flora.js、src/floraShade.js |
| <a id="poppy"></a><img src="thumbs/poppy.webp" width="130" alt="罌粟"> | **罌粟**<br>`poppy` | 27 × 51 × 25 cm | 9,862 | [`floraPlants.js:111`](../../src/floraPlants.js#L111)<br>`poppy` | 資料：`public/flora/`<br>需要：src/flora.js、src/floraShade.js |
| <a id="cornflower"></a><img src="thumbs/cornflower.webp" width="130" alt="矢車菊"> | **矢車菊**<br>`cornflower` | 28 × 82 × 14 cm | 10,972 | [`floraPlants.js:144`](../../src/floraPlants.js#L144)<br>`cornflower` | 資料：`public/flora/`<br>需要：src/flora.js、src/floraShade.js |
| <a id="buttercup"></a><img src="thumbs/buttercup.webp" width="130" alt="毛茛"> | **毛茛**<br>`buttercup` | 25 × 61 × 17 cm | 11,140 | [`floraPlants.js:175`](../../src/floraPlants.js#L175)<br>`buttercup` | 資料：`public/flora/`<br>需要：src/flora.js、src/floraShade.js |
| <a id="queen-annes-lace"></a><img src="thumbs/queen-annes-lace.webp" width="130" alt="野胡蘿蔔花"> | **野胡蘿蔔花**<br>`queen-annes-lace` | 28 × 99 × 26 cm | 4,704 | [`floraPlants.js:202`](../../src/floraPlants.js#L202)<br>`lace` | 資料：`public/flora/`<br>需要：src/flora.js、src/floraShade.js |
| <a id="delphinium"></a><img src="thumbs/delphinium.webp" width="130" alt="飛燕草"> | **飛燕草**<br>`delphinium` | 27 × 111 × 24 cm | 13,568 | [`floraPlants.js:235`](../../src/floraPlants.js#L235)<br>`delphinium` | 資料：`public/flora/`<br>需要：src/flora.js、src/floraShade.js |
| <a id="grass-tuft"></a><img src="thumbs/grass-tuft.webp" width="130" alt="草叢"> | **草叢**<br>`grass-tuft` | 39 × 36 × 29 cm | 576 | [`floraPlants.js:257`](../../src/floraPlants.js#L257)<br>`grass` | 資料：`public/flora/`<br>需要：src/flora.js、src/floraShade.js |
| <a id="clover"></a><img src="thumbs/clover.webp" width="130" alt="三葉草"> | **三葉草**<br>`clover` | 15 × 20 × 15 cm | 1,848 | [`floraPlants.js:277`](../../src/floraPlants.js#L277)<br>`clover` | 資料：`public/flora/`<br>需要：src/flora.js、src/floraShade.js |
| <a id="rose"></a><img src="thumbs/rose.webp" width="130" alt="蔓性玫瑰（一枝）"> | **蔓性玫瑰（一枝）**<br>`rose` | 17 × 18 × 14 cm | 8,268 | [`floraPlants.js:310`](../../src/floraPlants.js#L310)<br>`shoot` | 資料：`public/flora/`<br>需要：src/flora.js 的 climb（爬牆的一整片）<br>`climb(scene,[{points,normal}],{seed})` |

<a id="room-3"></a>

### 池核 Poolcore

除非另外寫明：光是「讀房間的光場（換地方要換 illumination）」；需要 src/surface.js 的 decorate；授權是「自己建模。程式 MIT；造型 CC BY-NC 4.0」。想法見 [docs/poolcore](../poolcore/)。

| 樣子 | 名稱 | 大小（長 × 高 × 深） | 三角形 | 在哪裡 | 備註 |
|---|---|---|--:|---|---|
| <a id="rubber-duck"></a><img src="thumbs/rubber-duck.webp" width="130" alt="橡皮小鴨"> | **橡皮小鴨**<br>`rubber-duck` | 55 × 46 × 40 cm | 25,720 | [`poolThings.js:84`](../../src/poolThings.js#L84)<br>`duck` | `duck(age)   // DUCK 是它的形狀函式` |
| <a id="swim-ring"></a><img src="thumbs/swim-ring.webp" width="130" alt="透明泳圈"> | **透明泳圈**<br>`swim-ring` | 110 × 28 × 110 cm | 13,872 | [`poolThings.js:105`](../../src/poolThings.js#L105)<br>`ring` | `ring()` |
| <a id="air-bed"></a><img src="thumbs/air-bed.webp" width="130" alt="充氣浮床"> | **充氣浮床**<br>`air-bed` | 1.79 × 0.19 × 0.71 m | 26,628 | [`poolThings.js:121`](../../src/poolThings.js#L121)<br>`lilo` | `lilo()` |
| <a id="pool-slippers"></a><img src="thumbs/pool-slippers.webp" width="130" alt="藍白拖"> | **藍白拖**<br>`pool-slippers` | 29 × 5.9 × 25 cm | 2,472 | [`poolThings.js:140`](../../src/poolThings.js#L140)<br>`slippers`（沒有匯出） |  |
| <a id="pool-rail"></a><img src="thumbs/pool-rail.webp" width="130" alt="池邊扶手"> | **池邊扶手**<br>`pool-rail` | 1.6 × 0.07 × 0.1 m | 1,012 | [`poolThings.js:159`](../../src/poolThings.js#L159)<br>`furnish` |  |
| <a id="rattan-chair"></a><img src="thumbs/rattan-chair.webp" width="130" alt="藤編扶手椅"> | **藤編扶手椅**<br>`rattan-chair` | 66 × 81 × 60 cm | 95,424 | [`poolRattan.js:11`](../../src/poolRattan.js#L11)<br>`rattan` | `rattan(mobile)   // 回傳 LOD` |
| <a id="folded-clothes"></a><img src="thumbs/folded-clothes.webp" width="130" alt="疊好的衣服"> | **疊好的衣服**<br>`folded-clothes` | 48 × 39 × 32 cm | 62,532 | [`poolClothes.js:119`](../../src/poolClothes.js#L119)<br>`piles` | `piles(seat)` |
| <a id="door-pull"></a><img src="thumbs/door-pull.webp" width="130" alt="長拉門把"> | **長拉門把**<br>`door-pull` | 7 × 63 × 4.6 cm | 912 | [`handles.js:37`](../../src/handles.js#L37)<br>`pull` | 需要：src/patina.js 的 aged、src/interior.js<br>`new Mesh(pull(.56,.0125,.058),steel)   // 長度、半徑、離門多遠` |
| <a id="pool-door"></a><img src="thumbs/pool-door.webp" width="130" alt="波浪板對開門"> | **波浪板對開門**<br>`pool-door` | 1.46 × 2.47 × 0.22 m | 1,920 | [`pool.js:50`](../../src/pool.js#L50) | 光：烤進場景的光 |

<a id="room-2"></a>

### 雲核 Cloudcore

除非另外寫明：光是「每個角各自烤好的光（public/gi/2-stone.bin）；花和花瓶讀光場」；需要 src/mason.js、src/stone.js；授權是「自己建模。程式 MIT；造型 CC BY-NC 4.0」。想法見 [docs/cloudcore](../cloudcore/)。

| 樣子 | 名稱 | 大小（長 × 高 × 深） | 三角形 | 在哪裡 | 備註 |
|---|---|---|--:|---|---|
| <a id="windflower"></a><img src="thumbs/windflower.webp" width="130" alt="白頭翁（一朵）"> | **白頭翁（一朵）**<br>`windflower` | 31 × 12 × 11 cm | 9,014 | [`cloudFlower.js:13`](../../src/cloudFlower.js#L13)<br>`anemone`（沒有匯出） | 光：讀房間的光場（換地方要換 illumination）<br>`windflower(scene,p,{mobile,say,step})` |
| <a id="porcelain-vase"></a><img src="thumbs/porcelain-vase.webp" width="130" alt="白瓷細頸瓶"> | **白瓷細頸瓶**<br>`porcelain-vase` | 6.8 × 26 × 6.8 cm | 29,184 | [`cloudcore.js:14`](../../src/cloudcore.js#L14) | 光：讀房間的光場（換地方要換 illumination） |
| <a id="bronze-door"></a><img src="thumbs/bronze-door.webp" width="130" alt="方格線板對開門"> | **方格線板對開門**<br>`bronze-door` | 1.44 × 2.43 × 0.11 m | 20,856 | [`joinery.js:5`](../../src/joinery.js#L5)<br>`doorPair` |  |
| <a id="limestone-pier"></a><img src="thumbs/limestone-pier.webp" width="130" alt="石灰岩方柱與柱頭"> | **石灰岩方柱與柱頭**<br>`limestone-pier` | 0.7 × 3.3 × 0.67 m | 6,908 | [`cloud.js:13`](../../src/cloud.js#L13)<br>`cloud` |  |
| <a id="vault-bay"></a><img src="thumbs/vault-bay.webp" width="130" alt="交叉拱頂（一間）"> | **交叉拱頂（一間）**<br>`vault-bay` | 6.3 × 3.11 × 5.2 m | 6,722 | [`cloud.js:24`](../../src/cloud.js#L24) |  |

<a id="room-4"></a>

### 童核 Kidcore

除非另外寫明：光是「讀房間的光場（換地方要換 illumination）」；需要 src/objects.js、src/surface.js 的 decorate；授權是「自己建模。程式 MIT；造型 CC BY-NC 4.0」。想法見 [docs/kidcore](../kidcore/)。

| 樣子 | 名稱 | 大小（長 × 高 × 深） | 三角形 | 在哪裡 | 備註 |
|---|---|---|--:|---|---|
| <a id="spiral-slide"></a><img src="thumbs/spiral-slide.webp" width="130" alt="螺旋滑梯"> | **螺旋滑梯**<br>`spiral-slide` | 3.52 × 2.73 × 1.64 m | 24,192 | [`chute.js:53`](../../src/chute.js#L53)<br>`chute` | `chute(scene)   // 形狀函式 tubeLaunch(w)、rings()` |
| <a id="play-tube"></a><img src="thumbs/play-tube.webp" width="130" alt="空中透明隧道"> | **空中透明隧道**<br>`play-tube` | 4.85 × 0.86 × 0.79 m | 23,808 | [`kidProps.js:166`](../../src/kidProps.js#L166)<br>`addOverheadTube`（沒有匯出） |  |
| <a id="climbing-net"></a><img src="thumbs/climbing-net.webp" width="130" alt="爬網平台"> | **爬網平台**<br>`climbing-net` | 1.11 × 1.82 × 0.8 m | 17,108 | [`kidProps.js:310`](../../src/kidProps.js#L310)<br>`addSafetyNet`（沒有匯出） |  |
| <a id="castle"></a><img src="thumbs/castle.webp" width="130" alt="軟墊小城堡"> | **軟墊小城堡**<br>`castle` | 1.21 × 2.35 × 1.02 m | 19,532 | [`kidProps.js:374`](../../src/kidProps.js#L374)<br>`addCastle`（沒有匯出） |  |
| <a id="climbing-spiral"></a><img src="thumbs/climbing-spiral.webp" width="130" alt="螺旋攀爬桿"> | **螺旋攀爬桿**<br>`climbing-spiral` | 0.45 × 1.92 × 0.44 m | 4,416 | [`kidProps.js:339`](../../src/kidProps.js#L339)<br>`addClimbingSpiral`（沒有匯出） |  |
| <a id="merry-go-round"></a><img src="thumbs/merry-go-round.webp" width="130" alt="小旋轉木馬"> | **小旋轉木馬**<br>`merry-go-round` | 1.3 × 1.69 × 1.3 m | 44,696 | [`merry.js:27`](../../src/merry.js#L27)<br>`merry` | `merry(root,batch)` |
| <a id="moulded-cloud"></a><img src="thumbs/moulded-cloud.webp" width="130" alt="吊掛的雲"> | **吊掛的雲**<br>`moulded-cloud` | 1.29 × 0.61 × 0.46 m | 13,620 | [`mouldedClouds.js:42`](../../src/mouldedClouds.js#L42)<br>`puff`（沒有匯出） | `hangClouds(bodies,hardware)` |
| <a id="ball-sorter"></a><img src="thumbs/ball-sorter.webp" width="130" alt="三個洞的分球牆板"> | **三個洞的分球牆板**<br>`ball-sorter` | 44 × 84 × 6.8 cm | 23,800 | [`kidSorter.js:10`](../../src/kidSorter.js#L10)<br>`sorter` |  |
| <a id="kids-shoes"></a><img src="thumbs/kids-shoes.webp" width="130" alt="小孩的紅鞋"> | **小孩的紅鞋**<br>`kids-shoes` | 21 × 7.5 × 16 cm | 6,896 | [`shoes.js:35`](../../src/shoes.js#L35)<br>`shoe`（沒有匯出） | `shoes(root)` |
| <a id="shoe-shelf"></a><img src="thumbs/shoe-shelf.webp" width="130" alt="鞋架"> | **鞋架**<br>`shoe-shelf` | 1.37 × 0.17 × 0.29 m | 2,772 | [`shoes.js:9`](../../src/shoes.js#L9)<br>`rack`（沒有匯出） |  |
| <a id="eva-mat"></a><img src="thumbs/eva-mat.webp" width="130" alt="EVA 拼接墊"> | **EVA 拼接墊**<br>`eva-mat` | 1.22 × 0.02 × 1.19 m | 5,824 | [`foam.js:136`](../../src/foam.js#L136) |  |
| <a id="window-cushion"></a><img src="thumbs/window-cushion.webp" width="130" alt="靠窗軟墊"> | **靠窗軟墊**<br>`window-cushion` | 1.78 × 0.51 × 1.16 m | 972 | [`paddedWalls.js:3`](../../src/paddedWalls.js#L3)<br>`upholstered` |  |
| <a id="porthole-window"></a><img src="thumbs/porthole-window.webp" width="130" alt="圓角大窗"> | **圓角大窗**<br>`porthole-window` | 116 × 118 × 32 cm | 4,934 | [`mallWindows.js:114`](../../src/mallWindows.js#L114)<br>`mallWindows` |  |
| <a id="kids-door"></a><img src="thumbs/kids-door.webp" width="130" alt="彩色對開門"> | **彩色對開門**<br>`kids-door` | 1.45 × 2.55 × 0.23 m | 6,292 | [`mallWindows.js:181`](../../src/mallWindows.js#L181) | 光：烤進場景的光 |
| <a id="mall-ceiling"></a><img src="thumbs/mall-ceiling.webp" width="130" alt="商場天花板的管線與燈"> | **商場天花板的管線與燈**<br>`mall-ceiling` | 4.5 × 0.52 × 3 m | 12,962 | [`mallCeiling.js:51`](../../src/mallCeiling.js#L51)<br>`mallCeiling` |  |

<a id="room-5"></a>

### 懷舊核 Nostalgiacore

除非另外寫明：光是「讀 public/bedroom/room.field 的光場；檯燈是即時的」；需要 src/objects.js、src/bedroomMaterials.js 的 calibrateMaterials；授權是「自己建模。程式 MIT；造型 CC BY-NC 4.0」。想法見 [docs/nostalgia](../nostalgia/)。

| 樣子 | 名稱 | 大小（長 × 高 × 深） | 三角形 | 在哪裡 | 備註 |
|---|---|---|--:|---|---|
| <a id="floor-fan"></a><img src="thumbs/floor-fan.webp" width="130" alt="立扇（會擺頭）"> | **立扇（會擺頭）**<br>`floor-fan` | 0.67 × 1.3 × 0.46 m | 66,178 | [`bedroomFan.js:61`](../../src/bedroomFan.js#L61)<br>`roomFan` | `roomFan(scene)` |
| <a id="big-tv"></a><img src="thumbs/big-tv.webp" width="130" alt="大型落地電視"> | **大型落地電視**<br>`big-tv` | 103 × 75 × 79 cm | 38,974 | [`periodGear.js:111`](../../src/periodGear.js#L111)<br>`hardware` | 資料：`public/bedroom/hardware.glb`<br>自己用 Blender 做的。CC BY-NC 4.0<br>`(await hardware(...)).add('Stereo',pos,yaw)` |
| <a id="red-tv"></a><img src="thumbs/red-tv.webp" width="130" alt="紅色手提電視"> | **紅色手提電視**<br>`red-tv` | 46 × 65 × 40 cm | 18,822 | [`periodGear.js:111`](../../src/periodGear.js#L111)<br>`hardware` | 資料：`public/bedroom/hardware.glb`<br>自己用 Blender 做的。CC BY-NC 4.0 |
| <a id="wood-tv"></a><img src="thumbs/wood-tv.webp" width="130" alt="木殼小電視"> | **木殼小電視**<br>`wood-tv` | 51 × 38 × 44 cm | 22,906 | [`periodGear.js:111`](../../src/periodGear.js#L111)<br>`hardware` | 資料：`public/bedroom/hardware.glb`<br>自己用 Blender 做的。CC BY-NC 4.0 |
| <a id="boombox"></a><img src="thumbs/boombox.webp" width="130" alt="雙卡手提音響"> | **雙卡手提音響**<br>`boombox` | 62 × 39 × 24 cm | 12,634 | [`periodGear.js:111`](../../src/periodGear.js#L111)<br>`hardware` | 資料：`public/bedroom/hardware.glb`<br>自己用 Blender 做的。CC BY-NC 4.0 |
| <a id="home-pc"></a><img src="thumbs/home-pc.webp" width="130" alt="486 電腦主機和螢幕"> | **486 電腦主機和螢幕**<br>`home-pc` | 51 × 53 × 44 cm | 27,834 | [`periodGear.js:111`](../../src/periodGear.js#L111)<br>`hardware` | 資料：`public/bedroom/hardware.glb`<br>自己用 Blender 做的。CC BY-NC 4.0 |
| <a id="pc-keyboard"></a><img src="thumbs/pc-keyboard.webp" width="130" alt="101 鍵鍵盤"> | **101 鍵鍵盤**<br>`pc-keyboard` | 45 × 4.8 × 20 cm | 20,232 | [`periodGear.js:87`](../../src/periodGear.js#L87)<br>`printKeys`（沒有匯出） | 資料：`public/bedroom/hardware.glb`<br>自己用 Blender 做的。CC BY-NC 4.0 |
| <a id="pc-speaker"></a><img src="thumbs/pc-speaker.webp" width="130" alt="桌上喇叭"> | **桌上喇叭**<br>`pc-speaker` | 18 × 18 × 11 cm | 2,694 | [`periodGear.js:111`](../../src/periodGear.js#L111)<br>`hardware` | 資料：`public/bedroom/hardware.glb`<br>自己用 Blender 做的。CC BY-NC 4.0 |
| <a id="video-recorder"></a><img src="thumbs/video-recorder.webp" width="130" alt="錄影機"> | **錄影機**<br>`video-recorder` | 44 × 12 × 38 cm | 8,352 | [`periodGear.js:111`](../../src/periodGear.js#L111)<br>`hardware` | 資料：`public/bedroom/hardware.glb`<br>自己用 Blender 做的。CC BY-NC 4.0 |
| <a id="game-console"></a><img src="thumbs/game-console.webp" width="130" alt="卡帶遊戲機"> | **卡帶遊戲機**<br>`game-console` | 29 × 15 × 27 cm | 6,820 | [`periodGear.js:111`](../../src/periodGear.js#L111)<br>`hardware` | 資料：`public/bedroom/hardware.glb`<br>自己用 Blender 做的。CC BY-NC 4.0 |
| <a id="game-pad"></a><img src="thumbs/game-pad.webp" width="130" alt="遊戲手把"> | **遊戲手把**<br>`game-pad` | 14 × 2.6 × 6.7 cm | 2,990 | [`periodGear.js:111`](../../src/periodGear.js#L111)<br>`hardware` | 資料：`public/bedroom/hardware.glb`<br>自己用 Blender 做的。CC BY-NC 4.0 |
| <a id="handheld-game"></a><img src="thumbs/handheld-game.webp" width="130" alt="掌上型遊戲機"> | **掌上型遊戲機**<br>`handheld-game` | 15 × 3.2 × 9.4 cm | 2,148 | [`periodGear.js:111`](../../src/periodGear.js#L111)<br>`hardware` | 資料：`public/bedroom/hardware.glb`<br>自己用 Blender 做的。CC BY-NC 4.0 |
| <a id="game-cartridge"></a><img src="thumbs/game-cartridge.webp" width="130" alt="遊戲卡帶"> | **遊戲卡帶**<br>`game-cartridge` | 13 × 2 × 7.6 cm | 710 | [`periodGear.js:111`](../../src/periodGear.js#L111)<br>`hardware` | 資料：`public/bedroom/hardware.glb`<br>自己用 Blender 做的。CC BY-NC 4.0 |
| <a id="star-quilt-bed"></a><img src="thumbs/star-quilt-bed.webp" width="130" alt="木床與星星拼布被"> | **木床與星星拼布被**<br>`star-quilt-bed` | 2.3 × 1.21 × 1.55 m | 101,512 | [`bedQuilt.js:183`](../../src/bedQuilt.js#L183)<br>`bedQuilt` | 自己建模；織紋來自 Poly Haven（CC0）<br>`bedQuilt(scene,p,…)` |
| <a id="star-quilt"></a><img src="thumbs/star-quilt.webp" width="130" alt="星星拼布被"> | **星星拼布被**<br>`star-quilt` | 1.98 × 0.56 × 1.54 m | 45,000 | [`bedroomTextiles.js:38`](../../src/bedroomTextiles.js#L38)<br>`quiltPrint` | 自己建模；織紋來自 Poly Haven（CC0） |
| <a id="pillow"></a><img src="thumbs/pillow.webp" width="130" alt="拼布枕頭"> | **拼布枕頭**<br>`pillow` | 55 × 22 × 41 cm | 11,520 | [`bedQuilt.js:127`](../../src/bedQuilt.js#L127)<br>`pillow`（沒有匯出） | 自己建模；織紋來自 Poly Haven（CC0） |
| <a id="flannel-shirt"></a><img src="thumbs/flannel-shirt.webp" width="130" alt="掛著的格紋襯衫"> | **掛著的格紋襯衫**<br>`flannel-shirt` | 39 × 61 × 39 cm | 9,072 | [`bedQuilt.js:155`](../../src/bedQuilt.js#L155)<br>`flannel`（沒有匯出） | 自己建模；織紋來自 Poly Haven（CC0） |
| <a id="jointed-bear"></a><img src="thumbs/jointed-bear.webp" width="130" alt="關節泰迪熊"> | **關節泰迪熊**<br>`jointed-bear` | 40 × 46 × 38 cm | 53,019 | [`bedroomPlush.js:9`](../../src/bedroomPlush.js#L9)<br>`seatedBear` | `seatedBear(…)` |
| <a id="toy-biplane"></a><img src="thumbs/toy-biplane.webp" width="130" alt="吊掛雙翼機"> | **吊掛雙翼機**<br>`toy-biplane` | 100 × 102 × 91 cm | 12,520 | [`childToys.js:90`](../../src/childToys.js#L90)<br>`addBiplane`（沒有匯出） |  |
| <a id="toy-train"></a><img src="thumbs/toy-train.webp" width="130" alt="木頭小火車"> | **木頭小火車**<br>`toy-train` | 46 × 13 × 16 cm | 68,608 | [`childToys.js:287`](../../src/childToys.js#L287)<br>`addTrain`（沒有匯出） |  |
| <a id="toy-railway"></a><img src="thumbs/toy-railway.webp" width="130" alt="圓形軌道"> | **圓形軌道**<br>`toy-railway` | 1.24 × 0.05 × 1 m | 12,784 | [`childToys.js:222`](../../src/childToys.js#L222)<br>`addTrack`（沒有匯出） |  |
| <a id="tin-robot"></a><img src="thumbs/tin-robot.webp" width="130" alt="鐵皮機器人"> | **鐵皮機器人**<br>`tin-robot` | 21 × 27 × 11 cm | 22,432 | [`toys.js:151`](../../src/toys.js#L151)<br>`tinRobot` | `tinRobot(batch)` |
| <a id="school-bus"></a><img src="thumbs/school-bus.webp" width="130" alt="玩具校車"> | **玩具校車**<br>`school-bus` | 19 × 7.5 × 6.8 cm | 31,780 | [`apollo.js:28`](../../src/apollo.js#L28) | 資料：`public/bedroom/toys/bus.glb`<br>自己用 Blender 做的。CC BY-NC 4.0 |
| <a id="comic-book"></a><img src="thumbs/comic-book.webp" width="130" alt="漫畫書"> | **漫畫書**<br>`comic-book` | 51 × 1.2 × 33 cm | 96 | [`childToys.js:340`](../../src/childToys.js#L340)<br>`addComic`（沒有匯出） |  |
| <a id="globe"></a><img src="thumbs/globe.webp" width="130" alt="地球儀"> | **地球儀**<br>`globe` | 24 × 30 × 24 cm | 4,288 | [`bedroomCollections.js:9`](../../src/bedroomCollections.js#L9)<br>`globe`（沒有匯出） |  |
| <a id="shelf-rocket"></a><img src="thumbs/shelf-rocket.webp" width="130" alt="木頭火箭"> | **木頭火箭**<br>`shelf-rocket` | 12 × 30 × 12 cm | 1,092 | [`bedroomCollections.js:47`](../../src/bedroomCollections.js#L47)<br>`rocket` |  |
| <a id="toy-car"></a><img src="thumbs/toy-car.webp" width="130" alt="合金小汽車"> | **合金小汽車**<br>`toy-car` | 13 × 5.6 × 5.3 cm | 13,300 | [`toys.js:30`](../../src/toys.js#L30)<br>`dieCast` | `dieCast(batch,pos,color,scale,angle,kind)   // kind 0–2` |
| <a id="puzzle-cube"></a><img src="thumbs/puzzle-cube.webp" width="130" alt="魔術方塊"> | **魔術方塊**<br>`puzzle-cube` | 8.9 × 8.9 × 8.9 cm | 732 | [`bedroomCollections.js:70`](../../src/bedroomCollections.js#L70)<br>`cube`（沒有匯出） |  |
| <a id="radio-clock"></a><img src="thumbs/radio-clock.webp" width="130" alt="電子鬧鐘"> | **電子鬧鐘**<br>`radio-clock` | 26 × 12 × 15 cm | 900 | [`bedroomCollections.js:90`](../../src/bedroomCollections.js#L90)<br>`radioClock`（沒有匯出） |  |
| <a id="keepsake-box"></a><img src="thumbs/keepsake-box.webp" width="130" alt="收藏紙盒"> | **收藏紙盒**<br>`keepsake-box` | 27 × 23 × 23 cm | 252 | [`bedroomCollections.js:82`](../../src/bedroomCollections.js#L82)<br>`carton` |  |
| <a id="book-row"></a><img src="thumbs/book-row.webp" width="130" alt="一排舊書"> | **一排舊書**<br>`book-row` | 1.46 × 0.34 × 0.28 m | 1,800 | [`bedroomLibrary.js:52`](../../src/bedroomLibrary.js#L52)<br>`library` | `library(scene,…)   // arrangeBooks 排書` |
| <a id="oak-desk"></a><img src="thumbs/oak-desk.webp" width="130" alt="書桌（有抽屜）"> | **書桌（有抽屜）**<br>`oak-desk` | 1.95 × 0.74 × 1.08 m | 6,600 | [`bedroomPlan.js:1`](../../src/bedroomPlan.js#L1) | 自己建模；織紋來自 Poly Haven（CC0） |
| <a id="school-chair-steel"></a><img src="thumbs/school-chair-steel.webp" width="130" alt="鋼管椅"> | **鋼管椅**<br>`school-chair-steel` | 49 × 85 × 45 cm | 7,944 | [`bedroomDesk.js:13`](../../src/bedroomDesk.js#L13)<br>`chair`（沒有匯出） |  |
| <a id="bookcase"></a><img src="thumbs/bookcase.webp" width="130" alt="靠牆大書櫃"> | **靠牆大書櫃**<br>`bookcase` | 3.61 × 2.77 × 0.94 m | 10,800 | [`bedroomPlan.js:1`](../../src/bedroomPlan.js#L1) |  |
| <a id="tv-cabinet"></a><img src="thumbs/tv-cabinet.webp" width="130" alt="電視矮櫃"> | **電視矮櫃**<br>`tv-cabinet` | 1.61 × 0.62 × 0.7 m | 4,800 | [`bedroomPlan.js:1`](../../src/bedroomPlan.js#L1) |  |
| <a id="pleated-lamp"></a><img src="thumbs/pleated-lamp.webp" width="130" alt="百褶罩檯燈"> | **百褶罩檯燈**<br>`pleated-lamp` | 53 × 85 × 52 cm | 3,424 | [`bedroomLight.js:14`](../../src/bedroomLight.js#L14)<br>`tableLamp`（沒有匯出） |  |
| <a id="ceiling-bowl"></a><img src="thumbs/ceiling-bowl.webp" width="130" alt="碗形吸頂燈"> | **碗形吸頂燈**<br>`ceiling-bowl` | 39 × 26 × 39 cm | 4,328 | [`bedroomLight.js:45`](../../src/bedroomLight.js#L45)<br>`roomLight` |  |
| <a id="work-lamp-nickel"></a><img src="thumbs/work-lamp-nickel.webp" width="130" alt="鍍鎳平衡臂檯燈"> | **鍍鎳平衡臂檯燈**<br>`work-lamp-nickel` | 37 × 35 × 15 cm | 26,512 | [`bedroomTaskLamp.js:9`](../../src/bedroomTaskLamp.js#L9)<br>`nickelLamp` |  |
| <a id="banker-lamp"></a><img src="thumbs/banker-lamp.webp" width="130" alt="綠罩銀行燈"> | **綠罩銀行燈**<br>`banker-lamp` | 46 × 39 × 31 cm | 12,984 | [`bedroomLamps.js:44`](../../src/bedroomLamps.js#L44)<br>`banker`（沒有匯出） |  |
| <a id="mushroom-lamp"></a><img src="thumbs/mushroom-lamp.webp" width="130" alt="蘑菇燈"> | **蘑菇燈**<br>`mushroom-lamp` | 30 × 33 × 30 cm | 4,184 | [`bedroomLamps.js:68`](../../src/bedroomLamps.js#L68)<br>`mushroom`（沒有匯出） |  |
| <a id="tulip-sconce"></a><img src="thumbs/tulip-sconce.webp" width="130" alt="鬱金香壁燈"> | **鬱金香壁燈**<br>`tulip-sconce` | 32 × 26 × 20 cm | 2,616 | [`bedroomLamps.js:105`](../../src/bedroomLamps.js#L105)<br>`tulip`（沒有匯出） |  |
| <a id="carriage-sconce"></a><img src="thumbs/carriage-sconce.webp" width="130" alt="馬車燈壁燈"> | **馬車燈壁燈**<br>`carriage-sconce` | 24 × 29 × 15 cm | 3,144 | [`bedroomLamps.js:113`](../../src/bedroomLamps.js#L113)<br>`coach`（沒有匯出） |  |
| <a id="oval-sconce"></a><img src="thumbs/oval-sconce.webp" width="130" alt="綠色斜罩壁燈"> | **綠色斜罩壁燈**<br>`oval-sconce` | 35 × 27 × 17 cm | 2,544 | [`bedroomLamps.js:83`](../../src/bedroomLamps.js#L83)<br>`ovalShade`（沒有匯出） |  |
| <a id="venetian-blind"></a><img src="thumbs/venetian-blind.webp" width="130" alt="木百葉窗與薄紗簾"> | **木百葉窗與薄紗簾**<br>`venetian-blind` | 2.63 × 2.72 × 0.58 m | 39,122 | [`bedroomDrapes.js:188`](../../src/bedroomDrapes.js#L188)<br>`curtains` |  |
| <a id="backpack"></a><img src="thumbs/backpack.webp" width="130" alt="帆布書包"> | **帆布書包**<br>`backpack` | 33 × 47 × 24 cm | 88,564 | [`toys.js:127`](../../src/toys.js#L127)<br>`schoolBag` | `schoolBag(batch,{main,trim,web})` |
| <a id="duffel-bag"></a><img src="thumbs/duffel-bag.webp" width="130" alt="舊背包"> | **舊背包**<br>`duffel-bag` | 42 × 46 × 26 cm | 4,000 | [`bedroomBelongings.js:70`](../../src/bedroomBelongings.js#L70)<br>`addBackpack`（沒有匯出） |  |
| <a id="canvas-shoes"></a><img src="thumbs/canvas-shoes.webp" width="130" alt="帆布鞋"> | **帆布鞋**<br>`canvas-shoes` | 22 × 9 × 21 cm | 43,040 | [`toys.js:93`](../../src/toys.js#L93)<br>`sneaker` | `sneaker(batch,{side,canvas,sole,lace,loose})` |
| <a id="cassette"></a><img src="thumbs/cassette.webp" width="130" alt="錄音帶"> | **錄音帶**<br>`cassette` | 10 × 1 × 6.4 cm | 436 | [`boyThings.js:26`](../../src/boyThings.js#L26) |  |
| <a id="tape-recorder"></a><img src="thumbs/tape-recorder.webp" width="130" alt="卡式錄音機"> | **卡式錄音機**<br>`tape-recorder` | 30 × 8.9 × 27 cm | 3,484 | [`boyThings.js:67`](../../src/boyThings.js#L67)<br>`control` |  |
| <a id="card-spaceship"></a><img src="thumbs/card-spaceship.webp" width="130" alt="紙箱太空船"> | **紙箱太空船**<br>`card-spaceship` | 2.41 × 1.33 × 1.82 m | 58,506 | [`ship.js:43`](../../src/ship.js#L43)<br>`buildShip` | 需要：src/craft.js（瓦楞紙、膠帶、鋁箔）<br>自己建模；織紋來自 Poly Haven（CC0）<br>`buildShip(scene,mats,part)` |
| <a id="foil-helmet"></a><img src="thumbs/foil-helmet.webp" width="130" alt="鋁箔頭盔"> | **鋁箔頭盔**<br>`foil-helmet` | 29 × 25 × 26 cm | 4,352 | [`carried.js:17`](../../src/carried.js#L17)<br>`helmet` | 需要：src/craft.js |
| <a id="helmet-inside"></a><img src="thumbs/helmet-inside.webp" width="130" alt="鋁箔頭盔的內側（戴上時看到的框）"> | **鋁箔頭盔的內側（戴上時看到的框）**<br>`helmet-inside` | 1.24 × 0.76 × 0.12 m | 1,344 | [`visor.js:8`](../../src/visor.js#L8)<br>`visor` | 需要：src/objects.js、鋁箔材質<br>`const v=visor(scene,foil);v.tick(cam,down,dt,light)   // down 0–1` |
| <a id="card-wing"></a><img src="thumbs/card-wing.webp" width="130" alt="紙板機翼"> | **紙板機翼**<br>`card-wing` | 90 × 50 × 17 cm | 306 | [`carried.js:9`](../../src/carried.js#L9)<br>`wing` | 需要：src/craft.js |
| <a id="pocket-torch"></a><img src="thumbs/pocket-torch.webp" width="130" alt="手電筒"> | **手電筒**<br>`pocket-torch` | 20 × 6.9 × 6.8 cm | 3,384 | [`carried.js:28`](../../src/carried.js#L28)<br>`torch` |  |
| <a id="toy-box"></a><img src="thumbs/toy-box.webp" width="130" alt="貼了清單的紙箱"> | **貼了清單的紙箱**<br>`toy-box` | 100 × 46 × 95 cm | 7,280 | [`packing.js:12`](../../src/packing.js#L12)<br>`toyBox` | 需要：src/craft.js<br>`toyBox(own,mats,p)` |
| <a id="laundry-basket"></a><img src="thumbs/laundry-basket.webp" width="130" alt="洗衣籃"> | **洗衣籃**<br>`laundry-basket` | 88 × 39 × 55 cm | 12,984 | [`boyThings.js:34`](../../src/boyThings.js#L34)<br>`workshop` |  |
| <a id="saturn-v"></a><img src="thumbs/saturn-v.webp" width="130" alt="農神五號與發射台"> | **農神五號與發射台**<br>`saturn-v` | 0.19 × 1.54 × 0.19 m | 68,316 | [`bedroomSaturn.js:168`](../../src/bedroomSaturn.js#L168)<br>`saturn` | 自己建模，尺寸量自 NASA 公開資料。CC BY-NC 4.0 |
| <a id="small-saturn-v"></a><img src="thumbs/small-saturn-v.webp" width="130" alt="小號農神五號"> | **小號農神五號**<br>`small-saturn-v` | 18 × 72 × 18 cm | 35,996 | [`moonShip.js:4`](../../src/moonShip.js#L4) | 資料：`public/bedroom/apollo.glb`<br>NASA 3D Resources 的 Saturn V（公有領域），重新上色 |
| <a id="space-shuttle"></a><img src="thumbs/space-shuttle.webp" width="130" alt="哥倫比亞號太空梭"> | **哥倫比亞號太空梭**<br>`space-shuttle` | 21 × 63 × 19 cm | 27,016 | [`bedroomOrbiter.js:220`](../../src/bedroomOrbiter.js#L220)<br>`columbia` | 自己建模，尺寸量自 NASA 公開資料。CC BY-NC 4.0<br>`columbia(…)` |
| <a id="little-orbiter"></a><img src="thumbs/little-orbiter.webp" width="130" alt="小太空梭"> | **小太空梭**<br>`little-orbiter` | 14 × 12 × 9.1 cm | 11,288 | [`bedroomOrbiter.js:219`](../../src/bedroomOrbiter.js#L219)<br>`orbiterAlone` | 自己建模，尺寸量自 NASA 公開資料。CC BY-NC 4.0 |
| <a id="lunar-module"></a><img src="thumbs/lunar-module.webp" width="130" alt="登月艇鷹號"> | **登月艇鷹號**<br>`lunar-module` | 33 × 33 × 33 cm | 40,702 | [`bedroomEagle.js:190`](../../src/bedroomEagle.js#L190)<br>`eagle` | 自己建模，尺寸量自 NASA 公開資料。CC BY-NC 4.0<br>`eagle(…)` |
| <a id="moon-diorama"></a><img src="thumbs/moon-diorama.webp" width="130" alt="月面沙盤"> | **月面沙盤**<br>`moon-diorama` | 102 × 39 × 54 cm | 160,456 | [`bedroomDiorama.js:30`](../../src/bedroomDiorama.js#L30)<br>`landscape` | 自己建模，尺寸量自 NASA 公開資料。CC BY-NC 4.0 |
| <a id="moon-crew"></a><img src="thumbs/moon-crew.webp" width="130" alt="太空人與科學儀器"> | **太空人與科學儀器**<br>`moon-crew` | 16 × 16 × 5.2 cm | 27,922 | [`bedroomEVA.js:120`](../../src/bedroomEVA.js#L120)<br>`surfaceCrew` | 自己建模，尺寸量自 NASA 公開資料。CC BY-NC 4.0 |
| <a id="viking-lander"></a><img src="thumbs/viking-lander.webp" width="130" alt="維京號登陸器"> | **維京號登陸器**<br>`viking-lander` | 38 × 23 × 30 cm | 35,034 | [`bedroomViking.js:171`](../../src/bedroomViking.js#L171)<br>`viking` | 自己建模，尺寸量自 NASA 公開資料。CC BY-NC 4.0 |
| <a id="mars-trolley"></a><img src="thumbs/mars-trolley.webp" width="130" alt="火星沙盤推車"> | **火星沙盤推車**<br>`mars-trolley` | 89 × 101 × 54 cm | 93,152 | [`bedroomMissions.js:77`](../../src/bedroomMissions.js#L77)<br>`trolley`（沒有匯出） | 自己建模，尺寸量自 NASA 公開資料。CC BY-NC 4.0 |
| <a id="mars-rover"></a><img src="thumbs/mars-rover.webp" width="130" alt="旅居者號探測車"> | **旅居者號探測車**<br>`mars-rover` | 41 × 33 × 31 cm | 28,644 | [`bedroomSojourner.js:136`](../../src/bedroomSojourner.js#L136)<br>`rover`（沒有匯出） | 自己建模，尺寸量自 NASA 公開資料。CC BY-NC 4.0<br>`pathfinder(…)` |
| <a id="planet-mobile"></a><img src="thumbs/planet-mobile.webp" width="130" alt="行星吊飾"> | **行星吊飾**<br>`planet-mobile` | 2.71 × 1.15 × 1.24 m | 28,960 | [`bedroomPlanets.js:84`](../../src/bedroomPlanets.js#L84)<br>`mobile` | 資料：`public/bedroom/planets/`<br>行星圖來自 Solar System Scope（CC BY 4.0，公開使用要標示）；其餘自己做 |
| <a id="paper-saturn"></a><img src="thumbs/paper-saturn.webp" width="130" alt="紙糊土星"> | **紙糊土星**<br>`paper-saturn` | 61 × 50 × 58 cm | 3,920 | [`bedroomPlanets.js:31`](../../src/bedroomPlanets.js#L31)<br>`rings`（沒有匯出） | 資料：`public/bedroom/planets/`<br>行星圖來自 Solar System Scope（CC BY 4.0，公開使用要標示）；其餘自己做 |
| <a id="telescope"></a><img src="thumbs/telescope.webp" width="130" alt="折射望遠鏡"> | **折射望遠鏡**<br>`telescope` | 0.71 × 1.55 × 0.71 m | 42,296 | [`bedroomOptics.js:77`](../../src/bedroomOptics.js#L77)<br>`refractingScope` | `refractingScope(…)` |
| <a id="glow-star"></a><img src="thumbs/glow-star.webp" width="130" alt="夜光星星"> | **夜光星星**<br>`glow-star` | 12 × 2.6 × 12 cm | 956 | [`glowStars.js:24`](../../src/glowStars.js#L24)<br>`glowStars` | `glowStars(scene,…)` |
| <a id="liftoff-board"></a><img src="thumbs/liftoff-board.webp" width="130" alt="立在地上的升空清單板"> | **立在地上的升空清單板**<br>`liftoff-board` | 43 × 59 × 31 cm | 1,168 | [`nostalgia.js:56`](../../src/nostalgia.js#L56) | 需要：src/craft.js、src/checklist.js<br>`checklist(parent,{matrix,w,h,across,rows,words,title,tape})` |
| <a id="nostalgia-doors"></a><img src="thumbs/nostalgia-doors.webp" width="130" alt="深色木對開門"> | **深色木對開門**<br>`nostalgia-doors` | 1.78 × 2.38 × 0.13 m | 132 | [`bedroomPlan.js:184`](../../src/bedroomPlan.js#L184)<br>`bedroomPlan` | 光：烤進場景的光 |

<a id="room-6"></a>

### 傷核 Traumacore

除非另外寫明：光是「烤在頂點上的光（blender/trauma_room.py），大面積用 public/trauma/light.webp」；需要 src/traumaRoom.js 的 lit；授權是「自己用 Blender 做的。CC BY-NC 4.0」。想法見 [docs/traumacore](../traumacore/)。

| 樣子 | 名稱 | 大小（長 × 高 × 深） | 三角形 | 在哪裡 | 備註 |
|---|---|---|--:|---|---|
| <a id="school-desk"></a><img src="thumbs/school-desk.webp" width="130" alt="課桌（有抽屜）"> | **課桌（有抽屜）**<br>`school-desk` | 62 × 74 × 46 cm | 9,748 | [`blender/trauma_room.py:133`](../../blender/trauma_room.py#L133)<br>`desk`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="school-chair"></a><img src="thumbs/school-chair.webp" width="130" alt="課椅"> | **課椅**<br>`school-chair` | 42 × 83 × 39 cm | 6,352 | [`blender/trauma_room.py:167`](../../blender/trauma_room.py#L167)<br>`chair`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="desk-vase"></a><img src="thumbs/desk-vase.webp" width="130" alt="白花與花瓶"> | **白花與花瓶**<br>`desk-vase` | 23 × 33 × 13 cm | 13,768 | [`blender/trauma_room.py:915`](../../blender/trauma_room.py#L915) | 資料：`public/trauma/room.glb、public/trauma/soft/flower*`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="lectern"></a><img src="thumbs/lectern.webp" width="130" alt="木講桌"> | **木講桌**<br>`lectern` | 84 × 103 × 48 cm | 11,208 | [`blender/trauma_room.py:724`](../../blender/trauma_room.py#L724)<br>`lectern`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="blackboard"></a><img src="thumbs/blackboard.webp" width="130" alt="黑板"> | **黑板**<br>`blackboard` | 2.71 × 1.08 × 0.11 m | 5,836 | [`blender/trauma_room.py:81`](../../blender/trauma_room.py#L81) | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="classroom-tv"></a><img src="thumbs/classroom-tv.webp" width="130" alt="吊掛電視"> | **吊掛電視**<br>`classroom-tv` | 78 × 68 × 53 cm | 5,746 | [`blender/trauma_room.py:669`](../../blender/trauma_room.py#L669)<br>`tv`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="toilet-stall"></a><img src="thumbs/toilet-stall.webp" width="130" alt="隔間"> | **隔間**<br>`toilet-stall` | 1.49 × 1.83 × 1.04 m | 20,712 | [`blender/trauma_room.py:285`](../../blender/trauma_room.py#L285)<br>`stall`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="tilted-bookcase"></a><img src="thumbs/tilted-bookcase.webp" width="130" alt="歪斜書架"> | **歪斜書架**<br>`tilted-bookcase` | 2.77 × 2.35 × 0.42 m | 131,264 | [`blender/trauma_room.py:595`](../../blender/trauma_room.py#L595)<br>`shelves`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="spine-model"></a><img src="thumbs/spine-model.webp" width="130" alt="脊椎骨模型"> | **脊椎骨模型**<br>`spine-model` | 6.1 × 33 × 6.1 cm | 6,734 | [`blender/trauma_room.py:574`](../../blender/trauma_room.py#L574)<br>`vertebra`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="reading-table"></a><img src="thumbs/reading-table.webp" width="130" alt="長書桌"> | **長書桌**<br>`reading-table` | 98 × 75 × 62 cm | 5,768 | [`blender/trauma_room.py:647`](../../blender/trauma_room.py#L647)<br>`table`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="height-scale"></a><img src="thumbs/height-scale.webp" width="130" alt="身高計"> | **身高計**<br>`height-scale` | 0.82 × 1.59 × 0.42 m | 5,508 | [`blender/trauma_room.py:482`](../../blender/trauma_room.py#L482) | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="ball-basket"></a><img src="thumbs/ball-basket.webp" width="130" alt="鐵網籃與球"> | **鐵網籃與球**<br>`ball-basket` | 38 × 51 × 38 cm | 14,832 | [`blender/trauma_room.py:797`](../../blender/trauma_room.py#L797)<br>`wire_basket`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="wood-stool"></a><img src="thumbs/wood-stool.webp" width="130" alt="小木凳"> | **小木凳**<br>`wood-stool` | 33 × 24 × 29 cm | 1,796 | [`blender/trauma_room.py:786`](../../blender/trauma_room.py#L786)<br>`stool`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="umbrella"></a><img src="thumbs/umbrella.webp" width="130" alt="傘桶與兩把傘"> | **傘桶與兩把傘**<br>`umbrella` | 22 × 89 × 20 cm | 1,722 | [`blender/trauma_room.py:567`](../../blender/trauma_room.py#L567) | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="potted-ivy"></a><img src="thumbs/potted-ivy.webp" width="130" alt="窗邊盆栽"> | **窗邊盆栽**<br>`potted-ivy` | 72 × 45 × 56 cm | 5,892 | [`blender/trauma_room.py:530`](../../blender/trauma_room.py#L530) | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="class-cupboard"></a><img src="thumbs/class-cupboard.webp" width="130" alt="矮櫃"> | **矮櫃**<br>`class-cupboard` | 80 × 81 × 38 cm | 4,672 | [`blender/trauma_room.py:833`](../../blender/trauma_room.py#L833) | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="plush-bunny"></a><img src="thumbs/plush-bunny.webp" width="130" alt="粉紅兔布偶"> | **粉紅兔布偶**<br>`plush-bunny` | 33 × 36 × 22 cm | 15,406 | [`blender/trauma_room.py:915`](../../blender/trauma_room.py#L915)<br>`soft_places`（沒有匯出） | 資料：`public/trauma/soft/bunny*`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="mary-janes"></a><img src="thumbs/mary-janes.webp" width="130" alt="室內鞋"> | **室內鞋**<br>`mary-janes` | 22 × 8.5 × 9.2 cm | 8,904 | [`blender/trauma_room.py:915`](../../blender/trauma_room.py#L915)<br>`soft_places`（沒有匯出） | 資料：`public/trauma/soft/shoe*`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="satchel"></a><img src="thumbs/satchel.webp" width="130" alt="掛在桌邊的書包"> | **掛在桌邊的書包**<br>`satchel` | 35 × 38 × 18 cm | 3,594 | [`blender/trauma_room.py:457`](../../blender/trauma_room.py#L457)<br>`satchel`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="pencil-case"></a><img src="thumbs/pencil-case.webp" width="130" alt="鉛筆盒"> | **鉛筆盒**<br>`pencil-case` | 21 × 5 × 6.7 cm | 520 | [`blender/trauma_room.py:239`](../../blender/trauma_room.py#L239)<br>`pouch`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="paper-cranes"></a><img src="thumbs/paper-cranes.webp" width="130" alt="紙鶴串"> | **紙鶴串**<br>`paper-cranes` | 0.36 × 1.51 × 0.18 m | 566 | [`blender/trauma_room.py:423`](../../blender/trauma_room.py#L423)<br>`crane`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="heart-garland"></a><img src="thumbs/heart-garland.webp" width="130" alt="愛心彩旗"> | **愛心彩旗**<br>`heart-garland` | 1.3 × 0.12 × 0.03 m | 498 | [`blender/trauma_room.py:207`](../../blender/trauma_room.py#L207)<br>`bunting`（沒有匯出） | 資料：`public/trauma/room.glb`<br>`整間在一個 glb 裡；單件用 --glb 匯出，或看 blender/trauma_room.py` |
| <a id="jigsaw"></a><img src="thumbs/jigsaw.webp" width="130" alt="拼圖"> | **拼圖**<br>`jigsaw` | 58 × 0 × 45 cm | 2 | [`traumaPuzzle.js:12`](../../src/traumaPuzzle.js#L12)<br>`jigsaw` | 資料：`public/trauma/puzzle.jpg`<br>`jigsaw(scene,…)` |
| <a id="trauma-doors"></a><img src="thumbs/trauma-doors.webp" width="130" alt="粉紅對開門"> | **粉紅對開門**<br>`trauma-doors` | 1.52 × 2.93 × 0.22 m | 168 | [`traumaPlan.js:61`](../../src/traumaPlan.js#L61)<br>`traumaPlan` | 光：烤進場景的光<br>自己建模。程式 MIT；造型 CC BY-NC 4.0 |

<a id="room-7"></a>

### 網核 Webcore

沒有列進目錄。東西和出處寫在[製作筆記](../webcore/README.md)。

<a id="room-9"></a>

### 怪核 Weirdcore

沒有列進目錄。東西和出處寫在[製作筆記](../weirdcore/README.md)。

<a id="room-8"></a>

### 類比核 Analogcore

除非另外寫明：光是「烤在頂點上的光（public/analog/light-*.webp 是大面積的）」；需要 src/analogModel.js 的 heap；授權是「自己用 Blender 做的。CC BY-NC 4.0」。

| 樣子 | 名稱 | 大小（長 × 高 × 深） | 三角形 | 在哪裡 | 備註 |
|---|---|---|--:|---|---|
| <a id="console-tv"></a><img src="thumbs/console-tv.webp" width="130" alt="木殼落地電視"> | **木殼落地電視**<br>`console-tv` | 91 × 57 × 48 cm | 5,312 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="front-tv"></a><img src="thumbs/front-tv.webp" width="130" alt="有旋鈕的電視"> | **有旋鈕的電視**<br>`front-tv` | 100 × 63 × 54 cm | 4,764 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="small-tv"></a><img src="thumbs/small-tv.webp" width="130" alt="小型電視"> | **小型電視**<br>`small-tv` | 45 × 42 × 41 cm | 2,668 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="box-tv"></a><img src="thumbs/box-tv.webp" width="130" alt="方形電視"> | **方形電視**<br>`box-tv` | 91 × 77 × 72 cm | 2,626 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="studio-monitor"></a><img src="thumbs/studio-monitor.webp" width="130" alt="專業監視器"> | **專業監視器**<br>`studio-monitor` | 75 × 63 × 68 cm | 4,374 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="tape-deck"></a><img src="thumbs/tape-deck.webp" width="130" alt="錄影機（堆疊用）"> | **錄影機（堆疊用）**<br>`tape-deck` | 32 × 7.4 × 28 cm | 1,860 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="open-back-tv"></a><img src="thumbs/open-back-tv.webp" width="130" alt="後蓋打開的電視"> | **後蓋打開的電視**<br>`open-back-tv` | 103 × 64 × 66 cm | 8,982 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="open-back-box"></a><img src="thumbs/open-back-box.webp" width="130" alt="後蓋打開的方形電視"> | **後蓋打開的方形電視**<br>`open-back-box` | 66 × 55 × 49 cm | 6,254 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="open-back-monitor"></a><img src="thumbs/open-back-monitor.webp" width="130" alt="後蓋打開的監視器"> | **後蓋打開的監視器**<br>`open-back-monitor` | 54 × 46 × 50 cm | 7,632 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="great-tv"></a><img src="thumbs/great-tv.webp" width="130" alt="三公尺高的大電視"> | **三公尺高的大電視**<br>`great-tv` | 3.7 × 3.13 × 0.35 m | 10,670 | [`crt.js:69`](../../src/crt.js#L69)<br>`great` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="armchair"></a><img src="thumbs/armchair.webp" width="130" alt="木扶手椅"> | **木扶手椅**<br>`armchair` | 68 × 113 × 67 cm | 5,092 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="camcorder"></a><img src="thumbs/camcorder.webp" width="130" alt="手持攝影機"> | **手持攝影機**<br>`camcorder` | 34 × 17 × 12 cm | 1,193 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="cable-rack"></a><img src="thumbs/cable-rack.webp" width="130" alt="線架"> | **線架**<br>`cable-rack` | 5.9 × 2.42 × 1.19 m | 9,814 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="knife-switch"></a><img src="thumbs/knife-switch.webp" width="130" alt="閘刀開關箱"> | **閘刀開關箱**<br>`knife-switch` | 52 × 82 × 25 cm | 2,264 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="film-projector"></a><img src="thumbs/film-projector.webp" width="130" alt="幻燈機與木桌"> | **幻燈機與木桌**<br>`film-projector` | 1 × 1.94 × 0.92 m | 9,603 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="pendant-lamp"></a><img src="thumbs/pendant-lamp.webp" width="130" alt="琺瑯吊燈"> | **琺瑯吊燈**<br>`pendant-lamp` | 39 × 98 × 39 cm | 596 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="steel-door"></a><img src="thumbs/steel-door.webp" width="130" alt="鋼製對開門"> | **鋼製對開門**<br>`steel-door` | 1.68 × 2.39 × 0.15 m | 7,128 | [`analogModel.js:26`](../../src/analogModel.js#L26)<br>`heap` | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |
| <a id="ground-glass"></a><img src="thumbs/ground-glass.webp" width="130" alt="木框毛玻璃"> | **木框毛玻璃**<br>`ground-glass` | 57 × 47 × 5.6 cm | 854 | [`analog.js:58`](../../src/analog.js#L58) | 資料：`public/analog/room.bin`<br>`heap(renderer,{paper,mobile})   // 解開 room.bin，回傳材質與零件` |

<a id="room-10"></a>

### 閾限核 Liminalcore

除非另外寫明：光是「烤進場景的光」；需要 src/surface.js 的 decorate；授權是「自己建模。程式 MIT；造型 CC BY-NC 4.0」。

| 樣子 | 名稱 | 大小（長 × 高 × 深） | 三角形 | 在哪裡 | 備註 |
|---|---|---|--:|---|---|
| <a id="zinc-door"></a><img src="thumbs/zinc-door.webp" width="130" alt="鍍鋅鋼對開門"> | **鍍鋅鋼對開門**<br>`zinc-door` | 1.47 × 2.62 × 0.22 m | 1,956 | [`liminal.js:25`](../../src/liminal.js#L25)<br>`liminal` |  |
| <a id="door-lamp"></a><img src="thumbs/door-lamp.webp" width="130" alt="門楣燈"> | **門楣燈**<br>`door-lamp` | 1.71 × 0.11 × 0.24 m | 36 | [`liminal.js:40`](../../src/liminal.js#L40) |  |
| <a id="board-formed-wall"></a><img src="thumbs/board-formed-wall.webp" width="130" alt="清水模牆（一段）"> | **清水模牆（一段）**<br>`board-formed-wall` | 4 × 6.5 × 3.3 m | 68 | [`liminal.js:14`](../../src/liminal.js#L14) |  |

<a id="room-12"></a>

### 夢醒（最後一節）

除非另外寫明：光是「在著色器裡自己算」；需要 src/last.js、src/lastShader.js；授權是「自己建模。程式 MIT；造型 CC BY-NC 4.0」。

| 樣子 | 名稱 | 大小（長 × 高 × 深） | 三角形 | 在哪裡 | 備註 |
|---|---|---|--:|---|---|
| <a id="coat-figure"></a><img src="thumbs/coat-figure.webp" width="130" alt="大衣與帽子（距離場）"> | **大衣與帽子（距離場）**<br>`coat-figure` | 0.57 × 1.79 × 0.34 m | 122,936 | [`lastShader.js:55`](../../src/lastShader.js#L55) | 資料：`public/last/coat.bin（97×245×56 的有號距離，每格 7.5 mm）、coat.webp、cloth.webp`<br>`suit(q)   // 回傳到布面的距離；unstep() 讓它走路` |

<a id="materials"></a>

## 材質

球和板是同一種材質。`aged()` 的材質會照形狀自己加磨損、灰和指印，不需要貼圖。

| 樣子 | 名稱 | 用在 | 在哪裡 | 檔案 | 授權 |
|---|---|---|---|---|---|
| <img src="thumbs/stone-lime.webp" width="110" alt="石灰岩"> | **石灰岩**<br>`stone-lime` | 雲核 | [`stone.js:36`](../../src/stone.js#L36)<br>`stoneMaterial` | `public/stone/lime.webp、lime-n.webp` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/stone-paving.webp" width="110" alt="石板地"> | **石板地**<br>`stone-paving` | 雲核 | [`stone.js:36`](../../src/stone.js#L36)<br>`stoneMaterial` | `public/stone/paving.webp、paving-n.webp` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/oak-parquet.webp" width="110" alt="橡木拼花地板"> | **橡木拼花地板**<br>`oak-parquet` | 花核 | [`stone.js:36`](../../src/stone.js#L36)<br>`stoneMaterial` | `public/stone/parquet.webp、parquet-n.webp` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/wall-plaster.webp" width="110" alt="粉刷牆"> | **粉刷牆**<br>`wall-plaster` | 花核 | [`stone.js:36`](../../src/stone.js#L36)<br>`stoneMaterial` | `public/stone/plaster.webp、plaster-n.webp` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/weathered-boards.webp" width="110" alt="風化木板"> | **風化木板**<br>`weathered-boards` | 月臺 | [`surface.js:20`](../../src/surface.js#L20) | `public/platform/boards.webp、boards-relief.webp` | Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <img src="thumbs/painted-boards.webp" width="110" alt="刷漆木板"> | **刷漆木板**<br>`painted-boards` | 月臺 | [`surface.js:20`](../../src/surface.js#L20) | `public/platform/inner.webp、inner-relief.webp` | Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <img src="thumbs/hut-floor.webp" width="110" alt="磨石水泥地"> | **磨石水泥地**<br>`hut-floor` | 月臺 | [`surface.js:20`](../../src/surface.js#L20) | `public/platform/floor.webp、floor-relief.webp` | Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <img src="thumbs/platform-paving.webp" width="110" alt="月臺地磚"> | **月臺地磚**<br>`platform-paving` | 月臺 | [`surface.js:20`](../../src/surface.js#L20) | `public/platform/paving.webp、paving-relief.webp` | Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <img src="thumbs/ballast.webp" width="110" alt="道碴"> | **道碴**<br>`ballast` | 月臺 | [`surface.js:20`](../../src/surface.js#L20) | `public/platform/ballast.webp、ballast-relief.webp` | Tripo Studio 依自己的概念圖生成，再整理過。CC BY-NC 4.0 |
| <img src="thumbs/cast-concrete.webp" width="110" alt="清水模"> | **清水模**<br>`cast-concrete` | 閾限核 | [`surface.js:32`](../../src/surface.js#L32) | `src/scan_data.js` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/screed.webp" width="110" alt="粉光水泥地"> | **粉光水泥地**<br>`screed` | 閾限核 | [`surface.js:34`](../../src/surface.js#L34) | `src/scan_data.js` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/brushed-steel.webp" width="110" alt="磨砂鋼"> | **磨砂鋼**<br>`brushed-steel` | 閾限核、池核 | [`surface.js:41`](../../src/surface.js#L41) | `src/scan_data.js` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/gloss-paint.webp" width="110" alt="漆面"> | **漆面**<br>`gloss-paint` | 童核 | [`surface.js:40`](../../src/surface.js#L40) | `src/scan_data.js` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/vinyl-pad.webp" width="110" alt="軟墊塑膠皮"> | **軟墊塑膠皮**<br>`vinyl-pad` | 童核 | [`surface.js:39`](../../src/surface.js#L39) | `src/scan_data.js` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/aged-alu.webp" width="110" alt="舊鋁"> | **舊鋁**<br>`aged-alu`<br>`aged(material,'alu',{much:1,dust:.4})` | 等待室、月臺 | [`patina.js:63`](../../src/patina.js#L63) | — | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/aged-chrome.webp" width="110" alt="鍍鉻"> | **鍍鉻**<br>`aged-chrome`<br>`aged(material,'chrome',{much:1,dust:.4})` | 等待室、月臺 | [`patina.js:69`](../../src/patina.js#L69) | — | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/aged-rubber.webp" width="110" alt="舊橡膠"> | **舊橡膠**<br>`aged-rubber`<br>`aged(material,'rubber',{much:1,dust:.4})` | 等待室、月臺 | [`patina.js:74`](../../src/patina.js#L74) | — | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/aged-paint.webp" width="110" alt="舊漆"> | **舊漆**<br>`aged-paint`<br>`aged(material,'paint',{much:1,dust:.4})` | 等待室、月臺 | [`patina.js:78`](../../src/patina.js#L78) | — | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/cast-iron.webp" width="110" alt="鑄鐵"> | **鑄鐵**<br>`cast-iron`<br>`aged(material,'iron',{much:1,dust:.4})` | 等待室、月臺 | [`patina.js:85`](../../src/patina.js#L85) | — | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/bakelite.webp" width="110" alt="電木"> | **電木**<br>`bakelite`<br>`aged(material,'resin',{much:1,dust:.4})` | 等待室、月臺 | [`patina.js:89`](../../src/patina.js#L89) | — | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/seat-leatherette.webp" width="110" alt="椅面仿皮"> | **椅面仿皮**<br>`seat-leatherette`<br>`aged(material,'skai',{much:1,dust:.4})` | 等待室、月臺 | [`patina.js:94`](../../src/patina.js#L94) | — | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/wool-cloth.webp" width="110" alt="呢布"> | **呢布**<br>`wool-cloth`<br>`aged(material,'cloth',{much:1,dust:.4})` | 等待室、月臺 | [`patina.js:99`](../../src/patina.js#L99) | — | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/varnished-wood.webp" width="110" alt="上漆木頭"> | **上漆木頭**<br>`varnished-wood`<br>`aged(material,'wood',{much:1,dust:.4})` | 等待室、月臺 | [`patina.js:108`](../../src/patina.js#L108) | — | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/aged-brass.webp" width="110" alt="舊黃銅"> | **舊黃銅**<br>`aged-brass`<br>`aged(material,'brass',{much:1,dust:.4})` | 等待室、月臺 | [`patina.js:111`](../../src/patina.js#L111) | — | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/frosted-glass.webp" width="110" alt="毛玻璃"> | **毛玻璃**<br>`frosted-glass`<br>`aged(material,'frost',{much:1,dust:.4})` | 等待室、月臺 | [`patina.js:118`](../../src/patina.js#L118) | — | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/analog-carpet.webp" width="110" alt="長毛地毯"> | **長毛地毯**<br>`analog-carpet` | 類比核 | [`analogModel.js:15`](../../src/analogModel.js#L15)<br>`tile`（沒有匯出） | `public/analog/tex/pile.webp、pile_n.webp` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/analog-wallpaper.webp" width="110" alt="舊壁紙"> | **舊壁紙**<br>`analog-wallpaper` | 類比核 | [`analogModel.js:15`](../../src/analogModel.js#L15)<br>`tile`（沒有匯出） | `public/analog/tex/wall.webp、wall_n.webp` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/analog-veneer.webp" width="110" alt="電視木皮"> | **電視木皮**<br>`analog-veneer` | 類比核 | [`analogModel.js:15`](../../src/analogModel.js#L15)<br>`tile`（沒有匯出） | `public/analog/tex/veneer.webp、veneer_n.webp` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/analog-timber.webp" width="110" alt="粗木料"> | **粗木料**<br>`analog-timber` | 類比核 | [`analogModel.js:15`](../../src/analogModel.js#L15)<br>`tile`（沒有匯出） | `public/analog/tex/wood.webp、wood_n.webp` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/analog-metal.webp" width="110" alt="生鏽鐵皮"> | **生鏽鐵皮**<br>`analog-metal` | 類比核 | [`analogModel.js:15`](../../src/analogModel.js#L15)<br>`tile`（沒有匯出） | `public/analog/tex/metal.webp、metal_n.webp` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/analog-speaker-cloth.webp" width="110" alt="喇叭布"> | **喇叭布**<br>`analog-speaker-cloth` | 類比核 | [`analogModel.js:15`](../../src/analogModel.js#L15)<br>`tile`（沒有匯出） | `public/analog/tex/cloth.webp、cloth_n.webp` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/terrazzo-pink.webp" width="110" alt="粉紅磨石子地"> | **粉紅磨石子地**<br>`terrazzo-pink` | 傷核 | [`traumaRoom.js:8`](../../src/traumaRoom.js#L8)<br>`texture`（沒有匯出） | `public/trauma/tex/floor.jpg、floor_nr.jpg` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/school-oak.webp" width="110" alt="課桌木紋"> | **課桌木紋**<br>`school-oak` | 傷核 | [`traumaRoom.js:8`](../../src/traumaRoom.js#L8)<br>`texture`（沒有匯出） | `public/trauma/tex/wood.jpg、wood_nr.jpg` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/walnut.webp" width="110" alt="胡桃木皮"> | **胡桃木皮**<br>`walnut` | 懷舊核 | [`bedroomSurface.js:8`](../../src/bedroomSurface.js#L8)<br>`resources` | `public/bedroom/walnut_veneer_*.jpg` | Poly Haven Walnut Veneer，CC0 |
| <img src="thumbs/floral-carpet.webp" width="110" alt="花地毯"> | **花地毯**<br>`floral-carpet` | 懷舊核 | [`bedroomSurface.js:8`](../../src/bedroomSurface.js#L8)<br>`resources` | `public/bedroom/carpet.jpg` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/corrugated-card.webp" width="110" alt="瓦楞紙"> | **瓦楞紙**<br>`corrugated-card` | 懷舊核 | [`craft.js:49`](../../src/craft.js#L49)<br>`stock` | `public/bedroom/card-*.webp` | ambientCG Cardboard004，CC0 |
| <img src="thumbs/kitchen-foil.webp" width="110" alt="鋁箔"> | **鋁箔**<br>`kitchen-foil` | 懷舊核 | [`craft.js:49`](../../src/craft.js#L49)<br>`stock` | `public/bedroom/foil-normal.webp` | 自己建模。程式 MIT；造型 CC BY-NC 4.0 |
| <img src="thumbs/weave-terry.webp" width="110" alt="毛巾布（織紋）"> | **毛巾布（織紋）**<br>`weave-terry` | 懷舊核 | [`bedroomMaterials.js:109`](../../src/bedroomMaterials.js#L109) | `public/bedroom/weaves/terry_cloth_*` | Poly Haven terry_cloth，CC0 |
| <img src="thumbs/weave-boucle.webp" width="110" alt="圈圈絨（織紋）"> | **圈圈絨（織紋）**<br>`weave-boucle` | 懷舊核 | [`bedroomMaterials.js:109`](../../src/bedroomMaterials.js#L109) | `public/bedroom/weaves/wool_boucle_*` | Poly Haven wool_boucle，CC0 |
| <img src="thumbs/weave-linen.webp" width="110" alt="粗麻（織紋）"> | **粗麻（織紋）**<br>`weave-linen` | 懷舊核 | [`bedroomMaterials.js:109`](../../src/bedroomMaterials.js#L109) | `public/bedroom/weaves/rough_linen_*` | Poly Haven rough_linen，CC0 |
| <img src="thumbs/weave-jersey.webp" width="110" alt="棉針織（織紋）"> | **棉針織（織紋）**<br>`weave-jersey` | 懷舊核 | [`bedroomMaterials.js:109`](../../src/bedroomMaterials.js#L109) | `public/bedroom/weaves/cotton_jersey_*` | Poly Haven cotton_jersey，CC0 |
| <img src="thumbs/weave-herringbone.webp" width="110" alt="人字呢（織紋）"> | **人字呢（織紋）**<br>`weave-herringbone` | 懷舊核 | [`bedroomMaterials.js:109`](../../src/bedroomMaterials.js#L109) | `public/bedroom/weaves/poly_wool_herringbone_*` | Poly Haven poly_wool_herringbone，CC0 |
| <img src="thumbs/weave-leather.webp" width="110" alt="皮革（織紋）"> | **皮革（織紋）**<br>`weave-leather` | 懷舊核 | [`bedroomMaterials.js:109`](../../src/bedroomMaterials.js#L109) | `public/bedroom/weaves/brown_leather_*` | Poly Haven brown_leather，CC0 |

<a id="sounds"></a>

## 聲音

遊戲以 Web Audio 即時合成聲音。從 [audio.js](../../src/audio.js) 建立引擎時，需一併保留同目錄的 mix.js、roomTone.js、foley.js 和 deviceAudio.js。詳見[混音與試聽指南](../sounds.md)。

| 名稱 | 有哪些 | 用在 | 在哪裡 | 呼叫 |
|---|---|---|---|---|
| **車廂環境聲** | 每節一組底噪（風、日光燈、水） | 全部 | [`audio.js:32`](../../src/audio.js#L32)<br>`room`（沒有匯出） | `audio.room(id)` |
| **車門開關** | 氣壓門 | 全部 | [`audio.js:166`](../../src/audio.js#L166)<br>`doors`（沒有匯出） | `audio.doors(open)` |
| **列車開動** | — | 月臺 | [`audio.js:177`](../../src/audio.js#L177)<br>`depart`（沒有匯出） | `audio.depart()` |
| **坐上長椅、翻紙** | seat、paper | 等待室 | [`audio.js:208`](../../src/audio.js#L208)<br>`car`（沒有匯出） | `audio.car("seat")` |
| **石廊腳步** | his、hers，有殘響 | 雲核 | [`audio.js:114`](../../src/audio.js#L114)<br>`stone`（沒有匯出） | `audio.stone("his")` |
| **水聲** | wade、lap、fold、drip、lift、tap、squeak | 池核 | [`audio.js:68`](../../src/audio.js#L68)<br>`pool`（沒有匯出） | `audio.pool("wade",x)` |
| **澆花與庭院** | patter、soak、lift、set、tip、back、paper、chair | 花核 | [`audio.js:134`](../../src/audio.js#L134)<br>`garden`（沒有匯出） | `audio.garden("lift")` |
| **電燈拉繩** | — | 月臺 | [`audio.js:147`](../../src/audio.js#L147)<br>`cord`（沒有匯出） | `audio.cord()` |
| **咬飯糰** | — | 月臺 | [`audio.js:157`](../../src/audio.js#L157)<br>`bite`（沒有匯出） | `audio.bite()` |
| **鎖與小東西** | locked、unlock、open、stamp、slide、vase、petal、fit、take | 全部 | [`audio.js:217`](../../src/audio.js#L217)<br>`latch`（沒有匯出） | `audio.latch("unlock")` |
| **塑膠球** | — | 童核 | [`audio.js:57`](../../src/audio.js#L57)<br>`ball`（沒有匯出） | `audio.ball(speed)` |
| **遊戲區** | ball、rustle、splash、roll、knock、net、crawl、spring、push、tick、peek、door、chime | 童核 | [`audio.js:225`](../../src/audio.js#L225)<br>`play`（沒有匯出） | `audio.play("spring")` |
| **紙箱、玩具、按鈕** | bell、mark、seal、stir、packed、card、flaps、sit、foil、plush、plastic、take、drop、lid、insert、pip、pips、focus、land | 懷舊核 | [`audio.js:262`](../../src/audio.js#L262)<br>`boy`（沒有匯出） | `audio.boy("card")` |
| **映像管電視** | knob、snow、hiss、pop、lever、dark、sit、hum | 類比核 | [`audio.js:299`](../../src/audio.js#L299)<br>`tube`（沒有匯出） | `audio.tube("knob")` |
| **電器與旋律** | drawn、joint、leaves、piece、whole、switch、play、key、tune、radio 和錄影帶的聲音 | 懷舊核、傷核 | [`audio.js:312`](../../src/audio.js#L312)<br>`device`（沒有匯出） | `audio.device("switch")` |

## 授權

程式是 MIT。造型、貼圖和文字是 [CC BY-NC 4.0](../../LICENSE-CONTENT)：可以分享和改作，要寫出處，不能商用。用到別人素材的都寫在那一件的備註裡；行星圖（Solar System Scope，CC BY 4.0）公開使用時一定要標示。

## 更新這本目錄

加了新東西，就在 [`tools/catalogue/objects.mjs`](../../tools/catalogue/objects.mjs) 加一行，再跑：

```bash
node tools/catalogue.mjs --only 新東西的代號
node tools/catalogue.mjs --survey 4 merry      # 不知道它在哪，先看房間裡有什麼
```

這一頁、`catalogue.json`、`index.html` 和縮圖都是產生出來的，不要手改。
