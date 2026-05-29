---
name: test-code
description: テストコードを生成・編集する際に適用するコーディング規約とベストプラクティス。implement, generate, create, edit, write code, refactor, add feature, fix bug のいずれかを行う場合に必ず参照する。
---

# テスト

※テストの作成は後の負債となる。
  現在、テストは純粋なユーザーの要望のみを表現している。
  ユーザーの確認無しに作成しないこと。

## テスト概要

- Storybook：ロジックを含まないコンポーネント単体のUIテスト。
- 単体：Vitest（Jestスタイル）でのロジックの網羅的なテスト。
- 結合: Vitest + JSDOM + testing library でのコンポーネント～ページの機能単位での、ロジックを含めたテスト。
- E2E：Playwrightでのユーザーフローのテスト。


### 単体テスト（Vitest）

```bash
# 対象アプリのテスト実行
pnpm --filter @kakeibo/kakeibo-diary-pwa test

# watch モード
pnpm --filter @kakeibo/kakeibo-diary-pwa test:watch
```

テストの書き方:

```typescript
// ファイル配置: src/domain/expense.test.ts（ソースと同階層）
import { describe, it, expect } from 'vitest';
import { createExpense } from './expense';

describe('createExpense', () => {
  it('金額が正の場合、支出を生成する', () => {
    const result = createExpense({ amount: 1000, category: 'food' });
    expect(result.amount).toBe(1000);
  });

  it('金額が0以下の場合、エラーを投げる', () => {
    expect(() => createExpense({ amount: 0, category: 'food' })).toThrow();
  });
});
```

- クエリは `getByRole` / `getByLabelText` を優先（実装依存を避ける）。
- モックは**インフラ層のみ**。ドメインやユースケースはモック不要。
- `expect.assertions(n)` で非同期テストの検証漏れを防ぐ。

### Integration テスト

依存関係を少なく高速に行う。
画面に関わることはJSDOM


### E2E テスト（Playwright）

```bash
pnpm --filter @kakeibo/kakeibo-diary-pwa test:e2e
```

テストの書き方:

```typescript
// tests/expense-add.spec.ts
import { test, expect } from '@playwright/test';

test('支出を追加できる', async ({ page }) => {
  await page.goto('/daily');
  await page.getByRole('button', { name: '追加' }).click();
  await page.getByLabel('金額').fill('1000');
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByText('¥1,000')).toBeVisible();
});
```

---

### パッケージ

| 種類 | ライブラリ |
| --- | --- |
| 単体テスト | Vitest + Testing Library |
| E2E テスト | Playwright |