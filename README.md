# 家計簿日記

構造化された日記と家計簿を一元管理するアプリ。
モノレポで複数のプロトタイプ（proto1〜proto6）と、現行のメインアプリ **kakeibo-diary-pwa** が共存している。

メインアプリは `apps/kakeibo-diary-pwa/` 。その他のプロトタイプは参考・実験用。

## 構成

```
kakeibo-diary/
├── apps/
│   ├── kakeibo-diary-pwa/  # 現行メインアプリ
│   ├── proto1/        # プロトタイプ1（ノイズとなるため削除済み）
│   │   ├── api/       # APIサーバー
│   │   ├── web/       # バックエンドサーバー
│   │   └── README.md  # 実装 proto1 の起動方法等
│   └── proto2/        # プロトタイプ2
│       └── README.md  # 実装 proto2 の起動方法等
├── packages/
│   └── proto1/        # proto1専用の共通パッケージ
├── pnpm-workspace.yaml
├── package.json
└── turbo.json
```

## 実行方法

```bash
pnpm install
pnpm dev:pwa            # PWA アルファ版 (Next.js, localhost:3010)
pnpm --filter @kakeibo/kakeibo-diary-pwa storybook # Storybook (localhost:6010)
pnpm --filter @kakeibo/kakeibo-diary-pwa test
pnpm --filter @kakeibo/kakeibo-diary-pwa test:watch
pnpm --filter @kakeibo/kakeibo-diary-pwa test:e2e
```
