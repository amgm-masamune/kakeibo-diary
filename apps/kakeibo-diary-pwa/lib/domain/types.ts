// ====== ID branded types ======
export type ActivityId = string & { readonly __brand: "ActivityId" };
export type ProjectId = string & { readonly __brand: "ProjectId" };
export type DailyId = string & { readonly __brand: "DailyId" };
export type TagId = string & { readonly __brand: "TagId" };
export type ActivityTypeId = string & { readonly __brand: "ActivityTypeId" };
export type ProjectCategoryId = string & { readonly __brand: "ProjectCategoryId" };
export type PaymentLabelId = string & { readonly __brand: "PaymentLabelId" };
export type SeparatorId = string & { readonly __brand: "SeparatorId" };
export type PaymentMethodId = string & { readonly __brand: "PaymentMethodId" };
export type ActivityPresetId = string & { readonly __brand: "ActivityPresetId" };

export type Importance = "low" | "medium" | "high";

// ====== Payment (Value Object, embedded in Activity) ======
export interface Payment {
  amount: number;
  labelId: PaymentLabelId | null;
  /** ISO 日時文字列（日付のみの旧データ YYYY-MM-DD とも互換） */
  paidAt: string;
  /** ISO 日付文字列 YYYY-MM-DD */
  appliedFrom: string;
  /** ISO 日付文字列 YYYY-MM-DD */
  appliedUntil: string;
  /** 支払い方法 ID */
  methodId?: PaymentMethodId;
  /** 補足メモ */
  note?: string;
}

// ====== Activity ======
export interface Activity {
  id: ActivityId;
  title: string;
  body: string | null;
  /** ISO 日時文字列 */
  startedAt: string;
  /** ISO 日時文字列。進行中の場合は null */
  endedAt: string | null;
  typeId: ActivityTypeId | null;
  importance: Importance;
  parentId: ActivityId | null;
  projectIds: ProjectId[];
  tagIds: TagId[];
  payments: Payment[];
  /** 同一親配下の兄弟要素の順序インデックス（小さいほど先）。 */
  orderIndex: number;
  /** 就寝開始時刻が推定値かどうか（起床フローで自動作成した場合 true）。 */
  startedAtEstimated?: boolean;
  createdAt: string;
  updatedAt: string;
}

// ====== ActivityType ======
export interface ActivityType {
  id: ActivityTypeId;
  name: string;
  parentId: ActivityTypeId | null;
  color: string;
  icon: string | null;
  isSleep: boolean;
  isPayment: boolean;
  isUserDefined: boolean;
}

// ====== Project ======
export interface Project {
  id: ProjectId;
  title: string;
  body: string | null;
  parentId: ProjectId | null;
  categoryId: ProjectCategoryId | null;
  color: string;
  icon: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

// ====== ProjectCategory ======
export interface ProjectCategory {
  id: ProjectCategoryId;
  name: string;
  parentId: ProjectCategoryId | null;
  color: string | null;
  isUserDefined: boolean;
}

// ====== PaymentLabel ======
export interface PaymentLabel {
  id: PaymentLabelId;
  name: string;
  parentId: PaymentLabelId | null;
  color: string | null;
  isUserDefined: boolean;
}

// ====== Separator (境界エンティティ) ======
export interface Separator {
  id: SeparatorId;
  /** ISO 日時文字列 */
  at: string;
  /** 境界の由来。fixedTime=固定時刻モード、wake=起床時刻モード */
  source?: "fixedTime" | "wake";
}

// ====== Daily ======
export interface Daily {
  id: DailyId;
  body: string | null;
  tagIds: TagId[];
  /** 開始境界 Separator の ID（必須） */
  startSeparatorId: SeparatorId;
  /** 終了境界 Separator の ID。進行中（未完了）は null */
  endSeparatorId: SeparatorId | null;
  /** 表示開始日 YYYY-MM-DD（21時ルールで翌日になる場合あり） */
  displayStartDate?: string;
  /** 表示終了日 YYYY-MM-DD */
  displayEndDate?: string;
  createdAt: string;
  updatedAt: string;
}

// ====== Tag ======
export interface ChildTemplate {
  title: string;
  typeId: ActivityTypeId | null;
  projectIds: ProjectId[];
  tagIds: TagId[];
  importance: Importance | null;
  offsetStartMinutes: number | null;
  durationMinutes: number | null;
}

export interface Tag {
  id: TagId;
  name: string;
  presetProjectIds: ProjectId[];
  presetTypeId: ActivityTypeId | null;
  presetImportance: Importance | null;
  presetTagIds: TagId[];
  presetChildTemplates: ChildTemplate[];
}

// ====== PaymentMethod ======
export interface PaymentMethod {
  id: PaymentMethodId;
  name: string;
  parentId?: PaymentMethodId;
  color?: string;
  isUserDefined: boolean;
}

// ====== ActivityPreset ======
export interface ActivityPreset {
  id: ActivityPresetId;
  name: string;
  title: string;
  typeId?: ActivityTypeId;
  projectIds: ProjectId[];
  importance?: Importance;
  defaultDurationMinutes?: number;
  isPaymentPreset: boolean;
  orderIndex: number;
  usageCount: number;
  lastUsedAt?: string;
  isUserDefined: boolean;
  createdAt: string;
  updatedAt: string;
}

// ====== Derived / view types ======
export interface ResolvedDaily extends Daily {
  /** 開始境界 Separator.at */
  startedAt: string;
  /** 終了境界 Separator.at。未完了は null */
  endedAt: string | null;
  /** 代表日付 YYYY-MM-DD（displayStartDate と同値） */
  date: string;
}
