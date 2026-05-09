# 家計簿日記

構造化された日記と家計簿を一元管理するPWAアプリ（プロトタイプv1）。

## 技術スタック

| レイヤー | 技術 |
|--------|------|
| Monorepo | Turborepo + npm workspaces |
| Frontend | React 18 + Vite 6 + TanStack Router + Tailwind v4 + shadcn/ui (PWA) |
| Backend | Hono + tRPC v11 |
| Database | PostgreSQL 16 + Prisma 5 |
| 共有パッケージ | `@kakeibo/domain` (Zod schemas), `@kakeibo/db` (Prisma client) |

## プロジェクト構成

```
kakeibo-diary/
├── apps/
│   ├── api/          # Hono + tRPC サーバー (port 3000)
│   └── web/          # React PWA (port 5173)
├── packages/
│   ├── db/           # Prisma スキーマ + クライアント
│   └── domain/       # 共有 Zod スキーマ・型定義
├── docker-compose.yml
├── package.json
└── turbo.json
```

## 初回セットアップ

### 1. 前提条件

- Node.js 20+
- npm 7+
- Docker Desktop

### 2. 依存関係のインストール

```bash
npm install
```

### 3. 環境変数の設定

```bash
cp .env.example .env
cp .env.example apps/api/.env
```

### 4. PostgreSQL の起動

```bash
docker compose up -d
```

### 5. データベースのセットアップ

```bash
# スキーマのプッシュ（初回）
cd packages/db
DATABASE_URL="postgresql://postgres:password@localhost:5432/kakeibo_diary" npx prisma db push

# システムタグのシード
cd ../..
DATABASE_URL="postgresql://postgres:password@localhost:5432/kakeibo_diary" node packages/db/prisma/seed.mjs
```

## 開発サーバーの起動

### ターミナル1: API サーバー

```bash
cd apps/api
DATABASE_URL="postgresql://postgres:password@localhost:5432/kakeibo_diary" npx tsx src/index.ts
```

```powershell
$env:DATABASE_URL="postgresql://postgres:password@localhost:5432/kakeibo_diary"; npx tsx src/index.ts
```

### ターミナル2: Web アプリ

```bash
cd apps/web
npx vite
```

または root から Turborepo で両方同時起動:

```bash
npm run dev
```

- API: http://localhost:3000
- Web: http://localhost:5173

## Prisma 関連コマンド

```bash
# Prisma Studio（DB GUI）
cd packages/db && npx prisma studio

# スキーマ変更後のプッシュ
cd packages/db && npx prisma db push
```

## 注意事項

### Prisma バージョン

現在 Prisma 5.x を使用。Prisma 6.x は Node.js 24 + 日本語パス環境で
`#main-entry-point` 解決の互換性問題があるため 5.x を維持しています。

### pnpm について

pnpm 9.x が Windows + 日本語パス + OneDrive の組み合わせで
スタックバッファオーバーランを起こすため、npm workspaces を使用しています。

## 画面構成

| パス | 画面 |
|------|------|
| `/` | 本日のデイリーへリダイレクト |
| `/daily/:date` | デイリータイムライン |
| `/records` | レコード一覧 |
| `/records/new` | レコード新規作成 |
| `/records/:id` | レコード詳細 |
| `/records/:id/edit` | レコード編集（実装予定） |
