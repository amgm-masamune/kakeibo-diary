---
name: frontend-coding
description: フロントエンドのコード生成・編集時に適用するガイドライン。implement, generate, create, edit, write code, refactor, add feature, fix bug のいずれかを行う場合に必ず参照する。
---

# フロントエンドコーディングガイドライン

- Tailwind CSS を使用（理由：コードの見通し改善・読み込み時のコンテキストウィンドウ節約のため）

## ツールの注意点

- Playwright はデフォルトではクライアント上でのエラーが検知できない。
  必ず検知するよう設定する。 `page.on('pageerror', (err) => { throw err; });`

