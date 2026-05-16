# 基本設計：ドメインモデル

要件定義 [requirements.md](../requirements.md) に対応するドメインモデル。

> **注**：DB スキーマ（Prisma 等の物理モデル）はドメインが固まった上で別途検討する。本文書はあくまで論理モデル。

## 1. クラス図（Mermaid）

```mermaid
classDiagram
  class Record {
    <<abstract>>
    +id: RecordId
    +title: string
    +body?: string
    +isPrimary: boolean
    +kindIds: KindId[]
    +tagIds: TagId[]
    +createdAt: DateTime
    +updatedAt: DateTime
  }

  class Project {
    +parentProjectIds: ProjectId[]
    +isArchived: boolean
  }

  class Activity {
    +startAt: DateTime
    +endAt?: DateTime
    +parentActivityId?: ActivityId
    +projectIds: ProjectId[]
  }

  class Daily {
    <<derived>>
    +start: DateTime
    +end?: DateTime
    +startBoundary?: Activity
    +endBoundary?: Activity
  }

  class Kind {
    <<system-defined>>
    +id: KindId
    +name: string
    +description: string
    +enablesPayment: boolean
    +isSleep: boolean
  }

  class Tag {
    +id: TagId
    +name: string
    +color?: string
  }

  class TagKindMapping {
    +tagId: TagId
    +kindIds: KindId[]
  }

  class Payment {
    +id: PaymentId
    +activityId: ActivityId
    +category: string
    +amount: int
    +paidAt: DateTime
    +appliedRange: AppliedRange
    +note?: string
  }

  class AppliedRange {
    <<value-object>>
    +from: DateTime
    +to: DateTime
  }

  class SavedFilter {
    +id: SavedFilterId
    +name: string
    +conditions: FilterConditions
  }

  Record <|-- Project
  Record <|-- Activity

  Project "0..*" --> "0..*" Project : parentProjects (DAG)
  Activity "0..1 parent" --> "0..* children" Activity : parentActivity (tree)
  Activity "0..*" -- "0..*" Project : projects
  Record "0..*" -- "0..*" Kind : kinds
  Record "0..*" -- "0..*" Tag : tags
  Tag "1" --> "0..*" Kind : maps to (via TagKindMapping)
  Activity "1" --> "0..*" Payment : payments
  Payment "1" --> "1" AppliedRange : applied
  Daily ..> Activity : derived from sleep activities
```

> v5 ではドメイン上 `Record` を共通概念として持つが、実装上 `type` 列で区別するか、別テーブル/別インタフェースとして表現するかは実装判断（DB 設計時に決定）。

## 2. エンティティ詳細

### 2.1 Record（抽象）

| フィールド | 型 | 説明 |
| --- | --- | --- |
| id | RecordId (cuid) | 主キー |
| title | string | 必須・空不可・trim 後 1〜200文字 |
| body | string? | 本文 |
| isPrimary | boolean | タイムラインで通常表示するか（デフォルト true） |
| kindIds | KindId[] | 紐づく種類（0..N） |
| tagIds | TagId[] | 紐づくタグ（0..N） |
| createdAt | DateTime | 監査用 |
| updatedAt | DateTime | 監査用 |

#### 不変条件
- `title` は trim 後 1 文字以上、200 文字以下。
- 親子関係に循環は無い。

### 2.2 Project

| フィールド | 型 | 説明 |
| --- | --- | --- |
| （Record の全フィールド） | | 継承 |
| parentProjectIds | ProjectId[] | 親プロジェクト（複数許容、DAG） |
| isArchived | boolean | アーカイブ状態（デフォルト false） |

#### 不変条件
- プロジェクト同士の循環参照は不可。
- 自分自身を `parentProjectIds` に含まない。

### 2.3 Activity

| フィールド | 型 | 説明 |
| --- | --- | --- |
| （Record の全フィールド） | | 継承 |
| startAt | DateTime | 必須 |
| endAt | DateTime? | 任意（未指定 = 継続中） |
| parentActivityId | ActivityId? | 親アクティビティ（単一・木構造） |
| projectIds | ProjectId[] | 所属プロジェクト（0..N、N:N） |

#### 不変条件
- `startAt` は必須。
- `endAt` が指定されている場合 `endAt >= startAt`。
- `parentActivityId` で循環しない。
- 種類「支払い」を持たない場合、紐づく Payment が存在してはならない（→ FR-PM-01）。

#### 派生プロパティ
- `daily: Daily` — `startAt` を含むデイリー（→ FR-DL-02、`resolveDaily(this)`）
- `effectiveProjectIds: ProjectId[]` — 自分の `projectIds` ∪ 親アクティビティから継承（明示的に解除されたものを除く）

### 2.4 Daily（派生エンティティ）

**永続化しない**。クエリ時に睡眠アクティビティから算出する。

| フィールド | 型 | 説明 |
| --- | --- | --- |
| start | DateTime | デイリーの開始（直前の起床時刻） |
| end | DateTime? | デイリーの終了（次の起床時刻、無ければ未確定） |
| startBoundary | Activity? | 開始境界となった睡眠アクティビティ（無ければサービス開始時刻が境界） |
| endBoundary | Activity? | 終了境界となった睡眠アクティビティ |

#### 算出ルール
`resolveDaily(at: DateTime): Daily`
1. `at` 以前で最も近い 睡眠アクティビティの `endAt`（起床時刻）を `start` とする。無ければ最古点（システム初回利用時刻）を仮置き。
2. `at` 以後で最も近い 睡眠アクティビティの `endAt` を `end` とする。無ければ `end = undefined`。
3. 該当する境界アクティビティを `startBoundary`, `endBoundary` に格納する。

### 2.5 Kind（システム定義）

| フィールド | 型 | 説明 |
| --- | --- | --- |
| id | KindId | 固定 ID |
| name | string | システム定義の固定文字列 |
| description | string | UI 表示用説明 |
| enablesPayment | boolean | true なら支払い入力欄が有効になる |
| isSleep | boolean | true ならデイリー境界を構成する |

#### v5 で定義する種類

| id | name | description | enablesPayment | isSleep |
| --- | --- | --- | --- | --- |
| `payment` | 支払い | 金銭の支払いを伴う | true | false |
| `move` | 移動 | 移動行動 | false | false |
| `meal` | 食事 | 食事 | false | false |
| `sleep` | 睡眠 | 睡眠（デイリー境界を構成） | false | true |

v5 ではユーザーは追加・削除・編集できない。

### 2.6 Tag

| フィールド | 型 | 説明 |
| --- | --- | --- |
| id | TagId | 主キー |
| name | string (unique) | ユーザー定義の自由文字列 |
| color | string? | 表示色 |

### 2.7 TagKindMapping

タグ単位で「自動付与する種類」の対応を保持。

| フィールド | 型 | 説明 |
| --- | --- | --- |
| tagId | TagId | 主キー（タグ1つにつき1レコード） |
| kindIds | KindId[] | 自動付与される種類（0..N） |

例：`{ tagId: <電車移動>, kindIds: [<move>, <payment>] }`

### 2.8 Payment

| フィールド | 型 | 説明 |
| --- | --- | --- |
| id | PaymentId | 主キー |
| activityId | ActivityId | 紐づくアクティビティ |
| category | string | カテゴリ（自由文字列：食費／生活費 等） |
| amount | int (≥ 0) | 金額（円・整数） |
| paidAt | DateTime | 支払日時 |
| appliedRange | AppliedRange | 適用期間 |
| note | string? | メモ |

#### 不変条件
- `amount >= 0`。
- `appliedRange.from <= appliedRange.to`。
- 紐づく Activity が種類「支払い」(`payment`) を持っていること。

### 2.9 AppliedRange（値オブジェクト）

| フィールド | 型 | 説明 |
| --- | --- | --- |
| from | DateTime | 適用期間の開始 |
| to | DateTime | 適用期間の終了 |

`from == to` の場合は単点（瞬間的な受益）を表す。

### 2.10 SavedFilter

| フィールド | 型 | 説明 |
| --- | --- | --- |
| id | SavedFilterId | 主キー |
| name | string (unique) | フィルタ名 |
| conditions | FilterConditions | 条件 JSON |

`FilterConditions`：
```ts
{
  kindIds?: KindId[],
  excludeKindIds?: KindId[],
  tagIds?: TagId[],
  parentRecordId?: RecordId,
  excludeArchived?: boolean,
}
```

## 3. リレーション

| 関係 | 多重度 | 備考 |
| --- | --- | --- |
| Project — Project (parent) | N:N | DAG。中間テーブル `ProjectParent` を想定 |
| Activity — Activity (parent) | N:1 | 木構造 |
| Activity — Project | N:N | 中間テーブル `ActivityProject` を想定 |
| Record — Kind | N:N | 中間テーブル `RecordKind` を想定 |
| Record — Tag | N:N | 中間テーブル `RecordTag` を想定 |
| Tag — Kind | N:N | `TagKindMapping` 経由（中間テーブル `TagKindMappingKind`） |
| Activity — Payment | 1:N | Payment は `activityId` を持つ |

## 4. 派生値・ドメインサービス

### 4.1 `resolveDaily(at: DateTime): Daily`
- 2.4 算出ルールに従ってデイリー区間を返す。

### 4.2 `activitiesOfDaily(daily: Daily): Activity[]`
- `daily.start <= startAt < daily.end` のアクティビティを返す（end が未確定なら開区間扱い）。
- 表示用：開始時刻順、階層構造を保持。

### 4.3 `totalPayment(record: Record): MoneyAmount`
```
if record is Activity and record has direct payments:
  return sum(record.payments.amount)
else:
  return sum(totalPayment(child) for child in record.descendants)
```
- 「自身に payments があれば自分の合計、無ければ子孫から集計」という v3 と同じ思想。

### 4.4 `totalPaymentInDaily(record: Record, daily: Daily): MoneyAmount`
- record の全 Payment（直接 + 子孫から）について、各 Payment の `appliedRange` と `daily` 区間の重なりを日割り按分。
- アルゴリズム：
  ```
  total = 0
  for p in collectPayments(record):
    overlap = duration(intersection(p.appliedRange, [daily.start, daily.end]))
    full = duration(p.appliedRange)  // from == to なら 1日 とみなす単純化ルール
    total += p.amount * (overlap / full)
  return round(total)
  ```
- 単純化：適用期間が単点（from == to）の場合、その時刻が daily 区間内なら全額、外なら 0。

### 4.5 `applyTagKindMapping(record: Record, addedTagIds: TagId[]): KindId[]`
- 付与されたタグそれぞれについて `TagKindMapping.kindIds` を取得し union。
- 既に record に付いている種類は重複させない。
- 戻り値：新たに付与すべき種類の ID 一覧。
- マッピング設定変更は **遡及しない**。次回の編集・タグ付与時に再評価される。

### 4.6 `moveActivityHierarchy(activity, direction): void`
階層操作の意味論。

| direction | 動作 | 前提 |
| --- | --- | --- |
| `promote` (左) | `activity.parentActivityId = activity.parent.parentActivityId`（親の親が新しい親）。順序は親の「次の兄弟」位置。 | 親が存在する。親がルートなら自分もルートになる。 |
| `demote` (右) | `activity.parentActivityId = previousSibling.id`。直前兄弟の「最後の子」位置に。 | 直前の兄弟が存在する。 |
| `jumpUp` (上) | promote と同等。視覚的に「親の前の兄弟」位置へ。 | 自分が最初の子である。 |
| `jumpDown` (下) | promote の派生。「親の次の兄弟」位置へ。 | 自分が最後の子である。 |

- 開始/終了時刻は変更しない。
- 所属プロジェクトは保持する。
- 親アクティビティから継承していたプロジェクトは、親が変わると `effectiveProjectIds` の継承元が変わる（明示的に保存していた `projectIds` は変わらない）。

### 4.7 `validateRecord(record): ValidationResult`
- タイトル空チェック。
- 循環参照チェック（Activity 親、Project 親）。
- Activity の時刻整合性チェック。
- 種類「支払い」と Payment 紐付けの整合性チェック。

## 5. 値オブジェクト

- `TimeRange { start: DateTime, end?: DateTime }`：`end < start` 不可。
- `AppliedRange { from: DateTime, to: DateTime }`：`to < from` 不可。
- `MoneyAmount = int (>=0)`：負値は不可。
- `RecordTitle = string (trim 後 1〜200文字)`。

## 6. 識別子

- すべて `cuid` 文字列。
- `RecordId`, `ProjectId`, `ActivityId`, `KindId`, `TagId`, `PaymentId`, `SavedFilterId` は TypeScript 上は branded type にすると安全。

## 7. ビジネスルール一覧（再掲）

| ルール | 内容 |
| --- | --- |
| BR-01 | レコードのタイトルは trim 後 1〜200 文字。 |
| BR-02 | アクティビティの親は単一、循環不可。 |
| BR-03 | プロジェクトの親は複数（DAG）、循環不可。 |
| BR-04 | アクティビティは 0..N のプロジェクトに所属できる。 |
| BR-05 | 種類はシステム定義のみ（v5）、ユーザーは追加・削除できない。 |
| BR-06 | タグはユーザー自由作成、システムは内容を解釈しない。 |
| BR-07 | タグ→種類マッピングはタグ付与時に種類を自動付与する。マッピング変更は遡及しない。 |
| BR-08 | 種類「支払い」を持たないアクティビティに Payment を紐づけることはできない。 |
| BR-09 | 種類「睡眠」を持つアクティビティはデイリー境界を構成する。 |
| BR-10 | デイリーは永続化されない派生エンティティ。 |
| BR-11 | デイリー集計は適用期間の重なり率で日割り按分する。 |
| BR-12 | アクティビティの開始/終了が複数デイリーをまたいでもよい（表示上は開始時刻のデイリーに属する）。 |
| BR-13 | 階層操作（昇格・降格）は時刻・所属プロジェクトを変更しない。 |
