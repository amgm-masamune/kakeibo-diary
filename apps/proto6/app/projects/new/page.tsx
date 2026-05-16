"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Header } from "@/components/common/Header";
import { ProjectForm } from "@/components/forms/ProjectForm";

function Content() {
  const router = useRouter();
  const sp = useSearchParams();
  const parentId = sp.get("parent");
  return (
    <>
      <Header title="新しいプロジェクト" back />
      <ProjectForm
        defaults={{ parentId: parentId ?? undefined }}
        onSaved={(id) => router.push(`/projects/${id}`)}
      />
    </>
  );
}

export default function NewProjectPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center">読込中…</div>}>
      <Content />
    </Suspense>
  );
}
