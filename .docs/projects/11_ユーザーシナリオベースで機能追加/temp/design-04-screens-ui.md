# 設計 04 — 画面・UI

> 関連: [01 ドメインモデル](./design-01-domain-model.md) / [02 ビジネスルール](./design-02-business-rules.md) / [03 ドロワー](./design-03-drawer.md) / [05 プリセット](./design-05-activity-presets.md)

ドロワーは [03](./design-03-drawer.md) に分離。本ファイルは **デイリー画面・ダッシュボード・デイリードロワー・タイムライン** を扱う。基準画面は `apps/kakeibo-diary-pwa/app/page.tsx`。

---

## 1. デイリーダッシュボード（TC-DDB-01〜06）

カレンダーカード（`app/page.tsx` のヘッダーカード）下部に常設。既存 `components/daily/daily-summary.tsx` を拡張し、デイリー有無で表示を切替える。

### 1.1 構成

```
┌── カレンダーカード ───────────────┐
│ MonthHero                              │
│ WeekStrip / MonthCalendar              │
│ ─────────────────────────────  │
│ ◆ デイリーダッシュボード（下部・常設） │
│   ┌ デイリーあり ────────────┐ │
│   │ 28  火曜日  2026-05-28          │ │ ← 日付（大きめ）TC-DDB-04 ※範囲なら 05-28〜29
│   │ [日記本文（複数行）…]  ← tap   │ │ ← tap でデイリードロワー TC-DDB-05/13
│   │ ※日記なしの場合「まだ日記はありません」(半透明) ← tap でも同様  │
│   │ 🌅 06:30 起床 → 🌙 24:00 就寝 ← tap│ ← tap でデイリードロワー TC-DDB-06
│   │ 支出割合 ▰▰▰▱▱  ¥3,200         │ │ ← 1日の支出割合 TC-DDB-04
│   └────────────────────────┘ │
│   ┌ デイリーなし（EmptyDay）───────┐ │
│   │ 28  火曜日  2026-05-28          │ │ ← 日付（大きめ）TC-DDB-02
│   │ [📅] 05/28（火）               │ │ ← タップ → §4 起床フロー TC-DDB-02
│   │ この日の記録はまだありません    │ │ ← 同上
│   │ [ 🌅 1日を始める（起床） ]      │ │ ← 同上 TC-DDB-03 / TC-DAC
│   │ --:-- 起床 → --:-- 就寝 · 支出合計 ¥0 │ ← 起床就寝・支出合計（固定）
│   └────────────────────────┘ │
└────────────────────────────────┘
```

```mermaid
flowchart TD
  A["デイリーダッシュボード（カレンダーカード下部・常設 TC-DDB-01）"] --> B{"その日付に Daily あり?<br/>(displayStartDate ≤ x ≤ displayEndDate)"}
  B -- なし --> C["日付（大）＋『この日の記録はまだありません』(TC-DDB-02)<br/>＋『1日を始める（起床）』(TC-DDB-03)<br/>＋起床就寝（--:--）・支出合計（¥0）"]
  C --> C2["§4 起床フロー（分岐ダイアログ）→ Daily 作成 → デイリードロワーを開く"]
  B -- あり --> D["日付（大）/日記/起床・就寝/支出割合 を表示 (TC-DDB-04)"]
  D --> E["日記 tap (TC-DDB-05) / 起床・就寝 tap (TC-DDB-06)"]
  E --> F["デイリードロワーを開く"]
```

`app/page.tsx` はカレンダーカード下部で `data.daily` の有無により `DailySummary`（あり）または `EmptyDay`（なし）を描画する（TC-DDB-01）。タイムライン区域は `data.daily || data.allActivities.length > 0` のときのみ表示し、EmptyDay はタイムライン区域には出さない。

- 表示対象の Daily は `focusedDate` を **表示日付範囲に含む**もの（`displayStartDate ≤ focusedDate ≤ displayEndDate`・[02 §6.7](./design-02-business-rules.md)）。日付（大きめ）は範囲が単一日なら 1 日、複数日なら範囲表記。
- empty 状態の「1日を始める（起床）」は §4 の起床フローを発火する（旧 `startDailyForDate` 直呼びは廃止）。

### 1.2 1日の支出割合（TC-DDB-04）

その日の支払いを **カテゴリ（PaymentLabel）別の構成比**として細い帯グラフ + 合計金額で表示する。

```
ratio = カテゴリごとの合計 / その日の総支出
```

- データ源: `data.allActivities` の `payments` を集計（既存 `lib/domain/payment-aggregation.ts` の `sumAmounts` を活用）。
- 総支出 0 の日は帯を出さず「¥0」。
- ※「支出割合」の解釈は [02 §8(5)](./design-02-business-rules.md) の未決事項。本設計はカテゴリ別構成比とする。

### 1.3 タップ領域とアクション

| 要素 | タップ時 | TC |
| --- | --- | --- |
| 日記（本文）or 「まだ日記はありません」 | デイリードロワーを開く | TC-DDB-05 |
| 起床/就寝時刻 | デイリードロワーを開く | TC-DDB-06 |
| 「1日を始める（起床）」（EmptyDay 内） | §4 起床フロー（分岐ダイアログ）→ Daily 作成 → デイリードロワー | TC-DDB-03 / TC-DAC |
| EmptyDay のカレンダーアイコン・メッセージ領域 | §4 起床フロー発火（上記と同一） | TC-DDB-02 / TC-DAC |

> ~~TC-DDB-14（ダッシュボード全体タップ）は廃止~~（【修正】）。  
> 「日記」「起床・就寝時刻」のテキストのみがタップ対象。ダッシュボード全体を `<section>` でラップする onClick は削除。

デイリードロワーは新 atom `dailyDrawerAtom`（`{ dailyId }` or `{ date }`）で開く。

### 1.4 ~~ダッシュボード全体タップ領域（TC-DDB-14）~~ 廃止

~~日記・起床/就寝時刻の個別タップに加え、**カレンダーより下のダッシュボード全域**をタップするとデイリードロワーが開く。~~

【修正】により廃止。ダッシュボードの `<section>` から section レベルの `onClick` / `cursor-pointer` を削除し、日記エリアと起床/就寝ボタンのみがタップ可能。

### 1.5 日記の複数行テキスト表示・空状態（TC-DDB-13）

現行バッジ表示を廃止し、`Daily.body` をテキストで表示する。

- 表示: `white-space: pre-wrap` または改行を `<br>` に変換して複数行描画。
- ダッシュボード内では最大3行に省略（`line-clamp-3`）。全文はデイリードロワー内で表示。
- **日記がない場合（【追加】）**: 日記エリアに「まだ日記はありません」を半透明イタリック（`text-text-tertiary opacity-50 italic`）で表示。タップ時は通常の日記本文と同様にデイリードロワーを開く。

### 1.6 週・月カレンダー日付切替連動（TC-DDB-12）

週/月カレンダーで別日を選択すると、デイリーダッシュボード全体（日付・日記・起床就寝・支出割合/合計）が選択日の内容に切り替わる。

- 既存の `focusedDate` atom に紐づけるだけで実現する。`useDailyDataset(focusedDate)` の返すデータを使えばよく、追加の状態は不要。
- 週→月→日の切替でも `focusedDate` が同一なら表示内容は変わらない（整合性維持）。
- **既知バグ**: 現時点では別の日付をタップしてもタイムライン・デイリーが切り替わらない（`focusedDate` 更新が正しく伝播していない可能性）。実装時に動作確認を行う。

---

## 2. デイリードロワー（TC-DDB-07〜11）

新規 `components/drawer/daily-drawer.tsx`。アクティビティ編集ドロワーとは別。`BottomSheet` を流用。

### 2.1 構成

```
┌─────────────────────────────────┐
│ [×]                                  │
│ ── 睡眠（上部）──                   │
│  前回の睡眠     起床時間 7.5時間     │  ← TC-DDB-07
│  🌙 23:00 就寝 [編集]                │  ← 前回睡眠の編集 TC-DDB-10
│  🌅 06:30 起床 [編集]                │
│  ……（次の睡眠）……                │
│  🌙 24:00 就寝 [編集]  ← 次の睡眠    │  ← TC-DDB-07
│   ┌ 睡眠なしの場合 ──────────┐ │
│   │ ┄┄┄┄ 点線プレースホルダ ┄┄ │ │  ← TC-DDB-09
│   └──────────────────────┘ │
│ ── 日記（その下）──                 │  ← TC-DDB-08
│  [テキストエリア（広い）]            │
│                                       │
│ [キャンセル]                         │
└─────────────────────────────────┘
```

### 2.2 編集対象とロジック

- 「前回の睡眠」= 開始境界 Sleep、「次の睡眠」= 終了境界 Sleep。起床時間 = 起床〜就寝の経過（[02 §6.1](./design-02-business-rules.md)）。
- 起床/就寝時刻の編集 = 対応 Sleep アクティビティの `startedAt`/`endedAt` 更新（`*Tracked` 保存・[03 §5](./design-03-drawer.md)）。
- 就寝時刻が **推定値**（`startedAtEstimated=true`・[01 §2.1](./design-01-domain-model.md)）の場合、その時刻をオレンジ・ハイライトで「推定・要確認」と表示。編集すると解除（§4.3）。
- 日記 = `Daily.body`（既存 `updateDailyBody`）。
- **表示日付範囲の編集（TC-DLY-02）**: `displayStartDate`/`displayEndDate` を編集できる日付範囲ピッカーを置く（[02 §6.7](./design-02-business-rules.md)）。既定は単一日（21時ルール初期値）。
- 睡眠が無ければ点線プレースホルダ。タップで「就寝/起床を記録」フロー（[02 §6.3](./design-02-business-rules.md)）。
- 保存タイミング・ロールバックはアクティビティドロワーと同じ仕組み（DrawerSession / デバウンス）を流用。

### 2.3 タイムラインの起床/就寝からの起動（TC-DDB-11）

タイムライン上の起床/就寝マーカー（`components/timeline/event-marker.tsx`）タップ → 同じデイリードロワーを開く。

---

## 3. タイムライン（TC-TML / TC-TLB / TC-PRJ / TC-RPL）

基準: `components/timeline/timeline.tsx` と `lib/domain/timeline-plan.ts`。

### 3.0 タイムライン最小高さ（TC-TML-03）【追加】

`components/timeline/timeline.tsx` のルート `div` に `minHeight: "33.333dvh"` を設定し、常に画面の下 1/3 がタイムラインエリアで埋まるようにする。

- 実装: `style={{ ..., minHeight: "33.333dvh" }}`
- 意図: アクティビティが少ない日でもタイムラインが画面下部まで伸び、視覚的な安定感を与える。

### 3.1 当日の自動スクロール（TC-TML-01/02）

- 条件: フォーカス中デイリーが **未終了**（`daily.endedAt === null`）かつ当日（`displayStartDate ≤ todayYmd() ≤ displayEndDate`）。
- 挙動: 初回表示時に最下部（最後のアクティビティ）へスクロール。
- 実装: `Timeline` に `autoScrollToBottom: boolean` を渡し、`useEffect` で最終カードへ `scrollIntoView({ block: "end" })`。日付変更（`dateKey`）ごとに1回だけ。
- 終了済み/過去日はスクロールしない（TC-TML-02）。

### 3.2 タイムライン最下部（TC-TLB-01〜06）

最下部（少しスクロールして見える位置）に新コンポーネント `components/timeline/timeline-footer.tsx` を置く。

```
┌── タイムライン最下部 ─────────────┐
│ よく使う:  [☕コーヒー][🚶移動][🍚食事] ▸ │ ← プリセット帯, 横スワイプ TC-TLB-01,03
│           （ファーストビュー3つ程度）   │
│ [ + プリセット追加 ]                     │ ← TC-TLB-02
│                                          │
│        [  🌙 1日を終える（就寝） ]        │ ← 就寝ボタン TC-TLB-05（文言 L30）
└──────────────────────────────┘
```

- プリセット帯: 横スクロール（`overflow-x-auto` + スナップ）。ファーストビュー3件程度（TC-TLB-03）。詳細は [05](./design-05-activity-presets.md)。
- プリセットタップ → `drawerIntentAtom = { mode:"create", preset }`（TC-TLB-04）。
- 「1日を終える（就寝）」ボタン → `drawerIntentAtom = { mode:"createSleep" }`（TC-TLB-06・[02 §6.5](./design-02-business-rules.md)）。
- このフッターは `app/page.tsx` のタイムライン直後に配置。

### 3.3 FAB の制限（TC-TLB-07）

`components/nav/Fab.tsx` の `+` → `{ mode:"create" }`。作成ドロワーの種類グリッドから `isSleep` を除外（[02 §6.6](./design-02-business-rules.md)）。起床種類は出さない。就寝は専用ボタンのみ。

### 3.4 プロジェクトラベル（TC-PRJ-02〜07）

`lib/domain/timeline-plan.ts` を [02 §4.2](./design-02-business-rules.md) の規則で再実装:

- root/子を問わず、各アクティビティの直前に「直接プロジェクト先頭」のラベルを出す。
- 連続同一プロジェクトはヘッダ1つに集約。
- 継承のみのアクティビティはラベルを出さない。
- 描画は既存 `components/timeline/project-heading.tsx` を流用（子の直前にも出せるよう呼び出し位置を調整）。

### 3.5 進行中ボタン（TC-RPL-01/02）

- 進行中（`endedAt === null`）アクティビティのカード（`components/timeline/activity-card.tsx`）に「進行中」バッジを **常時リップル**で表示。
  - 実装: 疑似要素 + `@keyframes ripple`（globals.css に追加）。`prefers-reduced-motion` で停止。
- 「進行中」バッジ/カードのタップ → `{ mode:"edit", activityId }`（TC-RPL-02）。

---

## 4. 「1日を始める（起床）」フロー（TC-DAC-01〜09）

[requirements.md](../requirements.md) L24-38 の【追加】。**起床・デイリー開始の導線は 1 本**に統合する（ユーザー確認済み）。旧設計の「記録を開始」「記録をはじめる」「起床ボタン」「デイリーアクティビティ（先頭の特殊アクティビティ）」は **廃止**し、デイリー（境界）の作成として表現する。ロジックは [02 §6.4](./design-02-business-rules.md)。

### 4.1 ボタンの表示位置と条件

```
┌── デイリー画面 ───────────────────┐
│ カレンダーカード（ダッシュボード）       │
│   この日の記録はまだありません            │ ← デイリーなし TC-DDB-02
│   [ 1日を始める（起床） ]   ← TC-DAC-01   │ ← 文言 L30
│ ─────────────────────────────  │
│ タイムライン（空）                       │
└────────────────────────────────┘
```

- **表示条件**: `focusedDate` を表示範囲に含む Daily が **無い**（`displayStartDate ≤ focusedDate ≤ displayEndDate` を満たす Daily が存在しない）。＝ その日付のデイリーが空（ユーザー確認: 「その日付のデイリーが無い（空）時のみ」）。
- **表示位置**: ダッシュボード（カレンダーカード下部）の empty 状態（§1.1）。タイムライン側には別途ボタンを置かない（導線一本化）。
- デイリーが作成されたら非表示（TC-DAC-03）。

### 4.2 タップ時の分岐ダイアログ（TC-DAC-04〜08）

「前回の就寝の有無」= **最新の Sleep アクティビティが未完了（`endedAt === null`）か**で分岐する（[02 §6.4](./design-02-business-rules.md)）。

```mermaid
flowchart TD
  A["『1日を始める（起床）』タップ"] --> B{"最新 Sleep が未完了?"}
  B -- "あり(未完了)" --> P["『前回の就寝（{時刻}）から起床します。』"]
  P --> P1["[はい] → 最後の就寝を起床完了し開始境界に"]
  P --> P2["[別の就寝から起床] → 新規 Sleep で起床<br/>(最後の就寝から24h以内は非表示・L37)"]
  P --> P3["[キャンセル] → 何もしない"]
  B -- "なし(完了/睡眠なし)" --> SleepCheck{"Sleep が1件でも存在?"}
  SleepCheck -- "睡眠なし(初回等)" --> AutoCreate["ダイアログなし: 就寝未確定 Sleep を自動作成<br/>(就寝=起床-6h・推定ハイライト)"]
  SleepCheck -- "完了済みの睡眠が存在" --> Q["『前回の1日（{日付}）の就寝がありません。作成しますか？』"]
  Q --> Q1["[昨日の睡眠を作成する] → 前回デイリー末尾に就寝未確定 Sleep<br/>(就寝=起床-6h・推定ハイライト)"]
  Q --> Q2["[別の睡眠を作成する] → 就寝未確定 Sleep を新規(前回デイリー不変)"]
  P1 --> Z["新 Daily 作成(開始境界=wake)→デイリードロワーを開く"]
  P2 --> Z
  AutoCreate --> Z
  Q1 --> Z
  Q2 --> Z
```

- 確認ダイアログは `AlertDialog` 相当（既存 UI コンポーネントを流用）。
- **Sleep が1件も存在しない場合**（初回等）はダイアログを出さず、即座に就寝未確定 Sleep を自動作成してデイリーを開始する（TC-DAC-07-auto）。
- 「別の就寝から起床」は **最後の就寝から24時間以内のときは選択肢を出さない**（TC-DAC-06・L37）。
- ダイアログ「キャンセル」では DB 変更を行わない（または `*Tracked` でロールバック）。

### 4.3 推定就寝時刻のハイライト（TC-DAC-08）

「前回の就寝なし」分岐で作成される Sleep は就寝時刻（`startedAt`）が **起床の6時間前**で暫定自動入力され、`startedAtEstimated=true`（[01 §2.1](./design-01-domain-model.md)）。

- デイリードロワーの該当就寝時刻フィールドを **オレンジ・ハイライト**（既存の更新箇所点滅 TC-AAB-11 と同系統トークン。[03 §6](./design-03-drawer.md)・§6 デザイン規約）で「推定値・要確認」と示す。
- ユーザーが就寝時刻を編集すると `startedAtEstimated=false` となりハイライト解除。
- トースト通知は使わない（フィールド隣接のハイライトで「どこが推定か」を明示）。

### 4.4 作成後の挙動（TC-DAC-09）

- 作成された Daily の `displayStartDate`/`displayEndDate` は 21時ルールで初期化（[02 §6.7](./design-02-business-rules.md)）。
- 作成後、そのデイリーで **デイリードロワー**（§2）を開く（TC-DDB-03 と同一挙動）。
- 境界変更（前回 Sleep の起床完了等）の pre-image は `*Tracked` 保存で退避し、ドロワー/ダイアログのキャンセルでロールバック可能（[03 §4-§5](./design-03-drawer.md)）。

### 4.5 ドメイン/DB 関数

- `initialDisplayDate(now)`: 21時ルールで表示日付を返す純関数（[02 §6.7](./design-02-business-rules.md)）。
- `startDayByWakeUp({ branch, sleepId?, at }, session)`: 分岐に応じて Sleep の起床完了/新規作成と Daily 作成を行う DB 関数（`lib/db/dailies.ts`）。`session` に pre-image を退避。
- `addStandaloneSeparator(at)`: 睡眠を伴わない明示区切り（L21）専用に限定して残す。

---

## 5. 画面遷移とコンポーネント対応

| 機能 | コンポーネント | 状態 |
| --- | --- | --- |
| デイリー画面 | `app/page.tsx` | 既存改修 |
| ダッシュボード（デイリーあり） | `components/daily/daily-summary.tsx` | 改修（支出割合・複数行日記・日記空プレースホルダ・表示日付範囲） |
| ダッシュボード（デイリーなし） | `components/daily/empty-day.tsx` | 改修（日付（大きめ）追加・起床就寝・支出合計セクション追加） |
| 起床フロー（分岐ダイアログ） | `components/daily/start-day-dialog.tsx`（新規） | 「1日を始める（起床）」の確認ダイアログ（§4.2） |
| デイリードロワー | `components/drawer/daily-drawer.tsx` | 新規（睡眠編集・日記・表示日付範囲編集・推定就寝ハイライト） |
| タイムライン | `components/timeline/timeline.tsx` | 改修（自動スクロール・子ラベル・進行中） |
| タイムライン最下部 | `components/timeline/timeline-footer.tsx` | 新規 |
| プリセット帯 | `components/timeline/preset-strip.tsx` | 新規（[05](./design-05-activity-presets.md)） |
| 編集ドロワー | `components/drawer/activity-drawer.tsx` | 全面改修（[03](./design-03-drawer.md)） |

> 旧 `components/timeline/wake-up-button.tsx`・`empty-day.tsx` の「記録を開始」ボタンは廃止（起床導線をダッシュボードの「1日を始める（起床）」に一本化）。空タイムライン自体の表示（アクティビティ0件のプレースホルダ）は残してよい。

---

## 6. デザイン規約（既存踏襲）

- デザイントークンは `app/globals.css` の CSS 変数 + `tailwind.config.ts`（README 参照）。新色（警告オレンジ・リップル）は両方に追加。
- 既存テーマ「Semi Flat / 強弱（面積・色・サイズ）のメリハリ」を踏襲。
- Storybook 併設（`*.stories.tsx`）。新規コンポーネントは Story を作る（README 規約）。

---

## 7. このファイルが対応するテストケース

- TC-DDB-01〜06（ダッシュボード基本）: §1
- TC-DDB-12（カレンダー日付切替連動）: §1.6
- TC-DDB-13（日記複数行テキスト）: §1.5
- TC-DDB-14（ダッシュボード全体タップ）: §1.4
- TC-DDB-07〜11（デイリードロワー）: §2
- TC-DLY-01/02（表示日付の21時ルール・範囲編集）: §1.1, §2.2
- TC-TML-01/02（自動スクロール）: §3.1
- TC-TLB-01〜07（最下部・就寝「1日を終える（就寝）」・FAB制限）: §3.2, §3.3
- TC-PRJ-02〜07（プロジェクトラベル）: §3.4
- TC-RPL-01/02（進行中ボタン）: §3.5
- TC-DAC-01〜09（「1日を始める（起床）」フロー・分岐・推定就寝）: §4
