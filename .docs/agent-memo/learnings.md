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

## §4.1 親包含は「進行中の親」を完了させてはいけない（バグ⑧）

### 問題
「子アクティビティとして作成しても基準（親）が完了してしまう」。要件 L111「子として作る場合、基準となるアクティビティは未完了のまま」に違反。

### 根本原因
`resolveTimeConstraints`（`activity-constraints.ts`）の §4.1 親包含で、
`if (currentEnd !== null && (aEnd === null || currentEnd > aEnd)) nextEnd = currentEnd;`
となっており、**終了時刻を持つ子**を**進行中の親（`endedAt === null`）** に追加すると、
`aEnd === null` の枝で親の終了時刻が子の終了時刻で埋められ、親が完了していた。
（終了時刻なし＝進行中の子の場合は `currentEnd === null` で発火しないため、デフォルト作成では再現しない。）

### 修正
`aEnd !== null` を条件に追加し、**親が既に完了している場合のみ**終了を延長する。
`if (currentEnd !== null && aEnd !== null && currentEnd > aEnd) nextEnd = currentEnd;`
進行中の親は `nextEnd = null` のままとなり、`currentEnd` も null に伝播するため上位祖先も完了しない。
開始時刻の前方拡張（包含）は従来どおり維持。

### 切り分けの教訓
- ドロワーの作成フロー（`activity-drawer.tsx` の `handleSave`）の after/child 分岐は正しく、
  child では `completeActivity` を呼ばない。バグは**配置ロジックではなく時刻制約解決**にあった。
- 「UI 表示の確認だけ」のテスト（TC-AAB-14 は「完了済み」テキストの有無のみ）では DB 状態の
  バグをすり抜ける。**DB の endedAt を読み戻す結合テスト**（TC-ACR-05/06/07）で初めて再現できた。

## start-day の TC-FIX-01 は変更前から flaky（テスト間汚染）

### 気づき
`start-day.integration.test.tsx` の TC-FIX-01（夜起床で「就寝」マーカーが出ない）は、
**ファイル全体実行時に確率的に失敗**する（単独 `-t` 実行では安定して成功）。
`git stash` で変更を戻したベースラインでも 4 回中 3 回失敗し、**変更前から flaky** と確認。

### 原因と注意
先行テスト（TC-DAC 系など）の起床フロー fire-and-forget な非同期書き込みが、
後続テスト（TC-FIX-01）の DB に紛れ込み、余分な「就寝」睡眠アクティビティがマーカーとして
出てしまうレース。`cleanupTestDb` の tick 排出だけでは取り切れていない。
- 無関係な変更でも DB 書き込み数・スケジューリングが変わると顕在化頻度が変動する。
  start-day の TC-FIX-01 単発失敗を見ても、まず**単独実行とベースラインの flaky 性**を疑う。

## 子作成は「空ドラフトを最初から親の子」として作る（§4.2 兄弟衝突の巻き込み回避・新規⑨）

### 問題（実装中に予見・回避）
作成ドロワーは開いた瞬間にロールバック用の空ドラフトを DB に保存する。従来はこれを
**ルート（parentId=null）** として保存し、保存ボタンで初めて配置（親付け）を反映していた。
編集中アクティビティから「子アクティビティを作成」する場合、子の開始時刻は**過去**
（親の開始時刻や最後の子の終了時刻）になりうる。空ドラフトをルート兄弟として過去の開始時刻で
保存すると、`resolveTimeConstraints` の §4.2（兄弟衝突）が発火し、**直前のルート兄弟＝親自身の
終了時刻が空ドラフトの開始時刻まで縮められて親が破壊される**。

### 対策
子作成（`intent.placement === "child"`）では、空ドラフトを**最初から `parentId = anchorId`**
で作成する。こうすると兄弟集合が親配下の既存の子になり、親は祖先（§4.1 包含・進行中は完了させない）
として正しく扱われ、ルート兄弟への巻き込みが起きない。orderIndex も親配下で採番され正しくなる。

### 教訓
- 「開いた瞬間に空ドラフトを書く」設計では、**開始時刻が過去になる導線**を追加するとき
  §4.2 の兄弟衝突を必ず確認する（now 起点の従来導線では最新時刻なので顕在化しない）。
- フォーム値→DB 往復を検証する結合テスト（子の `startedAt`/`parentId` を DB から読み戻す）で
  この種の破壊を捕捉できる。

## 「リアルタイム記録か／過去の記録の追加か」が時刻デフォルトの基本指針

### 気づき
アクティビティ作成の時刻デフォルトは、**進行中（リアルタイム記録）＝現在時刻** /
**完了済み・過去日（過去の記録の追加）＝その記録の範囲基準**、という二分で一貫させると整理しやすい。
- 子作成（新規⑨）: 親が進行中→現在時刻 / 親が完了済み→親の範囲内（子なし＝親開始、子あり＝最後の子の終了）。
- 過去日作成（新規⑩）: 見ているカレンダー日付が今日でない→見ているデイリーの開始時刻。
ドメイン純関数 `computeChildStartedAt` / `computeCreateDefaultStartedAt`（`activity-placement.ts`）に集約。
