# 基本設計：ビジネスルール / 自動生成ルール

要件 [requirements.md](../requirements.md) のうち、画面に依存しない振る舞い（自動生成・バリデーション・集計）の詳細設計。

## 1. デイリーチェーンの自動生成

### 1.1 トリガー

| # | トリガー | 条件 | 効果 |
| --- | --- | --- | --- |
| T1 | 「存在する最後のデイリー」の `endAt` が `null` → 値 に変更されて保存 | 上記レコードの `endAt` が当日中・もしくは過去・現在時刻 | `endAt` を `startAt` とする新しいデイリーを生成（`prevDailyId = 終了したデイリー.id`） |
| T2 | 「+デイリーを開始」ボタン押下 | 表示日にデイリーが存在しない | 最後のデイリーの `endAt` が `null` ならば現在時刻で確定（T1 を内部発火）。その上で「表示日 00:00 〜 null」 の新規デイリーを生成。ただし T1 で連鎖生成された結果すでに当日デイリーがある場合はそれを返す |
| T3 | 新しいデイリーアクティビティの作成（手動含む） | - | 紐づくマンスリー／年間が無ければ自動生成して親に指定 |
| T4 | 睡眠アクティビティの `endAt` が `null` → 値 に変更されて保存 | 属するデイリーの `endAt` が `null`（=就寝中） | 直後の睡眠アクティビティを開始時刻 = 確定された `endAt` で作成、`endAt = null`（任意で雛形のみ） |

> v1 の実装範囲：T1, T2, T3 を必須、T4 は best-effort（実装時間が足りなければ post-MVP）。

### 1.2 マンスリー／年間の自動生成（T3 詳細）

```
on createDailyActivity(daily):
  month = startOfMonth(daily.startAt)
  year  = startOfYear(daily.startAt)

  monthly = findMonthlyByPeriod(month) or createMonthly(month)
  yearly  = findYearlyByPeriod(year)  or createYearly(year)

  daily.parent = monthly
  monthly.parent = yearly     // ※ monthly 新規生成時のみ
```

- マンスリー title 例：`2026年5月`、開始時刻 = 月初 00:00、終了時刻 = `null`（月末まで進行中）。
- 年間 title 例：`2026年`、開始時刻 = 年初 00:00、終了時刻 = `null`。

### 1.3 トランザクション境界

- T1 における「終了確定 → 新デイリー生成 → マンスリー・年間生成」は1つの DB トランザクションで実行する。
- 失敗時はすべてロールバックし、`endAt` の更新も無かったことにする。

## 2. バリデーション

### 2.1 Record

- `title` を trim 後の長さで `1〜200`。
- `parentId` が自分自身ではないこと。
- `parentId` に指定されたレコードを起点に親をたどる時、自分自身に到達しないこと（循環防止）。
- `type` ごとの追加制約：

| type | 追加制約 |
| --- | --- |
| PROJECT | `startAt = null`, `endAt = null`, `dailyId = null`, `prevDailyId = null` |
| ACTIVITY | `startAt` 必須、`endAt` は任意、`endAt >= startAt`、`dailyId` は API で自動解決 |
| DAILY_ACTIVITY | `startAt` 必須、タグに `デイリー` を必ず含む、`prevDailyId` 任意（unique） |
| MONTHLY_ACTIVITY | `startAt` 必須（月初 00:00）、タグに `マンスリー` を必ず含む |
| YEARLY_ACTIVITY | `startAt` 必須（年初 00:00）、タグに `年間` を必ず含む |

### 2.2 Tag

- `name` は trim 後 `1〜50` で unique。
- `isDeletable = false` のタグは `tag.delete` で 400 を返す。
- `tag.update` は名前のみ可。`isSystemDefined` `isDeletable` は不変。

### 2.3 Payment

- `amount >= 0` （v1 では返金は扱わない）。
- `category` は trim 後 `1〜50`。

## 3. 集計ルール

### 3.1 `totalPayment(record)`

```ts
async function totalPayment(record: Record): Promise<number> {
  if (record.payments && record.payments.length > 0) {
    return record.payments.reduce((s, p) => s + p.amount, 0);
  }
  let sum = 0;
  for (const child of record.children) {
    sum += await totalPayment(child);
  }
  return sum;
}
```

- 子のうち payments を持つノードがあればそのノードはサブツリー全体を子で再集計しない（要件 4.5）。
- N+1 を避けるため、サーバ側では `Record` ツリーを 1 クエリで取得（祖先 ID リスト or 再帰 CTE）し、ロジック上で集計する。

### 3.2 タイムライン取得

```
input: date
output: 階層順に並べたアクティビティリスト

daily = findDailyByDate(date)
descendants = recursively all activities where ancestor includes daily
            OR where dailyId = daily.id
sort by (startAt ASC, createdAt ASC)
group by parentId（同じ親はその親の直下に並ぶ）
```

実装最適化：`Record.dailyId` の非正規化を使い、`WHERE dailyId = daily.id` で取得した後、`parentId` で木に組み立てる。

## 4. 削除ポリシー

| 対象 | 振る舞い |
| --- | --- |
| Project | 子レコードは親を `null` に付け替えてから削除（孤児化）。確認ダイアログ必須 |
| Activity | 子アクティビティは親を `null` に付け替えてから削除 |
| DailyActivity | 削除可能。ただしチェーンが分断されるためチェーンの再縫合は行わない（v1） |
| Monthly/Yearly | UI からは削除導線を出さない。論理的には可 |
| Payment | 単独削除可 |
| Tag | `isDeletable=false` は不可。可の場合 `RecordTag` の関連は cascade で削除 |

## 5. 並行性・整合性（v1 範囲）

- マルチユーザーは無いため、楽観ロックは導入しない。
- ただしデイリー自動生成の衝突を避けるため、T1 トランザクション内で `prevDailyId` の unique 制約に依拠してエラー時はリトライ／無視する。

## 6. アーキテクチャ概観

### 6.1 全体構成

```
apps/proto1/
├── api/                    # Hono + tRPC (port 3000)
│   └── src/
│       ├── index.ts        # サーバ起動
│       ├── trpc.ts         # tRPC セットアップ
│       ├── context.ts
│       ├── services/       # ドメインロジック（自動生成・集計）
│       └── routers/        # tRPC ルーター
└── web/                    # React + Vite (port 5173)
    └── src/
        ├── main.tsx
        ├── routes/          # TanStack Router
        ├── pages/           # 画面コンポーネント
        ├── components/      # UI コンポーネント
        └── lib/             # trpc クライアント、types、utils

packages/proto1/
├── domain/                 # 共有の型・ドメインロジック
│   └── src/
│       ├── record.ts
│       ├── tag.ts
│       └── payment.ts
└── db/                     # Prisma 定義 + クライアントエクスポート
    └── prisma/schema.prisma
```

### 6.2 技術スタック

| 層 | 採用 |
| --- | --- |
| モノレポ | Turborepo + npm workspaces |
| Frontend | React 18 + Vite 6 + TanStack Router + Tailwind v4 |
| State / Data | TanStack Query（tRPC 統合） |
| API | Hono + tRPC v11 |
| DB | PostgreSQL 16 + Prisma 5 |
| 型共有 | `@kakeibo/proto1-domain`, `@kakeibo/proto1-db` |

### 6.3 サービス層の責務

- `dailyService`：デイリーチェーン自動生成、`+デイリーを開始` 処理、月年自動生成
- `recordService`：Record CRUD、`dailyId` 自動解決、循環参照防止、`totalPayment` 集計
- `tagService`：タグ CRUD、削除不可制御
- `paymentService`：支払い CRUD
- `filterService`：SavedFilter CRUD、レコード一覧の絞り込み問い合わせ

### 6.4 tRPC ルーター（概念）

| ルーター | 主な手続き |
| --- | --- |
| `daily` | `getByDate`, `start`（FR-DA-03 T2）, `updateRange` |
| `record` | `list`, `getById`, `create`, `update`, `delete`, `getTree` |
| `tag` | `list`, `create`, `update`, `delete` |
| `payment` | `create`, `update`, `delete` |
| `filter` | `list`, `create`, `update`, `delete` |

API スキーマ自体は実装ファイルで管理する（v1 では別途設計書を作成しない）。

## 7. 状態遷移（デイリーチェーン）

```mermaid
stateDiagram-v2
  [*] --> NoDaily
  NoDaily --> OpenDaily : create or +デイリーを開始
  OpenDaily --> ClosedDaily : endAt が確定
  ClosedDaily --> NextOpenDaily : T1 でつぎを自動生成
  NextOpenDaily --> ClosedDaily : endAt が確定
  ClosedDaily --> NoDaily : 期間が空いて未操作のまま放置
```

- `NoDaily` から `OpenDaily` への遷移は T2 でも起こる。
- `期間が空く` = `ClosedDaily` の次に T1 が発火していない（=ユーザがアプリを開いていない）状態。
