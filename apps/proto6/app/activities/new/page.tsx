"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { Header } from "@/components/common/Header";
import { ActivityForm } from "@/components/forms/ActivityForm";

function NewActivityContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const activities = useAppStore((s) => s.activities);

  const parentId = sp.get("parent");
  const prevId = sp.get("prev");
  const projectId = sp.get("project");
  const startParam = sp.get("start");
  const dateParam = sp.get("date");

  const defaults: any = {};

  if (parentId) {
    defaults.parentId = parentId;
    const parent = activities.find((a) => a.id === parentId);
    if (parent) {
      defaults.startedAt = parent.startedAt;
    }
  }

  if (prevId) {
    const prev = activities.find((a) => a.id === prevId);
    if (prev) {
      defaults.parentId = prev.parentId ?? null;
      defaults.startedAt = prev.endedAt ?? new Date().toISOString();
    }
  }

  if (projectId) {
    defaults.projectIds = [projectId];
  }

  if (startParam) {
    defaults.startedAt = startParam;
  }

  if (dateParam && !defaults.startedAt) {
    defaults.startedAt = new Date(
      `${dateParam}T${new Date().toTimeString().slice(0, 5)}:00+09:00`
    ).toISOString();
  }

  return (
    <>
      <Header title="新しいアクティビティ" back />
      <ActivityForm
        defaults={defaults}
        onSaved={(id) => router.push(`/activities/${id}`)}
      />
    </>
  );
}

export default function NewActivityPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center">読込中…</div>}>
      <NewActivityContent />
    </Suspense>
  );
}
