"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getActivity } from "@/lib/db/activities";
import { ActivityEditor } from "@/components/forms/activity-editor";
import type { Activity, ActivityId } from "@/lib/domain/types";

export default function EditActivityPage() {
  const params = useParams<{ id: string }>();
  const [activity, setActivity] = useState<Activity | null>(null);

  useEffect(() => {
    getActivity(params.id as ActivityId).then((a) => setActivity(a ?? null));
  }, [params.id]);

  if (!activity) {
    return <div className="p-4 text-text-tertiary">読み込み中…</div>;
  }
  return <ActivityEditor existing={activity} />;
}
