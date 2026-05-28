---
name: code-quality
description: コードを生成・編集する際に適用するコーディング規約とベストプラクティス。implement, generate, create, edit, write code, refactor, add feature, fix bug のいずれかを行う場合に必ず参照する。
---

コード生成・編集時に適用するガイドライン。
サブエージェントに指示をする際に **このガイドラインを参照する**よう明示的に指示すること。

---

## 1. 設計原則

### 単一責任

1つの単位はその変更理由を1つだけ持つようにする。
また、コードの見通しを良くするために、関数を責任毎に分割し、親関数はオーケストレーションに専念するようにする。1関数の長さは30行まで（長くても100行）とする。

### レイヤー分離

ファイルを **4層** に分ける。各層は下位層にしか依存しない。

```
presentation  ← React コンポーネント（表示のみ）
application   ← ユースケース / サービス（状態・フロー制御）
domain        ← エンティティ / バリューオブジェクト（純粋関数・型）
infrastructure← リポジトリ / 外部依存（Dexie, fetch, localStorage）
```

- **コンポーネント**は表示とイベントのみ。ビジネスロジックを含めない。
- **ドメイン層**はフレームワーク依存ゼロ。Next.js / React を import しない。
- **インフラ層**はインターフェース越しに注入する（テスト可能にするため）。

```typescript
// Bad: コンポーネントにビジネスロジック
const ExpenseForm = () => {
  const save = async (input) => {
    if (input.amount <= 0) throw new Error('invalid'); // ← ここはドメイン層
    await db.expenses.add(input);
  };
};

// Good: 依存を注入・ユースケースに委譲
const ExpenseForm = () => {
  const { save } = useAddExpense(); // application hook
};
```

**フックをどの層に置くか:**
判断基準: ビジネスロジックを含むか / ドメイン層を呼ぶか → **application**（`hooks/` 配下）。UI の開閉やフォームの状態だけ → **presentation**（コンポーネント内 or `components/` 直下）。

### 不変性・純粋関数優先

- オブジェクトは可能な限り不変にする（`readonly`, `as const`）。
- 副作用は末端（useEffect, Server Actions, リポジトリ）に押し込める。
- 配列操作は `map`/`filter`/`reduce` を使い、`push`/`splice` を避ける。

---

## 2. テスト駆動開発（TDD）

### 鉄則

| 状況 | ルール |
|---|---|
| ビジネスロジック（ドメイン / ユースケース）を作る | **先に** 単体テストを書く |
| サービス / リポジトリを作る | **先に** E2E テストを書く |
| コンポーネントを作る | Storybook ストーリー → 単体テスト の順 |
| コードを編集した | **必ず** `pnpm test` を実行して通過を確認する |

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

## 3. TypeScript

- `any` 禁止。型不明なら `unknown` を使い、ガード関数で絞り込む。
- `strict: true` は常に有効（tsconfig.base.json で設定済み）。
- ドメイン識別子はブランド型にする:

```typescript
type ExpenseId = string & { readonly _brand: 'ExpenseId' };
const toExpenseId = (id: string): ExpenseId => id as ExpenseId;
```

- `interface` はオブジェクト形状、`type` はユニオン / ユーティリティに使い分ける。
- 関数の戻り値型を明示する（推論に頼らない）。

---

## 4. React / Next.js

- Server Components をデフォルトにする。`'use client'` は最小限に。
- データ変更は Server Actions か Jotai atom の write 関数に限定。
- コンポーネントは **props の shape だけを知る**。グローバル状態に直接触れない。

```typescript
// Bad: コンポーネントが Jotai に直接依存
const Header = () => {
  const [user] = useAtom(userAtom);
  return <h1>{user.name}</h1>;
};

// Good: props 経由
const Header = ({ userName }: { userName: string }) => (
  <h1>{userName}</h1>
);
```

- `key` に配列インデックスを使わない（安定した ID を使う）。
- `useEffect` の依存配列を省略しない。

---

## 5. 命名規則

| 対象 | 規則 | 例 |
|---|---|---|
| コンポーネント | PascalCase 名詞 | `ExpenseCard`, `DailyList` |
| フック | `use` + PascalCase | `useAddExpense`, `useDailyTotal` |
| 関数 | camelCase 動詞+名詞 | `calculateTotal`, `formatCurrency` |
| ブール値 | `is` / `has` / `can` + 形容詞 | `isLoading`, `hasError` |
| 定数 | SCREAMING_SNAKE_CASE | `MAX_AMOUNT` |
| 型 / インターフェース | PascalCase 名詞 | `Expense`, `CategoryId` |
| ファイル | kebab-case | `expense-card.tsx`, `use-add-expense.ts` |

---

## 6. ファイル構成

```
feature/
  components/        ← 表示コンポーネント・UI状態フック（Presentation）
  hooks/             ← ユースケース hooks（Application）
  domain/            ← エンティティ・バリューオブジェクト（Domain）
  repositories/      ← データアクセス（Infrastructure）
  *.test.ts          ← テストはソースと同階層
```

- `index.ts` でパブリック API を明示する（内部実装を隠す）。
- 1ファイル = 1 エクスポートを原則とする。

---

## 7. Docコメント

export される関数・クラス・型（公開 API）には必ず日本語の JSDoc コメントを付ける。「何をするか」だけでも良い。

```typescript
/**
 * 支出エンティティを生成して検証する。
 * 金額が0以下の場合は Error を投げる。
 */
export function createExpense(input: ExpenseInput): Expense { ... }

/**
 * 日次合計を通貨フォーマット（¥x,xxx）で返す。
 */
export function formatDailyTotal(expenses: Expense[]): string { ... }
```

- 実装が自明な場合でも、**投げるエラー** や **副作用** は記載する。
- `@param` / `@returns` は型が明示されていれば省略可。

---

## 8. コード品質チェックリスト

コードを書いたら以下を確認する:

- [ ] 関数は1つのことだけをしている（20行を超えたら分割を検討）
- [ ] ネストは3段以下（早期リターンで平坦に）
- [ ] 魔法の数値・文字列は定数化されている
- [ ] エラーは型付きで明示的に扱われている（`unknown` → ガード）
- [ ] テストが存在し、`pnpm test` が通過している
- [ ] `any` / `@ts-ignore` を使っていない
- [ ] コンポーネントにビジネスロジックが混入していない
- [ ] フックの配置層が正しい（ドメイン呼び出し → `hooks/`、UI 状態のみ → コンポーネント内）
- [ ] 不変条件が壊れていない（配列の破壊的変更など）

---

## 9. 使用ライブラリ（最新版を使用）

| 用途 | ライブラリ |
|---|---|
| フレームワーク | Next.js / React |
| 状態管理 | Jotai |
| ローカル DB | Dexie |
| スタイリング | Tailwind CSS |
| 単体テスト | Vitest + Testing Library |
| E2E テスト | Playwright |
| コンポーネント開発 | Storybook |

新しい依存を追加する前に、既存ライブラリで解決できないか確認する。
追加する場合は最新のメジャーバージョンを利用し **最新安定版** を指定する（`^` プレフィックス）。

---

## 10. セキュリティ

- ユーザー入力はシステム境界（フォーム送信・URLパラメータ）で**必ず**バリデーション。
- `dangerouslySetInnerHTML` 禁止（XSS）。
- 環境変数のシークレットをクライアントバンドルに含めない（`NEXT_PUBLIC_` 禁止）。
- SQL / クエリインジェクションを防ぐため、ユーザー入力を直接クエリに結合しない。

---

## その他

- コードを修正する際、必ず原因を調査し、根本となる原因を修正すること。**その場限りの修正をしない**。
- イレギュラーな実装をした場合、その理由を README.md に記載すること。
