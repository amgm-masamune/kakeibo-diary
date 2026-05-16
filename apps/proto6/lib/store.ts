"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  Activity,
  ActivityType,
  Daily,
  Importance,
  Payment,
  Project,
  ProjectCategory,
  Tag,
} from "./types";
import {
  seedActivities,
  seedActivityTypes,
  seedCategories,
  seedDailies,
  seedProjects,
  seedTags,
} from "./seed";

const STORAGE_KEY = "kakeibo-diary-v6";

export interface AppState {
  activities: Activity[];
  activityTypes: ActivityType[];
  projects: Project[];
  categories: ProjectCategory[];
  tags: Tag[];
  dailies: Daily[];
  hydrated: boolean;

  // Activity ops
  upsertActivity: (a: Activity) => void;
  deleteActivity: (id: string) => void;
  completeActivity: (id: string, endedAt: string) => void;
  moveActivityIndent: (id: string, direction: "in" | "out") => void;

  // Payment ops
  upsertPayment: (activityId: string, payment: Payment) => void;
  removePayment: (activityId: string, paymentId: string) => void;

  // Project ops
  upsertProject: (p: Project) => void;
  archiveProject: (id: string, archived: boolean) => void;
  deleteProject: (id: string) => void;

  // Tag ops
  upsertTag: (t: Tag) => void;
  deleteTag: (id: string) => void;

  // Daily ops
  upsertDaily: (d: Daily) => void;

  // Reset
  resetToSeed: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      activities: seedActivities,
      activityTypes: seedActivityTypes,
      projects: seedProjects,
      categories: seedCategories,
      tags: seedTags,
      dailies: seedDailies,
      hydrated: false,

      upsertActivity: (a) =>
        set((s) => {
          const idx = s.activities.findIndex((x) => x.id === a.id);
          if (idx >= 0) {
            const copy = s.activities.slice();
            copy[idx] = a;
            return { activities: copy };
          }
          return { activities: [...s.activities, a] };
        }),

      deleteActivity: (id) =>
        set((s) => ({
          activities: s.activities
            .filter((a) => a.id !== id)
            .map((a) => (a.parentId === id ? { ...a, parentId: null } : a)),
        })),

      completeActivity: (id, endedAt) =>
        set((s) => ({
          activities: s.activities.map((a) =>
            a.id === id ? { ...a, endedAt } : a
          ),
        })),

      moveActivityIndent: (id, direction) =>
        set((s) => {
          const acts = s.activities.slice();
          const target = acts.find((a) => a.id === id);
          if (!target) return {};
          if (direction === "out") {
            // Move to the same level as current parent
            const parent = acts.find((a) => a.id === target.parentId);
            if (parent) {
              target.parentId = parent.parentId ?? null;
            }
          } else {
            // Move under previous sibling (same parent, started before)
            const siblings = acts
              .filter((a) => a.parentId === target.parentId && a.id !== target.id)
              .sort(
                (a, b) =>
                  new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
              );
            const prev = siblings
              .filter(
                (a) =>
                  new Date(a.startedAt).getTime() <=
                  new Date(target.startedAt).getTime()
              )
              .pop();
            if (prev) target.parentId = prev.id;
          }
          return { activities: acts };
        }),

      upsertPayment: (activityId, payment) =>
        set((s) => ({
          activities: s.activities.map((a) => {
            if (a.id !== activityId) return a;
            const idx = a.payments.findIndex((p) => p.id === payment.id);
            const next =
              idx >= 0
                ? a.payments.map((p) => (p.id === payment.id ? payment : p))
                : [...a.payments, payment];
            return { ...a, payments: next };
          }),
        })),

      removePayment: (activityId, paymentId) =>
        set((s) => ({
          activities: s.activities.map((a) =>
            a.id !== activityId
              ? a
              : { ...a, payments: a.payments.filter((p) => p.id !== paymentId) }
          ),
        })),

      upsertProject: (p) =>
        set((s) => {
          const idx = s.projects.findIndex((x) => x.id === p.id);
          if (idx >= 0) {
            const copy = s.projects.slice();
            copy[idx] = p;
            return { projects: copy };
          }
          return { projects: [...s.projects, p] };
        }),

      archiveProject: (id, archived) =>
        set((s) => ({
          projects: s.projects.map((p) =>
            p.id === id ? { ...p, isArchived: archived } : p
          ),
        })),

      deleteProject: (id) =>
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
        })),

      upsertTag: (t) =>
        set((s) => {
          const idx = s.tags.findIndex((x) => x.id === t.id);
          if (idx >= 0) {
            const copy = s.tags.slice();
            copy[idx] = t;
            return { tags: copy };
          }
          return { tags: [...s.tags, t] };
        }),

      deleteTag: (id) =>
        set((s) => ({
          tags: s.tags.filter((t) => t.id !== id),
        })),

      upsertDaily: (d) =>
        set((s) => {
          const idx = s.dailies.findIndex((x) => x.id === d.id);
          if (idx >= 0) {
            const copy = s.dailies.slice();
            copy[idx] = d;
            return { dailies: copy };
          }
          return { dailies: [...s.dailies, d] };
        }),

      resetToSeed: () =>
        set(() => ({
          activities: seedActivities,
          activityTypes: seedActivityTypes,
          projects: seedProjects,
          categories: seedCategories,
          tags: seedTags,
          dailies: seedDailies,
        })),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        activities: s.activities,
        activityTypes: s.activityTypes,
        projects: s.projects,
        categories: s.categories,
        tags: s.tags,
        dailies: s.dailies,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    }
  )
);

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}
