'use client';

import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { AppState, AppAction, AnyRecord } from './types';
import { SAMPLE_RECORDS, SAMPLE_TAGS } from './sample-data';

const TODAY = '2026-05-13';

const initialState: AppState = {
  records: SAMPLE_RECORDS,
  tags: SAMPLE_TAGS,
  selectedDate: TODAY,
  drawer: { isOpen: false, mode: 'view' },
  dateNavMode: 'week',
  editMode: false,
};

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_DATE':
      return { ...state, selectedDate: action.payload, editMode: false };
    case 'SET_NAV_MODE':
      return { ...state, dateNavMode: action.payload };
    case 'OPEN_DRAWER':
      return {
        ...state,
        drawer: {
          isOpen: true,
          mode: action.payload.mode,
          recordId: action.payload.recordId,
          presetParentId: action.payload.presetParentId,
          presetDailyId: action.payload.presetDailyId,
        },
      };
    case 'CLOSE_DRAWER':
      return { ...state, drawer: { ...state.drawer, isOpen: false } };
    case 'TOGGLE_EDIT_MODE':
      return { ...state, editMode: !state.editMode };
    case 'CREATE_RECORD':
      return { ...state, records: [...state.records, action.payload] };
    case 'UPDATE_RECORD': {
      const updated = action.payload;
      return {
        ...state,
        records: state.records.map((r) => (r.id === updated.id ? updated : r)),
        drawer: {
          ...state.drawer,
          recordId: updated.id,
          mode: 'view',
        },
      };
    }
    case 'DELETE_RECORD':
      return {
        ...state,
        records: state.records.filter((r) => r.id !== action.payload),
        drawer: { ...state.drawer, isOpen: false },
      };
    default:
      return state;
  }
}

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
} | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppProvider');
  return ctx;
}

export function useRecord(id: string | undefined): AnyRecord | undefined {
  const { state } = useAppContext();
  return id ? state.records.find((r) => r.id === id) : undefined;
}
