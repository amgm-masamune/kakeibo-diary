# kakeibo-diary-pwa

家計簿 × 日記 PWA アルファ版。IndexedDB (Dexie.js) をローカルストレージとして使用する Next.js 15 App Router アプリ。

UI は `.docs/projects/9_ClaudeDesign版デザイン適用/ui-design` のプロトタイプ準拠で再構築されており、コンポーネントは Storybook で個別に確認できる。

## セットアップ

```bash
# モノレポルートから（推奨）
pnpm install
```

> **Note**: pnpm v11 のビルドスクリプト承認エラー (`ERR_PNPM_IGNORED_BUILDS: core-js-pure`) を抑止するため、リポジトリルートに `.npmrc` で `strict-dep-builds=false` を設定済み。新たに依存を追加したときに同様の警告が出た場合は、`package.json` の `pnpm.ignoredBuiltDependencies` に追加するか、`pnpm approve-builds` で許可するかを選択する。

## 起動方法

### 開発サーバー (Next.js)

```bash
# モノレポルートから
pnpm dev:pwa

# または apps/kakeibo-diary-pwa 直下から
pnpm dev
```

ブラウザで http://localhost:3010 を開く。

> 3010 番が `EADDRINUSE` になる場合は、既存の Next dev プロセスが残っている可能性がある。`netstat -ano | grep :3010` で PID を確認して停止する。

### Storybook

コンポーネント駆動の開発・確認用。新規コンポーネントを追加したら `*.stories.tsx` を併設すること。

```bash
# モノレポルートから
pnpm --filter @kakeibo/kakeibo-diary-pwa storybook

# または apps/kakeibo-diary-pwa 直下から
pnpm storybook
```

ブラウザで http://localhost:6010 を開く。

静的ビルドは `pnpm build-storybook`。

> **Storybook 構成メモ**: Next.js 15.x と Storybook 8 の `@storybook/nextjs` (webpack) / `@storybook/experimental-nextjs-vite` は現在いずれも互換性問題があるため、本プロジェクトでは `@storybook/react-vite` を採用し、`next/link` / `next/navigation` を `.storybook/next-stubs.tsx` のスタブで解決している（`.storybook/main.ts` の `viteFinal.resolve.alias` 参照）。Next.js 固有 API を新たに使う場合はスタブも更新する。

### ビルド

```bash
# モノレポルートから
pnpm build --filter=@kakeibo/kakeibo-diary-pwa

# または apps/kakeibo-diary-pwa 直下から
pnpm build
```

### 型チェック

```bash
pnpm typecheck
```

## テスト

### ユニットテスト (Vitest)

```bash
# 単発実行
pnpm test

# ウォッチモード
pnpm test:watch
```

### E2E テスト (Playwright)

```bash
# 開発サーバーを起動してから実行
pnpm test:e2e
```

## 技術スタック

| カテゴリ | ライブラリ |
|---|---|
| フレームワーク | Next.js 15 (App Router) |
| 言語 | TypeScript (strict) |
| スタイリング | Tailwind CSS v3 (デザイントークン: `app/globals.css` の CSS 変数 + `tailwind.config.ts`) |
| ローカル DB | Dexie.js (IndexedDB) + dexie-react-hooks |
| 状態管理 | Jotai (UI atoms) + dexie-react-hooks の `useLiveQuery` (DB) |
| コンポーネント開発 | Storybook 8 (React Vite builder) |
| ユニットテスト | Vitest + React Testing Library + fake-indexeddb |
| E2E テスト | Playwright |
| PWA | Web App Manifest + Service Worker (network-first) |

## ディレクトリ構成

```
apps/kakeibo-diary-pwa/
├── .storybook/                 # Storybook 8 (React Vite)
│   ├── main.ts                 # framework / addon / alias 設定
│   ├── preview.tsx             # グローバル decorator (Jotai Provider) + 背景
│   ├── preview.css             # ストーリー用の電話フレームヘルパー
│   └── next-stubs.tsx          # next/link · next/navigation のスタブ
├── app/                        # Next.js App Router ページ
│   ├── page.tsx                # S1: デイリー画面（タイムライン）
│   ├── globals.css             # デザイントークン (CSS 変数)
│   ├── activities/             # アクティビティ作成・詳細・編集
│   ├── projects/               # プロジェクト一覧・作成・詳細・編集
│   ├── tags/page.tsx           # タグ一覧・管理
│   ├── daily/[id]/edit/        # デイリーメモ編集
│   └── settings/               # 設定（種類・カテゴリ・支払いラベル）
├── components/
│   ├── Providers.tsx           # Jotai Provider
│   ├── DbInit.tsx              # 起動時 DB 初期化 + シード投入
│   ├── PWARegister.tsx         # Service Worker 登録
│   ├── icons/Icon.tsx          # アイコンライブラリ + Story
│   ├── ui/                     # 汎用 UI プリミティブ (Pill / Card / Sheet / Modal / IconButton)
│   ├── daily/                  # AppHeader / Calendar / DailySummary
│   ├── timeline/               # ActivityCard / ProjectHeader / TimelineEvent / TimeGap / TimelineView
│   ├── drawer/                 # ActivityDrawer + CompleteModal
│   ├── nav/                    # BottomNav / Fab
│   ├── forms/                  # ActivityEditor / ProjectEditor / MasterListEditor
│   └── stories/fixtures.ts     # Storybook 用のサンプルデータ
├── state/
│   ├── ui.ts                   # Jotai atoms (calendar mode / drawer / nav)
│   └── useDaily.ts             # デイリー画面のデータソースフック (Dexie)
├── lib/
│   ├── db/
│   │   ├── index.ts            # KakeiboDB (Dexie) + シングルトン
│   │   ├── activities.ts       # アクティビティ CRUD + 時刻制約解決
│   │   ├── masters.ts          # マスタデータ CRUD
│   │   └── dailies.ts          # デイリー集計・セパレータ
│   ├── domain/
│   │   ├── types.ts            # ドメイン型定義（Branded ID）
│   │   ├── ids.ts              # ID 生成ユーティリティ
│   │   ├── kind.ts             # 表示用「種類」分類 + 色 / アイコン
│   │   ├── timeline-plan.ts    # タイムラインの描画プラン (project header / gap / depth)
│   │   ├── activity-constraints.ts  # §4 時刻制約ルール
│   │   ├── daily-boundaries.ts      # §2 デイリー日付計算
│   │   ├── payment-aggregation.ts   # §5 支払い集計
│   │   └── tag-presets.ts           # §6 タグプリセット状態機械
│   ├── seed.ts                 # 初期マスタデータ投入
│   └── formatters.ts           # 時刻・金額フォーマット
├── public/
│   ├── manifest.json           # PWA マニフェスト
│   └── sw.js                   # Service Worker (network-first)
└── test/
    └── setup.ts                # Vitest セットアップ (fake-indexeddb)
```

## 主要ビジネスルール

- **§2.1 デイリー日付**: 正午以前のアクティビティは前日扱い（中点ルール）
- **§4.1 親包含**: 子の時刻が親をはみ出す場合は親を自動拡張
- **§4.2 兄弟衝突**: 新規アクティビティが既存と重なる場合は既存を縮小
- **§5.2 按分支払い**: 時間帯をまたぐ支払いはデイリー内の重複時間で按分
- **§6 タグプリセット**: タグ適用時に仮確定、ユーザー編集で本確定、タグ除去で仮確定値のみ撤去

## 初期データ

初回起動時に `seedIfEmpty()` が実行され、以下のマスタデータが投入される:

- アクティビティ種類: 生活 / 就寝 / 朝食 / 昼食 / 夕食 / ルーティーン / 移動 / 支払い
- プロジェクトカテゴリ: 旅行 / 大学生活 / 生活 / 仕事
- 支払いラベル: 食費 / 外食 / 交通費 / 飲み物代 / 娯楽 / インテリア

## デザインシステム

- **デザイントークン**: `app/globals.css` の `:root` に集約。
  - `--ink-1 .. --ink-5` (テキスト階調)
  - `--proj-{kamakura|life|home|lecture}` (プロジェクト色)
  - `--kind-{meal|move|pay|sight|routine|task|onsen|sleep|rest}` + `-soft` (アクティビティ種別の色)
  - `--imp-{high|medium|low}` (重要度)
- **Tailwind**: 上記の CSS 変数を `tailwind.config.ts` で `bg-ink-2` `text-kind-meal` などとして展開している。色定数を増やすときは globals.css と tailwind.config.ts の両方を更新する。
