import type {
  ActivityId,
  KindId,
  PaymentId,
  ProjectId,
  RecordId,
  SavedFilterId,
  TagId,
} from './ids';

export interface RecordBase {
  id: RecordId;
  title: string;
  body?: string;
  isPrimary: boolean;
  kindIds: KindId[];
  tagIds: TagId[];
  createdAt: string; // ISO
  updatedAt: string;
}

export interface Project extends RecordBase {
  type: 'project';
  parentProjectIds: ProjectId[];
  isArchived: boolean;
}

export interface Activity extends RecordBase {
  type: 'activity';
  startAt: string; // ISO
  endAt?: string;
  parentActivityId?: ActivityId;
  projectIds: ProjectId[];
}

export type Record_ = Project | Activity;

export interface Tag {
  id: TagId;
  name: string;
  color?: string;
}

export interface TagKindMapping {
  tagId: TagId;
  kindIds: KindId[];
}

export interface AppliedRange {
  from: string;
  to: string;
}

export interface Payment {
  id: PaymentId;
  activityId: ActivityId;
  category: string;
  amount: number;
  paidAt: string;
  appliedRange: AppliedRange;
  note?: string;
}

export interface Daily {
  start: string;
  end?: string;
  startBoundary?: ActivityId;
  endBoundary?: ActivityId;
}

export interface SavedFilter {
  id: SavedFilterId;
  name: string;
  conditions: FilterConditions;
}

export interface FilterConditions {
  kindIds?: KindId[];
  excludeKindIds?: KindId[];
  tagIds?: TagId[];
  parentRecordId?: RecordId;
  excludeArchived?: boolean;
}

export const isProject = (r: Record_): r is Project => r.type === 'project';
export const isActivity = (r: Record_): r is Activity => r.type === 'activity';
