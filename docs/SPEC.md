# 甜點數獨 Sweet Sudoku — 完整規格書與實作藍圖

> 版本：v1.0（規格定案版）  
> 適用專案：`sweet-sudoku`（React 19 + TypeScript 5.8 + Vite 6 + Zustand 5 + `vite-plugin-pwa`）  
> 部署目標：GitHub Pages（`https://<username>.github.io/sweet-sudoku/`）

---

## 1. 專案總覽與產品定位

### 1.1 產品定位與目標客群
- **目標客群**：喜歡可愛療癒風格的休閒至中重度 9×9 數獨玩家，兼顧新手入門流暢度與專家級純邏輯推理挑戰。
- **核心設計支柱**：
  1. **高可讀性與甜點氛圍並重**：棋盤維持清晰易辨的 `1–9` 數字呈現；甜點主題則透過溫潤配色材質、甜點風格難度命名、過關甜點圖鑑收集、輕柔動畫與 Web Audio 合成音效展現。
  2. **純粹無劇透的紙本推理體驗**：即時回饋只顯示「行列宮重複衝突」，不提前比對解答、不限制失誤次數（無 Game Over）、不提供揭曉答案的提示；僅提供按需觸發的「檢查錯誤」按鈕。
  3. **行動裝置優先的離線 PWA**：以 `100dvh` 零捲動版面優先適配 iPhone 直向／橫向、iPad 與桌面瀏覽器，支援完整離線遊玩與本地自動存檔。

### 1.2 現有技術棧（承接自 Phase 0 骨架）
| 類別 | 套件 / 工具 | 備註 |
| :--- | :--- | :--- |
| UI 框架 | React 19 + TypeScript ~5.8.2 | `strict: true`、`noUncheckedIndexedAccess: true` |
| 狀態管理 | Zustand ^5.0.0 | 分離對局狀態、圖鑑統計與偏好設定 |
| 建置與 PWA | Vite ^6.2.0 + `vite-plugin-pwa` ^0.21.1 | `base: '/sweet-sudoku/'`、`registerType: 'prompt'` |
| 單元測試 | Vitest ^3.0.8 | `tests/**/*.test.ts`（`environment: 'node'`） |
| E2E 測試 | Playwright ^1.51.0 | 預設涵蓋 `iphone-portrait`、`iphone-landscape`、`ipad` |
| 程式碼品質 | ESLint ^9.21.0 + `typescript-eslint` | CI 自動執行 `lint`、`test`、`build` |

### 1.3 系統架構總覽

```mermaid
flowchart TD
    UI["React UI 層 (棋盤 / 數字鍵盤 / 每日挑戰 / 甜點圖鑑 / 主題)"] --> Store["Zustand Store (對局狀態 / 存檔 / 統計 / 設定)"]
    Store --> Storage["LocalStorage (sweet-sudoku:v1:*)"]
    Store --> Audio["Web Audio 合成音效 (src/audio/sound.ts)"]
    Store --> Pool["題庫預產池 (src/engine/puzzlePool.ts)"]
    Pool --> Worker["Web Worker (src/engine/worker.ts)"]
    Worker --> Engine["數獨核心引擎 (solver / grader / generator / prng)"]
    Pool -. "環境不支援 Worker 時降級" .-> Engine
    UI --> Conflicts["即時規則衝突與計數 (src/engine/conflicts.ts)"]
```

---

## 2. 遊戲規則與操作手感規格

### 2.1 輸入模式與鍵盤快捷鍵
- **雙輸入模式（無須切換即可並用）**：
  1. **先選格後填數（Cell-first）**：點擊任一格使其成為選取格，再點底部 `1–9` 數字鍵填入數字或切換候選筆記；點擊題目初始格（Given）仍可高亮同數字，但不可修改其數值。
  2. **鎖定數字連填（Locked Number-first）**：點擊數字鍵盤上的鎖定鈕（或長按／雙擊數字鍵）鎖定某個數字 `d`，接著連續點擊多個空白格即可快速蓋章填入（或快速切換該數字的候選筆記）；再次點擊該數字或鎖定鈕即可解除鎖定。
- **桌面與 iPad 外接鍵盤快捷鍵**：
  - 方向鍵 / `W A S D`：移動目前選取格（邊界不捲動頁面）。
  - `1–9`：填入數字（筆記模式下切換該候選數）。
  - `Backspace` / `Delete` / `0`：擦除選取格的填入數字與筆記（含暫時性的「檢查錯誤」紅標）。
  - `N`：切換「填數模式 / 筆記模式」。
  - `Cmd/Ctrl + Z`：復原（Undo）。
  - `Cmd/Ctrl + Shift + Z` 或 `Y`：重做（Redo）。
  - `Space`：暫停 / 繼續遊戲（焦點在按鈕或對話框內時不搶奪空白鍵）。

### 2.2 棋盤高亮層級
由低至高依序套用視覺層級（確保邊界與重疊狀態清晰可辨）：
1. **同行／同列／同宮輔助底色**：淡化標記選取格所屬的行、列、3×3 宮。
2. **相同數字高亮**：當選取格已有數字 `d`（或鎖定數字 `d` 時），高亮盤面上所有值為 `d` 的格子；同時對含有候選數 `d` 的格子給予柔和的局部標示（例如圓點底色微亮），幫助肉眼掃描。
3. **行列宮規則衝突高亮**：任何兩格以上在同一行、列或 3×3 宮內出現相同數字，**所有互相衝突的格子皆須同時高亮警示**（包含造成衝突的題目初始格邊框／底色提示，但初始格字體樣式仍維持鎖定質感）。
4. **「檢查錯誤」標示**：僅在使用者主動點擊「檢查錯誤」後出現，對與唯一解不符的自填格加上錯誤標記，直到該格被修改或擦除為止。
5. **目前選取格焦點外框**：最醒目的焦點外框與微陰影。

### 2.3 筆記（候選數）系統
- **資料結構**：每格以 9-bit 位元遮罩（`0` 到 `511`，`1 << (d - 1)`）儲存候選數 `1–9`，並以固定 3×3 微型網格排版顯示（`1` 在左上、`9` 在右下，位置固定不漂移）。
- **填入數字自動清除同行／列／宮候選筆記**：
  - 當使用者於某格填入數字 `d` 時，自動移除同 Row、同 Column、同 Box 內所有其他格子的候選數 `d`。
  - **原子性 Undo/Redo**：上述「填入數字」與「連帶被清除的同行／列／宮候選筆記」必須打包成同一筆歷史紀錄（History Entry）；按下復原時，除了清空該格數字，也必須精準還原先前被連帶清掉的候選數。
- **明確不實作的功能**：不提供「一鍵自動全填所有合法候選數」按鈕，保留手工篩選候選數的樂趣。

### 2.4 錯誤檢查與「無劇透（Non-spoiler）」不變量
這是本專案最重要的核心體驗原則，所有模組（Store、DOM、ARIA、UI）皆須嚴格遵守：
1. **即時回饋只看規則衝突**：輸入時僅檢查是否與同行、同列、同宮重複，**絕對不與隱藏解答比對**。
2. **無限容錯、無失誤上限**：沒有愛心扣血、沒有 3 次失敗 Game Over，也不計算即時錯誤率彈窗。
3. **數字鍵盤計數不劇透**：
   - 每個數字鍵 `d` 顯示「剩餘未填個數」（可於設定切換是否顯示數字角標）：計算方式固定為 `9 - countOnBoard(d)`（僅統計盤面上已填入的 `d` 數量，不區分對錯，下限顯示 `0`）。
   - 數字鍵「已完成」視覺弱化狀態僅在 `countOnBoard(d) === 9` **且**該數字於盤面上沒有任何規則衝突時觸發，絕不透過比較解答來暗示某個 `d` 是否填對。
4. **按需「檢查錯誤」按鈕**：
   - 點擊後比對目前使用者已填入的數字與隱藏唯一解（空白格不納入錯誤）。
   - 介面顯示溫和橫幅回饋：若無誤顯示「目前已填數字全部正確 ✨」；若有誤顯示「目前有 N 格與正確答案不符，已為你標記出來」（**不提示應該填哪個數字，也不自動清除**）。
   - 同時記錄該局是否使用過「檢查錯誤」以及檢查次數，用於統計「零檢查過關」成就。
5. **無提示代打**：不提供「提示一格」或「邏輯解說代入」功能。

### 2.5 復原／重做、計時與暫停
- **完整歷史堆疊（Undo / Redo）**：記錄每一次填數、擦除、切換筆記、以及連帶清除筆記的差異快照，支援無限步數復原與重做（寫入新操作時清空 Redo 堆疊）。
- **計時器與防窺暫停**：
  - 顯示 `mm:ss`（超過 1 小時顯示 `hh:mm:ss`）。
  - 按下暫停或切換瀏覽器分頁／縮小 App（監聽 `visibilitychange` 與 `pagehide`）時自動暫停計時，並以可愛的甜點遮罩覆蓋整個 9×9 棋盤數字，防止暫停偷看思考。
- **勝利條件**：81 格皆已填入數字（`1–9`）**且**全盤零行列宮規則衝突（因題目保證唯一解，此條件在數學上等價於完全正確過關）。

---

## 3. 數獨核心引擎與難度評級系統（`src/engine/`）

所有核心演算法皆為純 TypeScript 函式，不依賴瀏覽器 DOM API，確保可直接於 Vitest Node 環境與 Web Worker 中執行。

### 3.1 資料表示法
- **盤面陣列**：長度為 81 的一維陣列（`number[]` 或 `Uint8Array(81)`），`0` 代表空格，`1–9` 代表數字；索引 `idx = row * 9 + col`（`row, col ∈ 0..8`），宮索引 `box = Math.floor(row / 3) * 3 + Math.floor(col / 3)`。
- **候選數位元遮罩**：以 9-bit 整數 `mask` 表示（`bit 0` 對應 `1`，`bit 8` 對應 `9`，全滿為 `0x1FF`），搭配預建查找表（Peer 表、Row/Col/Box 索引表、Popcount 表）達成高效運算。

### 3.2 模組劃分與職責
| 檔案 | 職責 | 關鍵介面 / 規範 |
| :--- | :--- | :--- |
| `src/engine/prng.ts` | 可重現隨機數產生器 | `hashSeed(str)`（FNV-1a）+ `createRng(seed)`（Mulberry32），供每日挑戰離線決定性出題使用 |
| `src/engine/solver.ts` | 位元遮罩回溯求解器 | `solve(grid)`、`countSolutions(grid, limit = 2)`（使用 MRV 最小剩餘候選數啟發式，確保唯一解 `countSolutions === 1`） |
| `src/engine/grader.ts` | 人類邏輯解題器與分級器 | 嚴格依階梯式邏輯技巧模擬解題，不進行猜測回溯；回傳是否可純邏輯解出、最高使用技巧等級與難度分級 |
| `src/engine/generator.ts` | 題目生成器 | 隨機生成終盤 → 對稱或隨機挖洞 → 檢查唯一解 → 交由 `grader` 評級；含重試預算上限與 `generateDailyPuzzle(dateKey)` |
| `src/engine/conflicts.ts` | 盤面規則驗證與統計 | `findConflicts(grid)`、`countDigits(grid)`、`isBoardSolved(grid)`、`getCompletedUnits(grid)` |
| `src/engine/worker.ts` | Vite Module Worker | 在背景執行題目生成，避免專家題阻塞主執行緒 UI |
| `src/engine/puzzlePool.ts` | 題庫預產池管理 | 啟動後與每次取題後於背景維持每難度 1–2 題快取（優先存於記憶體，並可選擇性序列暫存於 `localStorage`），達成開局秒開體驗；無 Worker 環境自動降級為同步生成 |

### 3.3 人類邏輯解題器與 4 個難度定義
所有生成的關卡必須**100% 可由對應等級以下的人類邏輯技巧解出，且不需盲猜（Trial-and-Error）**。

| 難度鍵值 | 顯示名稱（甜點主題） | 允許最高邏輯技巧 | 參考初始線索數 | 說明 |
| :--- | :--- | :--- | :--- | :--- |
| `easy` | 簡單・草莓奶酪 | Naked Single（唯一餘數）＋ 基礎 Box Hidden Single（宮內摒除） | 約 36–44 格 | 新手友好，幾乎每步都能直覺看出 |
| `medium` | 普通・抹茶泡芙 | 加上 Row/Col Hidden Single（行列摒除）、Pointing Pairs/Triples、Box-Line Reduction | 約 31–36 格 | 需要結合區塊與行列交叉觀察 |
| `hard` | 困難・焦糖布丁 | 加上 Naked Pair / Hidden Pair（顯性／隱性數對） | 約 26–31 格 | 需善用筆記功能篩選數對組合 |
| `expert` | 專家・黑森林塔 | 加上 Naked/Hidden Triple、X-Wing、XY-Wing / Simple Coloring | 約 22–27 格 | 考驗深度邏輯鏈，但仍保證有唯一解且無須盲猜 |

> **生成效能與品質保護**：為避免「專家」難度在極端隨機種子下花費過久，單次挖洞與評級嘗試需設定明確的重試預算（Retry Budget）；當 Worker 預產池已有備用題時立即秒開，若用戶連續快速開局使池子暫時為空，顯示可愛的「烤箱預熱中…」載入提示並於背景生成。

---

## 4. 遊戲模式、每日甜點挑戰與甜點收集圖鑑

### 4.1 兩種遊玩模式與雙存檔隔離
1. **自由模式（Free Play）**：玩家自由選擇「簡單 / 普通 / 困難 / 專家」開局。
2. **每日甜點挑戰（Daily Challenge）**：
   - **離線決定性生成**：以本機日期字串 `YYYY-MM-DD` 作為種子（搭配版本鹽值例如 `sweet-sudoku-v1-daily:YYYY-MM-DD`），在任何裝置上離線算出同一天完全相同的題目。
   - **每月難度節奏（建議循環）**：依星期循環變化（例如週一簡單、週二／三普通、週四／五困難、週末專家，或固定標示當日難度），讓每日挑戰更有新鮮感。
   - **月曆打卡與補玩**：提供當月（及可切換過往月份）日曆檢視，完成當日挑戰蓋上可愛蛋糕印章，並計算「目前連續天數」與「本月完成天數」；亦允許補玩同月先前日期的題目（UI 清楚標示「當日準時達成」與「補打卡」狀態差異，連勝紀錄僅計連續日期的完成）。
3. **雙存檔欄位隔離（關鍵規範）**：
   - `freeGame` 與 `dailyGame` 的進行中盤面必須儲存在**各自獨立的儲存欄位**中。
   - 點開「每日挑戰」時，絕對不可覆蓋或遺失玩家原本進行到一半的「自由模式」棋局，切回自由模式即可無縫續玩。

### 4.2 甜點收集圖鑑（`src/data/desserts.ts`）
- **圖鑑規模**：共 **24 款原創手繪向量（Inline SVG）甜點卡片**，對應 4 個難度各 6 款（確保所有圖片皆內嵌於前端，離線 PWA 100% 即時載入無破圖）。
  - **簡單（草莓奶酪系 × 6）**：草莓奶酪、鮮奶油可麗餅、香草冰淇淋球、牛奶布丁杯、粉紅棉花糖捲、蜂蜜鬆餅塔。
  - **普通（抹茶泡芙系 × 6）**：宇治抹茶泡芙、紅豆生乳捲、開心果馬卡龍、抹茶千層派、芝麻大福、玄米茶費南雪。
  - **困難（焦糖布丁系 × 6）**：脆皮焦糖布丁、法式烤布蕾、提拉米蘇杯、海鹽焦糖塔、肉桂蘋果派、栗子蒙布朗。
  - **專家（黑森林塔系 × 6）**：櫻桃黑森林塔、70% 生巧克力塔、歌劇院蛋糕、榛果帕林內千層、熔岩巧克力舒芙蕾、藍莓伯爵茶慕斯。
- **解鎖機制與卡片資訊**：
  - 每過關一局，優先從**該難度尚未解鎖**的甜點中隨機解鎖 1 款（若該難度 6 款皆已收集，則隨機挑 1 款作為「再次品嚐」，累計品嚐次數 `+1`）。
  - 過關彈窗以精緻翻卡／展示動畫呈現獲得的甜點；圖鑑頁可依難度篩選、查看解鎖進度（例如 `8 / 24`）、每款甜點的名稱、暖心甜點小語、首次獲得日期與品嚐次數（未解鎖顯示剪影與取得難度提示）。

### 4.3 統計資料與本地持久化（`localStorage`）
所有資料皆加上版本前綴 `sweet-sudoku:v1:*`，並具備 JSON 解析錯誤防護（資料損毀時安全降級為預設值，不導致白畫面）：
- `sweet-sudoku:v1:active-free`：自由模式進行中對局（題目、唯一解、玩家輸入、筆記、是否已檢查錯誤、已用秒數、歷史堆疊指標等）。
- `sweet-sudoku:v1:active-daily`：每日挑戰進行中對局（含 `dateKey` 對應）。
- `sweet-sudoku:v1:daily-history`：每日挑戰完成紀錄映射表（`dateKey -> { completedAt, timeSeconds, usedCheckErrors, isOnTime }`）。
- `sweet-sudoku:v1:stats`：各難度統計（開局數、完成數、勝率、最佳時間、平均時間、零檢查過關次數）。
- `sweet-sudoku:v1:album`：24 款甜點的解鎖狀態、首次解鎖時間與獲得次數。
- `sweet-sudoku:v1:settings`：主題模式（`system` / `light` / `dark`）、音效開關、顯示數字剩餘數量開關、同數字高亮開關、自動暫停開關。
- `sweet-sudoku:v1:pool`：題庫預產池快取（各難度最多保留 2 題）。

---

## 5. 視覺主題、響應式版面與感官回饋

### 5.1 雙主題 CSS 變數系統（`src/styles/theme.css`）
延續現有 Phase 0 的甜點色票並擴充完整的語意化 Token，確保文字與背景皆符合 WCAG AA 對比度：

| 語意 Token | 奶油草莓（Light） | 夜間可可（Dark） | 用途 |
| :--- | :--- | :--- | :--- |
| `--bg-base` | `#FFF8F0` | `#1E1614` | 頁面主底色 |
| `--surface-card` | `#FFFFFF` | `#2B201D` | 棋盤格、卡片、彈窗底色 |
| `--surface-subtle` | `#FFF0E5` | `#362824` | 同行／列／宮輔助底色 |
| `--surface-same-num` | `#FCE1EA` | `#4D2C37` | 相同數字高亮底色 |
| `--surface-selected` | `#FFD6E4` | `#623342` | 選取格底色 |
| `--surface-conflict` | `#FFE0E0` | `#5C2327` | 衝突／錯誤警告底色 |
| `--text-primary` | `#6B4F3A` | `#F5E9DF` | 題目初始數字、主要文字 |
| `--text-user` | `#D14D72`（深草莓） | `#FF9EB5` | 玩家自填數字（與題目明顯區分） |
| `--text-conflict` | `#C92A2A` | `#FF7A7A` | 衝突／錯誤數字顏色 |
| `--accent-primary` | `#FF8FAB` | `#FF8FAB` | 主要按鈕、焦點外框 |
| `--accent-matcha` | `#A8D5BA` | `#5E9E7A` | 成功、標籤、完成狀態 |
| `--border-cookie` | `#E6C9A8` | `#4E3B34` | 細格線與卡片邊框 |
| `--border-box` | `#9C7A5B` | `#947468` | 3×3 宮粗分隔線 |

- 主題切換支援「跟隨系統 / 奶油草莓 / 夜間可可」三段設定，切換時同步更新 `document.documentElement.dataset.theme` 與 `<meta name="theme-color">`（Light `#FFF8F0` / Dark `#1E1614`）。

### 5.2 響應式零捲動版面（`100dvh`）
所有視窗尺寸在遊玩中**不應出現垂直捲軸**，並完整避開 iPhone 瀏海與底部 Home Indicator（`env(safe-area-inset-*)`）：
- **iPhone 直向（Portrait，主要情境）**：由上至下依序為：
  1. 精簡頂部列（返回首頁/新局、難度膠囊標籤、計時與暫停鈕、設定/音效快捷）
  2. 正方形 9×9 棋盤（`width: min(100%, ...)` 依可用高寬自動縮放）
  3. 五鍵工具列（復原、重做、擦除、筆記切換、檢查錯誤）
  4. `1–9` 數字鍵盤 ＋ 鎖定連填開關（支援雙排 5×2 或橫排緊湊配置，觸控熱區至少 `44×44px`）
- **iPhone 橫向 / iPad / 桌面（Landscape & Tablet+）**：採用左右兩欄並列配置：
  - 左欄：盡可能放大的正方形 9×9 棋盤。
  - 右欄：頂部資訊（難度與計時）＋ 五鍵工具列 ＋ 3×3 排列的 `1–9` 數字鍵盤 ＋ 鎖定連填開關。

### 5.3 Web Audio 合成音效與動畫回饋
- **零外部音檔的 Web Audio API 引擎（`src/audio/sound.ts`）**：
  - 使用柔和正弦波／三角波包絡（ADS Envelope）合成可愛木琴與風鈴音色：點格輕敲、填數木琴音（依 1–9 微幅變化音高）、筆記輕點、衝突低沉軟音、行／列／宮完成和弦鈴聲、過關甜點慶祝短曲。
  - **iOS Safari 限制處理**：於首次使用者點擊／觸控手勢內建立或 `resume()` `AudioContext`；提供頂部一鍵靜音切換。
- **動畫與無障礙（`prefers-reduced-motion`）**：
  - 填數彈跳微縮放、筆記出現淡入、完成整行／列／宮時的柔光波紋掃過動畫、過關灑糖花紙屑（Confetti）與甜點卡片揭曉動畫。
  - 若系統開啟減少動態效果，所有動畫降級為柔和淡變或即時呈現。

---

## 6. PWA、部署設定與階段 0 缺口修補清單

針對目前檢查階段 0 專案檔案所發現的缺口，實作前／階段 0.5 需一併完成以下修補：

1. **補齊 `package-lock.json`**：
   - 現況：專案目錄沒有 `package-lock.json` 且尚未安裝依賴，導致 [`.github/workflows/deploy.yml`](file:///Users/liuyunchung/Documents/Antigravity%20Project/Game_SUDOKU/.github/workflows/deploy.yml#L31) 的 `npm ci` 無法通過。
   - 修補：執行 `npm install` 產生鎖定檔並納入版控（同步確認 GitHub Actions 能正常執行 `npm ci`）。
2. **維持 `/sweet-sudoku/` 部署路徑**：
   - 保留 [`vite.config.ts`](file:///Users/liuyunchung/Documents/Antigravity%20Project/Game_SUDOKU/vite.config.ts#L6-L20) 中的 `base: '/sweet-sudoku/'`、PWA `scope: '/sweet-sudoku/'` 與 `start_url: '/sweet-sudoku/'`，對應名為 `sweet-sudoku` 的 GitHub repository。
3. **補齊 PWA 與 iOS App Icons**：
   - 現況：`public/` 目錄與圖示皆尚未建立，Manifest 未宣告 `icons`，[`index.html`](file:///Users/liuyunchung/Documents/Antigravity%20Project/Game_SUDOKU/index.html) 亦缺少 `apple-touch-icon`。
   - 修補：新增 `public/icons/icon-192.png`、`public/icons/icon-512.png`、`public/icons/icon-maskable-512.png`、`public/icons/apple-touch-icon.png`（180×180 PNG，因 iOS 不支援 SVG 作為主畫面圖示）與 `public/favicon.svg`，並於 `vite.config.ts` 與 `index.html` 正確宣告。
4. **實作非侵入式 PWA 更新提示條（`registerType: 'prompt'`）**：
   - 現況：`vite.config.ts` 設為 `registerType: 'prompt'`，但尚無接手更新事件的 UI，若不處理會讓玩家永遠停留在舊版快取。
   - 修補：建立 `PwaUpdateBanner.tsx` 使用 `virtual:pwa-register/react`（`useRegisterSW`），偵測到新版時於螢幕邊緣顯示可忽略的膠囊通知（「發現新甜點版本 🍰・立即更新 / 稍後」），**絕不打斷進行中的棋局**。
5. **修正 [`index.html`](file:///Users/liuyunchung/Documents/Antigravity%20Project/Game_SUDOKU/index.html#L7) Viewport 無障礙設定**：
   - 移除 `user-scalable=no` 與 `maximum-scale=1.0`，改以 CSS `touch-action: manipulation`（[`theme.css`](file:///Users/liuyunchung/Documents/Antigravity%20Project/Game_SUDOKU/src/styles/theme.css#L29) 已具備）防止快速雙擊放大，同時保留瀏覽器縮放無障礙性。

---

## 7. 建議程式碼目錄結構

```text
Game_SUDOKU/
├── .github/workflows/deploy.yml      # GitHub Pages CI/CD
├── docs/
│   └── SPEC.md                       # 本規格書與實作藍圖
├── public/
│   ├── favicon.svg
│   └── icons/
│       ├── apple-touch-icon.png      # 180x180 iOS 主畫面圖示
│       ├── icon-192.png
│       ├── icon-512.png
│       └── icon-maskable-512.png
├── src/
│   ├── engine/
│   │   ├── types.ts                  # Difficulty, Cell, Puzzle, GradeResult 等核心型別
│   │   ├── constants.ts              # PEERS, ROWS, COLS, BOXES 查找表
│   │   ├── prng.ts                   # FNV-1a + Mulberry32 決定性亂數
│   │   ├── solver.ts                 # 位元遮罩 MRV 解題器 & 唯一解驗證
│   │   ├── grader.ts                 # 人類邏輯技巧解題器與 4 難度評級
│   │   ├── generator.ts              # 終盤生成、挖洞出題與每日出題
│   │   ├── conflicts.ts              # 即時規則衝突、數字計數、完成線段偵測
│   │   ├── worker.ts                 # Vite Module Worker 題目預產
│   │   └── puzzlePool.ts             # 題庫預產池與降級處理
│   ├── store/
│   │   ├── gameStore.ts              # 雙欄位對局狀態、Undo/Redo、檢查錯誤、計時暫停
│   │   ├── metaStore.ts              # 統計、每日打卡歷史、甜點圖鑑解鎖
│   │   ├── settingsStore.ts          # 主題、音效與手感偏好設定
│   │   └── storage.ts                # localStorage 版本化安全讀寫工具
│   ├── data/
│   │   ├── desserts.ts               # 24 款甜點定義（難度分組、名稱、小語、SVG）
│   │   └── dessertIcons.tsx          # 24 款原創手繪可愛 SVG 元件
│   ├── audio/
│   │   └── sound.ts                  # Web Audio API 合成音效引擎
│   ├── components/
│   │   ├── TopBar.tsx                # 頂部狀態列（難度、計時、暫停、導覽）
│   │   ├── SudokuBoard.tsx           # 9×9 棋盤、線段完成波紋、暫停遮罩
│   │   ├── SudokuCell.tsx            # 單格（數字 / 3×3 筆記 / 衝突與檢查標記）
│   │   ├── ActionBar.tsx             # 復原 / 重做 / 擦除 / 筆記 / 檢查錯誤
│   │   ├── NumberPad.tsx             # 1–9 數字鍵盤、剩餘計數與鎖定連填開關
│   │   ├── HomeModal.tsx             # 開局 / 模式選擇（4 難度＋每日挑戰入口）
│   │   ├── DailyCalendarModal.tsx    # 每日甜點挑戰月曆打卡與補玩
│   │   ├── AlbumModal.tsx            # 24 款甜點收集圖鑑與統計摘要
│   │   ├── SettingsModal.tsx         # 主題（跟隨系統/奶油草莓/夜間可可）與偏好
│   │   ├── VictoryModal.tsx          # 過關撒花動畫與解鎖甜點卡片展示
│   │   └── PwaUpdateBanner.tsx       # PWA 新版非侵入式更新提示
│   ├── styles/
│   │   ├── theme.css                 # 雙主題 CSS 變數與基礎樣式
│   │   └── animations.css            # 填數彈跳、完成掃光、慶祝動畫
│   ├── App.tsx
│   └── main.tsx
└── tests/
    ├── engine/                       # solver / grader / generator / conflicts / prng 測試
    ├── store/                        # gameStore / metaStore / non-spoiler 不變量測試
    └── e2e/                          # Playwright iPhone 直向/橫向 & iPad E2E 測試
```

---

## 8. 分階段實作藍圖與驗收標準

| 階段 | 工作項目 | 驗收標準（Definition of Done） |
| :--- | :--- | :--- |
| **Phase 0.5**<br>環境與 PWA 缺口修補 | 執行 `npm install` 產生 `package-lock.json`；補齊 PNG/SVG 圖示；修正 `index.html` viewport 與 `apple-touch-icon`；設定 `vite.config.ts` manifest icons。 | `npm run lint`、`npm run test`、`npm run build` 全數通過；產出的 `dist/manifest.webmanifest` 含完整 icons。 |
| **Phase 1**<br>數獨核心引擎與預產池 | 實作 `prng`、`solver`、`grader`、`generator`、`conflicts`、`worker`、`puzzlePool` 與完整 Vitest 單元測試。 | 4 種難度皆保證 `countSolutions === 1` 與純邏輯可解（專家級不靠猜測）；同日期 `generateDailyPuzzle` 100% 一致；專家題在有預產池時開啟 < 50ms。 |
| **Phase 2**<br>狀態管理與持久化 | 實作 `storage`、`gameStore`、`metaStore`、`settingsStore` 與對局單元測試。 | 填數自動清筆記＋Undo 完整還原筆記；`freeGame` 與 `dailyGame` 雙存檔互不覆蓋；所有行為遵守無劇透不變量；損毀 JSON 可安全恢復。 |
| **Phase 3**<br>核心棋盤 UI 與雙主題 | 實作 `TopBar`、`SudokuBoard`、`SudokuCell`、`ActionBar`、`NumberPad`、鍵盤快捷鍵、暫停遮罩、奶油草莓／夜間可可雙主題與 Rwd 版面。 | iPhone 直向／橫向與 iPad 下無頁面捲動且觸控熱區 ≥ 44px；鎖定數字連填、筆記模式與「檢查錯誤」運作正確；深淺主題對比度清晰。 |
| **Phase 4**<br>每日挑戰、圖鑑、音效與 PWA | 實作 `HomeModal`、`DailyCalendarModal`、24 款 SVG `AlbumModal`、`VictoryModal`、統計頁、`sound.ts` 音效、動畫與 `PwaUpdateBanner`。 | 過關正確解鎖對應難度甜點卡片並寫入統計；每日月曆可正確打卡與補玩；Web Audio 於靜音時完全不出聲；PWA 更新橫幅不中斷對局。 |
| **Phase 5**<br>整合與 E2E 驗證 | 撰寫並執行 Playwright E2E 測試（涵蓋 iPhone 直向、iPhone 橫向、iPad），涵蓋開局、填數、筆記、鎖定連填、衝突高亮、檢查錯誤、雙存檔切換與過關流程。 | `npm run lint`、`npm run test`、`npm run build`、`npm run test:e2e` 全部零錯誤通過。 |

---

## 9. 關鍵技術風險與防護對策

1. **專家級題目即時生成耗時過長**：
   - **對策**：透過 `worker.ts` ＋ `puzzlePool.ts` 在閒置時預先產出各難度題目；生成器內建重試上限與時間保護，必要時以等價變換（數字與行列宮重排）快速補充，避免主執行緒卡頓或頁面無回應。
2. **不慎在 UI 或狀態中洩漏答案（違反無劇透原則）**：
   - **對策**：將 `solution` 隔離於引擎／檢查流程內，數字鍵剩餘數、已完成狀態、衝突檢測、過關判斷一律只讀取當前盤面 `grid`，並於 Vitest 撰寫自動化檢查確保「盤面填錯 9 個同數字時不顯示已完成、盤面填滿但有衝突時不判過關」。
3. **iOS Safari PWA 常見相容問題**：
   - **對策**：使用 `100dvh` 搭配 `env(safe-area-inset-*)` 解決動態工具列裁切；使用實體 180×180 PNG `apple-touch-icon`；在首次點擊手勢解鎖 `AudioContext`；監聽 `visibilitychange` 自動暫停計時器防止背景偷跑時間。
4. **每日挑戰覆蓋自由模式進度**：
   - **對策**：在 Store 與 `localStorage` 層明確拆分為 `active-free` 與 `active-daily` 兩套獨立狀態，並納入 Playwright E2E 測試案例驗證來回切換不會遺失各自盤面。
