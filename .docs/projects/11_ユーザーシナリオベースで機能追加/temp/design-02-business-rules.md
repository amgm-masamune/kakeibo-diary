# 設計 02 — ビジネスルール

> 関連: [01 ドメインモデル](./design-01-domain-model.md) / [03 ドロワー](./design-03-drawer.md) / [04 画面・UI](./design-04-screens-ui.md) / [05 プリセット](./design-05-activity-presets.md)

本ファイルは UI に依存しない **ロジック・ルール** を定義する。実装は主に `apps/kakeibo-diary-pwa/lib/domain/` と `lib/db/` に置く。

---

## 1. 既存ルールの再掲（変更しない）

`apps/kakeibo-diary-pwa/lib/domain/activity-constraints.ts` の時刻制約は維持する。

- **§4.1 親包含**: 子の時刻が親をはみ出す場合、親を自動拡張（`resolveTimeConstraints`）。
- **§4.2 兄弟衝突**: 直前兄弟と重なる場合、直前兄弟の `endedAt` を新規の `startedAt` まで縮める。
- デイリー境界の解決（`startBoundary`/`endBoundary` → 時刻）は `daily-boundaries.ts` を維持。

新ルールはこれらの **上に積む**。配置確定後は必ず `resolveTimeConstraints` を通す。

> **変更（L22）**: デイリーの **日付計算（§2.1 中点ルール `computeDailyDate`）は廃止**する。日付は導出せず `Daily.displayStartDate`/`displayEndDate` の **保存値**とし、作成時に 21時ルールで初期化（§6.7）、ユーザーが範囲編集する。`resolveDaily` の日付導出・`previousDailyDate`（§2.2）も削除（[01 §6.2](./design-01-domain-model.md)）。時刻制約（`resolveTimeConstraints`）はそのまま維持。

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

### 4.2 タイムラインのプロジェクトラベル規則（TC-PRJ-02〜05, 07）

レンダリング順（root→子の深さ優先。`lib/domain/timeline-plan.ts` を改修）に各アクティビティを走査し、**直接プロジェクトの先頭（`projectIds[0]`）** を「ラベル対象」とする。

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

## 6. 睡眠・デイリー編集

### 6.1 起床/就寝の実体

- 起床時刻 = デイリー開始境界（`wake` なら Sleep アクティビティの `endedAt`）。
- 就寝時刻 = デイリー終了境界（`wake` なら次の Sleep アクティビティの `startedAt`）。
- 「前回の睡眠」= 当デイリー開始境界の Sleep アクティビティ。
- 「次の睡眠」= 当デイリー終了境界の Sleep アクティビティ（無ければ未確定）。
- 「起床時間(◯時間)」= 起床（前回睡眠の終了）〜 就寝（次睡眠の開始）の経過。就寝未確定なら現在時刻まで or 非表示。

### 6.2 デイリードロワーでの編集（TC-DDB-07/08/10）

デイリードロワーは以下を編集:
- 前回の睡眠（= 開始境界の Sleep）の `startedAt`/`endedAt`。
- 次の睡眠（= 終了境界の Sleep）の `startedAt`/`endedAt`。終了境界が未設定なら「就寝を記録」操作で Sleep を新規作成し終了境界に紐付け。
- 日記（`Daily.body`）。

睡眠時刻の編集は Sleep アクティビティの更新 → `resolveTimeConstraints` 通過 → デイリー境界・日付は `daily-boundaries.ts` が再導出（`useLiveQuery` で自動反映）。

### 6.3 睡眠未記録時（TC-DDB-09）

開始/終了境界に Sleep が無い（セパレータ境界）場合、睡眠枠は点線プレースホルダのみ。タップで「起床/就寝を記録」フローへ。

### 6.4 「1日を始める（起床）」フロー（統合・TC-DAC / TC-DDB-03）

[requirements.md](../requirements.md) L24-38 の【追加】を反映。**その日付のデイリーが無いときの唯一の作成導線**で、文言は「1日を始める（起床）」（L30）。旧設計の「記録を開始」「記録をはじめる」「起床ボタン」「デイリーアクティビティ」はすべてこの 1 フローに統合する（[01 §6.3](./design-01-domain-model.md)）。

**前回の就寝判定（L27/L30）**: 「前回の就寝がある」= **最新の Sleep アクティビティが未完了（`endedAt === null`）**。完了済み、または Sleep が 1 つも無ければ「前回の就寝が無い」。

```mermaid
flowchart TD
  A["『1日を始める（起床）』をタップ"] --> B{"最新 Sleep が未完了?"}
  B -- "未完了(前回の就寝あり)" --> C{"最後の就寝から24時間以内?"}
  C -- はい --> D["確認: 『前回の就寝（{時刻}）から起床します。』<br/>[はい] / [キャンセル]"]
  C -- いいえ --> E["確認: 『前回の就寝（{時刻}）から起床します。』<br/>[はい] / [別の就寝から起床] / [キャンセル]"]
  D -->|はい| W1["最後の就寝を起床完了<br/>(endedAt=操作時刻)→新デイリーの startBoundary(wake)"]
  E -->|はい| W1
  E -->|別の就寝から起床| W2["最後の睡眠は別の就寝として残す<br/>新規 Sleep を作成し起床"]
  B -- "完了または睡眠なし(前回の就寝なし)" --> SleepCheck{"Sleep が1件でも存在?"}
  SleepCheck -- "睡眠なし(初回等)" --> AutoCreate["ダイアログなし: 就寝未確定 Sleep を自動作成<br/>(就寝=起床-6h・startedAtEstimated=true)<br/>その endedAt=操作時刻を新デイリーの startBoundary に"]
  SleepCheck -- "完了済みの睡眠が存在" --> F["確認: 『前回の1日（{日付}）の就寝がありません。作成しますか？』<br/>[昨日の睡眠を作成する] / [別の睡眠を作成する]"]
  F -->|昨日の睡眠を作成する| G["前回デイリーの最後に就寝未確定 Sleep を作成<br/>(就寝=起床-6h・startedAtEstimated=true)<br/>その endedAt=操作時刻を新デイリーの startBoundary に"]
  F -->|別の睡眠を作成する| H["就寝未確定 Sleep を新規作成<br/>(就寝=起床-6h・startedAtEstimated=true・前回デイリーは触らない)<br/>その endedAt=操作時刻を新デイリーの startBoundary に"]
  W1 --> Z["新 Daily 作成→デイリードロワーを開く"]
  W2 --> Z
  AutoCreate --> Z
  G --> Z
  H --> Z
```

分岐の詳細:

| 分岐 | 操作（L31-38） |
| --- | --- |
| 前回の就寝あり・「はい」 | 最後の就寝（最新 Sleep）を `endedAt = 操作時刻` で完了し、新 Daily の `startBoundary = {kind:"wake", refId: その Sleep}` |
| 前回の就寝あり・「別の就寝から起床」 | 最後の睡眠は別の就寝（時間が空いた就寝）としてそのまま残し、新規 Sleep を作成して起床。**最後の就寝から24時間以内のときはこの選択肢を出さない**（L37） |
| 前回の就寝あり・「キャンセル」 | 何もしない（L38） |
| 睡眠なし（初回等）・ダイアログなし自動作成 | Sleep が1件も存在しない場合、ダイアログを出さずに就寝未確定 Sleep を自動作成（就寝 = 起床−6h・`startedAtEstimated=true`）し、デイリーを開始する |
| 前回の就寝なし・「昨日の睡眠を作成する」 | **前回デイリーの最後に** 就寝時刻未確定の Sleep を作成（就寝 = 起床の6時間前・`startedAtEstimated=true`）、その `endedAt`（起床 = 操作時刻）を今回デイリーの開始境界にする |
| 前回の就寝なし・「別の睡眠を作成する」 | 就寝時刻未確定の Sleep を新規作成（前回デイリーは触らない）、その `endedAt` を今回デイリーの開始境界にする |

- **推定就寝時刻**: 「前回の就寝なし」分岐で作成する Sleep の `startedAt` は **起床（`endedAt`）の6時間前**で暫定自動入力し、`startedAtEstimated=true` を立てる（[01 §2.1](./design-01-domain-model.md)）。ユーザーが就寝時刻を編集すると解除。`startedAt` は常に有効値（必須維持）。
- 作成された Daily の `displayStartDate`/`displayEndDate` は §6.7 の 21時ルールで初期化。
- 作成後、デイリードロワー（[04 §2](./design-04-screens-ui.md)）をそのデイリーで開く。
- これらの境界変更（前回 Sleep の完了等）は `*Tracked` 保存で pre-image を退避し、ダイアログ「キャンセル」やドロワー「キャンセル」でロールバックできる（[03 §4-§5](./design-03-drawer.md)）。
- DB 関数イメージ: `startDayByWakeUp({ branch, sleepId?, at })` を `lib/db/dailies.ts` に追加。`addStandaloneSeparator` は L21（睡眠を伴わない明示区切り）専用に限定して残す。

### 6.5 就寝アクティビティ作成（TC-TLB-05/06・「1日を終える（就寝）」）

タイムライン最下部「就寝」ボタン（文言 **「1日を終える（就寝）」**・L30/L39）→ 就寝作成ダイアログ。

- 就寝 = `ActivityType.isSleep === true` のアクティビティを `startedAt = 現在時刻`（編集可）で作成。`startedAtEstimated` は立てない（就寝時刻はユーザーの操作時刻で確定）。
- 作成後、`ensureDailyForWake` 相当で当デイリーの終了境界が更新される（既存 `lib/db/dailies.ts`）。この就寝が次のデイリーの開始境界（= 睡眠セパレータ）になりうる。
- このダイアログは [03](./design-03-drawer.md) の編集ドロワーを「就寝種類固定・支払いモード不可」で開く特化版。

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

> **解決済み（本改訂で確定）**:
> - デイリー日付の中点ルールは廃止し、`displayStartDate`/`displayEndDate` の保存値＋21時ルール初期化に変更（§6.7・L22 で確定）。
> - 起床・デイリー開始の導線（記録を開始／記録をはじめる／起床ボタン）は「1日を始める（起床）」フローに統合。デイリー開始境界は常に `wake`（§6.4・ユーザー確認済み）。旧「デイリーアクティビティ」概念は廃止。
> - 就寝未確定 Sleep は `startedAt` 必須を維持し「起床−6h の暫定値＋`startedAtEstimated`」で表現（ユーザー確認済み）。

---

## 9. このファイルが対応するテストケース

- TC-AAB-01〜05, 10, 12（配置）: §3
- TC-PRJ-01〜07（プロジェクト継承・ラベル）: §4
- TC-PAY-01, 02, 03, 05（支払いモード・既定支払い）: §2
- TC-RPL-02（進行中→ドロワー）: §5
- TC-DDB-03, 07〜10（睡眠・デイリー編集）: §6
- TC-DAC-01〜09（「1日を始める（起床）」フロー・分岐ダイアログ・推定就寝）: §6.4
- TC-DLY-01, 02（表示日付の21時ルール・範囲編集）: §6.7
- TC-TLB-05, 06, 07（就寝「1日を終える（就寝）」・FAB 制限）: §6.5, §6.6
- TC-SUG-01, 02, 03（サジェスト）: §7
