# 学びと気づき

## BottomSheet の hidden コンテンツと Testing Library

### 問題
`findAllByText("就寝")[0]` のクリックで `handleOpenDailyDrawer` が呼ばれなかった。

### 根本原因
BottomSheet は閉じているときも children を DOM に保持する実装だった（CSS の `visibility: hidden` + `translateY(100%)` でアニメーション対応）。
Testing Library の `findAllByText` はデフォルト `hidden: false` だが、jsdom 環境では `visibility: hidden` の要素が `isVisible` チェックを通過してしまう場合がある。
そのため、閉じた CreateSheet（BottomSheet）内の activity type ボタン `<span>就寝</span>` が `findAllByText("就寝")` で返され、DOM 順の先頭に来ることがある。

### 修正
BottomSheet に `mounted` state を追加し、`open=false` から 350ms 後に children をアンマウント。閉じた BottomSheet のコンテンツが DOM に残らなくなり、テストでの意図しない要素取得を防止。

### 副次的な修正
- `empty-day.tsx` で `onOpenDailyDrawer` が関数シグネチャで destructure されていないバグを修正（TypeScript エラー + 実行時 ReferenceError の原因）。
- フルラン時の CPU 競合によるテスト速度低下に対して `asyncUtilTimeout: 5000ms`・`testTimeout: 15000ms` を設定。

## 要件ファイルはタスク中に変化しうる（staged と unstaged WIP の区別）

### 気づき
設計反映タスクの最中、`requirements.md` が `MM`（ステージ済み変更＋未ステージ変更が同居）になっていた。
ユーザーは「ステージした変更を反映して」と指示。未ステージ側はさらに大きく拡張された **作業中（WIP・未完成・空箇条書きあり）** の内容だった。

### 教訓
- 設計反映の前後で **対象ファイルの working-tree を再確認**する。途中でユーザーが編集していることがある。
- 「ステージした変更」を反映する指示なら、`git diff --staged` を基準にする。未ステージの WIP は勝手に取り込まない（未完成・矛盾を含みうる）。
- L番号参照は staged 版に対して付けたものが working-tree（unstaged 込み）とズレる。可能なら §節 参照を主に使う。
- 反映対象がどの版かを成果物・報告で明示し、未反映の WIP があれば必ず伝えて指示を仰ぐ。

## 時刻の「表示」と「保存」のタイムゾーン規約は必ず揃える

### 問題
デイリードロワーで、入力した時刻が保存されない/書き換わる（JST で 9 時間ずれる）。

### 根本原因
`daily-drawer.tsx` の時刻往復が **表示=ローカル / 保存=UTC** で不整合だった。
- 表示: `formatTime`（`Date.getHours()` ＝ローカル時刻）。
- 保存: `applyTimeToIso` が `setUTCHours()`（UTC）を使用。
JST(UTC+9) では入力「07:00」が「16:00」で保存されていた。

### 修正
`applyTimeToIso` を `setHours()`（ローカル）に統一。さらに終了時刻の基準日に
開始時刻ではなく**終了境界自身の日付（`endedAt`）**を使うよう修正（日跨ぎデイリー対策）。

### 注意（コードベースの時刻規約が混在している）
- `formatTime` / `toDatetimeLocalInput` / `fromDatetimeLocalInput`: **ローカル時刻**基準。
- placement-preview（activity-drawer 内 `toHHMM`）: `iso.slice(11,16)` で **UTC 文字列切り出し**。
  → このため統合テストは「`08:00Z` → `08:00`」を期待しており、UTC 前提のように見えるが、
    実際は vitest はマシンの TZ（この環境/ユーザー環境は JST）で動作している。
- 時刻系の変更時は「表示と保存で同じ規約か」を必ず確認する。テストは制御 state の値だけ見て
  DB 往復を検証しないことがあり、TZ バグをすり抜ける（回帰テストは DB を `formatTime` で読み戻して検証）。

## 統合テストの DatabaseClosedError（並列フルランで無関係テストを巻き込む）

### 問題
単独では通る `activity-placement` が、フルランでのみ失敗。原因は `start-day` テストの
fire-and-forget な起床フローが、テスト終了後（DB 削除後）に発火し
`DatabaseClosedError`（未処理リジェクト）になっていた。`setup.ts` の `window`
レベル `unhandledrejection` 抑制は Node の process レベルのリジェクトには効かない。

### 修正
`test-db.ts` の `cleanupTestDb` で、DB 削除前に保留中の非同期処理を数 tick 排出して沈静化。
