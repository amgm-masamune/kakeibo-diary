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
│ ◆ デイリーダッシュボード（下部）      │
│   ┌ デイリーあり ────────────┐ │
│   │ 28  火曜日  2026-05-28          │ │ ← 日付（大きめ）TC-DDB-04
│   │ [日記タイトル/本文 …]  ← tap   │ │ ← tap でデイリードロワー TC-DDB-05
│   │ 🌅 06:30 起床 → 🌙 24:00 就寝 ← tap│ ← tap でデイリードロワー TC-DDB-06
│   │ 支出割合 ▰▰▰▱▱  ¥3,200         │ │ ← 1日の支出割合 TC-DDB-04
│   └────────────────────────┘ │
│   ┌ デイリーなし ────────────┐ │
│   │ この日の記録はまだありません    │ │ ← TC-DDB-02
│   │ [ 記録をはじめる ]              │ │ ← TC-DDB-03
│   └────────────────────────┘ │
└────────────────────────────────┘
```

```mermaid
flowchart TD
  A["デイリーダッシュボード（カレンダーカード下部・常設 TC-DDB-01）"] --> B{"その日の Daily あり?"}
  B -- なし --> C["『この日の記録はまだありません』(TC-DDB-02)<br/>＋『記録をはじめる』(TC-DDB-03)"]
  C --> C2["startDailyForDate → デイリードロワーを開く"]
  B -- あり --> D["日付（大）/日記/起床・就寝/支出割合 を表示 (TC-DDB-04)"]
  D --> E["日記 tap (TC-DDB-05) / 起床・就寝 tap (TC-DDB-06)"]
  E --> F["デイリードロワーを開く"]
```

現状 `app/page.tsx` は `data.daily &&` のときだけ `DailySummary` を描画している。これを **常に描画**し、内部で empty 表示を出すよう変更（TC-DDB-01）。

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
| 日記（タイトル/本文） | デイリードロワーを開く | TC-DDB-05 |
| 起床/就寝時刻 | デイリードロワーを開く | TC-DDB-06 |
| 「記録をはじめる」 | `startDailyForDate(focusedDate)` → デイリードロワー | TC-DDB-03 |

デイリードロワーは新 atom `dailyDrawerAtom`（`{ dailyId }` or `{ date }`）で開く。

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
- 日記 = `Daily.body`（既存 `updateDailyBody`）。
- 睡眠が無ければ点線プレースホルダ。タップで「就寝/起床を記録」フロー（[02 §6.3](./design-02-business-rules.md)）。
- 保存タイミング・ロールバックはアクティビティドロワーと同じ仕組み（DrawerSession / デバウンス）を流用。

### 2.3 タイムラインの起床/就寝からの起動（TC-DDB-11）

タイムライン上の起床/就寝マーカー（`components/timeline/event-marker.tsx`）タップ → 同じデイリードロワーを開く。

---

## 3. タイムライン（TC-TML / TC-TLB / TC-PRJ / TC-RPL）

基準: `components/timeline/timeline.tsx` と `lib/domain/timeline-plan.ts`。

### 3.1 当日の自動スクロール（TC-TML-01/02）

- 条件: フォーカス中デイリーが **未終了**（`daily.endedAt === null`）かつ当日（`daily.date === todayYmd()`）。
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
│            [  🌙 就寝  ]                 │ ← 就寝ボタン TC-TLB-05
└──────────────────────────────┘
```

- プリセット帯: 横スクロール（`overflow-x-auto` + スナップ）。ファーストビュー3件程度（TC-TLB-03）。詳細は [05](./design-05-activity-presets.md)。
- プリセットタップ → `drawerIntentAtom = { mode:"create", preset }`（TC-TLB-04）。
- 「就寝」ボタン → `drawerIntentAtom = { mode:"createSleep" }`（TC-TLB-06）。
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

## 4. 画面遷移とコンポーネント対応

| 機能 | コンポーネント | 状態 |
| --- | --- | --- |
| デイリー画面 | `app/page.tsx` | 既存改修 |
| ダッシュボード | `components/daily/daily-summary.tsx` | 改修（empty 表示・支出割合・タップ） |
| デイリードロワー | `components/drawer/daily-drawer.tsx` | 新規 |
| タイムライン | `components/timeline/timeline.tsx` | 改修（自動スクロール・子ラベル・進行中） |
| タイムライン最下部 | `components/timeline/timeline-footer.tsx` | 新規 |
| プリセット帯 | `components/timeline/preset-strip.tsx` | 新規（[05](./design-05-activity-presets.md)） |
| 編集ドロワー | `components/drawer/activity-drawer.tsx` | 全面改修（[03](./design-03-drawer.md)） |

---

## 5. デザイン規約（既存踏襲）

- デザイントークンは `app/globals.css` の CSS 変数 + `tailwind.config.ts`（README 参照）。新色（警告オレンジ・リップル）は両方に追加。
- 既存テーマ「Semi Flat / 強弱（面積・色・サイズ）のメリハリ」を踏襲。
- Storybook 併設（`*.stories.tsx`）。新規コンポーネントは Story を作る（README 規約）。

---

## 6. このファイルが対応するテストケース

- TC-DDB-01〜06（ダッシュボード）: §1
- TC-DDB-07〜11（デイリードロワー）: §2
- TC-TML-01/02（自動スクロール）: §3.1
- TC-TLB-01〜07（最下部・就寝・FAB制限）: §3.2, §3.3
- TC-PRJ-02〜07（プロジェクトラベル）: §3.4
- TC-RPL-01/02（進行中ボタン）: §3.5
