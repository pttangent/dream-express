# 做一節自己的車廂

前面十個房間，都是別人的。還有一間，留給你。

給人，也給替人動手的 agent。照著做，大約改六個檔案。

怎麼想，寫在[這班車是怎麼做出來的](making.md)。這裡只寫怎麼做。

## 先走一次範例

```bash
npm install
npm run dev -- --port 5190
```

打開 `http://localhost:5190/?study&room=20`。

一間還沒布置的小房間，椅子被拉出來坐過，沒有推回去。窗邊的地板還留著椅子原來的位置。整節車廂只有一個檔案：[`src/template.js`](../src/template.js)。

這個檔案分三段，正好是做一節車廂的三件事：

| 段 | 函式 | 寫什麼 |
|---|---|---|
| 1. 房間 | `templatePlan()` | 尺寸、材質、窗、太陽。單位是公尺 |
| 2. 東西 | `template()` 上半 | 房間裡有什麼。先寫原因留下的痕跡，再寫東西本身 |
| 3. 門 | `lock`、`hit`、`tick` | 碰什麼會怎樣，門什麼時候開 |

## 座標

- `x` 往右，`y` 往上，出口在 `-z`。人從 `back` 走到 `front`。
- `obstacles` 是地上的長方形 `[x0, z0, x1, z1]`，人走不進去。東西移動了，這裡也要跟著改。
- 畫面、碰撞、烘焙讀的是同一份尺寸。不要在別的地方再寫一次。

## 步驟

1. **複製。** `src/template.js` 存成 `src/你的車廂.js`，換一個沒人用過的編號，例如 21。
2. **登記房間。** [`src/rooms.js`](../src/rooms.js) 的 `planFor`：加一行 `if(id===21)return 你的Plan()`。
3. **登記東西。** [`src/world.js`](../src/world.js) 的 `buildWorld`：照著 `TEMPLATE` 那一行加一行。
4. **打得開。** [`main.js`](../main.js) 的 `start`：照著 `TEMPLATE` 那個條件，加上你的編號。
5. **先走，不要先做細節。** 天花板多低、走道多窄、從門口看得到什麼。只有盒子的時候改最便宜。
6. **把光做對。** 見下一節。
7. **排進列車。** [`src/curation.js`](../src/curation.js)：編號加進 `LINE` 和 `OPEN`。順序由 `LINE` 決定，和編號無關。
8. **名字和文字。** [`route.json`](../route.json) 用位置對編號，第 1 到 10 節才在裡面。沒有編進去的車廂，把名字和文字寫在 [`src/interface.js`](../src/interface.js) 找得到 `範例車廂` 的那一行。
9. **聲音。** 沒登記的編號會用閾限核的聲音。要自己的，在 [`src/roomTone.js`](../src/roomTone.js) 和 [`src/audio.js`](../src/audio.js) 的表裡加一格。

## 光

`unbaked:true` 是一份均勻的假光，只夠走動。看起來像還沒做完，因為它就是還沒做完。

烘焙會算出每面牆真正收到多少光：

```bash
bash tools/compile.sh     # 第一次才需要。要有 C++ 編譯器和 Embree
npm run bake 21
```

然後把 `unbaked:true` 刪掉。之後只要動到尺寸、材質或太陽，就要再烘焙一次。尺寸對不上時畫面會直接報錯；只改材質或太陽不會報錯，光會是舊的，要自己記得。

沒有 Embree 的環境，可以先用假光把故事做完。

## 門要怎麼回答

`gear` 是房間和主程式之間唯一的約定。最少兩樣：

```js
tick.gear={
  lock:{open:false,sound:null,skip(){…},tried(){…}},   // skip：走過的人再來，直接是做完的樣子
  hit(ray,only){…}                                     // only 為真時只能回答碰不碰得到，不能動手
}
```

`hit` 回傳 `null` 表示沒碰到，回傳 `{tone:'knock'}` 之類表示碰到了，順便發出一個聲音。提示光、準星、手把、手機都靠它，所以做好這一個，每種操作都會通。

## 檢查

```bash
npm run build
node tools/language-test.mjs
HOST=http://localhost:5190/ node tools/input-walk.mjs     # 需要網站開著，和裝好的 Chrome
```

直接在瀏覽器的主控台看：

| 指令 | 用途 |
|---|---|
| `study.current` | 現在這間房間：`p` 是尺寸，`gear` 是互動，`scene` 是場景 |
| `study.player` | 攝影機。設 `position`、`rotation` 就到了那裡 |
| `study.go(1)`、`study.jump(3)` | 走到下一節、直接到某一節 |
| `study.shut` | 門是不是還關著 |

`study` 只在網址有 `?study` 時存在。加 `&capture` 會把介面藏起來，適合截圖。

最後從頭走一次。截圖看過才算做完，沒試過的要寫出來。

## 給 agent 的話

- 先問委託的人：**這裡發生過什麼？** 他答不出來，就一起想，不要替他編。
- 每放一件東西，寫下它為什麼在那裡。寫不出來，就當它是「沒有意思的東西」，也可以，但不能每件都是。
- 不要在場景裡寫字說明。做不到讓人注意，就換位置、換光、換大小。
- 畫面不對，先懷疑原因：尺寸、光、順序。不要疊一塊東西蓋住。
