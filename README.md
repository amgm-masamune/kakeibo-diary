# 家計簿日記

構造化された日記と家計簿を一元管理するアプリ。
複数のプロトタイプを1つのリポジトリで管理するモノレポです。

## 構成

```
kakeibo-diary/
├── apps/
│   ├── proto1/        # 実装あり
│   └── proto2/        # READMEのみ
├── packages/
│   └── proto1/        # proto1専用の共通パッケージ
├── pnpm-workspace.yaml
├── package.json
└── turbo.json
```

## 実行方法

```bash
npm install
npm run dev:proto1
```

詳細は [apps/proto1/README.md](apps/proto1/README.md) を参照してください。

proto2 は [apps/proto2/README.md](apps/proto2/README.md) のみ保持しています。
