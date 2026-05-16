"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { Header } from "@/components/common/Header";
import { ProjectForm } from "@/components/forms/ProjectForm";

export default function ProjectEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const project = useAppStore((s) => s.projects.find((p) => p.id === id));

  if (!project) {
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
      <Header title="プロジェクトを編集" back />
      <ProjectForm
        initial={project}
        onSaved={(id) => router.push(`/projects/${id}`)}
      />
    </>
  );
}
