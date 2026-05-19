# ドメインモデル - プロトタイプ v6

## ユビキタス言語

| 用語 | 意味 |
| --- | --- |
| アクティビティ (Activity) | 1つの行動の記録。開始/終了時刻を持つ。階層構造あり |
| プロジェクト (Project) | アクティビティの目的・領域。階層構造あり |
| デイリー (Daily) | ユーザー主観の1日。起床から次の起床まで（またはユーザーが指定したデイリーセパレータまで） |
| デイリーセパレータ (DailySeparator) | 同一睡眠サイクル内でユーザーが任意にデイリーを区切る点（例: 三徹中の区切り） |
| タグ (Tag) | 自由文字列のラベル。プリセット付きでテンプレートにも |
| 支払い (Payment) | アクティビティに付帯する支払い情報。アクティビティに埋め込まれる値オブジェクト |
| 種類 (ActivityType) | アクティビティの行動内容の分類。階層あり。ユーザー追加可能 |
| カテゴリ (ProjectCategory) | プロジェクトの抽象的分類。階層あり。ユーザー追加可能 |
| 支払いラベル (PaymentLabel) | 支払いの分類ラベル。階層あり。ユーザー追加可能 |
| 重要度 (Importance) | Low / Medium / High の3段階 |
| 仮確定値 (PendingValue) | タグのプリセットで自動入力されたが、まだ保存またはユーザー編集を経ていない値 |

## エンティティ

### Activity

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | string | 一意 |
| title | string | 必須 |
| body | string? | 本文 |
| startedAt | datetime | 必須 |
| endedAt | datetime? | 未完了なら null |
| typeId | ActivityType.id? | 種類 |
| importance | Low / Medium / High | デフォルト Medium |
| parentId | Activity.id? | 親アクティビティ（単一） |
| projectIds | Project.id[] | 所属プロジェクト（複数） |
| tagIds | Tag.id[] | 付与タグ（複数） |
| payments | Payment[] | 埋め込み |
| pendingFields | PendingFieldSet? | 編集中のみ存在する仮確定マーカー。永続化されない |

#### PendingFieldSet（編集中の一時状態, 永続化しない）

| 属性 | 型 | 説明 |
| --- | --- | --- |
| typeIdFromTagId | Tag.id? | 種類を自動入力したタグ ID |
| importanceFromTagId | Tag.id? | 重要度を自動入力したタグ ID |
| projectIdsFromTagIds | Map<Project.id, Set<Tag.id>> | プロジェクトごとに、自動入力元タグ ID 集合。同じプロジェクトが複数タグから自動入力された場合に追跡 |
| tagIdsFromTagIds | Map<Tag.id, Set<Tag.id>> | タグごとに、自動入力元タグ ID 集合（プリセット tagIds 用） |
| pendingChildren | Map<Activity.id, Set<Tag.id>> | タグの ChildTemplate から仮生成された子アクティビティの id 集合と、生成元タグ ID 集合 |

※ 複数値フィールドで「タグを1つ外した時に値を撤去するか」の判定は、Set が空になった場合のみ撤去、というルール。
※ `pendingChildren` も同様。タグを外した時、生成元タグ集合が空になった子アクティビティは仮生成として撤去される。

詳細なルールは [business-rules.md](./business-rules.md) の「タグ自動入力の仮確定/本確定」を参照。

### Payment（値オブジェクト, Activity 内）

| 属性 | 型 | 説明 |
| --- | --- | --- |
| amount | number | 金額（円） |
| labelId | PaymentLabel.id? | ラベル参照（例: 交通費・食費） |
| paidAt | date | 支払日（日単位）。デフォルトはアクティビティの startedAt の日付 |
| appliedFrom | date | 適用期間の開始日。デフォルトはアクティビティの startedAt の日付 |
| appliedUntil | date | 適用期間の終了日。デフォルトはアクティビティの endedAt の日付（未完了なら startedAt と同じ） |

※ 適用期間は日単位（時刻部分なし）。日割り計算も日単位で行う。

### ActivityType（マスタ、階層あり、ユーザー追加可）

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | string | |
| name | string | 例: 就寝、朝食、移動 |
| parentId | ActivityType.id? | 階層親（例: 「就寝」の親が「生活」） |
| color | string | カードの色帯に使用 |
| icon | string? | |
| isSleep | boolean | デイリー境界計算に使う特別フラグ |
| isPayment | boolean | 支払い入力欄の強調表示に使う特別フラグ |
| isUserDefined | boolean | システム初期マスタとユーザー追加分を区別 |

### Project

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | string | |
| title | string | |
| body | string? | |
| parentId | Project.id? | |
| categoryId | ProjectCategory.id? | |
| color | string | アイコン/ラベルの色 |
| icon | string? | |
| isArchived | boolean | アーカイブされると子も再帰的にアーカイブされる |

※ v6 ではプロジェクトに直接タグを付与しない（分類はカテゴリ＋階層構造で行う）。

### ProjectCategory（マスタ、階層あり、ユーザー追加可）

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | string | |
| name | string | 例: 旅行 / 大学生活 / 講義 / 生活 |
| parentId | ProjectCategory.id? | 階層親 |
| color | string? | |
| isUserDefined | boolean | システム初期マスタとユーザー追加分を区別 |

### PaymentLabel（マスタ、階層あり、ユーザー追加可）

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | string | |
| name | string | 例: 交通費 / 食費 / インテリア / 娯楽 |
| parentId | PaymentLabel.id? | 階層親 |
| color | string? | |
| isUserDefined | boolean | |

### Daily

| 属性 | 型 | 永続/派生 | 説明 |
| --- | --- | --- | --- |
| id | string (UUID) | 永続 | 生成時に発行される不変 UUID。`startedAt` や `date` が編集で変わっても id は不変 |
| body | string? | 永続 | 日記の本文 |
| tagIds | Tag.id[] | 永続 | |
| startBoundary | Sleep.id \| Separator.id | 永続 | 開始境界への参照。Sleep アクティビティ または DailySeparator のどちらか |
| endBoundary | Sleep.id \| Separator.id \| null | 永続 | 終了境界への参照。未確定なら null |
| startedAt | datetime | 派生 | 開始時刻。startBoundary から導出 |
| endedAt | datetime? | 派生 | 終了時刻。endBoundary から導出。未確定なら null |
| startKind | "wake" / "separator" | 派生 | 開始の種類 |
| endKind | "wake" / "separator" / null | 派生 | 終了の種類 |
| date | date | 派生 | カレンダー上の表示日付（紐づけルールは [business-rules.md](./business-rules.md) §2 参照）。就寝確定により再計算される |

※ デイリーは Sleep アクティビティ または DailySeparator の作成によって自動生成される。永続フィールドは `id` / `body` / `tagIds` / `startBoundary` / `endBoundary`。
※ `id` は UUID（不変）なので、起床時刻の編集やセパレータ移動で `startedAt` / `date` が変わっても id は変わらない。
※ 表示用には `startedAt` / `date` を見やすい形（例: `2026-05-01 06:00 (5/1)`）でラベル表示する。

### DailySeparator

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | string | |
| at | datetime | 区切り時刻 |
| note | string? | 区切りの理由メモ（例: 「三徹中の区切り」「徹夜明け」）。UI 上ではセパレータ表示時のホバーや詳細でユーザーに見せる |

### Tag

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | string | |
| name | string | 一意（重複作成は拒否） |
| presetProjectIds | Project.id[] | プリセット: 所属プロジェクト（追加） |
| presetTypeId | ActivityType.id? | プリセット: 種類（未設定の場合のみ） |
| presetImportance | Low / Medium / High? | プリセット: 重要度（未設定 = Medium の場合のみ自動入力） |
| presetTagIds | Tag.id[] | プリセット: 一緒に付与されるタグ |
| presetChildTemplates | ChildTemplate[] | プリセット: 子アクティビティの雛形 |

※ 親アクティビティはタグのプリセット対象としない。親子関係は「タグから新規作成」時の子テンプレート展開、またはタイムライン上の階層操作・編集画面の親選択で表現する。
※ タグはアクティビティのみに付与（プロジェクトには付与しない）。

#### ChildTemplate（値オブジェクト, Tag 内）

| 属性 | 型 | 説明 |
| --- | --- | --- |
| title | string | |
| typeId | ActivityType.id? | |
| projectIds | Project.id[] | |
| tagIds | Tag.id[] | |
| importance | Low / Medium / High? | |
| offsetStartMinutes | number? | 親アクティビティの startedAt からの相対分。任意 |
| durationMinutes | number? | 期間。任意 |

## 関係図

```mermaid
erDiagram
    Activity ||--o{ Activity : "parent / children"
    Activity }o--o{ Project : "projects (多対多)"
    Activity }o--o{ Tag : "tags"
    Activity }o--|| ActivityType : "type (任意)"
    Activity ||--o{ Payment : "embedded"
    Payment }o--|| PaymentLabel : "label (任意)"
    Project ||--o{ Project : "parent / children"
    Project }o--|| ProjectCategory : "category (任意)"
    ProjectCategory ||--o{ ProjectCategory : "parent / children"
    ActivityType ||--o{ ActivityType : "parent / children"
    PaymentLabel ||--o{ PaymentLabel : "parent / children"
    Daily }o--o{ Tag : "tags"
    Daily }o--o| Activity : "startBoundary / endBoundary が Sleep の場合"
    Daily }o--o| DailySeparator : "startBoundary / endBoundary が Separator の場合"
    Tag ||--o{ ChildTemplate : "embedded"
```

## 不変条件

- `Activity.parentId` は単一（複数親は持てない）
- `Activity.endedAt` が指定されている場合 `startedAt <= endedAt`
- **子アクティビティの時間範囲は親の範囲に強制的に含まれる**。親範囲を超える変更は親範囲を拡張することで保つ（詳細は [business-rules.md](./business-rules.md)）
- 同一親配下の兄弟アクティビティの時間範囲は重ならない。重なる変更は前の兄弟の `endedAt` を縮めて解消する
- 子アクティビティは、明示指定が無ければ親の `projectIds` を表示上引き継ぐ
- Sleep 種類（`isSleep = true`）のアクティビティは2つのデイリーを跨ぐ
- アーカイブされた Project は新規アクティビティの選択候補から除外される。Project がアーカイブされると子 Project も再帰的にアーカイブされる
- `ActivityType.parentId` / `ProjectCategory.parentId` / `PaymentLabel.parentId` / `Project.parentId` / `Activity.parentId` は循環しない（DAG）
- `Tag.presetTagIds` は循環しない（タグ A のプリセットに B、B のプリセットに A、のような構造を禁止）。自動入力処理時は適用済みタグ集合を持ち、再帰展開時に既に適用済みのタグはスキップ
- `Tag.name` は一意（重複作成は拒否）
- `ActivityType.name` / `ProjectCategory.name` / `PaymentLabel.name` は同一階層（同一 `parentId`）内で一意
- Daily は重複しない。Daily の範囲は隙間なく連続する（あるデイリーの endedAt = 次のデイリーの startedAt）

## 設計上の特記事項

- **Daily の永続フィールド**: `id` / `body` / `tagIds` / `startBoundary` / `endBoundary` のみ。起床時刻・就寝時刻・カレンダー紐づけ（`startedAt` / `endedAt` / `date` 等）は境界参照（Sleep アクティビティまたは DailySeparator）から都度導出する。
- **イベント（点時刻概念）は v6 では導入しない**: Sleep アクティビティの start/end が「就寝」「起床」のイベント時刻の役割を兼ねる。
- **Payment は ValueObject**（Activity に埋め込み）: PaymentLabel への参照のみ正規化。独立した検索/集計が必要になれば昇格を検討。
- **ActivityType の階層**: 表示時のグルーピングと意味の包含を兼ねる。`生活 > 就寝` の場合、`就寝` の `parentId = 生活` となる。
- **ProjectCategory も階層**: 例 `旅行 > 国内旅行` のように展開可能。
- **PaymentLabel も階層**: 例 `食費 > 外食 > 昼食` のように展開可能。集計時は子孫を含む合計を出せる。
- **タグの仮確定/本確定状態**は Activity の永続化フィールドではない。編集セッション内の一時状態として PendingFieldSet で管理する。
- **子アクティビティテンプレートも仮確定対象**: タグ追加で自動生成された子アクティビティも仮確定として扱い、タグを外すと消える。保存で本確定。
