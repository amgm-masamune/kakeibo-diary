export type Importance = "Low" | "Medium" | "High";

export interface Payment {
  id: string;
  amount: number;
  label: string;
  paidAt: string;        // ISO datetime
  appliedFrom: string;   // ISO datetime
  appliedUntil: string;  // ISO datetime
}

export interface Activity {
  id: string;
  title: string;
  body?: string;
  startedAt: string;     // ISO datetime
  endedAt?: string | null;
  typeId?: string | null;
  importance: Importance;
  parentId?: string | null;
  projectIds: string[];
  tagIds: string[];
  payments: Payment[];
}

export interface ActivityType {
  id: string;
  name: string;
  parentId?: string | null;
  color: string;        // hex
  isSleep?: boolean;
  isPayment?: boolean;
}

export interface ProjectCategory {
  id: string;
  name: string;
}

export interface Project {
  id: string;
  title: string;
  body?: string;
  parentId?: string | null;
  categoryId?: string | null;
  tagIds: string[];
  color: string;
  icon?: string | null;
  isArchived: boolean;
}

export interface ChildTemplate {
  title: string;
  typeId?: string | null;
  projectIds: string[];
  tagIds: string[];
  importance?: Importance | null;
  offsetStartMinutes?: number | null;
  durationMinutes?: number | null;
}

export interface Tag {
  id: string;
  name: string;
  color?: string;
  presetParentActivityId?: string | null;
  presetProjectIds: string[];
  presetTypeId?: string | null;
  presetImportance?: Importance | null;
  presetChildTemplates: ChildTemplate[];
}

export interface Daily {
  id: string;           // YYYY-MM-DD
  body?: string;
  tagIds: string[];
}
