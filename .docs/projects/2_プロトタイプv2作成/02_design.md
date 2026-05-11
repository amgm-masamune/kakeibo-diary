# 基本設計書 v1.0（プロトタイプv2）

※本ファイルは 01_requirement.md をもとにした基本設計。

---

## 1. アーキテクチャ概要

### 1.1 技術スタック

proto1 と同じ技術スタックを踏襲する。

| 区分 | 技術 |
|------|------|
| フロントエンド | React + TypeScript + Vite |
| UIコンポーネント | shadcn/ui |
| ルーティング | TanStack Router |
| API通信 | tRPC + TanStack Query |
| バックエンド | Node.js + tRPC |
| ORM | Prisma |
| データベース | PostgreSQL（Docker） |
| モノレポ管理 | Turborepo |

### 1.2 ディレクトリ構成

```
apps/
  proto2/
    api/      # tRPC APIサーバー
    web/      # Reactフロントエンド
packages/
  proto2/
    db/       # Prisma schema + client
    domain/   # 共通型・バリデーション（Zod）
```

---

## 2. ナビゲーション設計

### 2.1 ルート構成

```
/                           → デイリー画面（今日の日付にリダイレクト）
/daily/$date                → デイリー画面（指定日）
/records                    → レコード一覧画面
/records/new                → レコード新規作成画面
/records/$id                → レコード確認画面
/records/$id/edit           → レコード編集画面
/payments                   → 支払い集計画面
/settings                   → 設定画面（トップ）
/settings/tags              → タグ管理
/settings/categories        → 支払いカテゴリ管理
```

### 2.2 ボトムナビゲーション

全画面の下部に固定で表示する。

| タブ | アイコン | パス |
|------|---------|------|
| デイリー | CalendarDays | /daily/今日の日付 |
| レコード | List | /records |
| 支払い | Wallet | /payments |
| 設定 | Settings | /settings |

---

## 3. データベース設計

### 3.1 エンティティ関係（概念図）

```
YearlyActivity 1 ─── * MonthlyActivity 1 ─── * DailyActivity
                                                     │ prevDailyId（連結リスト）
                                                     │ dailyId（逆参照）
                                                     * Activity

Record ─── * Record（parent/children ツリー）
Record 1 ─── * RecordTag * ─── 1 Tag
Record 1 ─── * Payment * ─── 1 PaymentCategory
```

### 3.2 Prisma スキーマ

#### RecordType 列挙型

```prisma
enum RecordType {
  ACTIVITY
  DAILY_ACTIVITY
  MONTHLY_ACTIVITY
  YEARLY_ACTIVITY
  PROJECT
}
```

#### Record テーブル

proto1 の Record テーブルを拡張する。変更・追加点は末尾にコメントで示す。

```prisma
model Record {
  id   String     @id @default(cuid())
  type RecordType

  title String
  body  String?

  // Tree hierarchy: parent can be any Record type
  parentId String?
  parent   Record?  @relation("RecordTree", fields: [parentId], references: [id])
  children Record[] @relation("RecordTree")

  // Activity / DailyActivity fields
  startAt  DateTime?
  endAt    DateTime?
  location String?   // [追加] アクティビティの場所

  // Denormalized: which DailyActivity does this Activity belong to?
  dailyId         String?
  daily           Record?  @relation("DailyActivities", fields: [dailyId], references: [id])
  ownedActivities Record[] @relation("DailyActivities")

  // DailyActivity chain: linked list
  prevDailyId String?  @unique
  prevDaily   Record?  @relation("DailyChain", fields: [prevDailyId], references: [id])
  nextDaily   Record?  @relation("DailyChain")

  // [追加] Daily → Monthly reference
  monthlyId     String?
  monthly       Record?  @relation("MonthlyDailys", fields: [monthlyId], references: [id])
  monthlyDailys Record[] @relation("MonthlyDailys")

  // [追加] Daily → Yearly reference
  yearlyId     String?
  yearly       Record?  @relation("YearlyDailys", fields: [yearlyId], references: [id])
  yearlyDailys Record[] @relation("YearlyDailys")

  // [追加] Monthly → Yearly reference
  monthlyYearlyId     String?
  monthlyYearly       Record?  @relation("YearlyMonthlys", fields: [monthlyYearlyId], references: [id])
  yearlyMonthlys      Record[] @relation("YearlyMonthlys")

  // [追加] MONTHLY_ACTIVITY / YEARLY_ACTIVITY 用
  year  Int?
  month Int?

  // Relations
  payments   Payment[]
  recordTags RecordTag[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([type, year, month])   // MONTHLY_ACTIVITY の一意性
  @@unique([type, year], name: "yearly_unique_year") // YEARLY_ACTIVITY の一意性（partial index で type=YEARLY_ACTIVITY のみ）
  @@index([type])
  @@index([dailyId])
  @@index([parentId])
  @@index([startAt])
  @@index([monthlyId])
  @@index([yearlyId])
  @@index([year, month])
}
```

> **注意**：`@@unique([type, year, month])` は MONTHLY_ACTIVITY の一意制約として機能するが、
> ACTIVITY 等 year/month が null のレコードは null 同士の一意制約を受けない（PostgreSQL の仕様）。

#### PaymentCategory テーブル（新規）

```prisma
model PaymentCategory {
  id              String  @id @default(cuid())
  name            String  @unique
  color           String?
  isSystemDefined Boolean @default(false)
  isDeletable     Boolean @default(true)

  payments Payment[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

#### Payment テーブル（変更）

proto1 の `category String` を `categoryId` による外部キー参照に変更する。

```prisma
model Payment {
  id     String  @id @default(cuid())
  amount Int
  note   String?

  categoryId String
  category   PaymentCategory @relation(fields: [categoryId], references: [id])

  recordId String
  record   Record @relation(fields: [recordId], references: [id], onDelete: Cascade)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

#### Tag・RecordTag・SavedFilter テーブル

proto1 から変更なし。

### 3.3 シードデータ

初期データとして以下を投入する。

**システム定義タグ**

| name | isSystemDefined | isDeletable |
|------|-----------------|-------------|
| デイリー | true | false |
| 睡眠 | true | false |
| 支払い | true | false |
| 食事 | true | true |
| 移動 | true | true |

**デフォルト支払いカテゴリ**

| name | isSystemDefined | isDeletable |
|------|-----------------|-------------|
| 食費 | true | true |
| 交通費 | true | true |
| 生活費 | true | true |
| 娯楽費 | true | true |
| その他 | true | false |

---

## 4. 画面設計

### 4.1 デイリー画面（/daily/$date）

#### コンポーネント構成

```
DailyPage
├── WeekCalendar | MonthCalendar  （週/月切り替え）
├── DailyActivityHeader           （デイリー詳細・支払い合計）
├── Timeline
│   ├── HourLine[]                （1時間ごとの区切り線）
│   └── TimelineItem[]            （アクティビティ）
│       └── TimelineItem[]        （子アクティビティ、インデント）
├── FAB
│   ├── FABMenu（展開時）
│   │   ├── FABMenuItem × 3
│   │   └── TimelineAddButton[]   （各アクティビティ横の＋ボタン）
│   └── （閉じている時は + アイコンのみ）
└── Drawer
    ├── DrawerViewMode
    ├── DrawerEditMode
    └── DrawerCreateMode
```

#### タイムライン表示ルール

- **表示対象**：`dailyId` = 選択日のデイリーID かつ `parentId` が null または当該デイリーを指すもの（トップレベル）。
- **子アクティビティ**：`parentId` が別のアクティビティを指すものは、親の直下にインデントして表示。
- **ソート**：`startAt` の昇順。
- **高さ**：`endAt` がある場合は時間軸に比例した高さ。`endAt` が null の場合は最小高さ（48px 相当）で表示。

#### ドロワー編集項目

| 項目 | コンポーネント | 備考 |
|------|--------------|------|
| タイトル | TextInput | 必須 |
| 親レコード | RecordSearchInput | テキスト入力 + 候補サジェスト + その場で新規作成 |
| タグ | TagSelect | 複数選択。デイリーアクティビティ時は「デイリー」固定。 |
| 場所 | TextInput | 任意 |
| 開始時刻 | DateTimePicker | — |
| 終了時刻 | DateTimePicker + クリアボタン | null 可 |
| 本文 | Textarea | Markdown |
| 支払い一覧 | PaymentList + PaymentForm（インライン追加） | カテゴリ選択 + 金額入力 + メモ |

### 4.2 レコード一覧画面（/records）

#### コンポーネント構成

```
RecordListPage
├── FilterBar
│   ├── ActiveFilterChips（適用中のフィルタを表示）
│   └── FilterEditButton → FilterDialog
│       ├── TagFilter（AND/OR）
│       ├── TypeFilter（アクティビティ / プロジェクト）
│       └── ParentFilter
├── SavedFilterSelector（保存済みフィルタのセレクタ）
├── RecordTree
│   └── RecordTreeNode（再帰）
│       ├── トグルボタン
│       └── RecordTreeNode[]（子）
└── NewRecordButton → /records/new
```

#### デフォルトフィルタ

起動時に以下を `excludeTypes` として設定する：
- `DAILY_ACTIVITY`
- `MONTHLY_ACTIVITY`
- `YEARLY_ACTIVITY`

および「睡眠」タグが付与されたアクティビティを `excludeTagNames` として設定する。

### 4.3 レコード確認画面（/records/$id）

```
RecordDetailPage
├── ヘッダー：タイトル + [編集] + [削除]
├── MetaSection
│   ├── 親レコード（リンク）
│   ├── タグ一覧（バッジ）
│   │   ─── アクティビティの場合 ───
│   ├── 場所
│   ├── 開始時刻 〜 終了時刻
│   └── 支払い一覧（カテゴリ・金額・メモ）
│       ─── プロジェクトの場合 ───
│   └── 子レコード階層（RecordTree）
├── BodySection（本文、Markdown レンダリング）
└── SubActivitySection（子アクティビティの一覧、タイムライン形式）
```

#### 削除ダイアログ

子レコードがある場合：

```
[ タイトル ] を削除しますか？

○ 子レコードもすべて削除する
○ 子レコードを親なし（ルート）に移動してから削除する

[キャンセル] [削除する]
```

### 4.4 レコード編集・新規作成画面（/records/$id/edit, /records/new）

```
RecordEditPage / RecordCreatePage
├── RecordTypeSelector（アクティビティ / プロジェクト。新規作成時のみ表示）
├── TitleInput（必須）
├── ParentRecordInput
│   ─── アクティビティの場合 ───
├── TagSelect
├── LocationInput
├── StartAtPicker
├── EndAtPicker（クリア可）
├── PaymentList（追加・削除・編集）
│   └── PaymentForm（カテゴリ・金額・メモ）
│   ─── プロジェクトの場合 ───
├── （追加項目なし）
├── BodyTextarea（共通）
└── [保存 / 作成] ボタン
```

### 4.5 支払い集計画面（/payments）

```
PaymentSummaryPage
├── PeriodSelector
│   ├── 日 / 月 / 年 / カスタム のタブ
│   └── 期間ナビゲーター（< 前 / 次 >）
├── SummaryTabBar（カテゴリ別 / プロジェクト別）
├── TotalAmount（期間合計金額）
├── SummaryList
│   └── SummaryItem
│       ├── カテゴリ名 / プロジェクト名
│       └── 合計金額
│           └── [タップ] → PaymentDetailSheet
│               └── PaymentDetailList（支払い一覧）
```

### 4.6 設定画面（/settings）

```
SettingsPage
├── タグ管理 → /settings/tags
└── 支払いカテゴリ管理 → /settings/categories

TagSettingsPage
├── システム定義タグ一覧（読み取り専用）
├── ユーザー定義タグ一覧（編集・削除可）
└── [＋ タグを追加] → TagFormDialog

CategorySettingsPage
├── システム定義カテゴリ一覧（読み取り専用、色のみ変更可）
├── ユーザー定義カテゴリ一覧（編集・削除可）
└── [＋ カテゴリを追加] → CategoryFormDialog
```

---

## 5. APIエンドポイント設計（tRPC）

### 5.1 record ルーター

| プロシージャ | 種別 | 入力 | 説明 |
|-------------|------|------|------|
| record.list | query | RecordListInput | フィルタ条件付き一覧取得（ページネーション付き） |
| record.getById | query | { id: string } | ID指定で1件取得（children・payments・tags を include） |
| record.createActivity | mutation | CreateActivityInput | アクティビティ新規作成 |
| record.createProject | mutation | CreateProjectInput | プロジェクト新規作成 |
| record.updateActivity | mutation | UpdateActivityInput | アクティビティ更新 |
| record.updateDailyActivity | mutation | UpdateDailyActivityInput | デイリー更新（endAt 確定時に自動作成フローを実行） |
| record.updateProject | mutation | UpdateProjectInput | プロジェクト更新 |
| record.delete | mutation | DeleteRecordInput | レコード削除（childrenAction: CASCADE \| ORPHAN） |

**CreateActivityInput（追加フィールド）**

proto1 から以下を追加する：

```typescript
location?: string
```

### 5.2 daily ルーター

| プロシージャ | 種別 | 入力 | 説明 |
|-------------|------|------|------|
| daily.getByDate | query | { date: string } | 指定日（YYYY-MM-DD）のデイリーアクティビティを取得 |
| daily.startToday | mutation | — | 今日のデイリーアクティビティを開始する（前日の endAt を確定） |
| daily.getTimeline | query | { dailyId: string } | 指定デイリーに属するアクティビティ一覧（時系列順） |

### 5.3 payment ルーター

| プロシージャ | 種別 | 入力 | 説明 |
|-------------|------|------|------|
| payment.getSummaryByCategory | query | PaymentSummaryInput | 期間・カテゴリ別の支払い集計 |
| payment.getSummaryByProject | query | PaymentSummaryInput | 期間・プロジェクト別の支払い集計 |
| payment.listByPeriod | query | PaymentListInput | 期間内の支払い一覧（詳細用） |

**PaymentSummaryInput**

```typescript
{
  periodType: "day" | "month" | "year" | "custom"
  date?: string       // periodType: day の場合（YYYY-MM-DD）
  month?: string      // periodType: month の場合（YYYY-MM）
  year?: number       // periodType: year の場合
  startDate?: string  // periodType: custom の場合
  endDate?: string    // periodType: custom の場合
}
```

### 5.4 paymentCategory ルーター

| プロシージャ | 種別 | 入力 | 説明 |
|-------------|------|------|------|
| paymentCategory.list | query | — | カテゴリ一覧取得 |
| paymentCategory.create | mutation | CreateCategoryInput | カテゴリ新規作成 |
| paymentCategory.update | mutation | UpdateCategoryInput | カテゴリ更新（isSystemDefined のもの以外） |
| paymentCategory.delete | mutation | { id: string } | カテゴリ削除（isDeletable チェック、支払いを「その他」へ移動） |

### 5.5 tag ルーター

proto1 から変更なし。

### 5.6 filter ルーター

proto1 から変更なし。

---

## 6. ビジネスロジック設計

### 6.1 DailyService：デイリー自動作成

```
ensureNextDailyCreated(prevDailyId: string): Promise<void>

1. prevDailyId のレコードを取得。
2. nextDaily が null でなければ終了（既に存在する）。
3. 以下を順にトランザクション内で実行：
   a. ensureYearlyCreated(nextDate.year)   → YEARLY_ACTIVITY がなければ作成
   b. ensureMonthlyCreated(nextDate.year, nextDate.month, yearlyId)
      → MONTHLY_ACTIVITY がなければ作成
   c. DAILY_ACTIVITY を作成：
      - title: format(nextDate, "yyyy/MM/dd")
      - startAt: prevDaily.endAt
      - prevDailyId: prevDailyId
      - monthlyId: 上記 b の ID
      - yearlyId:  上記 a の ID
```

### 6.2 DailyService：updateDailyActivity での自動作成トリガー

```
updateDailyActivity(input):
  1. 更新前の endAt を取得。
  2. 更新を実行。
  3. 更新後の endAt が null でなく、更新前が null だった場合：
     → ensureNextDailyCreated(input.id) を呼び出す。
```

### 6.3 PaymentService：支払い集計クエリ

**カテゴリ別集計**

```sql
SELECT pc.id, pc.name, pc.color, SUM(p.amount) as total
FROM Payment p
JOIN PaymentCategory pc ON p.categoryId = pc.id
JOIN Record r ON p.recordId = r.id
WHERE r.startAt BETWEEN :startAt AND :endAt
GROUP BY pc.id, pc.name, pc.color
ORDER BY total DESC
```

**プロジェクト別集計**

プロジェクトに属するアクティビティを再帰的に収集して集計する。
PostgreSQL の再帰CTE（`WITH RECURSIVE`）を使用する。

```sql
WITH RECURSIVE descendants AS (
  SELECT id FROM Record WHERE id = :projectId
  UNION ALL
  SELECT r.id FROM Record r
  JOIN descendants d ON r.parentId = d.id
)
SELECT SUM(p.amount) as total
FROM Payment p
JOIN Record r ON p.recordId = r.id
WHERE r.id IN (SELECT id FROM descendants)
  AND r.startAt BETWEEN :startAt AND :endAt
```

### 6.4 RecordService：削除ロジック

```
deleteRecord(id: string, childrenAction: "CASCADE" | "ORPHAN"):

1. DAILY_ACTIVITY / MONTHLY_ACTIVITY / YEARLY_ACTIVITY は削除拒否。
2. childrenAction === "ORPHAN" の場合：
   - 直接の子の parentId を null に設定する（dailyId は維持）。
3. childrenAction === "CASCADE" の場合：
   - 子孫を再帰的に削除する（Prisma の onDelete: Cascade + 再帰取得）。
4. 対象レコードを削除する（payments・recordTags は onDelete: Cascade で自動削除）。
```

---

## 7. 型定義（Zod スキーマ）

### 7.1 record

**CreateActivityInput（proto1 からの変更点）**

```typescript
export const CreateActivityInputSchema = z.object({
  title: z.string().min(1),
  body: z.string().optional(),
  parentId: z.string().optional(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime().optional(),
  dailyId: z.string().min(1),
  tagIds: z.array(z.string()).optional(),
  payments: z.array(CreatePaymentSchema).optional(),
  location: z.string().optional(),  // [追加]
})
```

**DeleteRecordInput（新規）**

```typescript
export const DeleteRecordInputSchema = z.object({
  id: z.string(),
  childrenAction: z.enum(["CASCADE", "ORPHAN"]).default("CASCADE"),
})
```

### 7.2 paymentCategory

```typescript
export const CreateCategoryInputSchema = z.object({
  name: z.string().min(1),
  color: z.string().optional(),
})

export const UpdateCategoryInputSchema = z.object({
  id: z.string(),
  name: z.string().min(1).optional(),
  color: z.string().optional(),
})
```

### 7.3 payment（変更点）

```typescript
export const CreatePaymentSchema = z.object({
  categoryId: z.string().min(1),  // [変更] category: string → categoryId: string
  amount: z.number().int().min(0),
  note: z.string().optional(),
})
```

---

## 8. proto1 からの差分まとめ

| 区分 | 変更内容 |
|------|---------|
| DB: RecordType | `MONTHLY_ACTIVITY`, `YEARLY_ACTIVITY` を追加 |
| DB: Record | `location`, `monthlyId`, `yearlyId`, `monthlyYearlyId`, `year`, `month` を追加 |
| DB: Payment | `category: String` → `categoryId: String`（PaymentCategory への外部キー）に変更 |
| DB: PaymentCategory | 新規テーブル追加 |
| API: record | `location` フィールドを CreateActivityInput / UpdateActivityInput に追加 |
| API: record | `deleteRecord` プロシージャを追加（childrenAction 指定） |
| API: paymentCategory | 新規ルーター追加 |
| API: payment | 集計用プロシージャを追加 |
| API: daily | `startToday`, `getTimeline` プロシージャを追加 |
| UI: デイリー画面 | 週/カレンダー切り替え、デイリーアクティビティ詳細セクションを追加 |
| UI: 支払い集計画面 | 新規画面追加 |
| UI: 設定画面 | タグ管理・支払いカテゴリ管理を追加 |
| ロジック: DailyService | デイリー→マンスリー→年間の自動作成フローを追加 |
