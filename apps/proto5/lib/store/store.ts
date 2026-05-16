'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  Activity,
  Payment,
  Project,
  Tag,
  TagKindMapping,
} from '@/lib/domain';
import { buildSeed } from '@/lib/seed/seed';

interface AppState {
  hydrated: boolean;
  projects: Project[];
  activities: Activity[];
  payments: Payment[];
  tags: Tag[];
  tagKindMappings: TagKindMapping[];

  setHydrated: (b: boolean) => void;
  reseed: () => void;
  /** UI state: 編集モード（FAB トグル） */
  editMode: boolean;
  toggleEditMode: () => void;
  /** UI state: RecordDrawer */
  drawer: {
    mode: 'closed' | 'view' | 'edit' | 'create';
    targetId?: string;
  };
  openDrawer: (targetId: string) => void;
  closeDrawer: () => void;
}

const seed = buildSeed();

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      hydrated: false,
      projects: seed.projects,
      activities: seed.activities,
      payments: seed.payments,
      tags: seed.tags,
      tagKindMappings: seed.tagKindMappings,
      setHydrated: (b) => set({ hydrated: b }),
      reseed: () => {
        const s = buildSeed();
        set({
          projects: s.projects,
          activities: s.activities,
          payments: s.payments,
          tags: s.tags,
          tagKindMappings: s.tagKindMappings,
        });
      },
      editMode: false,
      toggleEditMode: () => set((s) => ({ editMode: !s.editMode })),
      drawer: { mode: 'closed' },
      openDrawer: (targetId) => set({ drawer: { mode: 'view', targetId } }),
      closeDrawer: () => set({ drawer: { mode: 'closed' } }),
    }),
    {
      name: 'kakeibo-proto5',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        projects: s.projects,
        activities: s.activities,
        payments: s.payments,
        tags: s.tags,
        tagKindMappings: s.tagKindMappings,
      }),
      onRehydrateStorage: () => (state) => {
        // 「シードを最新化したい」場合はここで再生成する。
        // プロトタイプの段階では起動時に常にシードを上書きする運用にしておく。
        if (state) {
          const s = buildSeed();
          state.projects = s.projects;
          state.activities = s.activities;
          state.payments = s.payments;
          state.tags = s.tags;
          state.tagKindMappings = s.tagKindMappings;
        }
      },
    },
  ),
);
