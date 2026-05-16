export interface Tag {
  id: string;
  name: string;
  isDeletable: boolean;
  color: string;
  bgColor: string;
}

export type RecordKind = 'activity' | 'project';

interface BaseRecord {
  id: string;
  kind: RecordKind;
  title: string;
  body?: string;
  parentId?: string;
  isMain: boolean;
  tagIds: string[];
}

export interface ActivityRecord extends BaseRecord {
  kind: 'activity';
  startTime: string;
  endTime?: string;
  dailyActivityId?: string;
}

export interface ProjectRecord extends BaseRecord {
  kind: 'project';
}

export type AnyRecord = ActivityRecord | ProjectRecord;

export type DrawerMode = 'view' | 'edit' | 'create';

export interface DrawerState {
  isOpen: boolean;
  mode: DrawerMode;
  recordId?: string;
  presetParentId?: string;
  presetDailyId?: string;
}

export type AppAction =
  | { type: 'SET_DATE'; payload: string }
  | { type: 'SET_NAV_MODE'; payload: 'week' | 'calendar' }
  | { type: 'OPEN_DRAWER'; payload: { mode: DrawerMode; recordId?: string; presetParentId?: string; presetDailyId?: string } }
  | { type: 'CLOSE_DRAWER' }
  | { type: 'TOGGLE_EDIT_MODE' }
  | { type: 'CREATE_RECORD'; payload: AnyRecord }
  | { type: 'UPDATE_RECORD'; payload: AnyRecord }
  | { type: 'DELETE_RECORD'; payload: string };

export interface AppState {
  records: AnyRecord[];
  tags: Tag[];
  selectedDate: string;
  drawer: DrawerState;
  dateNavMode: 'week' | 'calendar';
  editMode: boolean;
}
