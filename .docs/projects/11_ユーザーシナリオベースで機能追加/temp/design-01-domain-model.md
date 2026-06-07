# 設計 01 — ドメインモデル

> 追加要件 [requirements.md](../requirements.md) / テストケース [test-cases.md](./test-cases.md) を実装可能レベルまで詳細化した設計の一部。
> 関連: [02 ビジネスルール](./design-02-business-rules.md) / [03 ドロワー](./design-03-drawer.md) / [04 画面・UI](./design-04-screens-ui.md) / [05 アクティビティプリセット](./design-05-activity-presets.md)

本ファイルは **データモデルの変更点** を定義する。既存モデルは `apps/kakeibo-diary-pwa/lib/domain/types.ts` を基準とし、差分のみを「追加」「変更」「新規」で示す。

---

## 1. 用語（追加分）

| 用語 | 意味 |
| --- | --- |
| デイリーダッシュボード | デイリー画面のカレンダーカード下部に表示する、その日のデイリー概要（日付・日記・睡眠・支出割合）。既存 `DailySummary` の拡張。 |
| デイリードロワー (DailyDrawer) | デイリーの **開始時刻・終了時刻・日記**を編集する新規ボトムシート。アクティビティ用ドロワーとは別物。 |
| アクティビティプリセット (ActivityPreset) | よく使うアクティビティの雛形。タイムライン最下部に並び、タップで作成ドロワーをプリセット内容で開く。詳細は [05](./design-05-activity-presets.md)。 |
| 配置 (Placement) | 新規アクティビティをツリーのどこに挿入するかの指定。基準アクティビティ + モード（後ろ / 子）で表現。詳細は [02 §3](./design-02-business-rules.md)。 |
| 基準アクティビティ (Anchor) | 配置の起点となる既存アクティビティ。 |
| 直接プロジェクト / 継承プロジェクト | アクティビティ自身の `projectIds` に入っているものが「直接」、祖先から受け継ぐものが「継承（間接）」。 |
| 編集モード (EditorMode) | ドロワーの `normal`（通常）/ `payment`（支払い）。支払い欄の表示を制御する。 |
| ドロワーセッション (DrawerSession) | ドロワーを開いてから閉じる/キャンセルするまでの、ロールバック用スナップショットを保持する単位。永続化しない。詳細は [03](./design-03-drawer.md)。 |
| 支払い方法 (PaymentMethod) | 現金・カード等の支払い手段マスタ。新規エンティティ。 |
| 境界 (Separator) | **時刻を持つ独立エンティティ**。デイリーの開始/終了の区切り。`{ id, at, source? }`。睡眠アクティビティとは FK で結ばず、時刻一致で連動する（[requirements.md](../requirements.md) L29-37）。**【実装済み v2 の `DailySeparator` を一般化して再利用。`BoundaryRef`（睡眠を指す境界参照）は廃止】**。 |
| デイリーの開始/終了境界 | デイリーは `startSeparatorId`（開始境界・必須）/ `endSeparatorId`（終了境界・進行中は `null`＝未完了）を **参照**する。開始/終了時刻は参照先 Separator の `at`（保存値は Daily に二重に持たない）。終了境界が無ければ終了時刻は未確定（進行中）（L28・L44-45）。 |
| デイリーの連続と gap | 隣接デイリーが **同じ Separator を共有**するとき連続（前の終了＝次の開始）。共有する Separator の `at` を変えると両デイリーに反映（連動・L42）。共有しない場合は間が「デイリー無し区間（gap）」（L32）。デイリー同士はオーバーラップしない（L33）。 |
| 境界モード | アプリ全体の **排他設定** `dailyBoundaryMode`。**①固定時刻**（境界＝固定時刻・明示生成のみ・睡眠連動なし）/ **②睡眠起床**（境界＝起床時刻・起床と同時に作成・睡眠と時刻連動）（L35-37）。 |
| デイリーの完了 / 作成 / 睡眠（3アクション） | **完了**＝進行中デイリーに終了境界を打つ。**作成**＝完了済み前デイリーの次に作成。**睡眠**（就寝/起床）＝独立したアクティビティ操作。三者は直交（L41-43 / [02 §6](./design-02-business-rules.md)）。 |
| 睡眠との時刻連動 | 睡眠アクティビティ（`isSleep=true`）の時刻が、いずれかの **Separator の `at`** と **一致**するときに成立する連動。**睡眠→境界は自動連動**（②モードで起床時刻を変えると一致境界も変わる・L37）、**境界→睡眠はドロワーでの確認付き連動**（L86・L112）。FK ではなく時刻一致で判定（[02 §6](./design-02-business-rules.md)）。 |
| デイリー帰属（アクティビティ） | アクティビティは紐づけではなく、**自身の開始時刻がどのデイリーの時間範囲 `[開始境界.at, 終了境界.at)` に入るか**でデイリーに属する（L117-119 / [02 §6.3](./design-02-business-rules.md)）。未完了デイリーは「次のデイリーの開始まで」を暫定終端とする（L67-69）。 |
| 表示日付範囲 (displayDateRange) | デイリーをカレンダー上のどの日付（範囲）に表示するか。**保存値**（§6.2）。作成時刻から 21時ルールで初期化し、ユーザーが範囲を編集できる（L22）。従来の中点ルール（導出）を置き換える。デイリーの実時刻 `startedAt`/`endedAt` とは別概念（表示先の暦日 vs 実時間範囲）。 |
| 推定就寝時刻 (startedAtEstimated) | 起床フローで前回の就寝が無いとき、就寝時刻を「起床の6時間前」で暫定自動入力した Sleep に立つフラグ。UI でオレンジ・ハイライト表示し、ユーザーが就寝時刻を編集すると解除（§2.1 / [02 §6.4](./design-02-business-rules.md)）。 |

---

## 1.5 エンティティ関連図

太字＝本要件での新規/変更。`Payment` は `Activity` に埋め込まれる値オブジェクト。**`Daily` は境界（`Separator`）を参照し、`Activity`（睡眠含む）とは FK で紐づかず時刻一致／時刻範囲でのみ関連する**（破線・点線で表現）。

```mermaid
erDiagram
  Activity ||--o{ Activity : parentId
  Activity ||--o{ Payment : embeds
  Activity }o--o{ Project : projectIds
  Activity }o--o| ActivityType : typeId
  Payment }o--o| PaymentLabel : labelId
  Payment }o--o| PaymentMethod : methodId
  Daily }o--|| Separator : startSeparatorId
  Daily }o--o| Separator : endSeparatorId
  Activity }o..o| Daily : "帰属(開始時刻∈範囲)__FKなし"
  Separator }o..o| Activity : "睡眠と時刻連動(一致時のみ)__FKなし"
  ActivityPreset }o--o| ActivityType : typeId
  ActivityPreset }o--o{ Project : projectIds

  Activity {
    string parentId "自己/循環は禁止(§2)"
    string startedAt "就寝時刻含む(必須)"
    boolean startedAtEstimated "推定就寝フラグ__新規"
  }
  Separator {
    string id "新規/再利用(旧DailySeparator一般化)"
    string at "境界時刻"
    string source "fixedTime|wake(任意)"
  }
  Daily {
    string startSeparatorId "開始境界(必須)__参照"
    string endSeparatorId "終了境界(進行中null)__参照"
    string displayStartDate "表示開始日__新規"
    string displayEndDate "表示終了日__新規"
  }
  Payment {
    number amount
    string labelId "カテゴリ"
    string methodId "方法__新規"
    string note "メモ__新規"
    string paidAt
  }
  PaymentMethod {
    string id "新規エンティティ"
    string name
    boolean isUserDefined
  }
  ActivityPreset {
    string id "新規エンティティ"
    string name
    number orderIndex
    number usageCount
    string lastUsedAt
  }
```

---

## 2. 変更: Activity

`apps/kakeibo-diary-pwa/lib/domain/types.ts` の `Activity` は既存構造をほぼ維持する。既存の `parentId` / `orderIndex` / `projectIds` / `payments` で本要件の大半を表現できる。**追加は任意フィールド `startedAtEstimated` の 1 つのみ**。

### 2.1 追加: `startedAtEstimated`

| 属性 | 型 | 変更 | 説明 |
| --- | --- | --- | --- |
| startedAtEstimated | **boolean?** | **追加** | 起床フローで前回の就寝が無いとき、就寝時刻（`startedAt`）を「起床（`endedAt`）の6時間前」で暫定自動入力した Sleep に `true` を立てる。UI でオレンジ・ハイライト（[02 §6.4](./design-02-business-rules.md) / [03 §6](./design-03-drawer.md)）。未指定は `false` 相当 |

- `startedAt` は **必須のまま**（`null` 許容にしない）。「就寝時刻が未確定」は暫定値（wake − 6h）＋本フラグで表現し、既存の時刻制約・境界導出・`orderIndex` 計算の不変条件を壊さない。
- ユーザーが当該 Sleep の `startedAt` を編集したら `startedAtEstimated=false`（または削除）に更新する。
- 埋め込み VO ではないが任意フィールドのため、既存行は `undefined`（=`false`扱い）。Dexie マイグレーション不要（§8）。

確認した不変条件（既存実装を踏襲）:

- `parentId` は単一。ツリーは `parentId` と兄弟 `orderIndex` で表現。
- 「進行中」 = `endedAt === null`。
- 直接プロジェクト = `projectIds`。継承プロジェクトは **保存しない**（祖先を辿って導出する。[02 §4](./design-02-business-rules.md)）。

### 2.2 追加不変条件: 親の非循環（L62）

[requirements.md](../requirements.md) L62「アクティビティは親を持つが、自身を親に持ったり循環したりしてはいけない」を明文化する。

- `activity.parentId !== activity.id`（自己親禁止）。
- `parentId` チェーンを辿って自身に戻ってはならない（循環禁止）。
- 保存時（配置確定・親変更）に検証する純関数 `assertNoParentCycle(activityId, nextParentId, byId)` を `lib/domain/activity-placement.ts` に置き、違反時は保存を拒否（[02 §3](./design-02-business-rules.md)）。
- 配置（`after`/`child`）由来の `parentId` 設定も本検証を必ず通す。

### 2.3 デイリー帰属は時刻で決まる（L65-66・モデル変更なし）

アクティビティはデイリーと **FK で紐づかない**。`activity.startedAt` が属する Daily は「`D.startedAt ≤ activity.startedAt < (D.endedAt ?? +∞)` を満たす Daily」で導出する（[02 §6.3](./design-02-business-rules.md)）。`Activity` 側に `dailyId` 等のフィールドは持たせない。

---

## 3. 変更: Payment（値オブジェクト）

支払い要件（[requirements.md](../requirements.md) L53-58 / TC-PAY-04）で「支払い方法」「メモ」が追加要求されているため、`Payment` に 2 フィールドを **追加**する。

### 3.1 変更後の Payment

| 属性 | 型 | 変更 | 説明 |
| --- | --- | --- | --- |
| amount | number | 既存 | 金額（円） |
| labelId | PaymentLabelId? | 既存 | **カテゴリ**。`PaymentLabel`（食費・交通費等）を参照 |
| methodId | **PaymentMethodId?** | **追加** | 支払い方法（現金・カード等）。`PaymentMethod` を参照 |
| paidAt | string(YYYY-MM-DD) | 既存 | 支払い時刻。デフォルト = アクティビティ `startedAt` の日付（TC-PAY-05）|
| note | **string?** | **追加** | 支払い単位のメモ |
| appliedFrom | string(YYYY-MM-DD) | 既存 | 按分適用開始日 |
| appliedUntil | string(YYYY-MM-DD) | 既存 | 按分適用終了日 |

> **注**: 要件の「支払い時刻」は時分まで含む語感だが、既存 `paidAt` は日付単位（`§5 按分支払い` が日単位前提）。本設計では既存の日単位を維持し、UI は日付入力とする。時分精度が必要なら別途要件確認（[02 §8 未決事項](./design-02-business-rules.md)）。

### 3.2 「1つに見える複数支払い」表現（TC-PAY-06）

データ上は従来どおり `payments: Payment[]`。UI 表現のみで「意識しないと1つに見える」を実現する（[03 §6](./design-03-drawer.md)）。モデル変更なし。

---

## 4. 新規: PaymentMethod（マスタ）

支払い方法を選択式にするためのマスタ。`PaymentLabel` と同形。

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | PaymentMethodId | ブランド型 |
| name | string | 例: 現金 / クレジットカード / 電子マネー / 口座振替 |
| parentId | PaymentMethodId? | 階層（任意） |
| color | string? | |
| isUserDefined | boolean | 初期マスタ / ユーザー追加の区別 |

- ブランド型 `PaymentMethodId` を `types.ts` に追加。
- ID 生成 `newPaymentMethodId()` を `lib/domain/ids.ts` に追加。
- 初期マスタを `lib/seed.ts` に追加（現金 / クレジットカード / 電子マネー / 口座振替）。

---

## 5. 新規: ActivityPreset（エンティティ）

タイムライン最下部のプリセット（[requirements.md](../requirements.md) L16-19 / TC-TLB-01〜04）の永続化先。既存 `Tag` のプリセット機構とは **役割が異なる**ため独立エンティティとする（判断理由は [05 §1](./design-05-activity-presets.md)）。

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | ActivityPresetId | ブランド型 |
| name | string | チップに表示するラベル（例: 「コーヒー」「移動」） |
| title | string | 生成アクティビティの既定タイトル。空なら `name` を流用 |
| typeId | ActivityTypeId? | 既定の種類 |
| projectIds | ProjectId[] | 既定の直接プロジェクト |
| importance | Importance? | 既定の重要度（null ならドロワー既定値） |
| defaultDurationMinutes | number? | 既定の所要時間（null なら進行中で開く） |
| isPaymentPreset | boolean | true なら作成ドロワーを支払いモードで開く |
| orderIndex | number | プリセット帯での並び順（小さいほど先＝ファーストビュー） |
| usageCount | number | 使用回数。「よく使われる」並べ替えに使用 |
| lastUsedAt | string? | 最終使用日時（ISO）。タイブレークに使用 |
| isUserDefined | boolean | 初期プリセット / ユーザー追加の区別 |
| createdAt | string | |
| updatedAt | string | |

- ブランド型 `ActivityPresetId`、`newActivityPresetId()` を追加。
- 並び順・抽出ロジックは [05 §3](./design-05-activity-presets.md)。

---

## 6. 変更: Daily と Separator（境界エンティティ参照モデル）

[requirements.md](../requirements.md) L24-119 の【確定モデル】を反映する。**デイリーは2つの境界（Separator）で区切られた連続した時間範囲**であり、`startSeparatorId`（開始境界・必須）/ `endSeparatorId`（終了境界・進行中は null）を **参照**する。睡眠アクティビティとは FK で結ばず、Separator の時刻一致で連動する。

> **設計原則（ユーザー確認）**: 1日は純粋に時刻で決まる。睡眠は「その時刻（起床〜次の起床）を決める手段」にすぎず、二度寝等もあるため睡眠時間＝単一睡眠の長さとは限らない。境界（Separator）は時刻を持つ独立エンティティで、睡眠とは時刻一致でのみ連動する。

### 6.0 新規/再利用: Separator（境界エンティティ）

実装済み v2 の `DailySeparator` を **一般化して再利用**する（旧: 睡眠を伴わない区切り専用 → 新: すべてのデイリー境界を表す）。

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | SeparatorId | ブランド型（旧 `DailySeparatorId` を流用可） |
| at | string(ISO 日時) | 境界時刻 |
| source | "fixedTime" \| "wake" \| undefined | 任意。境界の由来（①固定/②起床）。連動判定・表示の補助。睡眠 FK ではない |

- 旧 `BoundaryRef { kind, refId }`（睡眠を指す境界参照）は **廃止**。境界は常に Separator（時刻）で表し、睡眠との連動は時刻一致で判定する。
- 隣接デイリーが **同じ Separator を参照**する＝連続。参照しない＝gap（§6.1.2）。

### 6.1 Daily の構造（境界参照）

| 属性 | 型 | 変更 | 説明 |
| --- | --- | --- | --- |
| startSeparatorId | SeparatorId | **追加** | 開始境界（必須）。開始時刻＝参照先 `Separator.at` |
| endSeparatorId | SeparatorId \| null | **追加** | 終了境界（進行中＝未完了は null）。終了時刻＝参照先 `Separator.at`、null なら未確定 |
| startBoundary / endBoundary | — | **削除** | 旧 `BoundaryRef`。Separator 参照へ置換 |
| body / tagIds / displayStartDate / displayEndDate / createdAt / updatedAt | 既存 | 既存 | 日記・表示日付範囲（§6.2）等 |

- 開始/終了時刻は **Separator から導出**し、Daily に時刻を二重保存しない: `ResolvedDaily.startedAt = startSeparator.at`、`endedAt = endSeparator?.at ?? null`。これにより共有境界の編集が両デイリーに自動反映される（§6.1.2）。
- **廃止する型**（`types.ts` から除去）: `BoundaryRef` / `BoundaryKind`。`ResolvedDaily` は `startKind`/`endKind` を除去、`date`（代表日＝`displayStartDate`）は残す。`DailySeparator` は `Separator` として存続（§6.0）。

### 6.1.1 睡眠との時刻連動（L37-38 / L112・FK なし）

睡眠アクティビティと境界（Separator）は **時刻一致でのみ関連**する（②睡眠起床モード）。

- **睡眠→境界（自動連動・L37）**: 睡眠の起床時刻（`endedAt`）を変更したとき、それと一致する Separator があれば、その `at` を同値に連動更新する（→ その Separator を参照する全デイリーに反映）。
- **境界→睡眠（確認付き連動・L38/L112）**: デイリードロワーで境界時刻を変更したとき、変更前の時刻と一致する睡眠があれば「睡眠も合わせて変更しますか？」と確認し、許可時のみ睡眠を更新。**既定では睡眠は変更しない**。
- ①固定時刻モードでは睡眠連動を行わない（境界は固定値由来）。
- 連動ロジックは純関数＋DB 関数として `lib/domain/daily-sleep-link.ts`／`lib/db/dailies.ts`（[02 §6.1](./design-02-business-rules.md)）。

### 6.1.2 連続・gap・非オーバーラップ（L32-33 / L40 / L42）

- **連続**: 隣接デイリーが **同じ Separator を共有**するとき連続（`dailyN.endSeparatorId === dailyN+1.startSeparatorId`）。共有 Separator の `at` を変えると **両デイリーに自動反映**（連動・L42）。Separator が単一の真実なので cascade 処理は不要。
- **gap**: 隣接デイリーが Separator を共有しないとき、その間は「デイリー無し区間（gap）」（L32）。
- **非オーバーラップ（L33）**: 完了済みデイリーは Separator 境界で区切られ構造的に重ならない。**未完了デイリー**（`endSeparatorId=null`）は、後続デイリーがある場合 **その開始境界 `at` までを暫定終端**として扱い、重なりを避ける（L67-69）。

### 6.1.3 完了・作成・睡眠は別アクション（L41-43）

- **完了**＝進行中デイリーに `endSeparatorId` を設定（終了境界を打つ）。次デイリーは自動では作らない。
- **作成**＝完了済み前デイリーの次に新デイリーを作る。開始境界は前デイリーの終了境界を **共有（連続）** か **新規 Separator（gap）**。
- **睡眠**（就寝/起床）＝独立したアクティビティ操作（境界とは時刻一致でのみ連動）。
- 三者は直交。操作規則の詳細は [02 §6](./design-02-business-rules.md)、UI は [04 §2,§4](./design-04-screens-ui.md)。

### 6.1.4 デイリー境界モード（①固定時刻 / ②睡眠起床・排他設定・ユーザー確認）

デイリー境界の決め方は **アプリ全体の排他設定**（運用モード）で選ぶ（L31-38）。Daily ごとではなく設定で一意に決まる。

| モード | 境界の決め方 | 生成契機 | 睡眠連動 |
| --- | --- | --- | --- |
| ①固定時刻 | 設定した固定時刻（例 0:00 / 6:30）を境界（Separator.at）に。固定時刻は **初期値**で、ユーザーが変更可 | **明示生成のみ**（自動生成しない・ユーザー確認）。「記録を開始」等の操作で固定時刻を初期値に作成 | なし（時刻は固定値由来） |
| ②睡眠起床 | 睡眠アクティビティの終了時刻（起床）を境界（Separator.at）に | 起床（睡眠の完了）と同時に作成（[02 §6.4](./design-02-business-rules.md)） | あり（§6.1.1・起床時刻変更で境界連動・L37） |

- 設定の保持先: アプリ設定（新規 `settings` 相当）に `dailyBoundaryMode: "fixedTime" | "sleepWake"` と `dailyFixedBoundaryTime: "HH:mm"`（①用・既定）を持つ。**保存先（Dexie `settings` テーブル / localStorage 等）は実装時に確認**（§8 / [feature-tasks](./feature-tasks.md)）。既定モードは詳細仕様のある **②睡眠起床**。
- どちらのモードでも Daily は **境界（Separator）参照**・連続/gap（§6.1.2）・帰属（§2.3）の規則は共通。違いは「境界時刻をどう決めるか」と「睡眠と連動するか」のみ。

### 6.2 表示日付範囲（L22・中点ルール廃止）

デイリーが **カレンダー上のどの日付（範囲）に表示されるか** を保存値として持つ。

| 属性 | 型 | 説明 |
| --- | --- | --- |
| displayStartDate | string(YYYY-MM-DD) | 表示範囲の開始日 |
| displayEndDate | string(YYYY-MM-DD) | 表示範囲の終了日（既定 = `displayStartDate`） |

- **初期化（21時ルール）**: デイリー作成時刻 `T` に対し `d = dateOf(T)`。`T` が **21:00 以降**なら `d = dateOf(T) + 1日`。`displayStartDate = displayEndDate = d`（L22）。
- ユーザーは範囲を編集でき（[04 §2](./design-04-screens-ui.md)）、`displayStartDate ≤ displayEndDate` の連続範囲を表す。
- カレンダー表示判定: 日付 `x` のダッシュボードに出すのは `displayStartDate ≤ x ≤ displayEndDate` のデイリー。
- **中点ルール（`computeDailyDate` / `daily-boundaries.ts §2.1`）は廃止**。`ResolvedDaily.date` は導出をやめ、代表日 = `displayStartDate` とする（既存コンシューマ互換用）。`resolveDaily` の日付計算ロジックと `previousDailyDate`／`nextDailyStartedAt` 経由の日付推定（§2.2）も削除（[02 §1](./design-02-business-rules.md)）。
- 移行: `displayStartDate`/`displayEndDate` は version 2 アップグレードで補完済み。境界の Separator 化（`startSeparatorId`/`endSeparatorId`）は **version 3** で旧 `BoundaryRef` を Separator に変換しつつ補完する（§8）。

### 6.3 デイリーの作成・完了（概要・詳細は [02 §6](./design-02-business-rules.md)）

「作成」「完了」「睡眠」は別アクション（§6.1.3）。データ面の要点のみ示す（フロー・文言・カレンダー起床・24hルール・ダッシュボードのセレクタは [02 §6](./design-02-business-rules.md) / UI は [04 §2,§4](./design-04-screens-ui.md)）。

- **作成**: 新デイリーの `startSeparatorId` を、前デイリーの終了境界と **共有**（連続）か **新規 Separator**（gap）にして作る。②睡眠起床モードでは開始境界 `Separator.at` ＝起床時刻（一致する睡眠 `endedAt` と同値）、①固定時刻モードでは固定時刻。
- **完了**: 進行中デイリーに `endSeparatorId` を設定する。翌日カレンダーでの起床はこの完了と作成を1イベントで連鎖させ、共有 Separator で連続させる（[02 §6.4](./design-02-business-rules.md)）。
- **就寝**: 就寝アクティビティを作るだけで `endSeparatorId` は設定しない（デイリーは次の起床まで進行中・[02 §6.5](./design-02-business-rules.md)）。
- **推定就寝**: 起床時に前回の就寝が無いと、暫定 Sleep（就寝＝起床の6時間前・`startedAtEstimated=true`、§2.1）を作る場合がある。
- 旧設計の「デイリーアクティビティ（先頭の特殊アクティビティ）」概念は廃止。`addStandaloneSeparator`/`startDailyForDate` は新 API（`startDayByWakeUp`/`startDayByFixedTime`/`completeDaily` 等・[02 §6](./design-02-business-rules.md)）に置換。

---

## 7. ドロワー編集の一時状態（永続化しない）

`lib/domain/tag-presets.ts` の `ActivityDraft` / `PendingFieldSet` を踏襲しつつ、新ドロワー用に **配置と編集モードのフィールドを追加**する。詳細な型と保存/ロールバックは [03](./design-03-drawer.md)。本ファイルでは追加フィールドのみ宣言する。

| 追加フィールド | 型 | 説明 |
| --- | --- | --- |
| placement | Placement | 配置（基準 + モード）。新規作成時のみ意味を持つ |
| editorMode | "normal" \| "payment" | 編集モード。既定は選択中種類の `isPayment` から導出 |
| inheritedProjectIds | ProjectId[] | 祖先から継承した（導出した）プロジェクト。表示専用・保存しない |

```ts
// 配置（新規作成時の挿入先）。詳細は 02 §3
export type PlacementMode = "after" | "child";
export interface Placement {
  anchorId: ActivityId;     // 基準アクティビティ
  mode: PlacementMode;       // "after" = 基準を終わらせて後ろ / "child" = 基準の子
}
```

---

## 8. Dexie スキーマ移行

`apps/kakeibo-diary-pwa/lib/db/index.ts` は version 1（初期）→ **version 2**（`displayStartDate`/`displayEndDate`・`paymentMethods`/`activityPresets`・実装済み）まで進んでいる。本改訂で **version 3** を追加し、Daily の境界を **Separator 参照**（`startSeparatorId`/`endSeparatorId`）へ移行する。`dailySeparators` テーブルは **`separators` として存続・一般化**（旧 `BoundaryRef` の `kind=wake` 由来の境界も Separator 化する）。

```ts
// version 3: Daily の境界を Separator 参照へ（startBoundary/endBoundary → startSeparatorId/endSeparatorId）
this.version(3).stores({
  activities: "id, parentId, startedAt, endedAt, typeId, *projectIds, *tagIds, orderIndex",
  activityTypes: "id, parentId, name, isSleep, isPayment",
  projects: "id, parentId, categoryId, isArchived, title",
  projectCategories: "id, parentId, name",
  paymentLabels: "id, parentId, name",
  // 変更: Daily は境界(Separator)参照。Separator.at でカレンダー絞り込み可能に
  dailies: "id, startSeparatorId, endSeparatorId, displayStartDate, displayEndDate, createdAt",
  // 旧 dailySeparators を separators に改称・一般化（すべてのデイリー境界）
  separators: "id, at, source",
  dailySeparators: null,
  tags: "id, &name",
  paymentMethods: "id, parentId, name",
  activityPresets: "id, orderIndex, usageCount, lastUsedAt",
}).upgrade(async (tx) => {
  // 旧 BoundaryRef を Separator に変換し、Daily に start/endSeparatorId を張る。
  //  - kind=separator → 既存 DailySeparator を separators へ移送し、その id を使う
  //  - kind=wake      → 参照 Sleep の時刻（開始境界=endedAt(起床) / 終了境界=startedAt(就寝)）で Separator を新規作成
  // 隣接デイリーで同一時刻になる境界は 1 つの Separator に集約し共有させる（連続）。
  const actById = new Map<string, { startedAt: string; endedAt: string | null }>();
  await tx.table("activities").toCollection().each((a) => actById.set(a.id, a));
  const oldSeps = await tx.table("dailySeparators").toArray().catch(() => []);
  for (const s of oldSeps) {
    await tx.table("separators").put({ id: s.id, at: s.at, source: undefined });
  }
  const byAt = new Map<string, string>(); // at -> separatorId（共有のため）
  oldSeps.forEach((s) => byAt.set(s.at, s.id));
  const ensureSep = async (at: string, source: "wake"): Promise<string> => {
    const hit = byAt.get(at);
    if (hit) return hit;
    const id = crypto.randomUUID();
    await tx.table("separators").put({ id, at, source });
    byAt.set(at, id);
    return id;
  };
  const sepIdFor = async (b: { kind: string; refId: string } | null, edge: "start" | "end") => {
    if (!b) return null;
    if (b.kind === "separator") return b.refId; // すでに separators へ移送済み
    const sleep = actById.get(b.refId);
    const at = edge === "start" ? sleep?.endedAt : sleep?.startedAt; // 起床 / 就寝
    return at ? await ensureSep(at, "wake") : null;
  };
  await tx.table("dailies").toCollection().modify(async (d) => {
    d.startSeparatorId ??= (await sepIdFor(d.startBoundary, "start"))
      ?? (await ensureSep(d.createdAt, "wake")); // 解決不能時は createdAt で補完
    d.endSeparatorId ??= await sepIdFor(d.endBoundary, "end");
    delete d.startBoundary;
    delete d.endBoundary;
  });
});
```

- `Payment` への `methodId` / `note` 追加、`Activity` への `startedAtEstimated` 追加は **埋め込み/任意フィールド** のため読み出し時の補完で足り、インデックス変更も不要（version 2 で対応済み）。
- version 2 の `displayStartDate`/`displayEndDate` バックフィル `upgrade()` は **そのまま残す**（version 1 から直接立ち上げる環境のため）。
- `KakeiboDB` クラスに `separators` の `Table` を持たせ、`dailySeparators` の宣言は撤去。`Separator` 型を import。
- 境界モード設定（`dailyBoundaryMode`/`dailyFixedBoundaryTime`・§6.1.4）の保存先（Dexie `settings` テーブル / localStorage）は実装時に確認。
- `lib/seed.ts` の `seedIfEmpty()` は PaymentMethod・初期 ActivityPreset を投入（既存）。デイリー初期化は `startSeparatorId`（＋ Separator 作成）/`displayStartDate`/`displayEndDate` を持つ新形へ。

---

## 9. 影響を受けるファイル一覧（データ層）

| ファイル | 変更内容 |
| --- | --- |
| `lib/domain/types.ts` | **【本改訂】`Daily` から `startBoundary`/`endBoundary` を削除し `startSeparatorId`/`endSeparatorId` を追加。`BoundaryRef`/`BoundaryKind` を削除。`DailySeparator`→`Separator`（`{id, at, source?}`）へ一般化（`DailySeparatorId`→`SeparatorId`）。`ResolvedDaily` は `startedAt`/`endedAt` を Separator から導出し `startKind`/`endKind` 削除**。（既存）`Payment` に `methodId`/`note`、`Activity` に `startedAtEstimated?`、`Daily` に `displayStartDate`/`displayEndDate`、`PaymentMethod`/`ActivityPreset` 型・各ブランド ID |
| `lib/domain/ids.ts` | `newPaymentMethodId` / `newActivityPresetId` 追加（既存）。`newDailySeparatorId`→`newSeparatorId` に改称 |
| `lib/domain/tag-presets.ts` | `ActivityDraft` に `placement`/`editorMode`/`inheritedProjectIds`、`Placement` 型追加 |
| `lib/domain/daily-boundaries.ts` | **【本改訂】`resolveDaily` を「Separator 参照→`startedAt`/`endedAt` 導出（`endedAt` は終了境界が無ければ次デイリーの開始境界で暫定）」へ。** `date = displayStartDate`。中点ルール `computeDailyDate`・`previousDailyDate` 削除（既存） |
| `lib/domain/daily-sleep-link.ts`（新規） | 睡眠↔Separator の時刻一致判定・連動更新、`dailyOfActivity`（帰属）、連続/gap 判定（[02 §6.1-§6.3](./design-02-business-rules.md)） |
| `lib/db/index.ts` | **【本改訂】version 3 追加**（`dailies` を Separator 参照インデックス化、`separators` テーブル新設（旧 `dailySeparators` 改称）＋`upgrade()` で `BoundaryRef`→Separator 変換、`Table`/import 整理）。（既存）version 2 |
| `lib/db/dailies.ts` | **【本改訂】作成は `startSeparatorId`（Separator 作成・共有 or 新規）/`endSeparatorId=null`。`completeDaily`（終了境界設定）・`startDayByWakeUp`/`startDayByFixedTime`・境界の隣接連動/睡眠連動/非オーバーラップ検証**を追加。`displayStartDate`/`displayEndDate` 初期化（21時ルール）・範囲編集 API（既存） |
| `lib/db/separators.ts`（新規・旧 daily-separators 改称） | Separator CRUD（時刻・共有/新規・連動更新） |
| `lib/db/settings.ts` または `state/settings.ts`（新規） | **デイリー境界モード設定**（`dailyBoundaryMode: "fixedTime"\|"sleepWake"` / `dailyFixedBoundaryTime`）。保存先（Dexie `settings` テーブル / localStorage）は実装時に確認（§6.1.4） |
| `lib/db/masters.ts` | PaymentMethod CRUD（既存） |
| `lib/db/activity-presets.ts`（新規） | ActivityPreset CRUD（[05](./design-05-activity-presets.md)） |
| `lib/seed.ts` | PaymentMethod・初期 ActivityPreset の投入（既存）。デイリー初期化を新形（`startSeparatorId` ＋ Separator 作成）へ |

> **再オープン注意**: feature-tasks E0/E1 は旧 Daily（境界モデル）前提で `[x]` 済み。本改訂で `lib/domain/types.ts` の Daily・`db/index.ts`・`db/dailies.ts`・`daily-boundaries.ts` は **再実装が必要**（[feature-tasks](./feature-tasks.md) 参照）。

---

## 10. このファイルが対応するテストケース

- TC-PAY-04（支払い項目に方法・カテゴリ・メモ）: §3
- TC-TLB-01〜04 のデータ基盤（ActivityPreset）: §5
- TC-DLY-01/02（デイリーの表示日付・21時ルール・範囲編集）: §6.2
- TC-DAC-01〜09 のデータ基盤（作成/完了/睡眠の分離・起床フロー）: §6.0-§6.3、**開始境界＝`Separator.at`（②では起床時刻）**
- TC-DDB-07〜11（デイリードロワーの境界時刻編集・睡眠連動・セレクタ）のデータ基盤: §6.0, §6.1.1
- TC-DRW-03/04（配置・編集モードの状態）: §7
- **アクティビティ親の非循環（新規 TC 想定）**: §2.2 / **デイリー帰属＝時刻範囲（新規 TC 想定）**: §2.3 / **連続・gap・非オーバーラップ（新規 TC 想定）**: §6.1.2 / **境界モード①②（新規 TC 想定）**: §6.1.4
