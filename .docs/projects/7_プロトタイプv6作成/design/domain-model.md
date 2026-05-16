# ドメインモデル - プロトタイプ v6

## ユビキタス言語

| 用語 | 意味 |
| --- | --- |
| アクティビティ (Activity) | 1つの行動の記録。開始/終了時刻を持つ。階層構造あり |
| プロジェクト (Project) | アクティビティの目的・領域。階層構造あり |
| デイリー (Daily) | ユーザー主観の1日。起床から次の起床まで |
| タグ (Tag) | 自由文字列のラベル。プリセット付きでテンプレートにも |
| 支払い (Payment) | アクティビティに付帯する支払い情報。アクティビティに埋め込まれる値オブジェクト |
| 種類 (ActivityType) | アクティビティの行動内容の分類。階層あり。マスタ |
| カテゴリ (ProjectCategory) | プロジェクトの抽象的分類。マスタ |
| 重要度 (Importance) | Low / Medium / High の3段階 |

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

### Payment（値オブジェクト, Activity 内）

| 属性 | 型 | 説明 |
| --- | --- | --- |
| amount | number | 金額（円） |
| label | string | 説明ラベル（例: 交通費） |
| paidAt | datetime | デフォルトはアクティビティの startedAt |
| appliedFrom | datetime | デフォルトはアクティビティの startedAt |
| appliedUntil | datetime | デフォルトはアクティビティの endedAt |

### ActivityType（マスタ、階層あり）

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | string | |
| name | string | 例: 就寝、朝食、移動 |
| parentId | ActivityType.id? | 階層親（例: 「就寝」の親が「生活」） |
| color | string | カードの色帯に使用 |
| isSleep | boolean | デイリー境界計算に使う特別フラグ |
| isPayment | boolean | 支払い入力欄の表示判定に使う特別フラグ |

### Project

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | string | |
| title | string | |
| body | string? | |
| parentId | Project.id? | |
| categoryId | ProjectCategory.id? | |
| tagIds | Tag.id[] | |
| color | string | アイコン/ラベルの色 |
| icon | string? | |
| isArchived | boolean | |

### ProjectCategory（マスタ）

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | string | |
| name | string | 例: 旅行 / 大学生活 / 講義 / 生活 |

### Daily（軽量エンティティ）

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | string | 日付（例: "2026-05-01"） |
| body | string? | 日記の本文 |
| tagIds | Tag.id[] | |

※ デイリーの開始/終了時刻は Sleep アクティビティから導出する。詳細は [business-rules.md](./business-rules.md) を参照。

### Tag

| 属性 | 型 | 説明 |
| --- | --- | --- |
| id | string | |
| name | string | |
| presetParentActivityId | Activity.id? | プリセット: 親アクティビティ |
| presetProjectIds | Project.id[] | プリセット: 所属プロジェクト |
| presetTypeId | ActivityType.id? | プリセット: 種類 |
| presetImportance | Low / Medium / High? | プリセット: 重要度 |
| presetChildTemplates | ChildTemplate[] | プリセット: 子アクティビティの雛形 |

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
    Project ||--o{ Project : "parent / children"
    Project }o--|| ProjectCategory : "category (任意)"
    Project }o--o{ Tag : "tags"
    Daily }o--o{ Tag : "tags"
    Tag ||--o{ ChildTemplate : "embedded"
    ActivityType ||--o{ ActivityType : "parent / children"
```

## 不変条件

- `Activity.parentId` は単一（複数親は持てない）
- `Activity.endedAt` が指定されている場合 `startedAt <= endedAt`
- 子アクティビティの時間範囲は親の範囲に概ね含まれる（強制ではなく推奨）
- 子アクティビティは、明示指定が無ければ親の `projectIds` を表示上引き継ぐ（[business-rules.md](./business-rules.md) 参照）
- Sleep 種類（`isSleep = true`）のアクティビティは2つのデイリーを跨ぐ
- アーカイブされた Project は新規アクティビティの選択候補から除外される
- `ActivityType.parentId` は循環しない（DAG）

## 設計上の特記事項

- **Daily は軽量エンティティ**: 本文・タグだけを永続化し、境界時刻は Sleep アクティビティから計算で求める。
- **イベント（点時刻概念）は v6 では導入しない**: Sleep アクティビティの start/end が「就寝」「起床」のイベント時刻の役割を兼ねる。
- **Payment は ValueObject**（Activity に埋め込み）: 独立した検索/集計が必要になったらエンティティに昇格を検討。
- **ActivityType の階層**: 表示時のグルーピングと意味の包含を兼ねる。`生活 > 就寝` の場合、`就寝` の `parentId = 生活` となる。
- **ProjectCategory は薄いマスタ**: 名前のみ。将来必要になれば色などを拡張する。
