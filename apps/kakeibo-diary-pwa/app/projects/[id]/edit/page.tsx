"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { db } from "@/lib/db";
import { ProjectEditor } from "@/components/forms/project-editor";
import type { Project } from "@/lib/domain/types";

export default function EditProjectPage() {
  const params = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  useEffect(() => {
    db().projects.get(params.id).then((p) => setProject(p ?? null));
  }, [params.id]);

  if (!project) return <div className="p-4 text-text-tertiary">読み込み中…</div>;
  return <ProjectEditor existing={project} />;
}
