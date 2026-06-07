# 設計 03 — 編集ドロワー（保存タイミング・ロールバック・レイアウト）

> 関連: [01 ドメインモデル](./design-01-domain-model.md) / [02 ビジネスルール](./design-02-business-rules.md) / [04 画面・UI](./design-04-screens-ui.md) / [05 プリセット](./design-05-activity-presets.md)

本ファイルは、要件の中核である **単一の編集ドロワー** を定義する。

決定事項（ユーザー確認済み）: 既存の読み取り専用 `ActivityDrawer`（`components/drawer/activity-drawer.tsx`）と、別ページ編集 `/activities/[id]/edit`（`components/forms/activity-editor.tsx`）を **統合し、1つの編集ドロワーに集約**する。

---

## 1. 役割と置き換え範囲

| 旧 | 新 |
| --- | --- |
| `ActivityDrawer`（概要のみ・編集不可） | 削除。新 `ActivityDrawer` に置換 |
| `/activities/[id]/edit` ページ + `ActivityEditor` | 削除（または薄いラッパ）。ドロワーに集約 |
| `CreateSheet`（簡易追加） | 削除。新ドロワーの「新規モード」に統合 |
| `useActivityEditor` フック | 新 `useDrawerSession` に発展的に置換 |

新ドロワーは **新規作成 / 編集 / 就寝作成 / プリセット起動** のすべてを担う単一コンポーネント。

---

## 2. ドロワーの開き方（呼び出し I/F）

Jotai atom（`state/ui.ts`）を1本化する。

```ts
type DrawerIntent =
  | { mode: "edit"; activityId: ActivityId }
  | { mode: "create"; placement?: Placement; preset?: ActivityPresetId; editorMode?: "normal" | "payment" }
  | { mode: "createSleep" };   // 就寝ボタン用（種類=就寝固定, payment不可）

export const drawerIntentAtom = atom<DrawerIntent | null>(null);  // null = 閉
```

旧 `drawerActivityAtom` / `createSheetOpenAtom` / `createSheetDefaultProjectIdAtom` / `createSheetShowOngoingAtom` は廃止し `drawerIntentAtom` に集約。

呼び出し例:
- タイムラインのカードタップ → `{ mode:"edit", activityId }`
- FAB（+） → `{ mode:"create" }`（placement は既定 anchor を内部算出。[02 §3.2](./design-02-business-rules.md)）
- 進行中ボタン → `{ mode:"edit", activityId }`（TC-RPL-02）
- 「就寝」ボタン → `{ mode:"createSleep" }`（TC-TLB-06）
- プリセット → `{ mode:"create", preset: presetId }`（TC-TLB-04）
- ダッシュボードの起床/就寝/日記タップ → デイリードロワー（別物。[04 §2](./design-04-screens-ui.md)）

---

## 2.5 作成の2系統（＋ボタン / 続けて追加）（要件 staged L195-205・【追加】）

新規作成の入口は **2系統**。違いは「基準アクティビティ（anchor）を自動選択するか」のみ。

| 入口 | intent | 開幕時の anchor | 保存（既定 after）の結果 |
| --- | --- | --- | --- |
| **＋ボタン**（FAB） | `{ mode:"create" }` | **自動選択しない**（`anchorId = null`） | 基準未選択のまま保存 → **親なし（ルート）**を現在時刻で作成。前アクティビティの完了なし（Q1: ルートとして作成） |
| **続けて追加** | `{ mode:"create", continueFromLast:true }` | **`defaultAnchor`＝findDeepestOngoing**（未完了で最も子孫。[02 §3.2](./design-02-business-rules.md)）を自動選択 | 既定 after → 基準を完了し、その後ろに兄弟として作成（L106 / [02 §3.4](./design-02-business-rules.md)） |
| プリセット | `{ mode:"create", presetTitle, presetTypeId }` | 既存どおり auto-anchor を維持（[05 §…](./design-05-activity-presets.md)） | 同上 |

> **Q&A（2026-06-07 ユーザー確認）**: (1) ＋で基準未選択のまま保存＝**ルート作成**。(2) 続けて追加の「最後のアクティビティ」＝既存 `defaultAnchor`（findDeepestOngoing）。(3) staged のドロワー構成リストは**要約**でプロジェクト/支払い等は削除しない。

### 2.5.1 intent 拡張（`state/ui.ts`）

`create` に `continueFromLast?: boolean` を追加。drawer 開幕で **auto-anchor するか**を以下で判定:

```
shouldAutoAnchor = (intent.continueFromLast === true) || hasPreset(intent)
anchorId 初期値 = shouldAutoAnchor ? findDeepestOngoing(...)?.id ?? null : null
```

- 「2 回目以降（allActivities ロード後）の anchor 再計算」も **`shouldAutoAnchor` のときのみ**行う（＋ボタンは後追いでも anchor を付けない）。
- ＋ボタンの no-anchor 表示では、配置イメージに **「基準を選択」ボタン**を出し、`showAnchorSelect` ポップアップから任意に基準を選べるようにする（要件「前のアクティビティを基準に指定できる」L107）。

### 2.5.2 続けて追加ボタンの結線（`components/nav/Fab.tsx`）

旧「続けて記録」ボタンは **レガシー `CreateSheet`（`createSheetOpenAtom`）を開いていた**。これを廃し、新統合ドロワーを `{ mode:"create", continueFromLast:true }` で開くよう変更。ラベルは要件語「**続けて追加**」に合わせる。

### 2.5.3 作成保存時の配置永続化（[02 §3.4](./design-02-business-rules.md)）

現状 `handleSave` は `parentId`/基準完了を**永続化していない**（配置 UI が装飾化していた既存ギャップ）。本対応で保存時に anchor＋placementMode から導出して永続化する:

- anchor なし → `parentId = null`（ルート）。完了なし。
- anchor あり・`after` → `parentId = anchor.parentId`、基準を完了（`endedAt = 新規 startedAt`）。
- anchor あり・`child` → `parentId = anchor.id`、基準は未完了のまま。
- `saveActivityDraft` は `assertNoParentCycle`／orderIndex 付与を内包するため再利用。基準完了は既存 `completeActivity` 系を使う。

> **キャンセル整合**: create のキャンセルは保存前に起きる（保存＝閉じる）。基準完了は**保存時**に行うため、キャンセル時は基準は未完了のまま＝追加のロールバック不要（§4.2 の「開幕で完了」案は本実装では採らない）。空ドラフト削除は既存どおり `rollbackSession`。

---

## 3. 保存タイミング（確定ボタンなし）

要件 L73-77 / TC-RBK-01。

- ドロワーに **確定ボタンは無い**。フォーム値は **デバウンス 400ms** で DB に flush。さらに以下のタイミングで即 flush:
  - ドロワーを閉じる（× / 背景タップ / 戻る）。
  - 種類・配置・編集モードなど **構造に関わる変更**（即時 flush）。
- flush は `saveActivityDraftTracked()`（§5）を通し、[02 §1](./design-02-business-rules.md) の時刻制約を毎回解決する。
- `useLiveQuery` 経由でタイムライン/ダッシュボードは即時反映。

---

## 4. ロールバック設計（セッション・スナップショット）

要件 L73-79 / TC-RBK-02〜06。確定ボタンが無い代わりに「キャンセル」で開いた時点へ戻す。

```mermaid
stateDiagram-v2
  [*] --> Opening
  Opening --> Editing: 開幕処理（create=空行作成/anchor完了, edit=読込）
  Editing --> Editing: 編集 → デバウンス保存（即時DB反映）
  Editing --> Committed: ×／背景／戻る
  Editing --> RolledBack: キャンセル
  Committed --> [*]: session 破棄（DBはそのまま）
  RolledBack --> [*]: pre-image を復元
```

### 4.1 DrawerSession

ドロワーを開くと `DrawerSession` を生成し、**触れた行の開いた時点の値（pre-image）** を遅延スナップショットする。永続化しない（メモリのみ）。

```ts
interface DrawerSession {
  // 触れた行ごとの「開いた時点の値」。null = 開いた時点で存在しなかった（= 新規作成された）
  originals: Map<ActivityId, Activity | null>;
  // 触れたデイリーの pre-image（デイリードロワー / 起床フロー用）。
  originalDailies: Map<DailyId, Daily | null>;
  // 触れた境界（Separator）の pre-image。デイリーの開始/終了時刻編集は Separator.at の更新であり、
  // 共有境界の連動も Separator 1件の更新で起きるため、その復元に必要（[01 §6.0](./design-01-domain-model.md)）。
  originalSeparators: Map<SeparatorId, Separator | null>;
}
```

> **【Separator モデル】**: デイリーの開始/終了時刻編集・起床/完了フローは **Separator（境界）の更新/新規作成**を伴うため、`originalSeparators` で pre-image を退避する。共有境界の編集は Separator 1件の更新なので、ロールバックも 1件の復元で隣接デイリー双方に戻る。`originals`（睡眠アクティビティ）/`originalDailies`（デイリー本体）と合わせて過不足なく復元できる。

ルール:
- ある行を **初めて書き換える直前**に、現在の DB 値を `originals` に記録（既に記録済みならスキップ）。
- 新規作成した行は `originals.set(newId, null)`。

### 4.2 各モードの開幕処理

| モード | 開いた瞬間にやること | originals 記録 |
| --- | --- | --- |
| create（after） | 新規 Activity を初期状態で **DB に作成**（TC-RBK-03）。基準 anchor を完了（endedAt=新規startedAt, [02 §3.4](./design-02-business-rules.md)）（TC-RBK-05/06） | 新規 id→null、anchor→旧値 |
| create（child） | 新規 Activity を作成（anchor は完了させない） | 新規 id→null |
| edit | 既存値を読み込むだけ（DB 変更なし） | （書き換え時に遅延記録） |
| createSleep | 就寝 Activity を作成するのみ（デイリーの `endSeparatorId` は設定しない・[02 §6.5](./design-02-business-rules.md)） | 新規 id→null |

### 4.3 確定（コミット）

- × / 背景 / 戻る で閉じる = **コミット**。最後の値を flush し、`session` を破棄するだけ（DB はそのまま）。
- create で本文未入力など「空のまま閉じた」場合の扱いは §4.6。

### 4.4 キャンセル

「キャンセル」ボタン押下:

- **新規作成（create）**: 確認なしで `session` をロールバック → 作成した空行を削除、anchor 完了を取り消し（TC-RBK-03, 06）。
- **編集（edit）**: 変更があれば「変更を破棄しますか？」ポップアップ（TC-RBK-04）→ 破棄で `session` ロールバック。変更が無ければ即閉じる。

```mermaid
sequenceDiagram
  actor U as ユーザー
  participant D as ドロワー
  participant DB as Dexie

  U->>D: 「キャンセル」
  alt 新規作成 (create)
    D->>DB: 作成行を delete / anchor の endedAt を復元 (TC-RBK-03,05,06)
  else 編集 (edit) かつ 変更あり
    D->>U: 「変更を破棄しますか？」(TC-RBK-04)
    U->>D: 破棄
    D->>DB: pre-image を put で書き戻し (TC-RBK-02,05)
  else 編集 かつ 変更なし
    D->>D: そのまま閉じる
  end
  DB-->>U: 開いた時点の状態へ復帰
```

ロールバック手続き:

```
rollback(session):
  for (id, original) of session.originals:
     if original === null: db.activities.delete(id)     // 新規作成を取り消し
     else:                 db.activities.put(original)   // pre-image を書き戻し（endedAt 含む, TC-RBK-05）
  同様に originalDailies（startSeparatorId/endSeparatorId/body/displayDate）・originalSeparators（at）を put/delete で復元
```

`useLiveQuery` が pre-image を拾い、UI は開いた時点の状態に戻る。

### 4.5 前アクティビティ完了のロールバック（TC-RBK-05/06）

§4.2 のとおり after モードでは開幕に anchor を完了させ、その旧 `endedAt` を `originals` に記録済み。キャンセルで anchor の `endedAt` が必ず元（多くは `null`）に戻る。これは **add ドロワー特有の必須要件**で、§4.4 のロールバックに内包される。

### 4.6 「空のまま閉じた」新規作成

タイトル空・種類なし・支払いなしのまま × で閉じた場合、コミットせず **キャンセル相当（自動破棄）** とする。`isDraftEmpty(draft)` で判定。意図しない空行の残留を防ぐ。

### 4.7 デバウンス flush とロールバックの整合

- flush 済みの値はすべて DB にあり、`originals` には pre-image がある。途中まで保存→キャンセルでも開幕値に戻る。
- 時刻制約の cascade で巻き添えになった行（祖先・直前兄弟）も §5 の tracked 保存が `originals` に記録するため、まとめて戻る。

---

## 5. tracked 保存 API

`lib/db/activities.ts` に追加:

```ts
// 既存 saveActivityDraft をラップし、書き込み前に pre-image を session に退避
saveActivityDraftTracked(input, session): Promise<ActivityId>
completeActivityTracked(id, endedAtIso, session): Promise<void>
deleteActivityTracked(id, session): Promise<void>

// デイリードロワー用（[04 §2](./design-04-screens-ui.md) / [02 §6.2](./design-02-business-rules.md)）。
// Daily 本体（startSeparatorId/endSeparatorId/body/displayDate）を更新。pre-image は session.originalDailies へ。
updateDailyTracked(id, patch, session): Promise<void>
// 境界（Separator）の時刻更新 or 新規作成（共有境界の連動は 1件の更新で両デイリーに反映）。pre-image は session.originalSeparators へ。
// 睡眠連動（境界→睡眠）は確認結果を受けて任意の cascadeSleep を併せて tracked 更新。
updateSeparatorTracked(id, patch, session, opts?: { cascadeSleep?: { sleepId, patch } }): Promise<void>
createSeparatorTracked(input, session): Promise<SeparatorId>
```

- トランザクション内で、`put`/`update` 対象（target・`constraint.updates` の各行・pendingChildren）について、未記録なら現在値を読み出し `session.originals` に入れてから書く。
- 既存 `saveActivityDraft` のロジック（orderIndex 計算・`resolveTimeConstraints`・pendingChildren コミット）は再利用。

---

## 6. レイアウト（シンプル・コントラスト）

要件 L40-58 / TC-DRW-01〜11。上から順に、面積コントラストを付ける。

> **【並び順の確定（要件 staged L195-200・2026-06-07）】**: ドロワーの要素並びは **名前 → 支払いモード+種類 → 開始/終了時刻 → 配置イメージ → メモ** とする。アクティビティ名を**最上部の大見出し**に置く（配置イメージを最上部に置かない）。プロジェクト選択・支払い詳細・キャンセル/削除/追加ボタンは従来どおり維持する（リストは中核要素の要約）。

```
┌─────────────────────────────────────────┐
│ [×]                          ← 最上部・閉じる (TC-DRW-02)
│                                           │
│ ■■■ アクティビティ名（大見出し・最上部）← 面積大 (TC-DRW-06・大見出し)
│                                           │
│ [通常モード | 支払いモード]            ← トグル (TC-DRW-04)
│ 種類: [食事][移動][支払い]…            ← TC-DRW-05
│                                           │
│ 金額: ¥_____  ─ 支払い詳細 ─          ← payment時のみ (TC-DRW-07 / TC-PAY)
│                                           │
│ 開始 [__:__]   終了 [__:__]            ← TC-DRW-08
│                                           │
│ ◇ 配置イメージ（create時のみ・時刻の下）← TC-DRW-03, AAB-07〜09
│   [基準アクティビティ 名 / 時刻]        │
│     [子に追加 | 後ろに追加]             │  ← 2つの + (TC-AAB-09)
│   基準を変更／基準を選択（未選択時）    │  ← TC-AAB-12 / TC-ACR-01
│                                           │
│ メモ:                                    │
│ ┌───────────────────────────┐  ← 広い (TC-DRW-09)
│ │                                     │  │
│ └───────────────────────────┘  │
│                                           │
│ プロジェクト: [サジェスト1行........]  ← TC-DRW-10, SUG
│   直接:[旅行 ×]  継承:〔生活〕半透明   │
│                                           │
│        （間隔）                          │
│ [キャンセル]      [削除]      [追加/保存]← 余白を挟む (TC-DRW-11)
└─────────────────────────────────────────┘
```

面積コントラスト（TC-DRW-01）: アクティビティ名・メモは大面積、種類チップ・時刻は小面積、配置イメージは中面積。

> **大見出し（L141-145・【追加】）**: ドロワー最上部は **操作対象を示す大見出し**を明示し、何のドロワーか一目で分かるようにする。
> - **アクティビティ編集/作成ドロワー** → **アクティビティ名の入力欄**を大見出し（最大面積）として扱う。プレースホルダ・タイトル兼用で、ドロワーを開いた瞬間に「何を編集しているか」が分かる。
> - **デイリードロワー** → **デイリーの日付・曜日**を大見出しにする（[04 §2](./design-04-screens-ui.md)）。
> 大見出しは × 閉じるボタン（最上部・TC-DRW-02）の直下に置く。

> **推定就寝時刻のハイライト**: 編集対象が Sleep で `startedAtEstimated=true`（起床フローで自動入力・[01 §2.1](./design-01-domain-model.md)）の場合、開始時刻フィールドを **オレンジ・ハイライト**（§7 の更新箇所オレンジと同系統トークン）で「推定・要確認」と示す。ユーザーが開始時刻を編集すると `startedAtEstimated=false` でハイライト解除。起床フロー自体はデイリードロワー（[04 §4](./design-04-screens-ui.md)）で扱い、本ドロワーでも Sleep 編集時に同じハイライト規則を適用する。

---

## 7. 配置イメージ（TC-AAB-07〜12）

ドロワー上部の小コンポーネント `PlacementPreview`。

- 表示要素（最小限・アクティビティ名と時刻のみ。TC-AAB-08）:
  - 基準アクティビティ 1つ（名前・時刻）。
  - 追加するアクティビティ（**浮いた表示** = 影 + 半透明枠）。
  - 基準に子がある場合は「子あり」の存在マークのみ（TC-AAB-07）。
  - 最も近いプロジェクト（[02 §3](./design-02-business-rules.md) で導出）1つだけ。
- `+` ボタン2カ所（TC-AAB-09）:
  - 基準の直下（child）。
  - 基準を終わらせて後ろ（after, 既定選択。TC-AAB-10）。
  - 選択中の `+` 位置に「追加予定の自分」を表示。
- 基準アクティビティをタップ → 候補ポップアップで差し替え（TC-AAB-12 / [02 §3.6](./design-02-business-rules.md)）。
- **更新箇所のオレンジ点滅**（TC-AAB-11）: モード切替などで基準の終了時刻が変わるとき、その時刻表示を `animate-pulse` 相当のオレンジ（`--kind-…` ではなく警告系オレンジ）でうっすら点滅。

> 編集モード（既存アクティビティ編集）では配置イメージは「現在位置の表示のみ」（+ は無効 or 非表示）。配置変更は新規作成時の関心事。

---

## 8. 支払い詳細 UI（TC-PAY-01〜06）

- `editorMode === "payment"` のときのみ表示。
- 既定で1件目を表示（[02 §2.2](./design-02-business-rules.md)）。
- 「1つに見える」表現（TC-PAY-06）: 1件目は金額入力としてインラインに常時表示。2件目以降は折りたたみ、`+ 支払いを追加` で展開。合計のみ常時表示。複数あるときだけ「他N件」を示す。
- 各支払いの入力: 金額 / 支払い時刻(=paidAt, 既定はアクティビティ開始日) / 支払い方法(methodId) / カテゴリ(labelId) / メモ(note)（TC-PAY-04）。
- `PaymentDraft._key`（既存）で安定キー管理。

---

## 9. プロジェクト選択サジェスト（TC-SUG-01〜03）

- 常時1行のサジェスト（チップ列）を表示（TC-SUG-01）。
- テキスト入力で `suggestProjects(query, …)`（[02 §7](./design-02-business-rules.md)）を呼び更新（TC-SUG-02）。
- 未入力時は最近使用順（TC-SUG-03）。
- 直接プロジェクトは選択でチップ追加（×可）、継承プロジェクトは半透明・操作不可。

---

## 10. 状態管理: useDrawerSession

```ts
useDrawerSession(intent): {
  draft: ActivityDraft;            // 01 §7 の拡張ドラフト
  session: DrawerSession;          // ロールバック用
  setField, addPayment, removePayment, setPlacement, setEditorMode,
  addDirectProject, removeDirectProject,
  cancel(): Promise<void>;         // §4.4
  commitAndClose(): void;          // §4.3
  isDirty: boolean;
}
```

- 開幕で §4.2 の処理を実行し session を初期化。
- フィールド変更は draft 更新 → デバウンス flush（§3）。
- アンマウント時に未 flush 値を保存（コミット扱い、§4.6 の空判定を考慮）。

---

## 11. 影響を受けるファイル一覧

| ファイル | 変更 |
| --- | --- |
| `components/drawer/activity-drawer.tsx` | 編集ドロワーへ全面改修 |
| `components/drawer/create-sheet.tsx` | 削除（ドロワーに統合） |
| `components/drawer/placement-preview.tsx`（新規） | 配置イメージ |
| `components/drawer/payment-list.tsx`（新規） | 支払い詳細 |
| `components/drawer/project-suggest.tsx`（新規） | サジェスト |
| `app/activities/[id]/edit/`・`app/activities/new/` | 削除 or リダイレクト |
| `components/forms/activity-editor.tsx` / `hooks/useActivityEditor.ts` | `useDrawerSession` に置換 |
| `state/ui.ts` | `drawerIntentAtom` に一本化 |
| `lib/db/activities.ts` | `*Tracked` API 追加 |

---

## 12. このファイルが対応するテストケース

- TC-DRW-01〜11（ドロワー構造）: §6, §7, §8, §9
- TC-AAB-07〜12（配置イメージ）: §7
- TC-PAY-01〜06（支払い）: §8
- TC-RBK-01〜06（保存・ロールバック）: §3, §4, §5
- TC-SUG-01〜03（サジェスト）: §9
- TC-RPL-02（進行中→ドロワー）: §2
- TC-ACR-01〜04（作成の2系統 ＋ / 続けて追加）: §2.5
