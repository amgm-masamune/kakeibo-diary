// ====== ID branded types ======
export type ActivityId = string & { readonly __brand: "ActivityId" };
export type ProjectId = string & { readonly __brand: "ProjectId" };
export type DailyId = string & { readonly __brand: "DailyId" };
export type TagId = string & { readonly __brand: "TagId" };
export type ActivityTypeId = string & { readonly __brand: "ActivityTypeId" };
export type ProjectCategoryId = string & { readonly __brand: "ProjectCategoryId" };
export type PaymentLabelId = string & { readonly __brand: "PaymentLabelId" };
export type DailySeparatorId = string & { readonly __brand: "DailySeparatorId" };

export type Importance = "low" | "medium" | "high";

// ====== Payment (Value Object, embedded in Activity) ======
export interface Payment {
  amount: number;
  labelId: PaymentLabelId | null;
  /** ISO date string YYYY-MM-DD */
  paidAt: string;
  /** ISO date string YYYY-MM-DD */
  appliedFrom: string;
  /** ISO date string YYYY-MM-DD */
  appliedUntil: string;
}

// ====== Activity ======
export interface Activity {
  id: ActivityId;
  title: string;
  body: string | null;
  /** ISO datetime string */
  startedAt: string;
  /** ISO datetime string; null when in-progress */
  endedAt: string | null;
  typeId: ActivityTypeId | null;
  importance: Importance;
  parentId: ActivityId | null;
  projectIds: ProjectId[];
  tagIds: TagId[];
  payments: Payment[];
  /** Order index for siblings under the same parent (smaller = earlier). */
  orderIndex: number;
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

// ====== DailySeparator ======
export interface DailySeparator {
  id: DailySeparatorId;
  /** ISO datetime string */
  at: string;
  note: string | null;
}

// ====== Daily ======
export type BoundaryKind = "wake" | "separator";

export interface BoundaryRef {
  kind: BoundaryKind;
  /** Sleep Activity id when kind=wake; DailySeparator id when kind=separator */
  refId: ActivityId | DailySeparatorId;
}

export interface Daily {
  id: DailyId;
  body: string | null;
  tagIds: TagId[];
  startBoundary: BoundaryRef;
  endBoundary: BoundaryRef | null;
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

// ====== Derived / view types ======
export interface ResolvedDaily extends Daily {
  startedAt: string;
  endedAt: string | null;
  startKind: BoundaryKind;
  endKind: BoundaryKind | null;
  /** YYYY-MM-DD */
  date: string;
}
