# 設計 01 — ドメインモデル

> 追加要件 [requirements.md](../requirements.md) / テストケース [test-cases.md](./test-cases.md) を実装可能レベルまで詳細化した設計の一部。
> 関連: [02 ビジネスルール](./design-02-business-rules.md) / [03 ドロワー](./design-03-drawer.md) / [04 画面・UI](./design-04-screens-ui.md) / [05 アクティビティプリセット](./design-05-activity-presets.md)

本ファイルは **データモデルの変更点** を定義する。既存モデルは `apps/kakeibo-diary-pwa/lib/domain/types.ts` を基準とし、差分のみを「追加」「変更」「新規」で示す。

---

## 1. 用語（追加分）

| 用語 | 意味 |
| --- | --- |
| デイリーダッシュボード | デイリー画面のカレンダーカード下部に表示する、その日のデイリー概要（日付・日記・睡眠・支出割合）。既存 `DailySummary` の拡張。 |
| デイリードロワー (DailyDrawer) | 日記・前後の睡眠・起床/就寝時刻を編集する新規ボトムシート。アクティビティ用ドロワーとは別物。 |
| アクティビティプリセット (ActivityPreset) | よく使うアクティビティの雛形。タイムライン最下部に並び、タップで作成ドロワーをプリセット内容で開く。詳細は [05](./design-05-activity-presets.md)。 |
| 配置 (Placement) | 新規アクティビティをツリーのどこに挿入するかの指定。基準アクティビティ + モード（後ろ / 子）で表現。詳細は [02 §3](./design-02-business-rules.md)。 |
| 基準アクティビティ (Anchor) | 配置の起点となる既存アクティビティ。 |
| 直接プロジェクト / 継承プロジェクト | アクティビティ自身の `projectIds` に入っているものが「直接」、祖先から受け継ぐものが「継承（間接）」。 |
| 編集モード (EditorMode) | ドロワーの `normal`（通常）/ `payment`（支払い）。支払い欄の表示を制御する。 |
| ドロワーセッション (DrawerSession) | ドロワーを開いてから閉じる/キャンセルするまでの、ロールバック用スナップショットを保持する単位。永続化しない。詳細は [03](./design-03-drawer.md)。 |
| 支払い方法 (PaymentMethod) | 現金・カード等の支払い手段マスタ。新規エンティティ。 |
| 睡眠セパレータ | 2つのデイリーを区切っている **Sleep アクティビティ**（`isSleep=true`）。1つのデイリーの終了境界かつ次のデイリーの開始境界になりうる（[requirements.md](../requirements.md) L17-21）。データ上は `BoundaryRef.kind="wake"` で参照される Sleep。 |
| セパレータ (DailySeparator) | 睡眠を伴わずにデイリーを区切るための非睡眠境界（既存エンティティ）。「起床時間でもここで区切りたい」ニーズ（L21）に対応。`BoundaryRef.kind="separator"`。 |
| 表示日付範囲 (displayDateRange) | デイリーをカレンダー上のどの日付（範囲）に表示するか。**保存値**（§6.2）。作成時刻から 21時ルールで初期化し、ユーザーが範囲を編集できる（L22）。従来の中点ルール（導出）を置き換える。 |
| 推定就寝時刻 (startedAtEstimated) | 起床フローで前回の就寝が無いとき、就寝時刻を「起床の6時間前」で暫定自動入力した Sleep に立つフラグ。UI でオレンジ・ハイライト表示し、ユーザーが就寝時刻を編集すると解除（§2.1 / [02 §6.4](./design-02-business-rules.md)）。 |

---

## 1.5 エンティティ関連図

太字＝本要件での新規/変更。`Payment` は `Activity` に埋め込まれる値オブジェクト。

```mermaid
erDiagram
  Activity ||--o{ Activity : parentId
  Activity ||--o{ Payment : embeds
  Activity }o--o{ Project : projectIds
  Activity }o--o| ActivityType : typeId
  Payment }o--o| PaymentLabel : labelId
  Payment }o--o| PaymentMethod : methodId
  Daily }o--|| Activity : sleepBoundary
  Daily }o--o| DailySeparator : sepBoundary
  ActivityPreset }o--o| ActivityType : typeId
  ActivityPreset }o--o{ Project : projectIds

  Activity {
    string startedAt "就寝時刻含む(必須)"
    boolean startedAtEstimated "推定就寝フラグ__新規"
  }
  Daily {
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

## 6. 変更: Daily（表示日付範囲の保存・境界の明確化）

[requirements.md](../requirements.md) L17-22 の【追加】を反映する。Daily は既存どおり **2つの境界（`startBoundary` / `endBoundary`）に明示的に紐づき、日記など固有データを持つエンティティ**（L17-18）。本要件では **`displayStartDate` / `displayEndDate` の 2 フィールドを追加**し、日付導出ロジック（中点ルール）を保存値へ置き換える。

### 6.1 境界と用語（L17-21 の明確化・モデル変更なし）

| 概念 | データ表現 |
| --- | --- |
| デイリー | `Daily`。`startBoundary`（必須）/ `endBoundary`（進行中は null）を持つ |
| 睡眠セパレータ | デイリーを区切る Sleep アクティビティ。`BoundaryRef.kind="wake"` で参照。1つの Sleep が **あるデイリーの `endBoundary` かつ次のデイリーの `startBoundary`** になりうる（L19）。仮眠等、どのデイリー境界にもならない Sleep もある |
| セパレータ | 睡眠を伴わない区切り `DailySeparator`。`BoundaryRef.kind="separator"`（L21） |

「起床/就寝の編集」「前回の睡眠・次の睡眠」はすべて **Sleep アクティビティの編集**として実現する（操作規則は [02 §6](./design-02-business-rules.md)、UI は [04 §2](./design-04-screens-ui.md)）。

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
- 移行: 既存行は version 2 アップグレード時に旧導出日付（または `createdAt` の日付）で `displayStartDate`/`displayEndDate` を補完（§8）。

### 6.3 起床フローで作るデイリー（統合・TC-DDB-03 / TC-DAC 群）

「1日を始める（起床）」は **その日付のデイリーが無いときの唯一の作成導線**（②空タイムラインの「記録を開始」・③ダッシュボードの「記録をはじめる」は同一）。作成されるデイリーの `startBoundary` は **常に `wake`（Sleep アクティビティ）** とする。

- 前回の就寝（= 最新 Sleep が `endedAt=null`）があれば、その Sleep を起床完了させて `startBoundary` にする。
- 前回の就寝が無ければ、新規 Sleep を作成（就寝時刻 = 起床の6時間前で暫定自動入力・`startedAtEstimated=true`、§2.1）し、その `endedAt`（= 起床時刻 = 操作時刻）を `startBoundary` にする。
- 分岐の詳細フロー・文言は [02 §6.4](./design-02-business-rules.md)、UI は [04 §4](./design-04-screens-ui.md)。
- これに伴い、旧設計の **「デイリーアクティビティ」（先頭の特殊アクティビティ）概念は廃止**し、起床はデイリー（境界）の作成として表現する（要件 L24-30 に整合）。
- 旧 `startDailyForDate(date)`（セパレータ起点）は不要。`DailySeparator` 起点の作成はユーザーが明示的に区切る場合（L21）にのみ用いる。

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

`apps/kakeibo-diary-pwa/lib/db/index.ts` は現在 version 1。**version 2** を追加する。

```ts
this.version(2).stores({
  // 既存テーブルは据え置き（インデックス変更なし）
  activities: "id, parentId, startedAt, endedAt, typeId, *projectIds, *tagIds, orderIndex",
  activityTypes: "id, parentId, name, isSleep, isPayment",
  projects: "id, parentId, categoryId, isArchived, title",
  projectCategories: "id, parentId, name",
  paymentLabels: "id, parentId, name",
  // 変更: 表示日付範囲でカレンダー絞り込みするためインデックス追加
  dailies: "id, createdAt, displayStartDate, displayEndDate",
  dailySeparators: "id, at",
  tags: "id, &name",
  // 追加
  paymentMethods: "id, parentId, name",
  activityPresets: "id, orderIndex, usageCount, lastUsedAt",
});
```

- `Payment` への `methodId` / `note` 追加、`Activity` への `startedAtEstimated` 追加は **埋め込み/任意フィールド** のため読み出し時の補完で足り、インデックス変更も不要。
- `Daily` への `displayStartDate` / `displayEndDate` は **インデックス対象**かつ移行で値が必要なため、version 2 の `upgrade()` で既存行をバックフィルする:

```ts
this.version(2).stores({ /* 上記 */ }).upgrade(async (tx) => {
  // 既存デイリーに表示日付範囲を補完（旧・導出日付がなければ createdAt の日付）。
  await tx.table("dailies").toCollection().modify((d) => {
    const ymd = (d.date ?? d.createdAt)?.slice(0, 10);
    d.displayStartDate ??= ymd;
    d.displayEndDate ??= ymd;
  });
});
```

- `KakeiboDB` クラスに `paymentMethods` / `activityPresets` の `Table` を追加。
- `lib/seed.ts` の `seedIfEmpty()` に PaymentMethod と初期 ActivityPreset 投入を追加。

---

## 9. 影響を受けるファイル一覧（データ層）

| ファイル | 変更内容 |
| --- | --- |
| `lib/domain/types.ts` | `Payment` に `methodId`/`note` 追加、`Activity` に `startedAtEstimated?` 追加、`Daily` に `displayStartDate`/`displayEndDate` 追加、`PaymentMethod`/`ActivityPreset` 型・各ブランド ID 追加 |
| `lib/domain/ids.ts` | `newPaymentMethodId` / `newActivityPresetId` 追加 |
| `lib/domain/tag-presets.ts` | `ActivityDraft` に `placement`/`editorMode`/`inheritedProjectIds`、`Placement` 型追加 |
| `lib/domain/daily-boundaries.ts` | **中点ルール廃止**: `computeDailyDate` 削除、`resolveDaily` の日付導出を `displayStartDate` 参照へ変更（`previousDailyDate`/§2.2 推定も削除） |
| `lib/db/index.ts` | version 2、`dailies` インデックス拡張＋`upgrade()` バックフィル、`paymentMethods`/`activityPresets` テーブル追加 |
| `lib/db/dailies.ts` | デイリー作成時の `displayStartDate`/`displayEndDate` 初期化（21時ルール）、範囲編集 API |
| `lib/db/masters.ts` | PaymentMethod CRUD 追加 |
| `lib/db/activity-presets.ts`（新規） | ActivityPreset CRUD（[05](./design-05-activity-presets.md)） |
| `lib/seed.ts` | PaymentMethod・初期 ActivityPreset の投入 |

---

## 10. このファイルが対応するテストケース

- TC-PAY-04（支払い項目に方法・カテゴリ・メモ）: §3
- TC-TLB-01〜04 のデータ基盤（ActivityPreset）: §5
- TC-DLY-01/02（デイリーの表示日付・21時ルール・範囲編集）: §6.2
- TC-DAC-01〜09 のデータ基盤（起床フローでのデイリー作成・睡眠未記録）: §6.3
- TC-DRW-03/04（配置・編集モードの状態）: §7
