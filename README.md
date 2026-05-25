# 家計簿日記

構造化された日記と家計簿を一元管理するアプリ。
複数のプロトタイプを1つのリポジトリで管理するモノレポです。

## 構成

```
kakeibo-diary/
├── apps/
│   ├── proto1/        # プロトタイプ1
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
pnpm dev:pwa            # PWA アルファ版 (Next.js, http://localhost:3010)
pnpm dev:proto1         # プロトタイプ1
```
