# 基本設計：ドメインモデル

要件定義 [requirements.md](../requirements.md) に対応するドメインモデル。

## 1. クラス図（概念）

```mermaid
classDiagram
  class Record {
    +id: RecordId
    +type: RecordType
    +title: string
    +body?: string
    +isPrimary: boolean
    +parentId?: RecordId
    +tags: Tag[]
    +createdAt: DateTime
    +updatedAt: DateTime
  }

  class Project {
    ※type = PROJECT
  }

  class Activity {
    +startAt: DateTime
    +endAt?: DateTime
    +dailyId?: RecordId
    ※type = ACTIVITY
  }

  class DailyActivity {
    +prevDailyId?: RecordId
    ※type = DAILY_ACTIVITY
    ※必ず「デイリー」タグを持つ
  }

  class MonthlyActivity {
    ※type = MONTHLY_ACTIVITY
    ※必ず「マンスリー」タグを持つ
  }

  class YearlyActivity {
    ※type = YEARLY_ACTIVITY
    ※必ず「年間」タグを持つ
  }

  class Tag {
    +id: TagId
    +name: string
    +isSystemDefined: boolean
    +isDeletable: boolean
    +color?: string
  }

  class Payment {
    +id: PaymentId
    +recordId: RecordId
    +category: string
    +amount: int
    +note?: string
  }

  class SavedFilter {
    +id
    +name
    +conditions: Json
  }

  Record <|-- Project
  Record <|-- Activity
  Activity <|-- DailyActivity
  Activity <|-- MonthlyActivity
  Activity <|-- YearlyActivity

  Record "0..1 parent" --> "0..* children" Record : parent
  DailyActivity "0..1 prev" --> "0..1 next" DailyActivity : prevDaily
  Activity "0..*" --> "0..1" DailyActivity : daily
  Record "0..*" -- "0..*" Tag : tags
  Record "1" --> "0..*" Payment : payments
```

> v1 ではクラスの分割は **論理上の区別**。実装は単一の `Record` テーブル＋`type` 列で表現する（後述）。

## 2. エンティティ詳細

### 2.1 Record（基底）

| フィールド | 型 | 説明 |
| --- | --- | --- |
| id | string (cuid) | 主キー |
| type | enum | `PROJECT` / `ACTIVITY` / `DAILY_ACTIVITY` / `MONTHLY_ACTIVITY` / `YEARLY_ACTIVITY` |
| title | string | 必須・空不可 |
| body | string? | 本文 |
| isPrimary | boolean | タイムラインで通常表示するか（デフォルト true） |
| parentId | string? | 親レコード ID。種類は問わない |
| startAt | DateTime? | Activity 系のみ使用（必須） |
| endAt | DateTime? | Activity 系のみ使用（任意） |
| dailyId | string? | Activity 系のみ。所属するデイリー（非正規化） |
| prevDailyId | string? | DAILY_ACTIVITY のみ。前日デイリー（unique） |
| createdAt / updatedAt | DateTime | 監査用 |

#### 不変条件
- `title` は trim 後 1 文字以上。
- 親子関係に循環は無い（祖先側に自分自身が現れない）。
- `type = ACTIVITY/DAILY_/MONTHLY_/YEARLY_` の場合、`startAt` 必須。
- `endAt` 指定時は `endAt >= startAt`。
- `type = DAILY_ACTIVITY` のレコードは必ず `デイリー` タグを持つ。
- `type = MONTHLY_ACTIVITY` のレコードは必ず `マンスリー` タグを持つ。
- `type = YEARLY_ACTIVITY` のレコードは必ず `年間` タグを持つ。
- `DAILY_ACTIVITY` 以外のレコードは `prevDailyId` を持たない。
- `PROJECT` は `startAt / endAt / dailyId` を持たない。

### 2.2 Tag

| フィールド | 型 | 説明 |
| --- | --- | --- |
| id | string | 主キー |
| name | string (unique) | タグ名 |
| isSystemDefined | boolean | システム既定タグなら true |
| isDeletable | boolean | false の場合 UI/API で削除不可 |
| color | string? | 表示色（任意） |

#### システム既定タグ（seed）

| name | isSystemDefined | isDeletable |
| --- | --- | --- |
| デイリー | true | false |
| マンスリー | true | false |
| 年間 | true | false |
| 睡眠 | true | false |
| 支払い | true | false |
| 食事 | true | true |
| 移動 | true | true |

### 2.3 Payment

| フィールド | 型 | 説明 |
| --- | --- | --- |
| id | string | 主キー |
| recordId | string | 紐づくレコード（ACTIVITY か PROJECT を想定） |
| category | string | カテゴリ（自由文字列：食費／生活費 等） |
| amount | int | 金額（円・整数） |
| note | string? | メモ |

### 2.4 SavedFilter

| フィールド | 型 | 説明 |
| --- | --- | --- |
| id | string | |
| name | string (unique) | フィルタ名 |
| conditions | JSON | `{ tagIds?: string[], parentId?: string, excludeTagIds?: string[] }` |

## 3. リレーション

| 関係 | 型 | 備考 |
| --- | --- | --- |
| Record.parent — Record.children | N:1 | 同一テーブル内ツリー |
| Record(DAILY).prevDaily — Record(DAILY).nextDaily | 1:1 | デイリーチェーン（unique） |
| Record(ACTIVITY).daily — Record(DAILY).ownedActivities | N:1 | 非正規化キャッシュ |
| Record ↔ Tag | N:N | 中間テーブル `RecordTag` |
| Record — Payment | 1:N | `recordId` を持つ |

## 4. 派生値・集計

### 4.1 レコードの支払い合計 `totalPayment(record)`

```
if record.payments.length > 0:
  return sum(record.payments.amount)
else:
  return sum(totalPayment(r) for r in record.descendantsContainingPaymentsRoot)
```

実装上は再帰 CTE で「直接の支払いがあるノードはそれを採用、無いノードは子に処理を委ねる」を表現する。v1 では「自身に payments があるなら自分を採用、無ければ子孫の payments 合計」を1階層下から再帰でたどる単純実装でよい。

### 4.2 子孫アクティビティ取得 `descendantActivities(record)`

`Record.parent` ツリーを DFS でたどり、`type` が `ACTIVITY/DAILY_/MONTHLY_/YEARLY_` のものを集める。

### 4.3 デイリー所属の解決 `resolveDaily(activity)`

```
cur = activity
while cur:
  if cur.type == DAILY_ACTIVITY: return cur
  cur = cur.parent
return null  // 親をたどってもデイリーに行き着かない
```

新規アクティビティ作成時、`dailyId` を上記関数で解決して保存する（パフォーマンス用のキャッシュ）。

## 5. 値オブジェクト

- `TimeRange { start: DateTime, end?: DateTime }`：`end < start` 不可。
- `MoneyAmount = int (>=0)`：負値は不可。
- `RecordTitle = string (trim 後 1〜200文字)`。

## 6. 識別子

- すべて `cuid` 文字列。
- `prevDailyId` に unique 制約を付け、デイリーチェーンが分岐しないことを保証する。

## 7. Prisma スキーマ対応（実装側）

```prisma
model Record {
  id          String     @id @default(cuid())
  type        RecordType
  title       String
  body        String?
  isPrimary   Boolean    @default(true)

  parentId    String?
  parent      Record?    @relation("RecordTree", fields: [parentId], references: [id])
  children    Record[]   @relation("RecordTree")

  startAt     DateTime?
  endAt       DateTime?

  dailyId     String?
  daily       Record?    @relation("DailyActivities", fields: [dailyId], references: [id])
  ownedActivities Record[] @relation("DailyActivities")

  prevDailyId String?    @unique
  prevDaily   Record?    @relation("DailyChain", fields: [prevDailyId], references: [id])
  nextDaily   Record?    @relation("DailyChain")

  payments    Payment[]
  recordTags  RecordTag[]

  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt

  @@index([type])
  @@index([dailyId])
  @@index([parentId])
  @@index([startAt])
}

enum RecordType {
  PROJECT
  ACTIVITY
  DAILY_ACTIVITY
  MONTHLY_ACTIVITY
  YEARLY_ACTIVITY
}
```

`Tag` `RecordTag` `Payment` `SavedFilter` は要件と素直に 1:1 対応。
