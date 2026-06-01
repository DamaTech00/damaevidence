"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth";
import { api, type Project } from "@/lib/api";

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [fetching, setFetching] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user]);

  useEffect(() => {
    if (user) {
      api.projects.list()
        .then(setProjects)
        .finally(() => setFetching(false));
    }
  }, [user]);

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const p = await api.projects.create({ name: newName.trim() });
      router.push(`/dashboard/${p.id}/screening`);
    } finally {
      setCreating(false);
    }
  }

  if (loading || fetching) {
    return (
      <div className="h-full flex items-center justify-center text-sm"
        style={{ color: "rgba(var(--ink),0.35)" }}>
        Carregando...
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-8">
      <div className="max-w-2xl mx-auto">

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              Olá, {user?.name.split(" ")[0]} 👋
            </h1>
            <p className="text-sm mt-1" style={{ color: "rgba(var(--ink),0.38)" }}>
              Suas revisões sistemáticas
            </p>
          </div>
        </div>

        {/* Create project */}
        <form onSubmit={createProject} className="flex gap-2 mb-8">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nome do novo projeto..."
            className="flex-1 px-3 py-2 rounded-lg text-sm outline-none"
            style={{
              background: "rgba(var(--ink),0.07)",
              border: "1px solid rgba(var(--ink),0.1)",
              color: "rgba(var(--ink),0.88)",
            }}
          />
          <button
            type="submit"
            disabled={creating || !newName.trim()}
            className="px-4 py-2 rounded-lg text-sm font-semibold transition-all disabled:opacity-40"
            style={{ background: "#244E86", color: "#fff" }}
          >
            {creating ? "Criando..." : "+ Criar"}
          </button>
        </form>

        {/* Project list */}
        {projects.length === 0 ? (
          <div
            className="text-center py-16 rounded-lg text-sm"
            style={{
              border: "1px dashed rgba(var(--ink),0.1)",
              color: "rgba(var(--ink),0.28)",
            }}
          >
            Nenhum projeto ainda. Crie o primeiro acima.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {projects.map((p) => (
              <button
                key={p.id}
                onClick={() => router.push(`/dashboard/${p.id}/screening`)}
                className="text-left w-full rounded-lg p-4 transition-all"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid rgba(var(--ink),0.07)",
                }}
                onMouseOver={(e) =>
                  (e.currentTarget.style.borderColor = "rgba(46,95,163,0.3)")
                }
                onMouseOut={(e) =>
                  (e.currentTarget.style.borderColor = "rgba(var(--ink),0.07)")
                }
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold text-sm mb-1">{p.name}</div>
                    <div className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
                      {p.article_count} artigos · fase: {p.phase}
                    </div>
                  </div>
                  <span
                    className="text-xs px-2 py-0.5 rounded-full font-medium"
                    style={{
                      background: "rgba(46,95,163,0.15)",
                      color: "#5B8FCF",
                    }}
                  >
                    {p.member_count} membro{p.member_count !== 1 ? "s" : ""}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
