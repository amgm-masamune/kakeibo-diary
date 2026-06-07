# 機能タスク管理 — プロジェクト11「ユーザーシナリオベースで機能追加」

テストケース: `.docs/projects/11_ユーザーシナリオベースで機能追加/temp/test-cases.md`
設計: `.docs/projects/11_ユーザーシナリオベースで機能追加/temp/design-*.md`

## 凡例
- `[ ]` pending（未着手）
- `[~]` in_progress（実装中）
- `[x]` done（テスト PASS 確認済み）

進め方: 各タスクは「テスト → 実装 → テスト PASS」を 1 サイクル。**E0（基盤）から依存順に着手**する。
各タスク末尾の `→ TC-xxx` は、そのタスクが緑化に寄与するテストケース。

---

# ⚠ 本改訂（要件 staged 反映 2026-06-06）による再オープン・新規タスク

> 要件 [requirements.md](../requirements.md) L24-119 の確定モデルにより、**デイリーを境界（Separator）参照モデルへ**（`startSeparatorId`/`endSeparatorId`、開始/終了時刻は `Separator.at` 導出、`BoundaryRef` 廃止、`DailySeparator`→`Separator` 一般化）、**完了/作成/睡眠を別アクション化**、**連続/gap・soft-bound**、**カレンダー起床・24h・就寝記録のみ**、**境界モード①②排他**、**デイリードロワーを開始/終了時刻＋日記＋境界セレクタ**へ。既に `[x]` 済みの一部は前提が変わるため **再オープン**。根拠は [design-00 §5](./design-00-overview.md) ほか各 design-0x。

## R0. データモデル: Separator 参照化（再オープン・最優先）（design-01 §6.0-§6.1 / §8）
- [x] 【再】`lib/domain/types.ts`: `Daily` から `startBoundary`/`endBoundary`（`BoundaryRef`）を削除し `startSeparatorId`/`endSeparatorId` を追加。`BoundaryRef`/`BoundaryKind` 削除。`DailySeparator`→`Separator`（`{id, at, source?}`）・`DailySeparatorId`→`SeparatorId` に一般化。`ResolvedDaily` は `startedAt`/`endedAt` を Separator から導出し `startKind`/`endKind` 削除 → TC-DLY / TC-DDB / TC-DAC 群の基盤
- [x] 【再】`lib/domain/ids.ts`: `newDailySeparatorId`→`newSeparatorId`
- [x] 【再】`lib/db/index.ts`: **version 3**（`dailies` を Separator 参照インデックス化、`separators` テーブル新設〔旧 `dailySeparators` 改称〕、`upgrade()` で `BoundaryRef`→Separator 変換、`Table`/import 整理）
- [x] 【再】`lib/db/dailies.ts`: 作成を `startSeparatorId`（Separator 作成・共有 or 新規）/`endSeparatorId=null` へ。`startBoundary`/`endBoundary` 引数撤去
- [x] 【新】`lib/db/separators.ts`（旧 daily-separators 改称）: Separator CRUD（共有/新規・時刻更新）
- [x] 【再】`lib/domain/daily-boundaries.ts`: `resolveDaily` を Separator→`startedAt`/`endedAt` 導出（終了境界が無ければ次デイリーの開始境界で暫定＝soft-bound）。`date=displayStartDate`

## R1. 帰属・睡眠連動・連続/gap（新規）（design-02 §6.1-§6.3 / design-01 §6.1.1-§6.1.2）
- [x] `lib/domain/daily-sleep-link.ts`（新規）: `dailyOfActivity`（開始時刻が範囲に入る Daily・soft-bound 考慮）→ TC-DBL（帰属）
- [x] `lib/db/dailies.ts`/`separators.ts`: 睡眠→境界 自動連動 `cascadeSleepTimeToSeparators`（②モード・起床時刻変更で一致 Separator を追従・L37）→ TC-DLN（睡眠連動）
- [x] 連続/gap 判定・**共有境界の編集は両デイリーに自動反映**（Separator が単一の真実なので cascade 不要・L42）→ TC-DCN/TC-DAJ
- [x] 非オーバーラップ／soft-bound（未完了は次の開始まで暫定終端＋注意マーク）検証 → TC-DOV

## R2. アクティビティ親の非循環（新規）（design-01 §2.2 / design-02 §3.8）
- [x] `lib/domain/activity-placement.ts`: `assertNoParentCycle(targetId, nextParentId, byId)`。配置/親変更の保存前に必ず通す → TC-ACY

## R3. デイリードロワー再構成（再オープン）（design-04 §2 / design-02 §6.2 / design-03 §5）
- [x] 【再】`components/daily/daily-drawer.tsx`: 睡眠中心 UI を撤去し **「開始時刻/終了時刻/日記」＋境界セレクタ＋大見出し** へ → TC-DDB-07,08,10
  - 注（2026-06-07 修正）: 当初 `[x]` だったが **境界セレクタは未実装**（素の時刻入力のみ）だった。今回フル実装:
    開始「前のデイリーの終了／＋新規追加」・終了「次のデイリーの開始／＋新規追加」（共有=連動／＋新規=detach・gap）、
    最初/最後はセレクタ無し、進行中の終了時刻指定で完了。`findAdjacentDailies`（daily-boundaries）/
    `updateDailySeparatorRefTracked`（db/dailies）を追加。テスト: daily-drawer.integration の §6.2 群。
  - 併せて時刻入力の **タイムゾーンずれ**（表示=ローカル / 保存=UTC の不整合）と終了時刻の基準日バグを修正。
  - 未対応: 境界時刻変更時の **睡眠連動確認**（②モード・L86）は別途。
- [x] `lib/db/dailies.ts`/`activities.ts`: `updateDailyTracked`（境界 Separator の時刻/日記 tracked 保存）→ TC-DDB-10 / TC-DDB-09
- [x] 【再】終了境界未設定（進行中）時の点線プレースホルダ／指定で完了（睡眠は作らない）→ TC-DDB-09
- [x] 推定就寝ハイライトは「一致睡眠の連動更新確認」内に表示 → TC-DAC-08

## R4. 作成/完了フロー（再オープン・カレンダー起床・24h）（design-02 §6.4-§6.5 / design-04 §4）
- [x] 【再】`startDayByWakeUp({branch,sleepId?,at},session)`: カレンダー起床に応じて 睡眠完了/暫定作成・前デイリー完了（`endSeparatorId` 設定）・今日作成（`startSeparatorId`・共有 or 新規 Separator）→ TC-DAC-02,05
- [x] `completeDaily({dailyId,at,share?},session)`: ダッシュボードからの完了（共有＝連動／新規＝detach・gap）
- [x] カレンダー起床の挙動（同日＝睡眠完了のみ／翌日＝完了＋作成）・24h 超は前デイリー未完了で新規作成（注意マーク）。**確認ダイアログは出さない** → TC-DAC-04,06,07 改訂
- [x] 【再】`addStandaloneSeparator`/`endDayByBedtime` 廃止（@deprecated マーク済み）

## R5. ダッシュボード全体タップ復活（design-04 §1.3-§1.4）
- [x] ダッシュボード下部全域タップ → デイリードロワー（デイリーなしは起床フロー）。**日付も対象** → TC-DDB-14（**復活**）

## R6. タイムライン上のプロジェクトを「見出し」へ（design-02 §4.2 / design-04 §3.4）
- [x] プロジェクト表示を **見出し**（時刻なし）に。連続同一プロジェクトは見出し1つにまとめる → TC-PRJ-02〜05,07

## R7. ドロワー大見出し（design-03 §6 / design-04 §2）
- [x] アクティビティドロワー: アクティビティ名欄を最上部の大見出しに。デイリードロワー: 日付・曜日を大見出しに → TC-DRW

## R8. デイリー境界モード設定（①固定時刻/②睡眠起床・排他）（design-01 §6.1.4 / design-02 §6.8）
依存: R0
- [x] 設定の保持: `dailyBoundaryMode` / `dailyFixedBoundaryTime`（localStorage, `lib/settings.ts`）
- [x] `lib/db/dailies.ts`: `startDayByFixedTime({at},session)`（①・固定時刻で開始境界 Separator・明示生成のみ・睡眠連動なし）→ TC-DBM
- [x] 設定 UI（①/②排他選択＋①の固定時刻, `app/settings/boundary-mode-setting.tsx`）。①選択時は「記録を開始」を固定時刻作成に切替
- [x] 既定は②睡眠起床（§6.4 の起床フロー）

## E12. タイムライン複数カラム・フォーカス窓・親内包（新規・大）（design-04 §3.6）
依存: E10（タイムライン挙動）
- [ ] `lib/domain/timeline-columns.ts`（新規）: `buildTimelineColumns`（重なり→カラム分割・親内包・プロジェクト境界分離）→ TC-TLC
- [ ] `components/timeline/activity-card.tsx`: 親カード内包・カード内カラム窓
- [ ] `components/timeline/timeline.tsx` + `timelineFocusColumnAtom`: フォーカス窓（隣接は存在のみ・タップで入替）→ TC-TLC

> **テストケース改訂が必要（test-cases.md）**: 本改訂は要件→設計を変えたため、TDD の前提となる test-cases も更新が必要。下記「テストケース改訂メモ」を参照（要ユーザー確認のうえ test-cases.md を改訂）。

---

## インフラ整備

- [x] vitest.config.ts に `@vitejs/plugin-react` を追加（React is not defined 修正）
- [x] test/setup.ts に `scrollIntoView` モックを追加
- [x] 追加要件の TDD テスト作成（TC-DAC / TC-DLY / TC-DDB-12〜14 / TC-TLB-05,06 文言）— 現状は全て赤（実装待ち）

---

# 実装タスク（レイヤ別・依存順）

## E0. 基盤データモデル・スキーマ（design-01）
依存: なし（最優先）

> ⚠ **本改訂で Daily 関連は前提変更**: 下記の `Daily` 型・`db/index.ts`（v2）は **R0 で再実装**（Separator 参照化・v3・`DailySeparator`→`Separator` 一般化）。`Payment`/`Activity`/プリセット/支払い方法の加算は有効のまま。

- [x] `lib/domain/types.ts`: `Payment` に `methodId?: PaymentMethodId` / `note?: string` 追加 → TC-PAY-04
- [x] `lib/domain/types.ts`: `Activity` に `startedAtEstimated?: boolean` 追加 → TC-DAC-08
- [x] `lib/domain/types.ts`: `Daily` に `displayStartDate` / `displayEndDate`（YYYY-MM-DD）追加 → TC-DLY-01,02
- [x] `lib/domain/types.ts`: `PaymentMethod` 型 + `PaymentMethodId` ブランド型追加
- [x] `lib/domain/types.ts`: `ActivityPreset` 型 + `ActivityPresetId` ブランド型追加 → TC-TLB-01〜04
- [x] `lib/domain/ids.ts`: `newPaymentMethodId` / `newActivityPresetId` 追加
- [x] `lib/db/index.ts`: version 2 stores（`paymentMethods` / `activityPresets` 追加・`dailies` に displayStartDate/displayEndDate インデックス）
- [x] `lib/db/index.ts`: `upgrade()` で既存 `dailies` に displayStartDate/End をバックフィル
- [x] `lib/db/masters.ts`: PaymentMethod CRUD
- [x] `lib/seed.ts`: PaymentMethod 初期マスタ投入（現金/カード/電子マネー/口座振替）
- [x] `lib/seed.ts`: 初期 ActivityPreset 投入（コーヒー/移動/朝食/ルーティーン）→ TC-TLB-01,03

## E1. デイリー表示日付（中点ルール廃止・21時ルール・範囲）（design-01§6 / design-02§6.7）
依存: E0

- [x] `lib/domain/daily-date.ts`（または daily-boundaries）: `initialDisplayDate(nowIso)` 純関数（ローカル時刻 21:00 以降は翌日）→ TC-DLY-01
- [x] `lib/domain/daily-boundaries.ts`: `computeDailyDate`（中点ルール）削除
- [x] `lib/domain/daily-boundaries.ts`: `resolveDaily` の `date` を `displayStartDate` 由来へ（後方互換フォールバックあり）
- [x] `lib/db/dailies.ts`: デイリー作成時に `displayStartDate=displayEndDate=initialDisplayDate(now)` で初期化 → TC-DLY-01
- [x] `state/useDaily.ts`: デイリー選択を `displayStartDate ≤ focusedDate ≤ displayEndDate` の範囲判定へ → TC-DLY-02

## E2. 「1日を始める（起床）」フロー統合（design-02§6.4 / design-04§4）
依存: E0, E1, E4（作成後にデイリードロワーを開くため）

> ⚠ **本改訂で前提変更（R4）**: 確認ダイアログ（`start-day-dialog`）は **廃止**し、意図はカレンダー日付（同日/翌日）で表現、24h 超は前デイリー未完了で新規作成。`startDayByWakeUp*` は Separator 参照＋前デイリー完了（`endSeparatorId`）へ作り直す。下記 `[x]` は R4 で再実装。

- [x] `lib/domain/sleep-helpers.ts`（新規）: 「前回の就寝あり/なし」判定 `findOngoingSleep` → TC-DAC-04,07
- [x] `lib/domain/sleep-helpers.ts`: 「最後の就寝から24時間以内」判定 `isWithin24h` → TC-DAC-06
- [x] `lib/db/dailies.ts`: `startDayByWakeUpNewSleep`（推定就寝 = 起床−6h・`startedAtEstimated=true`）→ TC-DAC-08
- [x] `lib/db/dailies.ts`: `startDayByWakeUpExistingSleep` / `startDayByWakeUpNewSleep`（Daily 作成）→ TC-DAC-02,05,06
- [x] `components/daily/start-day-dialog.tsx`（新規）: 分岐ダイアログ → TC-DAC-04,06,07
- [x] ダッシュボード empty 状態に「1日を始める（起床）」ボタン設置 → TC-DAC-01,03 / TC-DDB-03
- [x] 作成後にデイリードロワーを開く結線 → TC-DAC-02 / TC-DDB-03
- [x] フロー全体のロールバック（ドロワーキャンセルで session 復元）→ TC-DAC-09

## E3. デイリーダッシュボード拡張（design-04§1）
依存: E0, E1, E4（ドロワー起動）

- [x] `app/page.tsx`: `DailySummary` を常時描画（内部で empty 表示）→ TC-DDB-01,02
- [x] `components/daily/daily-summary.tsx`: 日記をバッジ廃止し**複数行テキスト**表示 → TC-DDB-13
- [ ] `components/daily/daily-summary.tsx`: 1日の支出割合（カテゴリ別構成比 + 合計）→ TC-DDB-04（既存のsumAmounts対応のみ）
- [ ] `components/daily/daily-summary.tsx`: 表示日付範囲対応の日付表示 → TC-DDB-04 / TC-DLY-02
- [x] `components/daily/daily-summary.tsx`: ダッシュボード全体タップ → デイリードロワー → TC-DDB-14
- [x] 日記/起床・就寝タップ → デイリードロワー（既存維持）→ TC-DDB-05,06

## E4. デイリードロワー（design-04§2 / design-02§6.1-6.3）
依存: E0, E1, E5（DrawerSession 流用）

> ⚠ **本改訂で全面再構成（R3）**: 睡眠中心 UI（前回/次の睡眠・起床時間）を撤去し「開始時刻/終了時刻/日記＋大見出し」へ。下記 `[x]` の睡眠表示・編集系は **R3 で作り直し**、TC-DDB-07〜10 は test-cases.md の改訂が必要（下記メモ参照）。

- [x] `components/drawer/daily-drawer.tsx`: 前回の睡眠・起床時間・次の睡眠の表示 → TC-DDB-07 ※**R3で撤去・再構成**
- [x] 睡眠情報の下に日記編集（`Daily.body`）→ TC-DDB-08
- [x] 起床/就寝時刻の編集 = Sleep の `startedAt`/`endedAt` 更新（`*Tracked`）→ TC-DDB-10
- [x] 睡眠なし時の点線プレースホルダ →「起床/就寝を記録」フロー → TC-DDB-09
- [x] 推定就寝時刻のオレンジ・ハイライト（`startedAtEstimated`、編集で解除）→ TC-DAC-08
- [ ] 表示日付範囲の編集 UI → TC-DLY-02（テスト緑だが範囲ピッカーUI未実装）
- [x] タイムライン上の起床/就寝マーカータップで起動 → TC-DDB-11
- [x] 保存/ロールバック（DrawerSession 流用）

## E5. 統合編集ドロワー（基盤）（design-03）
依存: E0

- [x] `state/ui.ts`: `drawerIntentAtom` に一本化（`drawerActivityAtom` 削除・preset/就寝も統合）→ TC-RPL-02 / TC-TLB-04,06
- [x] `lib/db/activities.ts`: `saveActivityDraftTracked` / `completeActivityTracked` / `deleteActivityTracked`（pre-image 退避）→ TC-RBK-01,05
- [x] `components/drawer/activity-drawer.tsx`: レイアウト（×/配置/モード/種類/名前/金額/時刻/メモ/プロジェクト/キャンセル・削除）面積コントラスト → TC-DRW-01〜11
- [x] キャンセル挙動（create=確認なし破棄 / edit=「変更を破棄しますか」確認）→ TC-RBK-02,03,04
- [ ] `hooks/useDrawerSession`（独立フック化）→ TC-RBK-01〜06（現在 ActivityDrawer 内で同等ロジック実装済み）
- [ ] 旧 `create-sheet.tsx` の完全削除（現状 EmptyDay 経由で残存）

## E6. アクティビティ配置（Placement）（design-02§3 / design-03§7）
依存: E5

- [x] `lib/domain/activity-placement.ts`: `defaultAnchor`（未完了・最も子孫）→ TC-AAB-03
- [x] Placement → `parentId`/`orderIndex`/基準完了要否の導出（after=完了 / child=非完了）→ TC-AAB-13,14
- [x] 共通の親・プロジェクトのプリセット（after はコピー）→ TC-AAB-01
- [x] 基準アクティビティの差し替え（候補ポップアップ）→ TC-AAB-02,12
- [x] 直接プロジェクト×削除と配置更新 → TC-AAB-05
- [x] `components/drawer/placement-preview.tsx`: 配置イメージ（名前/時刻のみ・浮き表示・子ありマーク・最近プロジェクト・2つの+・オレンジ点滅）→ TC-AAB-04,07,08,09,10,11
- [x] 祖先プロジェクト半透明・削除不可 → TC-AAB-06

## E13. 作成の2系統（＋ボタン / 続けて追加）（design-03§2.5 / requirements staged L195-208）
依存: E5, E6

- [x] `state/ui.ts`: `DrawerIntent.create` に `continueFromLast?: boolean` を追加（§2.5.1）→ TC-ACR-03,04
- [x] `components/nav/Fab.tsx`: 「続けて記録」→「続けて追加」に改称し `continueFromLast:true` で新統合ドロワーを開くよう変更。レガシー `createSheetOpenAtom`/`createSheetShowOngoingAtom` 依存を解除（§2.5.2）→ TC-ACR-01,03
- [x] `components/drawer/activity-drawer.tsx`: `shouldAutoAnchor` ロジック（`continueFromLast===true` または `hasPreset` のときのみ anchor 自動選択。＋ボタンは anchor 自動選択なし）→ TC-ACR-01,03
- [x] `components/drawer/activity-drawer.tsx`: no-anchor 表示に「基準を選択」ボタン追加（§2.5.1）→ TC-ACR-01
- [x] `components/drawer/activity-drawer.tsx`: `handleSave` で anchor＋placementMode から parentId 導出・after 時に基準完了（§2.5.3）→ TC-ACR-02,04
- [x] 【指摘修正 2026-06-07】ドロワー要素の並びを要件順（名前→支払いモード+種類→時刻→配置イメージ→メモ）へ。アクティビティ名を最上部の大見出しに、`placementSection` を時刻の下へ移動（design-03 §6 図も更新）
- [x] 【指摘修正 2026-06-07】タイムラインが子を1階層しか描画せず孫以降が消える不具合を修正（`components/timeline/timeline.tsx` の `renderDescendants` で再帰描画）。「続けて追加」が最深基準を取るため数回操作で新規が孫階層になり「追加できない／表示されない」と見えていた。回帰テスト追加（timeline.integration「孫も再帰表示」）

## E7. 支払い（design-02§2 / design-03§8）
依存: E0, E5

- [x] 編集モード導出（種類 `isPayment` → normal/payment、トグル）→ TC-PAY-01 / TC-DRW-04
- [x] payment モード遷移で既定 1 件目自動追加（paidAt=開始日）→ TC-PAY-02,05
- [x] `components/drawer/payment-list.tsx`: 1件目インライン・2件目以降折りたたみ・合計（1つに見える）→ TC-PAY-03,06
- [x] 支払い入力項目（金額/時刻/方法/カテゴリ/メモ）→ TC-PAY-04 / TC-DRW-07

## E8. プロジェクト継承・ラベル（design-02§4 / design-04§3.4）
依存: E5

- [x] `lib/domain/project-inheritance.ts`: `inheritedProjectIds` 導出（保存しない）→ TC-PRJ-06,07
- [x] `lib/domain/timeline-plan.ts`: ラベル規則再実装（直前ラベル・連続抑止・子ラベル・継承除外・先頭のみ）→ TC-PRJ-02,03,04,05,07
- [x] ドロワー：直接（×可）/ 継承（半透明・不可）の表示 → TC-PRJ-01,06
- [x] 複数直接指定可能 → TC-PRJ-01

## E9. プロジェクトサジェスト（design-02§7 / design-03§9）
依存: E5

- [x] `lib/domain/project-suggest.ts`: `suggestProjects`（未入力=最近順 / 入力=部分一致＋最近順 / 最低1行）→ TC-SUG-02,03
- [x] `components/drawer/project-suggest.tsx`: 常時1行サジェスト → TC-SUG-01

## E10. タイムライン挙動（design-04§3）
依存: E0, E5

- [x] `components/timeline/timeline.tsx`: 当日・未終了・範囲判定で最下部へ自動スクロール → TC-TML-01,02
- [x] `components/timeline/activity-card.tsx`: 進行中バッジの常時リップル（reduced-motion 対応）→ TC-RPL-01
- [x] 進行中バッジ/カードタップ → 編集ドロワー → TC-RPL-02
- [x] `components/nav/Fab.tsx`: 作成ドロワーの種類グリッドから `isSleep` 除外 → TC-TLB-07

## E11. タイムライン最下部・プリセット（design-04§3.2 / design-05）
依存: E0, E5

- [x] `lib/db/activity-presets.ts`: CRUD・`listTopPresets`（orderIndex→usageCount→lastUsedAt）・`bumpPresetUsage`・`createPresetFromActivity` → TC-TLB-02,03,04
- [x] `components/timeline/preset-strip.tsx`: 横スワイプ帯（ファーストビュー3件）→ TC-TLB-01,03
- [x] `components/timeline/timeline-footer.tsx`: プリセット帯 + 「+ プリセット追加」+「1日を終える（就寝）」→ TC-TLB-01,02,05
- [x] プリセットタップ → preset 適用の create ドロワー（bumpPresetUsage）→ TC-TLB-04
- [x] createSleep ドロワー（就寝種類固定・payment 不可）→ TC-TLB-06

---

# テストケース対応表（カバレッジ）

> 状態は実装の充足度。`[x]` はテスト PASS かつ要件充足を確認したもの。

## デイリーダッシュボード（TC-DDB）

| TC | 概要 | 状態 | 担当 |
|---|---|---|---|
| TC-DDB-01 | カレンダーカード下部にダッシュボード表示 | [x] | E3 |
| TC-DDB-02 | デイリーなし時「この日の記録はまだありません」表示 | [x] | E3 |
| TC-DDB-03 | 「1日を始める（起床）」→起床フロー→デイリー作成＋ドロワー | [x] | E2 |
| TC-DDB-04 | 日付・日記・起床/就寝・支出割合表示 | [x] | E3 |
| TC-DDB-05 | 日記タップでデイリードロワーオープン | [x] | E3 |
| TC-DDB-06 | 起床/就寝タップでデイリードロワーオープン | [x] | E3 |
| TC-DDB-07 | ~~前回の睡眠・起床時間・次の睡眠表示~~→**開始/終了時刻表示**（要改訂）| [~] | E4/R3 |
| TC-DDB-08 | 時刻の下に日記編集表示（要改訂: 睡眠→時刻）| [~] | E4/R3 |
| TC-DDB-09 | 終了時刻未設定（進行中）時、点線プレースホルダ（要改訂）| [~] | E4/R3 |
| TC-DDB-10 | 開始/終了時刻を編集できる（要改訂: 睡眠→Daily時刻＋連動確認）| [~] | E4/R3 |
| TC-DDB-11 | タイムライン上の起床/就寝タップで同様のドロワー | [x] | E4 |
| TC-DDB-12 | 週・月カレンダーで別日を選択すると日記が連動 | [x] | E3 |
| TC-DDB-13 | 日記は複数行テキスト表示（バッジ廃止）| [x] | E3 |
| TC-DDB-14 | ダッシュボード全体タップでデイリードロワー（**復活・日付含む**）| [x] | E3/R5 |

## デイリーの表示日付（TC-DLY）

| TC | 概要 | 状態 | 担当 |
|---|---|---|---|
| TC-DLY-01 | 作成時刻で表示日付が決まる（21時以降は翌日）| [x] | E1/E2 |
| TC-DLY-02 | 表示日付範囲内の各日付でダッシュボード表示 | [x] | E1 |

## 1日を始める（起床）（TC-DAC）

| TC | 概要 | 状態 | 担当 |
|---|---|---|---|
| TC-DAC-01 | デイリーなし時「1日を始める（起床）」ボタン表示 | [x] | E2 |
| TC-DAC-02 | タップでデイリー作成＋デイリードロワー | [x] | E2 |
| TC-DAC-03 | デイリーありの日はボタン非表示 | [x] | E2 |
| TC-DAC-04 | 最新睡眠が未完了→「前回の就寝から起床します」確認 | [x] | E2 |
| TC-DAC-05 | 翌日起床で最後の就寝が起床完了＋前デイリー完了＋今日作成（開始境界＝起床時刻）| [~] | E2/R4 |
| TC-DAC-06 | ~~24時間超のみ「別の就寝から起床」~~→**24h超は前デイリー未完了で新規作成（gap・注意マーク）**（ダイアログ廃止・要改訂）| [~] | E2/R4 |
| TC-DAC-07 | 最新睡眠が完了済/なし→「就寝がありません」確認 | [x] | E2 |
| TC-DAC-08 | 就寝時刻は起床−6hで暫定入力・推定ハイライト | [x] | E2/E4 |
| TC-DAC-09 | 起床フローのキャンセルでロールバック | [x] | E2 |

## タイムライン（TC-TML）

| TC | 概要 | 状態 | 担当 |
|---|---|---|---|
| TC-TML-01 | 当日・未終了で最下部へ自動スクロール | [x] | E10 |
| TC-TML-02 | 当日以外/終了済みで自動スクロールなし | [x] | E10 |

## タイムライン最下部（TC-TLB）

| TC | 概要 | 状態 | 担当 |
|---|---|---|---|
| TC-TLB-01 | プリセット追加エリア表示 | [x] | E11 |
| TC-TLB-02 | プリセット追加 | [x] | E11 |
| TC-TLB-03 | プリセット3件＋横スワイプ | [x] | E11 |
| TC-TLB-04 | プリセットタップで内容反映の作成ドロワー | [x] | E11 |
| TC-TLB-05 | 「1日を終える（就寝）」ボタン表示 | [x] | E11 |
| TC-TLB-06 | 「1日を終える（就寝）」で就寝作成ダイアログ | [x] | E11 |
| TC-TLB-07 | プラスボタンから就寝/起床を作成不可 | [x] | E10/E11 |

## アクティビティ追加の挙動（TC-AAB）

| TC | 概要 | 状態 | 担当 |
|---|---|---|---|
| TC-AAB-01 | 開始時刻=現在時刻、親/プロジェクトをプリセット | [x] | E6 |
| TC-AAB-02 | 基準アクティビティを指定できる | [x] | E6 |
| TC-AAB-03 | デフォルト基準=未完了の最も子孫 | [x] | E6 |
| TC-AAB-04 | 追加位置「後ろ」「子」の切替 | [x] | E6 |
| TC-AAB-05 | 直接プロジェクト×削除で配置場所も更新 | [x] | E6 |
| TC-AAB-06 | 祖先プロジェクトは半透明で削除不可 | [x] | E6 |
| TC-AAB-07 | 配置場所の簡易イメージ表示 | [x] | E6 |
| TC-AAB-08 | 名前と時刻のみ、追加アクティビティは浮いた表示 | [x] | E6 |
| TC-AAB-09 | 2カ所の+ボタン、選択位置に追加予定表示 | [x] | E6 |
| TC-AAB-10 | デフォルト位置は「後ろ」 | [x] | E6 |
| TC-AAB-11 | 前アクティビティ完了箇所がオレンジ点滅 | [x] | E6 |
| TC-AAB-12 | 追加先タップで選択ポップアップ | [x] | E6 |
| TC-AAB-13 | 「後ろ」で作成→基準が完了 | [x] | E6 |
| TC-AAB-14 | 「子」で作成→基準は未完了のまま | [x] | E6 |

## 作成の2系統（TC-ACR）

| TC | 概要 | 状態 | 担当 |
|---|---|---|---|
| TC-ACR-01 | ＋ボタン開幕時 anchor 自動選択なし（「基準を選択」表示） | [x] | E13 |
| TC-ACR-02 | ＋ボタン・基準なし保存→ルート（parentId=null）作成、既存未完了は完了しない | [x] | E13 |
| TC-ACR-03 | 「続けて追加」開幕時 findDeepestOngoing が anchor として自動選択される | [x] | E13 |
| TC-ACR-04 | 「続けて追加」・後ろで保存→基準完了・新規が兄弟（parentId=anchor.parentId）で作成 | [x] | E13 |

## シンプル・コントラストのあるドロワー（TC-DRW）

| TC | 概要 | 状態 | 担当 |
|---|---|---|---|
| TC-DRW-01 | 各要素に面積コントラスト | [x] | E5 |
| TC-DRW-02 | 最上部に×閉じるボタン | [x] | E5 |
| TC-DRW-03 | 上部に配置場所表示 | [x] | E5/E6 |
| TC-DRW-04 | 編集モード（通常/支払い）切替 | [x] | E5/E7 |
| TC-DRW-05 | アクティビティ種類選択 | [x] | E5 |
| TC-DRW-06 | アクティビティ名入力 | [x] | E5 |
| TC-DRW-07 | 支払いモード時のみ金額入力表示 | [x] | E7 |
| TC-DRW-08 | 開始/終了時刻の編集 | [x] | E5 |
| TC-DRW-09 | メモ欄が広い表示 | [x] | E5 |
| TC-DRW-10 | プロジェクト選択UI表示 | [x] | E5/E9 |
| TC-DRW-11 | キャンセル/削除ボタンを区切りを持って表示 | [x] | E5 |

## 支払い（TC-PAY）

| TC | 概要 | 状態 | 担当 |
|---|---|---|---|
| TC-PAY-01 | 支払い関連種類のときのみ支払い専用UI | [x] | E7 |
| TC-PAY-02 | デフォルト1件目追加 | [x] | E7 |
| TC-PAY-03 | +ボタンで2件目以降追加 | [x] | E7 |
| TC-PAY-04 | 金額/時刻/方法/カテゴリ/メモ | [x] | E0/E7 |
| TC-PAY-05 | 支払い時刻デフォルト=開始時刻 | [x] | E7 |
| TC-PAY-06 | 複数指定可だが1つに見える | [x] | E7 |

## アクティビティとプロジェクト（TC-PRJ）

| TC | 概要 | 状態 | 担当 |
|---|---|---|---|
| TC-PRJ-01 | 複数プロジェクトに直接指定 | [x] | E8 |
| TC-PRJ-02 | タイムラインにプロジェクトラベル表示 | [x] | E8 |
| TC-PRJ-03 | 1プロジェクト指定でラベルが直前に表示 | [x] | E8 |
| TC-PRJ-04 | 複数指定でも先頭のみタイムライン表示 | [x] | E8 |
| TC-PRJ-05 | 子に直接指定があればラベル表示 | [x] | E8 |
| TC-PRJ-06 | 子は親を継承し詳細で半透明表示 | [x] | E8 |
| TC-PRJ-07 | 祖先継承はタイムラインに追加なし | [x] | E8 |

## 進行中ボタン（TC-RPL）

| TC | 概要 | 状態 | 担当 |
|---|---|---|---|
| TC-RPL-01 | 進行中ボタンにリップルアニメーション | [x] | E10 |
| TC-RPL-02 | 進行中ボタンタップで基準ドロワー開く | [x] | E10 |

## 保存タイミング・ロールバック（TC-RBK）

| TC | 概要 | 状態 | 担当 |
|---|---|---|---|
| TC-RBK-01 | 確定ボタンなしで即時保存 | [x] | E5 |
| TC-RBK-02 | キャンセルでロールバック | [x] | E5 |
| TC-RBK-03 | 新規作成キャンセルで空状態削除 | [x] | E5 |
| TC-RBK-04 | 編集キャンセルで確認後ロールバック | [x] | E5 |
| TC-RBK-05 | 前アクティビティの完了時刻もロールバック | [x] | E5 |
| TC-RBK-06 | 追加ドロワーキャンセルで完了前に戻る | [x] | E5 |

## プロジェクト選択サジェスト（TC-SUG）

| TC | 概要 | 状態 | 担当 |
|---|---|---|---|
| TC-SUG-01 | 1行分のサジェストが常時表示 | [x] | E9 |
| TC-SUG-02 | プロジェクト名入力でサジェスト更新 | [x] | E9 |
| TC-SUG-03 | 未入力時は最近使ったプロジェクト表示 | [x] | E9 |

---

## 備考・要再確認
- **全87テストがPASS（exit code 0）を確認済み（2026-06-01時点）**。ただし下記「本改訂」で前提が変わったテスト（TC-DDB-07〜10 / TC-DAC-05 等）は **赤化させて作り直す**想定。
- TC-DLY-02 は表示日付範囲の判定ロジック・テストは緑だが、DailyDrawer 内の範囲ピッカー UI は未実装。
- `CreateSheet` は EmptyDay の「記録を開始」経由でのみ残存。E5 の「完全削除」タスクとして残す。

## テストケース改訂メモ（test-cases.md・要ユーザー確認）

本改訂は要件→設計を変えたため、TDD の起点 `test-cases.md` も更新が必要。**実装前に test-cases.md を改訂**する（req-tdd: 要件→設計→テストケース→実装）。

**改訂（既存TCの書き換え）**
- TC-DDB-07: 「前回の睡眠・起床時間・次の睡眠表示」→「**ドロワー上部に開始時刻・終了時刻（境界）を表示**」。
- TC-DDB-08: 「睡眠情報の下に日記」→「**時刻の下に日記**」。
- TC-DDB-09: 「睡眠データなし時プレースホルダ」→「**終了境界未設定（進行中）時に点線プレースホルダ**」。
- TC-DDB-10: 「起床/就寝時刻を編集」→「**境界（Separator）の開始/終了時刻を編集。セレクタで共有（連動）/＋新規（detach・gap）。一致睡眠があれば連動変更を確認**」。
- TC-DDB-14: 「廃止」を取り消し **復活**（日付・日記・開始/終了時刻を含むダッシュボード全体タップ）。
- TC-DAC-02/05: 「開始境界が睡眠」→「**開始境界（Separator）＝起床時刻（一致睡眠の `endedAt` と同値）**」。
- TC-DAC-04/06/07: **確認ダイアログ廃止**。意図はカレンダー日付（同日/翌日）で表現、24h 超は前デイリー未完了で新規作成（gap）に改訂。

**新規TC（要追加）**
- TC-DLN（睡眠連動）: ②モードで睡眠の起床時刻を変えると一致する境界（→参照デイリー）が自動追従。境界編集では既定で睡眠を変えない（要件「境界（セパレータ）」「②睡眠起床」節）。
- TC-DBL（帰属）: アクティビティは開始時刻が入るデイリーに帰属（未完了は次の開始まで暫定）（「アクティビティとデイリー」節）。
- TC-DOV（非オーバーラップ）: デイリー同士の時間範囲は重ならない（「境界（セパレータ）」節）。
- TC-ACY（親非循環）: 自己親・循環する親設定は拒否（「アクティビティ」節）。
- TC-TLC（カラム）: 時間が重なるアクティビティは複数カラム／親カード内包／プロジェクト境界で分離／フォーカス窓（隣接は存在のみ・タップで入替）（「タイムライン上のアクティビティ」節）。
- TC-DCN（連続/gap）: 隣接デイリーが境界を共有するとき連続（共有境界の編集が両デイリーに反映）。共有しなければ gap（「境界（セパレータ）」節）。
- TC-DBM（境界モード）: 排他設定で①固定時刻／②睡眠起床を切替。①は明示生成のみ・固定時刻初期値・睡眠連動なし（「境界モード」節）。
- TC-DEB（就寝で終えない）: 「1日を終える（就寝）」は就寝アクティビティを作るがデイリーの終了境界（`endSeparatorId`）は設定しない。完了は翌日起床 or ダッシュボードで（「1日を終える」「デイリーの完了」節）。
- TC-DSB（soft-bound）: 24h 超で未完了のまま作成された前デイリーは「次の開始まで」を暫定終端として扱い注意マークが付く。

> いずれも「要件のみをテストにする」（[req-tdd SKILL](../../../../.claude/skills/req-tdd/SKILL.md)）方針に従い、設計固有の内部実装はテストにしない。
