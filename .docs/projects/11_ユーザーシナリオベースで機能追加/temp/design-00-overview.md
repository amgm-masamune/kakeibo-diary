# 設計 00 — 概要・アーキテクチャ方針・索引

> 追加要件 [requirements.md](../requirements.md) / テストケース [test-cases.md](./test-cases.md) の設計の入口。
> 個別設計: [01 ドメインモデル](./design-01-domain-model.md) / [02 ビジネスルール](./design-02-business-rules.md) / [03 ドロワー](./design-03-drawer.md) / [04 画面・UI](./design-04-screens-ui.md) / [05 プリセット](./design-05-activity-presets.md)

---

## 1. アーキテクチャ方針: **現行を維持する**

結論として、本追加要件は現行アーキテクチャ（`apps/kakeibo-diary-pwa`）に**加算的に乗る**ため、構造変更は行わない。

### 1.1 現行の層構造（維持）

```mermaid
flowchart TD
  subgraph UI["UI 層 (app/, components/)"]
    PAGE["app/page.tsx (デイリー画面)"]
    DRW["ActivityDrawer / DailyDrawer"]
    TL["Timeline / Dashboard / PresetStrip"]
  end
  subgraph STATE["状態層 (state/, jotai)"]
    ATOM["UI atoms (drawerIntentAtom 等)"]
    HOOK["useDailyDataset / useDrawerSession"]
    LQ["useLiveQuery (Dexie reactive)"]
  end
  subgraph DBL["DB 層 (lib/db/)"]
    W["書込: saveActivityDraftTracked / *Tracked"]
    R["読込: listResolvedDailies 等"]
    DEX[("Dexie / IndexedDB")]
  end
  subgraph DOMAIN["ドメイン層 (lib/domain/, 純関数)"]
    C["activity-constraints (時刻制約)"]
    P["activity-placement / project-inheritance"]
    B["daily-boundaries / timeline-plan / project-suggest"]
  end

  UI --> ATOM
  UI --> HOOK
  HOOK --> LQ
  HOOK --> W
  LQ --> R
  W --> DEX
  R --> DEX
  W --> DOMAIN
  R --> DOMAIN
  LQ -.変更通知.-> UI
```

### 1.2 維持する理由

| 観点 | 評価 |
| --- | --- |
| 層分離 | ドメイン純関数 / DB書込 / useLiveQuery読込 / UI が単方向で分離済み。追加要件のロジックは純関数として `lib/domain` に足せる |
| データモデル | 変更はほぼ加算（[01](./design-01-domain-model.md)）。`Payment` への2フィールド追加、`Activity` への任意1フィールド（`startedAtEstimated`）追加、`Daily` への表示日付範囲2フィールド追加、新規2テーブル。唯一の非加算は **デイリー日付の中点ルール廃止 → 保存値（21時ルール）化**（L22） |
| 真実の源 | 編集中もIndexedDBを真実の源とする設計は **要件文で実質強制**（L74-76「即座にDBに保存」「新規作成でも初期状態で保存済み」）。現行の useLiveQuery 中心モデルと整合 |

### 1.3 唯一の新規アーキテクチャ要素: ドロワーの即時保存＋ロールバック

確定ボタンを廃し「即時保存／キャンセルでロールバック」を実現する。これは新レイヤを増やさず、**DB層に tracked 書込（pre-image退避）＋状態層に `useDrawerSession`** を足すだけで成立する（[03](./design-03-drawer.md)）。

### 1.4 実装上の規律（重要）

- **ドロワー内の入力は in-memory ドラフトにバインドし、`useLiveQuery` では駆動しない**。自分の書込が round-trip してフォーカス/カーソルを乱すのを防ぐ。`useLiveQuery` はタイムライン・ダッシュボードの再描画にのみ使う。
- 汎用 undo スタックは導入しない（過剰）。`DrawerSession` の pre-image スナップショットで十分。
- 時刻制約 cascade で巻き添えになる行も tracked 書込が pre-image を退避するため、ロールバックは一括で戻る。

---

## 2. データフロー: 即時保存とロールバック（俯瞰）

```mermaid
sequenceDiagram
  actor U as ユーザー
  participant D as ドロワー(useDrawerSession)
  participant DB as Dexie(IndexedDB)
  participant LQ as useLiveQuery
  participant V as タイムライン/ダッシュボード

  U->>D: フィールド編集
  D->>D: in-memory draft 更新 + デバウンス(400ms)
  D->>DB: saveActivityDraftTracked(draft, session)
  Note over DB: 書込前に pre-image を session.originals へ退避
  DB-->>LQ: 変更通知
  LQ-->>V: 再描画(即時反映)

  alt キャンセル
    U->>D: 「キャンセル」
    D->>DB: rollback(originals を put/delete で復元)
    DB-->>V: 開いた時点へ復帰
  else 閉じる(×/背景/戻る)
    U->>D: 閉じる
    D->>D: session 破棄(= コミット)
  end
```

詳細は [03 §3-§5](./design-03-drawer.md)。

---

## 3. 設計ファイル索引

| ファイル | 主題 | 主な新規/改修 |
| --- | --- | --- |
| [01 ドメインモデル](./design-01-domain-model.md) | データ構造 | `Payment` 拡張、`Activity.startedAtEstimated`、`Daily` 表示日付範囲、`PaymentMethod`/`ActivityPreset` 新規、中点ルール廃止、Dexie v2 |
| [02 ビジネスルール](./design-02-business-rules.md) | 純ロジック | 配置、プロジェクト継承/ラベル、編集モード、起床フロー統合(L27/L30)、表示日付21時ルール、睡眠編集、サジェスト |
| [03 ドロワー](./design-03-drawer.md) | 統合編集ドロワー | 即時保存＋ロールバック、配置イメージ、支払い、推定就寝ハイライト、サジェスト |
| [04 画面・UI](./design-04-screens-ui.md) | 画面 | ダッシュボード(日付範囲)、デイリードロワー、起床フロー、タイムライン挙動 |
| [05 プリセット](./design-05-activity-presets.md) | プリセット | `ActivityPreset` の永続化・抽出・作成フロー |

---

## 4. テストケース対応表

| テストケース | 主担当ファイル |
| --- | --- |
| TC-DDB-01〜06（ダッシュボード基本） | [04 §1](./design-04-screens-ui.md) |
| TC-DDB-12（カレンダー日付切替連動） | [04 §1.6](./design-04-screens-ui.md) |
| TC-DDB-13（日記複数行テキスト） | [04 §1.5](./design-04-screens-ui.md) |
| TC-DDB-14（ダッシュボード全体タップ） | [04 §1.4](./design-04-screens-ui.md) |
| TC-DDB-07〜11（デイリードロワー） | [04 §2](./design-04-screens-ui.md) / [02 §6](./design-02-business-rules.md) |
| TC-DLY-01,02（表示日付の21時ルール・範囲編集） | [01 §6.2](./design-01-domain-model.md) / [02 §6.7](./design-02-business-rules.md) / [04 §1.1,§2.2](./design-04-screens-ui.md) |
| TC-DAC-01〜09（「1日を始める（起床）」フロー・分岐・推定就寝） | [02 §6.4](./design-02-business-rules.md) / [04 §4](./design-04-screens-ui.md) |
| TC-TML-01,02（自動スクロール） | [04 §3.1](./design-04-screens-ui.md) |
| TC-TLB-01〜04（プリセット） | [05](./design-05-activity-presets.md) / [04 §3.2](./design-04-screens-ui.md) |
| TC-TLB-05,06（就寝ボタン） | [02 §6.5](./design-02-business-rules.md) / [04 §3.2](./design-04-screens-ui.md) |
| TC-TLB-07（FAB制限） | [02 §6.6](./design-02-business-rules.md) / [04 §3.3](./design-04-screens-ui.md) |
| TC-AAB-01〜06,10,12（配置） | [02 §3](./design-02-business-rules.md) |
| TC-AAB-07〜09,11（配置イメージ） | [03 §7](./design-03-drawer.md) |
| TC-DRW-01〜11（ドロワー構造） | [03 §6-§9](./design-03-drawer.md) |
| TC-PAY-01〜06（支払い） | [02 §2](./design-02-business-rules.md) / [03 §8](./design-03-drawer.md) |
| TC-PRJ-01〜07（プロジェクト） | [02 §4](./design-02-business-rules.md) / [04 §3.4](./design-04-screens-ui.md) |
| TC-RPL-01,02（進行中ボタン） | [04 §3.5](./design-04-screens-ui.md) / [02 §5](./design-02-business-rules.md) |
| TC-RBK-01〜06（保存・ロールバック） | [03 §3-§5](./design-03-drawer.md) |
| TC-SUG-01〜03（サジェスト） | [02 §7](./design-02-business-rules.md) / [03 §9](./design-03-drawer.md) |

---

## 5. 未決事項（要確認・[02 §8](./design-02-business-rules.md) に詳細）

1. 直接プロジェクト×削除時に「配置場所も外へ」を厳密に行うか。
2. 支払い時刻の精度（日単位 or 時分）。
3. 「1日の支出割合」の定義（本設計: カテゴリ別構成比）。

> 確定済み（本改訂）: デイリー日付の中点ルール廃止（21時ルール＋保存値・L22）／起床導線の統合（「1日を始める（起床）」・L27/L30）／就寝未確定 Sleep の暫定表現（起床−6h＋`startedAtEstimated`）／child・after モードの基準完了規則（L57-58 で確定）。
