# Prototype 1 (proto1)

構造化された日記と家計簿を一元管理するPWAアプリ（proto1）。

## 技術スタック

| レイヤー | 技術 |
| ------ | ---- |
| Monorepo | Turborepo + npm workspaces |
| Frontend | React 18 + Vite 6 + TanStack Router + Tailwind v4 + shadcn/ui (PWA) |
| Backend | Hono + tRPC v11 |
| Database | PostgreSQL 16 + Prisma 5 |
| 共有パッケージ | `@kakeibo/proto1-domain`, `@kakeibo/proto1-db` |

## プロジェクト構成

```
apps/proto1/
├── api/                # Hono + tRPC (port 3000)
├── web/                # React PWA (port 5173)
└── docker-compose.yml  # DB for proto1 (port 5432)
```

## 初回セットアップ

### 1. 前提条件

- Node.js 20.x
- npm 7+
- Docker Desktop

### 2. 依存関係のインストール

```bash
npm install
```

### 3. 環境変数

```bash
cp apps/proto1/api/.env.example apps/proto1/api/.env
```

### 4. PostgreSQL の起動

```bash
docker compose -f apps/proto1/docker-compose.yml up -d
```

### 5. データベースのセットアップ

```bash
cd packages/proto1/db
DATABASE_URL="postgresql://postgres:password@localhost:5432/kakeibo_diary_p1" npx prisma db push
DATABASE_URL="postgresql://postgres:password@localhost:5432/kakeibo_diary_p1" node prisma/seed.mjs
```

## 開発サーバー起動

### ターミナル1: API

```bash
cd apps/proto1/api
DATABASE_URL="postgresql://postgres:password@localhost:5432/kakeibo_diary_p1" npx tsx src/index.ts
```

```powershell
$env:DATABASE_URL="postgresql://postgres:password@localhost:5432/kakeibo_diary_p1"; npx tsx src/index.ts
```

### ターミナル2: Web

```bash
cd apps/proto1/web
npx vite
```

または root から:

```bash
npm run dev:proto1
```

- API: <http://localhost:3000>
- Web: <http://localhost:5173>

## Prisma 関連コマンド

```bash
cd packages/proto1/db && npx prisma studio
cd packages/proto1/db && npx prisma db push
```

## 注意事項

### Prisma バージョン

現在 Prisma 5.x を使用。Prisma 6.x は Node.js 24 + 日本語パス環境で
`#main-entry-point` 解決の互換性問題があるため 5.x を維持しています。

### pnpm について

pnpm 9.x が Windows + 日本語パス + OneDrive の組み合わせで
スタックバッファオーバーランを起こすため、npm workspaces を使用しています。
