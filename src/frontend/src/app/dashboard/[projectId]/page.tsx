"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, type Project, type ScreeningStats } from "@/lib/api";

export default function ProjectOverviewPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [stats, setStats] = useState<ScreeningStats | null>(null);

  useEffect(() => {
    Promise.all([
      api.projects.get(projectId),
      api.screening.stats(projectId),
    ]).then(([p, s]) => { setProject(p); setStats(s); });
  }, [projectId]);

  if (!project) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm"
        style={{ color: "rgba(var(--ink),0.35)" }}>
        Carregando...
      </div>
    );
  }

  const picott = project.picott ?? {};

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-2xl mx-auto">

        <h1 className="text-lg font-bold mb-1 tracking-tight">{project.name}</h1>
        {project.prospero_id && (
          <p className="text-xs mb-4" style={{ color: "#5B8FCF" }}>
            PROSPERO {project.prospero_id}
          </p>
        )}

        {/* Stats grid */}
        {stats && (
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[
              { label: "Total", value: stats.total, color: undefined },
              { label: "Triados", value: stats.screened, color: "#5B8FCF" },
              { label: "Restantes", value: stats.remaining, color: undefined },
              { label: "Incluídos", value: stats.included, color: "#2E8B57" },
              { label: "Excluídos", value: stats.excluded, color: "#F87171" },
              { label: "Conflitos", value: stats.conflicts, color: "#FBBF24" },
            ].map(({ label, value, color }) => (
              <div key={label} className="rounded-lg p-3 text-center"
                style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
                <div className="text-xl font-bold" style={{ color: color ?? "rgba(var(--ink),0.8)" }}>
                  {value}
                </div>
                <div className="text-xs mt-0.5" style={{ color: "rgba(var(--ink),0.35)" }}>
                  {label}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* PICOTT */}
        {Object.keys(picott).length > 0 && (
          <div className="rounded-lg p-4 mb-4"
            style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
            <div className="text-xs font-semibold uppercase tracking-wider mb-3"
              style={{ color: "rgba(var(--ink),0.3)" }}>
              PICOTT do protocolo
            </div>
            {Object.entries(picott)
              .filter(([k]) => !k.startsWith("_"))
              .map(([k, v]) => (
                <div key={k} className="flex gap-3 mb-2">
                  <span
                    className="text-[9px] font-black px-1.5 py-0.5 rounded flex-shrink-0 mt-0.5 h-fit"
                    style={{
                      background: "rgba(46,95,163,0.15)",
                      color: "#5B8FCF",
                    }}
                  >
                    {k}
                  </span>
                  <span className="text-xs" style={{ color: "rgba(var(--ink),0.6)" }}>{v as string}</span>
                </div>
              ))}
          </div>
        )}

        {/* Quick actions */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Continuar triagem →", href: "screening", color: "#2E5FA3" },
            { label: "Ver conflitos", href: "conflicts", color: "rgba(251,191,36,0.7)" },
            { label: "PRISMA 2020", href: "prisma", color: "rgba(91,143,207,0.7)" },
            { label: "Importar artigos", href: "#", color: "rgba(var(--ink),0.2)" },
          ].map(({ label, href, color }) => (
            <button
              key={label}
              onClick={() => href !== "#" && router.push(`/dashboard/${projectId}/${href}`)}
              className="py-3 px-4 rounded-lg text-sm font-medium text-left transition-all"
              style={{
                background: "rgba(var(--ink),0.04)",
                border: `1px solid ${color}`,
                color: "rgba(var(--ink),0.7)",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
