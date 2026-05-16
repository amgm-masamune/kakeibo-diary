"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { Header } from "@/components/common/Header";
import { ActivityForm } from "@/components/forms/ActivityForm";

export default function ActivityEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const activity = useAppStore((s) => s.activities.find((a) => a.id === id));

  if (!activity) {
    return (
      <>
        <Header title="編集" back />
        <p className="px-3 py-10 text-center text-text-secondary">
          見つかりませんでした。
        </p>
      </>
    );
  }

  return (
    <>
      <Header title="アクティビティを編集" back />
      <ActivityForm
        initial={activity}
        onSaved={(id) => router.push(`/activities/${id}`)}
      />
    </>
  );
}
