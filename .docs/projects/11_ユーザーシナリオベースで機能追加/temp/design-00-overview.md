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
    P["activity-placement (配置/親非循環) / project-inheritance"]
    B["daily-sleep-link (時刻帰属/連動) / daily-date / timeline-plan / timeline-columns / project-suggest"]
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
| データモデル | 大半は加算（[01](./design-01-domain-model.md)）。`Payment` への2フィールド、`Activity` への `startedAtEstimated`、新規2テーブル。**非加算（本改訂の主眼）**: ① **`Daily` を境界（Separator）参照モデルへ**（`startBoundary`/`endBoundary`〔睡眠を指す `BoundaryRef`〕廃止 → `startSeparatorId`/`endSeparatorId`。開始/終了時刻は `Separator.at` から導出。`DailySeparator`→`Separator` に一般化・睡眠とは時刻一致で連動）、② **連続/gap**（隣接デイリーが Separator 共有＝連続・編集が両デイリーに自動反映／非共有＝gap・未完了は soft-bound）、③ **完了/作成/睡眠の分離**、④ 中点ルール廃止 → `displayStartDate/End`（21時ルール）、⑤ **境界モード設定**（①固定時刻/②睡眠起床・排他）。Dexie は **version 3**（`BoundaryRef`→`separators` 変換＋Daily 参照化）＋設定保存先 |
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
| [01 ドメインモデル](./design-01-domain-model.md) | データ構造 | **`Daily` を境界（Separator）参照化・`DailySeparator`→`Separator` 一般化・`BoundaryRef` 廃止・親非循環/時刻帰属/連続/gap/非オーバーラップの不変条件・Dexie v3**、`Payment` 拡張、`Activity.startedAtEstimated`、`Daily` 表示日付範囲、`PaymentMethod`/`ActivityPreset` 新規、中点ルール廃止 |
| [02 ビジネスルール](./design-02-business-rules.md) | 純ロジック | 配置(親非循環)、プロジェクト継承/見出し、編集モード、起床/就寝フロー、**睡眠↔デイリー時刻連動・アクティビティのデイリー時刻帰属**、表示日付21時ルール、サジェスト |
| [03 ドロワー](./design-03-drawer.md) | 統合編集ドロワー | 即時保存＋ロールバック、配置イメージ、支払い、推定就寝ハイライト、サジェスト、**大見出し**、**`updateDailyTracked`** |
| [04 画面・UI](./design-04-screens-ui.md) | 画面 | ダッシュボード(全体タップ復活/日付範囲)、**デイリードロワー簡素化(開始/終了時刻/日記)**、起床フロー、タイムライン挙動、**複数カラム/フォーカス窓/親内包**、プロジェクト見出し |
| [05 プリセット](./design-05-activity-presets.md) | プリセット | `ActivityPreset` の永続化・抽出・作成フロー（変更なし） |

---

## 4. テストケース対応表

| テストケース | 主担当ファイル |
| --- | --- |
| TC-DDB-01〜06（ダッシュボード基本） | [04 §1](./design-04-screens-ui.md) |
| TC-DDB-12（カレンダー日付切替連動） | [04 §1.6](./design-04-screens-ui.md) |
| TC-DDB-13（日記複数行テキスト） | [04 §1.5](./design-04-screens-ui.md) |
| TC-DDB-14（ダッシュボード全体タップ）**【復活】** | [04 §1.3,§1.4](./design-04-screens-ui.md) |
| TC-DDB-07〜11（デイリードロワー）※**07〜10 は時刻編集UIへ改訂要** | [04 §2](./design-04-screens-ui.md) / [02 §6.1-§6.3](./design-02-business-rules.md) |
| TC-DLY-01,02（表示日付の21時ルール・範囲編集） | [01 §6.2](./design-01-domain-model.md) / [02 §6.7](./design-02-business-rules.md) / [04 §1.1,§2.2](./design-04-screens-ui.md) |
| TC-DAC-01〜09（作成/完了/睡眠分離・カレンダー起床・24h・推定就寝）※**04/06/07 はダイアログ廃止で改訂要** | [02 §6.4](./design-02-business-rules.md) / [04 §4](./design-04-screens-ui.md) |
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
| **（新規TC想定）睡眠↔境界の時刻連動（②モード）** | [01 §6.1.1](./design-01-domain-model.md) / [02 §6.1](./design-02-business-rules.md) |
| **（新規TC想定）連続/gap・共有境界の隣接連動** | [01 §6.1.2](./design-01-domain-model.md) / [02 §6.1-§6.2](./design-02-business-rules.md) |
| **（新規TC想定）デイリー非オーバーラップ・soft-bound** | [01 §6.1.2](./design-01-domain-model.md) / [02 §6.3](./design-02-business-rules.md) |
| **（新規TC想定）アクティビティのデイリー時刻帰属** | [01 §2.3](./design-01-domain-model.md) / [02 §6.3](./design-02-business-rules.md) |
| **（新規TC想定）アクティビティ親の非循環** | [01 §2.2](./design-01-domain-model.md) / [02 §3.8](./design-02-business-rules.md) |
| **（新規TC想定）境界モード①②（固定時刻/睡眠起床・排他）** | [01 §6.1.4](./design-01-domain-model.md) / [02 §6.8](./design-02-business-rules.md) |
| **（新規TC想定）デイリードロワーのセレクタ（連動/detach）** | [02 §6.2](./design-02-business-rules.md) / [04 §2.2](./design-04-screens-ui.md) |
| **（新規TC想定）タイムライン複数カラム/フォーカス窓/親内包** | [04 §3.6](./design-04-screens-ui.md) |

---

## 5. 未決事項（要確認・[02 §8](./design-02-business-rules.md) に詳細）

1. 直接プロジェクト×削除時に「配置場所も外へ」を厳密に行うか。
2. 支払い時刻の精度（日単位 or 時分）。
3. 「1日の支出割合」の定義（本設計: カテゴリ別構成比）。
4. **境界モード設定の保存先**（Dexie `settings` テーブル / localStorage 等）と設定 UI の場所（[01 §6.1.4](./design-01-domain-model.md)）。

> 確定済み（Separator モデル・要件 L24-119 / ユーザー確認）:
> - **`Daily` を境界（Separator）参照モデルへ**: `startSeparatorId`/`endSeparatorId`、開始/終了時刻は `Separator.at` から導出。`BoundaryRef`（睡眠を指す境界参照）廃止、`DailySeparator`→`Separator` 一般化。
> - **連続と gap**: 隣接デイリーが Separator 共有＝連続（編集が両デイリーに自動反映）／非共有＝gap。未完了デイリーは soft-bound（次の開始まで暫定終端＋注意マーク）。
> - **完了・作成・睡眠は別アクション**。就寝は記録のみ（`endSeparatorId` を立てない）。
> - **起床はカレンダー日付で挙動が変わる**（同日＝睡眠完了のみ／翌日＝前デイリー完了＋作成）。自明なケースは確認ダイアログ無し。24h 超は前デイリー未完了で新規作成。
> - **デイリードロワーは「開始時刻／終了時刻／日記」**＋境界セレクタ（共有＝連動／＋新規＝detach・gap、最初/最後はセレクタ無し）。
> - **境界モードは排他のアプリ設定**（①固定時刻〔明示生成のみ〕/②睡眠起床〔既定〕）。
> - ダッシュボード全体タップ復活（日付含む）／中点ルール廃止（21時ルール）／就寝未確定 Sleep（起床−6h＋`startedAtEstimated`）／親非循環・時刻帰属・非オーバーラップ。
>
> **設計原則（ユーザー確認）**: 1日は時刻で決まり、睡眠は時刻（起床〜次の起床）を決める手段。二度寝等があり睡眠時間＝単一睡眠とは限らないため、デイリーは睡眠と FK で結ばず、境界（Separator）を介して連続させる。
