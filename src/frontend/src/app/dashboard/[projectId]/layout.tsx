"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth";
import { Sidebar } from "@/components/layout/Sidebar";
import { api, type Project, type ScreeningStats } from "@/lib/api";

export default function ProjectLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useParams<{ projectId: string }>();

  const [project, setProject] = useState<Project | null>(null);
  const [stats, setStats] = useState<ScreeningStats | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user]);

  useEffect(() => {
    if (!user || !params.projectId) return;
    api.projects.get(params.projectId).then(setProject);
    api.screening.stats(params.projectId).then(setStats);
  }, [user, params.projectId]);

  if (loading || !project) {
    return (
      <div className="h-full flex items-center justify-center text-sm"
        style={{ color: "rgba(var(--ink),0.35)" }}>
        Carregando...
      </div>
    );
  }

  return (
    <div className="h-full flex overflow-hidden">
      <Sidebar project={project} stats={stats} />
      <main className="flex-1 flex flex-col overflow-hidden">
        {children}
      </main>
    </div>
  );
}
