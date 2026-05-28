---
name: frontend-coding
description: フロントエンドのコード生成・編集時に適用するガイドライン。implement, generate, create, edit, write code, refactor, add feature, fix bug のいずれかを行う場合に必ず参照する。
---

# フロントエンドコーディングガイドライン

- Tailwind CSS を使用（理由：コードの見通し改善・読み込み時のコンテキストウィンドウ節約のため）
- TDDで、単体・結合 のテストを書き、実装する。

## テスト

- Storybook：ロジックを含まないコンポーネント単体のUIテスト。
- 単体：Vitest（Jestスタイル）でのロジックの網羅的なテスト。
- 結合: Vitest + JSDOM + testing library でのコンポーネント～ページの機能単位での、ロジックを含めたテスト。
- E2E：Playwrightでのユーザーフローのテスト。

## ツールの注意点

- Playwright はデフォルトではクライアント上でのエラーが検知できない。
  必ず検知するよう設定する。 `page.on('pageerror', (err) => { throw err; });`

