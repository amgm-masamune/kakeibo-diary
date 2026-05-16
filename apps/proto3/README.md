# Prototype 1 (proto3)

構造化された日記と家計簿を一元管理するPWAアプリ（proto3）。
要件・設計は [.docs/projects/1_プロトタイプv1作成/](../../.docs/projects/1_プロトタイプv1作成/) を参照。

## 技術スタック

| レイヤー | 技術 |
| ------ | ---- |
| Monorepo | Turborepo + npm workspaces |
| Frontend | React 18 + Vite 6 + TanStack Router + Tailwind v4 |
| Backend | Hono + tRPC v11 |
| Database | PostgreSQL 16 + Prisma 5 |
| 共有パッケージ | `@kakeibo/proto3-domain`, `@kakeibo/proto3-db` |

## プロジェクト構成

```
apps/proto3/
├── api/                # Hono + tRPC (port 3000)
├── web/                # React (port 5173)
└── docker-compose.yml  # DB for proto3 (port 5432)

packages/proto3/
├── domain/             # 共有の型・Zodスキーマ
└── db/                 # Prisma スキーマ・クライアント
```

## 初回セットアップ

### 1. 前提条件

- Node.js 20.x
- npm 10+
- Docker Desktop

### 2. 依存関係のインストール

リポジトリルートで:

```bash
npm install
```

### 3. 環境変数

```bash
cp apps/proto3/api/.env.example apps/proto3/api/.env
```

### 4. PostgreSQL の起動

```bash
docker compose -f apps/proto3/docker-compose.yml up -d
```

### 5. DB スキーマ反映 + シード

```bash
cd packages/proto3/db
# Windows PowerShell の場合
$env:DATABASE_URL="postgresql://postgres:password@localhost:5432/kakeibo_diary_p1"
npx prisma db push
npx tsx prisma/seed.ts
```

## 開発サーバーの起動

ルートから一括:

```bash
npm run dev:proto3
```

個別:

```bash
# API
cd apps/proto3/api && npx tsx watch src/index.ts
# Web
cd apps/proto3/web && npx vite
```

- API: <http://localhost:3000>
- Web: <http://localhost:5173>

## Prisma 関連コマンド

```bash
cd packages/proto3/db
npx prisma studio
npx prisma db push
npx tsx prisma/seed.ts
```

## 機能概要（v1 範囲）

- デイリー画面：1週間/カレンダーのナビ、階層タイムライン、FAB＋ドロワーによる新規作成
- レコード一覧画面：階層ツリー、検索、デフォルトでデイリー系/睡眠を除外
- レコード確認/編集/新規作成画面
- タグ管理画面（システム既定タグの一部は削除不可）
- デイリーアクティビティの自動生成（`endAt` 確定 → 翌日生成、マンスリー・年間も自動）
- 支払いをレコードに紐付け、子孫合計の集計

詳細な要件・設計は [requirements.md](../../.docs/projects/1_プロトタイプv1作成/requirements.md) と [design/](../../.docs/projects/1_プロトタイプv1作成/design/) を参照。
