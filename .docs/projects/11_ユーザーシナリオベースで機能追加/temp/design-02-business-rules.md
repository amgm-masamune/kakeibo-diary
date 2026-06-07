# 設計 02 — ビジネスルール

> 関連: [01 ドメインモデル](./design-01-domain-model.md) / [03 ドロワー](./design-03-drawer.md) / [04 画面・UI](./design-04-screens-ui.md) / [05 プリセット](./design-05-activity-presets.md)

本ファイルは UI に依存しない **ロジック・ルール** を定義する。実装は主に `apps/kakeibo-diary-pwa/lib/domain/` と `lib/db/` に置く。

---

## 1. 既存ルールの再掲（変更しない）

`apps/kakeibo-diary-pwa/lib/domain/activity-constraints.ts` の時刻制約は維持する。

- **§4.1 親包含**: 子の時刻が親をはみ出す場合、親を自動拡張（`resolveTimeConstraints`）。
- **§4.2 兄弟衝突**: 直前兄弟と重なる場合、直前兄弟の `endedAt` を新規の `startedAt` まで縮める。
- 時刻制約（`resolveTimeConstraints`）はそのまま維持。

新ルールはこれらの **上に積む**。配置確定後は必ず `resolveTimeConstraints` を通す。

> **変更（L24-119）**: デイリーは **境界（Separator）エンティティを参照**する（`startSeparatorId`/`endSeparatorId`・[01 §6](./design-01-domain-model.md)）。開始/終了時刻は参照先 `Separator.at` から導出（`daily-boundaries.ts` の `resolveDaily` で導出。終了境界が無ければ次デイリーの開始境界で暫定＝soft-bound）。睡眠を指す旧 `BoundaryRef` は廃止し、睡眠との関係は FK ではなく「時刻一致での連動」（§6.1）。
> **変更（L22）**: デイリーの **日付計算（中点ルール `computeDailyDate`）は廃止**。日付は導出せず `Daily.displayStartDate`/`displayEndDate` の **保存値**とし、作成時に 21時ルールで初期化（§6.7）、ユーザーが範囲編集する。`resolveDaily` の日付導出・`previousDailyDate` も削除（[01 §6.2](./design-01-domain-model.md)）。

---

## 2. アクティビティ種類と編集モード

### 2.1 編集モードの導出（TC-DRW-04 / TC-PAY-01）

`editorMode: "normal" | "payment"`。

- 既定値 = 選択中 `ActivityType.isPayment === true` なら `"payment"`、それ以外 `"normal"`。
- ユーザーがモードトグルを操作したら、その値を優先（種類変更で上書きしない／ただし支払い型を選ぶと `payment` に引き上げる）。
- 支払い欄（金額・支払いリスト）は `editorMode === "payment"` のときのみ表示（TC-PAY-01, TC-DRW-07）。

### 2.2 支払いモード遷移時の既定支払い（TC-PAY-02）

`editorMode` が `payment` に変わった瞬間、`payments.length === 0` なら **1件目を自動追加**する。

```
新規 Payment = {
  amount: 0,
  labelId: null,
  methodId: 既定支払い方法（最近使用 or null）,
  paidAt: アクティビティ startedAt の日付,   // TC-PAY-05
  note: null,
  appliedFrom: startedAt の日付,
  appliedUntil: endedAt の日付（進行中なら startedAt の日付）,
}
```

`+` ボタンで2件目以降を追加（TC-PAY-03）。`payment → normal` に戻しても支払いデータは保持（再表示で復元）。

---

## 3. アクティビティ配置（Placement）

要件 [requirements.md](../requirements.md) L23-38 / TC-AAB-01〜12 の中核ロジック。新規ファイル `lib/domain/activity-placement.ts` に純関数として実装する。

### 3.1 配置の表現

```ts
type PlacementMode = "after" | "child";
interface Placement { anchorId: ActivityId; mode: PlacementMode; }
```

### 3.2 既定の基準アクティビティ（TC-AAB-03）

> 「未完了の最も子孫にあるもの」

```
defaultAnchor(activities):
  candidates = activities.filter(endedAt === null)   // 進行中
  if candidates 空 → 全 root の末尾（startedAt 最大の root）を基準に mode="after"
  各候補の depth（root からの世代数）を計算
  depth 最大を選ぶ。同 depth は startedAt が最新を選ぶ
```

```mermaid
flowchart TD
  A["新規作成ドロワーを開く"] --> B{"進行中アクティビティ あり?"}
  B -- なし --> C["末尾 root を基準 / mode=after"]
  B -- あり --> D["depth 最大を選択"]
  D --> E{"同 depth が複数?"}
  E -- はい --> F["startedAt 最新を選択"]
  E -- いいえ --> G["それを基準に採用"]
  F --> H["mode=after を既定とする"]
  G --> H
```

### 3.3 既定モード（TC-AAB-10）

既定は `mode = "after"`（基準を終わらせて後ろ）。

### 3.4 配置 → 永続化パラメータの導出

`Placement` から保存時の `parentId` / `orderIndex` と「基準完了」要否を導出する。

| mode | parentId | orderIndex | 基準の完了 |
| --- | --- | --- | --- |
| `after` | anchor.parentId（= 兄弟として並ぶ） | anchor.orderIndex + 1（以降の兄弟を +1 シフト） | **する**（anchor.endedAt = 新規 startedAt） |
| `child` | anchor.id | anchor の子末尾 + 1 | しない（anchor は進行中のまま内包） |

```mermaid
stateDiagram-v2
  [*] --> After: 既定
  After --> Child: 「子に追加」の + を選択
  Child --> After: 「後ろ」の + を選択
  note right of After
    anchor を完了 (endedAt = 新規 startedAt)
    parentId = anchor.parentId
  end note
  note right of Child
    anchor は進行中のまま
    parentId = anchor.id
  end note
```

> **設計判断**: 「前アクティビティを完了して次として作成」（L25, L79）は **after モード**に適用する。child モードは基準の内側に入れ子にするだけで基準は完了させない。switch でモードを変えると基準完了の有無が切り替わり、ロールバック可能とする（[03 §4](./design-03-drawer.md)）。→ 未決事項 §8(1)。

### 3.5 共通の親・プロジェクトのプリセット（TC-AAB-01）

新規作成ドロワーを開いたとき:

- `startedAt` = 現在時刻。
- after モード: `parentId` = anchor.parentId、直接プロジェクト初期値 = anchor の **直接プロジェクト**をコピー（L25「前アクティビティと共通の親・プロジェクト」）。
- child モード: `parentId` = anchor.id。直接プロジェクトの初期値は **空**（anchor のプロジェクトは継承として半透明表示。§4）。

### 3.6 基準の差し替え（TC-AAB-12）

配置イメージ上の基準をタップ → 候補ポップアップ。候補 = 当日デイリー内の全アクティビティ（進行中を上位に）。選択で `placement.anchorId` を更新し、§3.5 のプリセットを再計算（ユーザー編集済みフィールドは保持）。

### 3.7 直接プロジェクトの×削除と配置更新（TC-AAB-05）

ドロワーで直接プロジェクトを×削除したとき:

- `projectIds` から除去。
- そのプロジェクトが「現在の配置先（基準/親）から継承していたプロジェクト」と一致して **配置がそのプロジェクト内に居る**場合、配置をプロジェクト外へ更新する。
  - 具体: after モードで anchor がそのプロジェクト所属なら、anchor をそのプロジェクトに属さない最も近い祖先方向の位置へ繰り上げる。実装簡易化のため **「親をそのプロジェクト非所属の最近祖先に変更」**で表現する。
- 祖先継承プロジェクト（半透明）は×不可（TC-AAB-06）。

> 配置とプロジェクトの相互作用は複雑。最小実装としては「直接プロジェクト除去 → 配置 parentId は変えずプロジェクトのみ外す」でも TC-AAB-05 の文面は満たせる。厳密な“配置場所も外へ”は §8(2) で要確認。

### 3.8 親の非循環検証（L62・[01 §2.2](./design-01-domain-model.md)）

配置（`child`・基準差し替え）や編集で `parentId` を設定するとき、循環を作ってはならない。`lib/domain/activity-placement.ts` に純関数を置き、保存前に必ず通す。

```
assertNoParentCycle(targetId, nextParentId, byId):
  nextParentId === targetId → 不正（自己親・L62）
  p = nextParentId
  while p != null:
    if p === targetId → 不正（循環・L62）
    p = byId.get(p)?.parentId
  → 問題なし
```

- `after` モードは `parentId = anchor.parentId` のため通常は循環しないが、`child`／基準差し替え／既存アクティビティの親変更では検証必須。
- 違反時は保存を拒否し、UI は配置を変更しない（基準差し替えでは候補から除外する）。

---

## 4. プロジェクトの直接指定と継承

要件 L60-68 / TC-PRJ-01〜07。純関数を `lib/domain/project-inheritance.ts` に実装。

### 4.1 継承プロジェクトの導出

```
inheritedProjectIds(activity, byId):
  祖先チェーン（親→祖父…）を辿り、各祖先の直接 projectIds を集約
  直接 projectIds との重複は除外
  → 表示専用。Activity には保存しない（TC-PRJ-06/07）
```

ドロワーのプロジェクト欄では:
- 直接プロジェクト: 通常表示・×削除可。
- 継承プロジェクト: 半透明・削除不可（TC-AAB-06 / TC-PRJ-06）。

### 4.2 タイムラインのプロジェクト見出し規則（TC-PRJ-02〜05, 07）

> **L118 / L163-165**: タイムライン上のプロジェクトは **ラベルではなく「見出し」** として表示する（**時刻は表示しない**）。同じプロジェクトを直接指定するアクティビティが連続する場合は **見出しを1つにまとめる**。

レンダリング順（root→子の深さ優先。`lib/domain/timeline-plan.ts` を改修）に各アクティビティを走査し、**直接プロジェクトの先頭（`projectIds[0]`）** を「見出し対象」とする。

| 条件 | ラベル |
| --- | --- |
| 直接プロジェクトが1つ以上 → 先頭プロジェクトのラベルを **直前** に出す | 表示（TC-PRJ-03, 04 = 複数でも先頭のみ） |
| 直前にラベル対象だったプロジェクトと **同一** プロジェクトが連続 | 重複ラベルを抑止（連続ブロックは1ヘッダ） |
| 子アクティビティが直接プロジェクトを持つ | 子の直前にもラベルを出す（TC-PRJ-05） |
| 継承（祖先由来）プロジェクトのみ | ラベルを出さない（TC-PRJ-07） |

```mermaid
flowchart TD
  A["アクティビティを描画順に走査"] --> B{"直接 projectIds あり?"}
  B -- "なし(継承のみ)" --> N["ラベルなし (TC-PRJ-07)"]
  B -- あり --> C["ラベル対象 = projectIds[0] (TC-PRJ-04)"]
  C --> D{"直前ラベルと同一プロジェクト?"}
  D -- はい --> M["重複抑止 / ヘッダに集約"]
  D -- いいえ --> L["直前にラベル表示 (TC-PRJ-03,05)"]
```

> 既存 `buildTimelinePlan` は「連続 root の primary 一致」だけを見ており、子のラベルや“直前ラベル”を満たさない。本規則に合わせて再実装する（[04 §3.4](./design-04-screens-ui.md)）。

---

## 5. 進行中アクティビティ

- 「進行中」判定 = `endedAt === null`。
- 進行中ボタンは常時リップル（CSS アニメーション）。タップで **そのアクティビティを基準にしたドロワー** を開く（TC-RPL-01/02）。「基準にした」= 編集ドロワーをそのアクティビティ対象で開く（新規追加の anchor 既定にも使う）。UI は [04 §4](./design-04-screens-ui.md)。

---

## 6. デイリー（境界・作成・完了・睡眠）

### 6.1 デイリー・境界（Separator）・睡眠連動の基本（L29-43）

**デイリーは境界（Separator）で決まる**（[01 §6](./design-01-domain-model.md)）。睡眠は「境界時刻を決める手段」で FK では紐づかない。

- 開始時刻 = `startSeparator.at`、終了時刻 = `endSeparator?.at`（未完了は null）。
- **完了・作成・睡眠は別アクション**（[01 §6.1.3](./design-01-domain-model.md)）:
  - **完了** = 進行中デイリーに `endSeparatorId` を設定（トリガーは §6.3）。
  - **作成** = 完了済み前デイリーの次に新デイリー（§6.4）。
  - **睡眠**（就寝/起床）= 独立アクティビティ（§6.5）。
- **睡眠↔境界の連動（②睡眠起床モードのみ・時刻一致）**:
  - **睡眠→境界（自動・L37）**: 睡眠の起床時刻（`endedAt`）を変えると、一致する Separator の `at` を追従更新（→ 参照する全デイリーに反映）。`cascadeSleepTimeToSeparators(prevSleep, nextSleep)`。
  - **境界→睡眠（確認付き・L38/L112）**: 境界時刻の編集では睡眠を **既定で変更しない**。デイリードロワーで一致睡眠があれば「睡眠も合わせる？」を確認、許可時のみ更新（§6.2）。
  - ①固定時刻モードでは睡眠連動しない。
- 連動・帰属・連続/gap の純関数は `lib/domain/daily-sleep-link.ts`、DB 操作は `lib/db/dailies.ts`/`separators.ts`。アクティビティ時刻編集は `resolveTimeConstraints`（§1）を通す。

### 6.2 デイリードロワーでの編集（開始/終了時刻・日記・TC-DDB-07/08/10）

> **編集要素は「開始時刻／終了時刻／日記」**（要件 L106-112・ユーザー確認）。睡眠中心 UI は廃止。`*Tracked` 保存（[03 §5](./design-03-drawer.md)）。

- **開始時刻 / 終了時刻**: 参照する Separator を **セレクタ**で選んで編集する。
  - 隣接デイリーがある場合、「どの境界か」を選ぶ:
    - 終了: ［▽ 次のデイリーの開始 ／ ＋新規追加］＋ 時刻
    - 開始: ［▽ 前のデイリーの終了 ／ ＋新規追加］＋ 時刻
  - **共有境界を選んで時刻変更 → 隣接デイリーも連動**（同じ Separator を参照しているため自動・cascade 不要・L42）。
  - **「＋新規追加」→ このデイリーだけの新しい Separator**（detach）。隣接は変わらず、間に gap が生まれる（新規既定時刻 例: 翌日6:00）。
  - **一番最初のデイリーの開始時刻**・**一番最後（進行中）のデイリーの終了時刻**は共有相手がいないため **セレクタ無し（素の時刻）**。
- **終了時刻が未設定（進行中）**: 点線プレースホルダ（TC-DDB-09）。指定すると終了境界（Separator）を設定＝完了。**睡眠は作らない**（§6.3(b)）。
- **睡眠連動確認（L112・②モード）**: 境界時刻の変更前の値に一致する睡眠があれば「睡眠も合わせて変更しますか？」を確認、許可時のみ睡眠更新（既定は睡眠を変えない）。
- **日記** `Daily.body`。
- **表示日付範囲**（`displayStartDate`/`displayEndDate`）の編集 UI（TC-DLY-02・§6.7）。

### 6.3 アクティビティのデイリー帰属／完了のトリガー（L117-119 / soft-bound L67-69）

- **帰属**: アクティビティは開始時刻でデイリーに帰属: `startSep.at ≤ activity.startedAt <（endSep?.at ?? 次デイリー開始 ?? +∞）`。`dailyOfActivity(activity, dailies)`（[01 §2.3](./design-01-domain-model.md)）。タイムラインは当該デイリーに帰属するものを表示（[04 §3](./design-04-screens-ui.md)）。
- **未完了デイリーの暫定終端（soft-bound・L67-69）**: `endSeparatorId=null` のデイリーは、後続デイリーがあれば **その開始境界 `at` までを暫定の終端**として帰属・表示計算に使う（重なり回避）。**注意マーク**を付け、ダッシュボードで完了を促す。
- **完了のトリガーは2つ**:
  - (a) 翌日カレンダーでの起床（§6.4）— 睡眠完了＋前デイリー完了＋今日作成を連鎖。
  - (b) デイリードロワー（ダッシュボード）で終了時刻を指定（§6.2）— 睡眠は作らない。次デイリーも自動では作らない。

### 6.4 デイリーの作成と「起床」フロー（②睡眠起床モード・TC-DAC / TC-DDB-03）

要件 L46-104 を正本に統合（旧 L46-93 の未完成ツリーは破棄）。**自明なケースでは確認ダイアログを出さない**（背景: 余計なポップアップを避ける・L51-53）。意図の曖昧さは「どのカレンダー日付で起床するか」で表現する。

**起床はカレンダー（表示日付）で挙動が変わる（L56-60）**
- 未完了の最後の睡眠は、その日付と、まだデイリーの無い翌日カレンダーに断片表示される。
- **同日カレンダーで起床** → 睡眠を完了するだけ（デイリーは完了しない＝二度寝等）。文言「（睡眠の）完了」。
- **翌日カレンダーで起床** → 前デイリーを完了し、続けて今日のデイリーを作成。文言「1日を始める（起床）」（「{日付}の1日を始める」）。

```mermaid
flowchart TD
  A["起床操作"] --> CAL{"どのカレンダー日付で起床?"}
  CAL -- "同日" --> S0["睡眠を完了するだけ(デイリーは完了しない)"]
  CAL -- "翌日(=1日を始める)" --> B{"前デイリーは完了済み?"}
  B -- "完了済み" --> C1["ワンタップで今日を作成<br/>(前の終了境界を共有=連続 / 新規境界=gap)"]
  B -- "未完了" --> T{"最後のアクティビティから24h超?"}
  T -- "24h以内" --> C2{"最後の睡眠は?"}
  C2 -- "未完了" --> W1["その睡眠を現在時刻で起床完了→前デイリー完了→今日作成"]
  C2 -- "完了済み/睡眠なし" --> W2["暫定睡眠(就寝=6h前/起床=現在)を作成し完了→前デイリー完了→今日作成"]
  T -- "24h超" --> W3["前デイリーは未完了のまま(注意マーク)<br/>現在時刻を開始境界に今日を作成(gap)"]
  C1 --> Z["デイリードロワーを開く"]
  W1 --> Z
  W2 --> Z
  W3 --> Z
```

**翌日カレンダーで「1日を始める（起床）」を押したとき（L46-54）**

| 前提 | 操作 |
| --- | --- |
| 前デイリーが完了済み | ワンタップで今日を作成。開始境界は前デイリーの終了境界を **共有（連続）** か **新規 Separator（gap）**（既定は連続）。 |
| 前デイリー未完了・最後の睡眠が未完了 | その睡眠を現在時刻で起床完了し、その時刻で前デイリーを完了、続けて今日を作成（ダイアログ無し）。 |
| 前デイリー未完了・最後の睡眠が完了済み／睡眠なし | 暫定睡眠（就寝 = 6時間前 or 最後のアクティビティの完了時刻／起床 = 現在時刻・`startedAtEstimated=true`）を作成して完了し、前デイリーを完了、続けて今日を作成（ダイアログ無し）。 |
| 最後のアクティビティから **24時間以上**経過（基準＝最後のアクティビティの時刻・L54） | 前デイリーは **未完了のまま**（注意マーク・soft-bound §6.3）、現在時刻を開始境界に今日を作成（＝gap）。 |
| gap 内・最初のデイリーより前 | 遡って作成できる（L55）。 |

**境界（Separator）操作**
- **完了** = 前デイリーに `endSeparatorId` を設定（その時刻の Separator を共有 or 新規作成）。
- **作成** = 今日に `startSeparatorId` を設定。連続のときは前デイリーの終了境界と **同一 Separator を共有**（→ 境界編集が両デイリーに自動反映）。gap のときは新規 Separator。②モードでは起床時刻＝`Separator.at`（一致する睡眠 `endedAt` と同値）。
- 起床で作る Sleep とデイリーは FK で結ばない（時刻一致で連動・§6.1）。

**その他**
- 推定就寝（就寝=起床6時間前・`startedAtEstimated=true`・[01 §2.1](./design-01-domain-model.md)）。編集で解除。
- 作成後、デイリードロワー（[04 §2](./design-04-screens-ui.md)）を開く。`displayStartDate`/`displayEndDate` は 21時ルールで初期化（§6.7）。
- 変更（睡眠完了・暫定睡眠・前デイリー完了・新 Daily・Separator）は `*Tracked` 保存で pre-image 退避、キャンセルでロールバック（[03 §4-§5](./design-03-drawer.md)）。
- DB: `startDayByWakeUp({ branch, sleepId?, at }, session)`（前デイリー完了＝`endSeparatorId` 設定＋今日作成＝`startSeparatorId` 設定）／`startDayByFixedTime`（§6.8）／`completeDaily({ dailyId, at, share? }, session)`。**`addStandaloneSeparator`/`endDayByBedtime` は不要**。

### 6.5 就寝アクティビティ作成（TC-TLB-05/06・「1日を終える（就寝）」）

タイムライン最下部「就寝」ボタン（文言 **「1日を終える（就寝）」**・L126）→ 就寝作成ダイアログ。

> **【連続モデル・就寝は記録のみ】**: **就寝では `endSeparatorId` を設定しない**（要件 L61-62）。就寝はデイリー内のアクティビティで、デイリーは **次の起床まで進行中**のまま。「終える」は心理的な区切りで、データ上はデイリーを閉じない。

- 就寝 = `ActivityType.isSleep === true` のアクティビティを `startedAt = 現在時刻`（編集可）で作成。`startedAtEstimated` は立てない。
- この就寝は **当（進行中）デイリーに帰属**する（開始時刻が範囲内・§6.3）。デイリーの `endSeparatorId` は `null` のまま。
- デイリーの完了（`endSeparatorId` 設定）は **次の翌日起床**（§6.4・前デイリー完了＋今日作成）または **ダッシュボードでの完了**（§6.2/§6.3(b)）で行う。二度寝等で睡眠が複数あっても、デイリーの終端は完了操作で一意に決まる。
- このダイアログは [03](./design-03-drawer.md) の編集ドロワーを「就寝種類固定・支払いモード不可」で開く特化版。
- DB: `endDayByBedtime` は不要（就寝で完了しない）。完了は `completeDaily`／`startDayByWakeUp`（§6.4）。

### 6.6 FAB からの起床/就寝禁止（TC-TLB-07）

`+`（FAB）からの作成ドロワーでは、種類グリッドから `isSleep === true` の種類を除外する。起床は種類ではなく睡眠の終了として表現されるため、そもそも「起床」種類は出さない。就寝は専用「就寝」ボタン経由のみ。

### 6.7 デイリーの表示日付割当（21時ルール）と範囲編集（TC-DLY-01/02）

[requirements.md](../requirements.md) L22 の【追加】。中点ルールを廃止し、保存値とする（[01 §6.2](./design-01-domain-model.md)）。純関数を `lib/domain/daily-boundaries.ts`（または新規 `daily-date.ts`）に置く。

```
initialDisplayDate(createdAtIso):
  d = ローカル日付(createdAtIso)
  if ローカル時刻(createdAtIso) >= 21:00 → d = d + 1日
  return d            // displayStartDate = displayEndDate = d
```

- デイリー作成時（§6.4 の起床フロー等）に `displayStartDate = displayEndDate = initialDisplayDate(now)` で初期化。
- ユーザーはデイリードロワーで範囲を編集できる（`displayStartDate ≤ displayEndDate` の連続範囲）。
- カレンダー/ダッシュボード表示判定: 日付 `x` に対し `displayStartDate ≤ x ≤ displayEndDate` のデイリーを表示（[04 §1](./design-04-screens-ui.md)）。複数日にまたがるデイリーは範囲内の各日付に出る。

### 6.8 ①固定時刻モードでのデイリー作成（[01 §6.1.4](./design-01-domain-model.md)）

境界モード設定が **①固定時刻**のとき（排他設定）、起床フロー（§6.4）の代わりに固定時刻ベースで作成する。

- 設定 `dailyFixedBoundaryTime`（例 `"06:30"`）を **初期値**として、その日の固定境界時刻で開始境界（Separator）を作り `startSeparatorId` に設定して作成する。
- **明示生成のみ**（自動生成しない・ユーザー確認）。空タイムラインの「記録を開始」等の操作で作成し、時刻はユーザーが変更できる（L33-34）。
- 連続は共通（§6.1.2）: 直前デイリーがあればその終了境界を新デイリーの開始境界と **共有**（同一 Separator）。意図的に空けるなら新規 Separator（gap）。
- 睡眠連動（§6.1.1）は **このモードでは行わない**（境界は固定値由来）。
- DB: `startDayByFixedTime({ at }, session)` を `lib/db/dailies.ts` に追加（`at` 既定 = 当日の `dailyFixedBoundaryTime`）。
- このモードでは起床（睡眠）に依存する処理（§6.4 の睡眠完了・暫定睡眠）は行わない。

> 既定モードは詳細仕様のある **②睡眠起床**。①は最小実装（固定時刻 start のデイリー作成）で足りる。両モードの詳細な相互排他 UI は [04 §6 / feature-tasks](./design-04-screens-ui.md) 参照。

---

## 7. プロジェクトサジェスト

要件 L81-83 / TC-SUG-01〜03。`lib/domain/project-suggest.ts` に純関数。

```
suggestProjects(query, projects, activities, { limit = 8 }):
  if query 空:
     最近使ったプロジェクト順（= 各 project を参照する activity の startedAt 最大で降順）  // TC-SUG-03
  else:
     title 部分一致（前方一致を優先）でフィルタし、最近使用順で並べる              // TC-SUG-02
  常に最低1行（候補0なら「新規作成: <query>」）を返す                          // TC-SUG-01
```

UI は常時1行表示、入力で更新（[03 §7](./design-03-drawer.md)）。

---

## 8. 未決事項（実装前に要確認）

1. **child モードで基準を完了させるか**: 本設計は「after のみ完了、child は非完了」。要件 L57-58 が明示（「後ろに作る場合、基準を完了」「子として作る場合、基準は未完了のまま」）のため確定。→ TC-AAB-13/14 に対応。
2. **直接プロジェクト×削除時の“配置場所も外へ”の厳密挙動**（§3.7）: 最小実装（プロジェクトのみ除去）で許容か、配置 parentId の繰り上げまで必要か。
3. **支払い時刻の精度**（[01 §3.1](./design-01-domain-model.md)）: 日単位（既存）で良いか、時分まで持つか。
4. **「1日の支出割合」の定義**（[04 §1.2](./design-04-screens-ui.md)）: その日の支出のカテゴリ別構成比、と解釈。月比など別解釈なら要修正。

> **解決済み（Separator モデル確定・要件 L24-119 / ユーザー確認）**:
> - **デイリーは境界（Separator）エンティティを参照**: `startSeparatorId`/`endSeparatorId`。開始/終了時刻は `Separator.at` から導出。旧 `startBoundary`/`endBoundary`（睡眠を指す `BoundaryRef`）は廃止。`DailySeparator`→`Separator` に一般化（[01 §6.0-§6.1](./design-01-domain-model.md)）。
> - **完了・作成・睡眠は別アクション**（§6.1）。完了＝`endSeparatorId` 設定、作成＝完了済み前デイリーの次、就寝＝記録のみ（`endSeparatorId` を立てない・§6.5）。
> - **連続と gap**: 隣接デイリーが同じ Separator を共有＝連続（編集が両デイリーに自動反映）。共有しなければ gap。未完了デイリーは soft-bound（次の開始まで暫定終端・§6.3）。
> - **起床はカレンダー日付で挙動が変わる**: 同日＝睡眠完了のみ／翌日＝前デイリー完了＋今日作成（§6.4）。自明なケースは確認ダイアログ無し（背景 L51-53）。24h 超は前デイリー未完了のまま新規作成（注意マーク・§6.4）。
> - **デイリードロワーは「開始時刻／終了時刻／日記」**。時刻はセレクタ（共有境界＝連動／＋新規＝detach・gap、最初/最後はセレクタ無し）（§6.2）。
> - **境界モードは排他のアプリ設定**（①固定時刻〔明示生成のみ・睡眠連動なし〕／②睡眠起床〔既定〕・§6.8・[01 §6.1.4](./design-01-domain-model.md)）。
> - デイリー日付の中点ルールは廃止し `displayStartDate`/`displayEndDate`＋21時ルール（§6.7）。就寝未確定 Sleep は「起床−6h＋`startedAtEstimated`」。
> - **アクティビティ親の非循環**（§3.8）／**デイリー帰属＝時刻範囲**（§6.3）／**非オーバーラップ**（[01 §6.1.2](./design-01-domain-model.md)）を明文化。

---

## 9. このファイルが対応するテストケース

- TC-AAB-01〜05, 10, 12（配置）: §3、**親の非循環（新規 TC 想定）**: §3.8
- TC-PRJ-01〜07（プロジェクト継承・見出し）: §4
- TC-PAY-01, 02, 03, 05（支払いモード・既定支払い）: §2
- TC-RPL-02（進行中→ドロワー）: §5
- TC-DDB-03, 07〜10（デイリー境界時刻編集・セレクタ・睡眠連動・日記）: §6.1〜§6.3 ※**TC-DDB-07〜10 は睡眠中心 UI → 開始/終了時刻＋セレクタへ改訂が必要**（[feature-tasks](./feature-tasks.md)）
- TC-DAC-01〜09（作成/完了/睡眠の分離・カレンダー起床・24h・推定就寝）: §6.4 ※**確認ダイアログ廃止に伴い TC-DAC-04/06/07 等は改訂が必要**
- **（新規TC想定）境界モード①②・連続/gap・soft-bound・ダッシュボードのセレクタ連動/detach**: §6.1-§6.4, §6.8
- TC-DLY-01, 02（表示日付の21時ルール・範囲編集）: §6.7
- TC-TLB-05, 06, 07（就寝「1日を終える（就寝）」・FAB 制限）: §6.5, §6.6
- TC-SUG-01, 02, 03（サジェスト）: §7
- **デイリー帰属＝時刻（新規 TC 想定）**: §6.3 / **デイリー非オーバーラップ（新規 TC 想定）**: §6.2末尾
