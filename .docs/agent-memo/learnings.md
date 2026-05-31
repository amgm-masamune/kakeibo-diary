# 学びと気づき

## BottomSheet の hidden コンテンツと Testing Library

### 問題
`findAllByText("就寝")[0]` のクリックで `handleOpenDailyDrawer` が呼ばれなかった。

### 根本原因
BottomSheet は閉じているときも children を DOM に保持する実装だった（CSS の `visibility: hidden` + `translateY(100%)` でアニメーション対応）。
Testing Library の `findAllByText` はデフォルト `hidden: false` だが、jsdom 環境では `visibility: hidden` の要素が `isVisible` チェックを通過してしまう場合がある。
そのため、閉じた CreateSheet（BottomSheet）内の activity type ボタン `<span>就寝</span>` が `findAllByText("就寝")` で返され、DOM 順の先頭に来ることがある。

### 修正
BottomSheet に `mounted` state を追加し、`open=false` から 350ms 後に children をアンマウント。閉じた BottomSheet のコンテンツが DOM に残らなくなり、テストでの意図しない要素取得を防止。

### 副次的な修正
- `empty-day.tsx` で `onOpenDailyDrawer` が関数シグネチャで destructure されていないバグを修正（TypeScript エラー + 実行時 ReferenceError の原因）。
- フルラン時の CPU 競合によるテスト速度低下に対して `asyncUtilTimeout: 5000ms`・`testTimeout: 15000ms` を設定。
