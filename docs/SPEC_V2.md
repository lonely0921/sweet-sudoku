# 甜點數獨 Sweet Sudoku v2 — 規格書與實作藍圖

> 版本：v2.0（競品研究與玩家洞察升級版）  
> 前置基準：承接 [`docs/SPEC.md`](file:///Users/liuyunchung/Documents/Antigravity%20Project/Game_SUDOKU/docs/SPEC.md)（v1.0 已完成上線）

---

## 1. 競品洞察與 v2 升級原則

綜合 YouTube 數獨評測頻道 **Smart Hobbies**（*Top Sudoku Mobile App Recommendations*）與三款 App Store 常見競品（**Sudoku.com**、**Sudoku :)**、**Sudoku ◇**）的分析，歸納出以下產品定位取捨：

### 1.1 我們要借鏡的優點
1. **長考護航體驗**（借鏡 *Sudoku :)*）：對局中提供「保持螢幕常亮」開關（Screen Wake Lock API），避免思考困難／專家題時手機自動鎖屏。
2. **純邏輯尾盤減負**（借鏡 *Sudoku ◇*）：尾盤全為唯一餘數（Naked Single）時，提供可選的「✨ 一鍵收尾」快捷按鈕，省去機械式點擊。
3. **專業級標記工具**（借鏡 *Smart Hobbies / SudokuPad*）：提供專家級「馬卡龍格子上色」、多格同時選取（Multi-select）與「角落／中央雙層筆記（Snyder Notation）」，降低高階邏輯鏈的記憶負擔。
4. **社交與長期留存**（借鏡 *Sudoku.com* 與社群生態）：提供「分享同一題挑戰連結（`?p=...`）」讓親友互拚同題時間，並加入每月每日打卡里程碑徽章。
5. **個人化外觀與趣味彩蛋**（借鏡 *Sudoku :) / ◇*）：新增抹茶／藍莓優格甜點色票、圓角餅乾格造型，以及通關解鎖的「甜點圖示盤面」彩蛋。

### 1.2 我們刻意「不」借鏡的部分（守住核心優勢）
- **零廣告與零訂閱彈窗**：維持純淨離線 PWA 體驗。
- **不設 3 次失誤 Game Over、不即時對答案劇透**：維持純行列宮規則衝突高亮與按需「檢查錯誤」。
- **不提供自動代填全盤候選數，不提供揭曉正解提示**：尾盤「一鍵收尾」亦嚴格只執行純 Naked Single 推導，絕不偷看 `solution`。

---

## 2. v2 分階段開發藍圖（4 階段）

| 階段 | 核心項目 | 驗收重點 |
| :--- | :--- | :--- |
| **v2 Phase 1**<br>高 CP 值手感與分享 | ・螢幕常亮開關（Screen Wake Lock API）<br>・純邏輯尾盤「一鍵收尾」（Naked Single Only）<br>・分享／匯入同一題挑戰連結（`?p=...` 與 81 碼） | 不劇透 `solution`；URL 載入後清除 query 避免重整覆蓋進度；跨 3 裝置 E2E 零捲動通過。 |
| **v2 Phase 2**<br>進階解題標記工具 | ・馬卡龍格子上色（3 種柔和色＋清除＋原子 Undo/Redo）<br>・多格選取（Multi-select / 拖曳框選批次填筆記或上色）<br>・雙層筆記模式切換（經典 3×3 / 角落＋中央 Snyder 雙層筆記） | 多格操作與上色皆可完整 Undo/Redo；觸控與滑鼠操作流暢不誤觸。 |
| **v2 Phase 3**<br>外觀主題、里程碑與彩蛋 | ・擴充甜點主題（宇治抹茶、藍莓優格）＋圓角餅乾格樣式<br>・每月每日打卡里程碑（7 天／15 天／全勤主廚徽章）<br>・趣味「甜點圖示盤面」彩蛋模式（1–9 對應 9 種精緻甜點小圖） | 所有主題通過對比度檢查；徽章正確依月曆紀錄計算並持久化。 |
| **v2 Phase 4**<br>v2 總驗收與發布 | ・全套 Vitest 單元測試＋Playwright 3 裝置 E2E 回歸測試<br>・`lint`、`test`、`build`、`test:e2e` 全面綠燈後推送上線 | 既有 v1 存檔與設定無痛升級，不遺失任何玩家進度。 |

---

## 3. v2 Phase 1 詳細技術規格

### 3.1 螢幕常亮（`useWakeLock.ts`）
- 透過標準 `navigator.wakeLock.request('screen')` 實作，不支援該 API 的環境安全降級並於設定介面提示。
- 僅在 `view === 'game'`、`activeGame.status === 'playing'` 且 `settings.keepScreenAwake === true` 時請求常亮。
- 監聽 `visibilitychange`，當頁面切回前景時自動重新取得 Wake Lock；暫停、過關或離開對局時立即釋放。

### 3.2 純邏輯尾盤一鍵收尾（`computeNakedSingleAutoFinish`）
- **無劇透鐵律**：函式簽章僅接收當前盤面 `grid: readonly number[]`（不接收 `solution`）。
- 觸發條件：
  1. 盤面仍有空格，且空格數 `<= 20`。
  2. 全盤零行列宮規則衝突（`analyzeBoard(grid).conflictCells.size === 0`）。
  3. 僅反覆執行 **Naked Single**（某空格排除同行／列／宮已填數字後只剩 1 個合法候選數）即可填滿全部剩餘空格並通過 `isBoardSolved`。
- 操作體驗：條件成立且設定 `autoFinishPrompt === true` 時，棋盤底部中央浮出柔和膠囊「✨ 一鍵收尾（剩 N 格）」，點擊後以單筆原子 `HistoryEntry` 完成剩餘填寫並進入過關流程。

### 3.3 分享／匯入同一題挑戰連結（`shareCode.ts`）
- **編碼格式**：`encodePuzzleCode(givens)` 將連續 `0` 壓縮為 `'a'..'z'`（1–26 個零）搭配 `'1'..'9'`，大幅縮短 URL 長度；`decodePuzzleCode` 同時相容壓縮碼與標準 81 碼（`0` 或 `.`）字串。
- **驗證保護**：`buildSharedPuzzle` 必先驗證 `isValidGrid`、`hasUniqueSolution` 並透過 `gradePuzzle` 評定難度，無效或非唯一解連結一律安全拒絕並顯示友善提示。
- **URL 生命週期**：開啟 `?p=...` 時自動載入為獨立挑戰並立即以 `history.replaceState` 清理網址參數，確保後續遊玩按重新整理時從本地存檔續玩而非重開。
