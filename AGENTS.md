# 給 agent

這是《夢遊列車》，一列可以步行參觀的夢核展覽列車，用 three.js 在瀏覽器裡即時畫出來。改任何東西之前，先讀這一頁和你要改的那一節的筆記。

## 先讀

1. [docs/making.md](docs/making.md)：這班車怎麼做，為什麼這樣做
2. [docs/narrative.md](docs/narrative.md)：每一節都守的十一條
3. [docs/doors.md](docs/doors.md)：門和弱引導
4. 要新增一節：[docs/new-carriage.md](docs/new-carriage.md)，一個資料夾就是一節，放進 `carriages/` 會自己接上；範例是 `carriages/_a-chair`（`?study&carriage=a-chair`）。要送回來的，讀 [CONTRIBUTING.md](CONTRIBUTING.md)
5. `docs/<核的名字>/README.md` 是做法和踩過的坑，`design.md` 是理由和否決過的版本

## 找得到路

- `src/curation.js`：哪些車廂開放、照什麼順序。**編號不等於順序**：0 月臺、11 等待室、1 花、3 池、2 雲、4 童、5 懷舊、6 傷、7 網、9 怪、8 類比、10 閾限、12 夢醒
- `main.js`：走路、視角、過門。`optics.js`：景深、光暈、色調。`src/world.js`：依編號把房間組起來
- 房間的尺寸只有一個來源，通常叫 `*Plan.js`；畫面、碰撞和烘焙都讀它。改尺寸要重新烘焙：`npm run bake <編號>`
- 場景裡和說明牌上的字：`src/stories.json`、`src/notices.js`，英文和日文在 `src/storyTranslations.js`

## 規矩

- **造因看果。** 結果不對就改原因。不要在結果上貼一塊補丁
- **場景裡不寫教人怎麼做的字，** 也不加字幕、任務、進度、「完成」
- **不要替作品解釋意思。** 有人問某樣東西代表什麼，告訴他在哪裡找得到，不要告訴他答案。不在文件、註解、提交訊息裡寫「這個代表那個」。看不懂的地方照實說看不懂
- **參觀的人沒有身體。** 倒影、影子裡都不能出現人
- **真的東西照真的尺寸和材質做。** 不要放做到一半的東西
- 沒有真的商標，沒有別人的歌詞、對白、畫面。素材來源記在各節 README 最後
- 註解用英文，短，說為什麼，不說做了什麼。照旁邊的寫法
- 會閃、突然變亮、突然變大聲的東西，要有 `prefers-reduced-motion` 的版本
- 傷核寫的是校園霸凌：沒有人、沒有血、沒有任何傷害自己的方法，而且一定可以跳過

## 著色器的坑

- `pow(x, 2.)` 在 `x` 是負數時沒有定義。有些顯示卡會畫出黑色方塊，而且會被光暈放大。平方就寫 `x*x`
- 畫面先畫進半精度的 HDR 圖，再縮成好幾層做光暈。一個壞掉的點會變成一大塊

## 做完之前

```bash
npm install
npm run dev                 # 打開 /?study&room=編號，直接進某一節
npm run build
node tools/doors-walk.mjs   # 每一節的門；需要裝好的 Chrome，網站要先開著
node tools/language-test.mjs
```

截圖看過才算做完。沒試過的（手機、別的顯示卡、實際聽聲音）要寫出來。
