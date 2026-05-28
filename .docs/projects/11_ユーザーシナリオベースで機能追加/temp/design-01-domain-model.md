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

`apps/kakeibo-diary-pwa/lib/domain/types.ts` の `Activity` は **構造変更なし**。既存の `parentId` / `orderIndex` / `projectIds` / `payments` で本要件の大半を表現できる。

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

## 6. Daily / 睡眠まわり（変更なし・運用の明確化）

デイリーは既存どおり境界（`startBoundary` / `endBoundary`）で定義され、`wake` 境界は Sleep アクティビティ（`ActivityType.isSleep`）を参照する（`lib/domain/daily-boundaries.ts`）。

本要件で扱う「起床/就寝の編集」「前回の睡眠・次の睡眠」はすべて **Sleep アクティビティの編集**として実現する。モデル追加は不要。詳細な操作規則は [02 §6](./design-02-business-rules.md)、UI は [04 §2](./design-04-screens-ui.md)。

### 6.1 「記録をはじめる」で作るデイリー（TC-DDB-03）

睡眠がまだ無い日にデイリーを作る必要がある。既存の境界モデルは「睡眠 or セパレータ」を要求するため、以下の方針とする。

- `startBoundary` を **新規 DailySeparator（時刻 = その日の操作時刻 or 日付の正午起点）** とした Daily を作成する。
- 睡眠が未記録の間、デイリードロワー上部の睡眠枠は **点線プレースホルダ**（TC-DDB-09）。
- 後から「起床（前回の睡眠の終了時刻）」を入力すると、`startBoundary` を `wake` 境界へ昇格できる。

> これは新規 DB 関数 `startDailyForDate(date)` として実装する（[02 §6.4](./design-02-business-rules.md)）。境界昇格の可否は要検討事項（[02 §8](./design-02-business-rules.md)）。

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
  dailies: "id, createdAt",
  dailySeparators: "id, at",
  tags: "id, &name",
  // 追加
  paymentMethods: "id, parentId, name",
  activityPresets: "id, orderIndex, usageCount, lastUsedAt",
});
```

- `Payment` への `methodId` / `note` 追加は **埋め込み VO** のため Dexie のマイグレーション不要（既存行は `undefined` → 読み出し時に `null` 補完）。
- `KakeiboDB` クラスに `paymentMethods` / `activityPresets` の `Table` を追加。
- `lib/seed.ts` の `seedIfEmpty()` に PaymentMethod と初期 ActivityPreset 投入を追加。

---

## 9. 影響を受けるファイル一覧（データ層）

| ファイル | 変更内容 |
| --- | --- |
| `lib/domain/types.ts` | `Payment` に `methodId`/`note` 追加、`PaymentMethod`/`ActivityPreset` 型・各ブランド ID 追加 |
| `lib/domain/ids.ts` | `newPaymentMethodId` / `newActivityPresetId` 追加 |
| `lib/domain/tag-presets.ts` | `ActivityDraft` に `placement`/`editorMode`/`inheritedProjectIds`、`Placement` 型追加 |
| `lib/db/index.ts` | version 2、`paymentMethods`/`activityPresets` テーブル追加 |
| `lib/db/masters.ts` | PaymentMethod CRUD 追加 |
| `lib/db/activity-presets.ts`（新規） | ActivityPreset CRUD（[05](./design-05-activity-presets.md)） |
| `lib/seed.ts` | PaymentMethod・初期 ActivityPreset の投入 |

---

## 10. このファイルが対応するテストケース

- TC-PAY-04（支払い項目に方法・カテゴリ・メモ）: §3
- TC-TLB-01〜04 のデータ基盤（ActivityPreset）: §5
- TC-DDB-03/09 のデータ基盤（デイリー作成・睡眠未記録）: §6
- TC-DRW-03/04（配置・編集モードの状態）: §7
