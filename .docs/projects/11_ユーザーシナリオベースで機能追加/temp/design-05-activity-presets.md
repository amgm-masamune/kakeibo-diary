# 設計 05 — アクティビティプリセット

> 関連: [01 ドメインモデル](./design-01-domain-model.md) / [02 ビジネスルール](./design-02-business-rules.md) / [03 ドロワー](./design-03-drawer.md) / [04 画面・UI](./design-04-screens-ui.md)

要件 [requirements.md](../requirements.md) L16-19 / TC-TLB-01〜04 に対応する。タイムライン最下部の「よく使うアクティビティのプリセット」。

```mermaid
flowchart LR
  A["プリセットチップを tap (TC-TLB-04)"] --> B["bumpPresetUsage（usageCount++/lastUsedAt）"]
  B --> C["drawerIntent = create + preset"]
  C --> D["ドロワー開幕で適用<br/>title/type/projects/importance/duration"]
  D --> E["通常の新規作成へ<br/>（保存即時・キャンセルでロールバック）"]
```

---

## 1. 設計判断: 専用エンティティ ActivityPreset（Tag を流用しない）

ユーザー確認済みで **新エンティティ ActivityPreset** を採用。理由:

| 観点 | Tag（既存） | ActivityPreset（新） |
| --- | --- | --- |
| 主目的 | アクティビティに付与する分類ラベル + 編集中の自動入力（仮確定機構） | ワンタップ作成のための雛形 |
| 仮確定/本確定 | あり（`pendingFields`、`tag-presets.ts`） | 不要 |
| 並び順・使用頻度 | 持たない | `orderIndex`/`usageCount`/`lastUsedAt` を持つ |
| 結合度 | アクティビティに `tagIds` で紐付く | アクティビティと参照関係を持たない（雛形のみ） |

Tag を流用すると「分類」と「雛形」という別概念が混ざり、`usageCount` 等の付与で Tag が肥大化する。よって独立させる。エンティティ定義は [01 §5](./design-01-domain-model.md)。

---

## 2. データアクセス（新規 `lib/db/activity-presets.ts`）

```ts
listActivityPresets(): Promise<ActivityPreset[]>          // orderIndex 昇順
listTopPresets(limit = 12): Promise<ActivityPreset[]>     // 帯表示用（§3）
createActivityPreset(input): Promise<ActivityPresetId>
updateActivityPreset(id, patch): Promise<void>
deleteActivityPreset(id): Promise<void>
bumpPresetUsage(id): Promise<void>                        // usageCount++ / lastUsedAt=now
createPresetFromActivity(activity, name): Promise<ActivityPresetId>  // §5
```

`useLiveQuery(() => listTopPresets())` でフッターに供給。

---

## 3. 並び順・抽出（TC-TLB-03）

「よく使われる」を反映しつつ、ユーザーの明示並びも尊重する。

```
表示順 =
  1) orderIndex が手動設定されたものを優先（昇順）
  2) 残りは usageCount 降順 → lastUsedAt 降順
ファーストビュー: 横スクロール先頭に3件程度が収まる幅（TC-TLB-03）
```

- 帯は横スワイプでスクロール（CSS スナップ）。
- 件数が多くてもフッターでは上位 N（例 12）に制限し、全件は管理画面（将来）で。

---

## 4. プリセットからの作成フロー（TC-TLB-04）

1. プリセットチップをタップ。
2. `bumpPresetUsage(id)`（使用頻度更新）。
3. `drawerIntentAtom = { mode:"create", preset: id, editorMode: isPaymentPreset ? "payment":"normal" }`。
4. ドロワー（[03](./design-03-drawer.md)）が開幕時にプリセットをドラフトへ適用:
   - `title` = preset.title || preset.name
   - `typeId` = preset.typeId
   - `projectIds`（直接） = preset.projectIds
   - `importance` = preset.importance ?? 既定
   - `endedAt` = preset.defaultDurationMinutes から算出（null なら進行中）
   - 配置 = 既定 anchor（[02 §3.2](./design-02-business-rules.md)）。after 既定。
5. 以降は通常の新規作成と同じ（保存即時・キャンセルでロールバック）。

> プリセットはあくまで初期値。ドロワー上でユーザーが自由に変更できる。

---

## 5. プリセットの追加（TC-TLB-02）

2つの導線を用意する。

1. **フッターの「+ プリセット追加」**: 簡易フォーム（名前・種類・プロジェクト・支払いか）を入力して `createActivityPreset`。
2. **既存アクティビティから登録**: 編集ドロワー（[03](./design-03-drawer.md)）のメニューに「プリセットとして保存」を置き、`createPresetFromActivity(activity, name)` で現在値を雛形化。

TC-TLB-02 の最小充足は導線1で足りる。導線2は利便性のための追加（要件外なので必須ではない）。

---

## 6. 初期プリセット（seed）

`lib/seed.ts` の `seedIfEmpty()` に投入（初期マスタの種類に揃える）。例:

| name | typeId(種類) | isPaymentPreset | defaultDurationMinutes |
| --- | --- | --- | --- |
| コーヒー | 支払い | true | null |
| 移動 | 移動 | false | null |
| 朝食 | 朝食 | false | 30 |
| ルーティーン | ルーティーン | false | null |

`orderIndex` は 0,1,2,3。`usageCount=0`、`isUserDefined=false`。

---

## 7. 影響を受けるファイル一覧

| ファイル | 変更 |
| --- | --- |
| `lib/domain/types.ts` | `ActivityPreset` / `ActivityPresetId`（[01 §5](./design-01-domain-model.md)） |
| `lib/domain/ids.ts` | `newActivityPresetId` |
| `lib/db/index.ts` | version 2 で `activityPresets` テーブル（[01 §8](./design-01-domain-model.md)） |
| `lib/db/activity-presets.ts`（新規） | CRUD・抽出 |
| `lib/seed.ts` | 初期プリセット投入 |
| `components/timeline/preset-strip.tsx`（新規） | プリセット帯（横スワイプ） |
| `components/timeline/timeline-footer.tsx`（新規） | 帯 + 就寝ボタン（[04 §3.2](./design-04-screens-ui.md)） |
| `components/drawer/activity-drawer.tsx` | プリセット適用の開幕処理（[03 §10](./design-03-drawer.md)） |

---

## 8. このファイルが対応するテストケース

- TC-TLB-01（プリセット帯表示）: §3, [04 §3.2](./design-04-screens-ui.md)
- TC-TLB-02（プリセット追加）: §5
- TC-TLB-03（3件程度・横スワイプ）: §3
- TC-TLB-04（タップで内容反映の作成ドロワー）: §4
