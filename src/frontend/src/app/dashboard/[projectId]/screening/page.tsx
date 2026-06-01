"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { api, type Article, type DecisionValue, type ScreeningStats } from "@/lib/api";
import { cn } from "@/lib/cn";
import { CheckCircle, HelpCircle, XCircle, Mic } from "lucide-react";

const EXCLUSION_REASONS = [
  "Wrong population",
  "Wrong intervention",
  "Wrong comparator",
  "Wrong outcome",
  "Wrong study design",
  "Wrong time frame",
  "Not original research",
  "Duplicate / conference abstract",
  "Language",
  "Other",
];

const PICOTT_COLORS: Record<string, string> = {
  P: "#5B8FCF",
  I: "#818CF8",
  C: "#FBBF24",
  O: "#2E8B57",
  T: "#F472B6",
  T2: "#FB923C",
};

export default function ScreeningPage() {
  const { projectId } = useParams<{ projectId: string }>();

  const [stats, setStats] = useState<ScreeningStats | null>(null);
  const [article, setArticle] = useState<Article | null>(null);
  const [position, setPosition] = useState<number | null>(null);
  const [decision, setDecision] = useState<DecisionValue | null>(null);
  const [exclReason, setExclReason] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const startTime = useRef<number>(Date.now());

  const loadNext = useCallback(async () => {
    setLoading(true);
    setDecision(null);
    setExclReason(null);
    startTime.current = Date.now();
    try {
      const [next, s] = await Promise.all([
        api.screening.next(projectId),
        api.screening.stats(projectId),
      ]);
      setStats(s);
      if (next.article) {
        setArticle(next.article);
        setPosition(next.position);
        if (next.my_previous_decision) {
          setDecision(next.my_previous_decision.decision);
          setExclReason(next.my_previous_decision.exclusion_reason ?? null);
        }
        setDone(false);
      } else {
        setArticle(null);
        setDone(true);
      }
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { loadNext(); }, [loadNext]);

  // Keyboard shortcuts
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "i" || e.key === "I") handleDecide("include");
      if (e.key === "e" || e.key === "E") handleDecide("exclude");
      if (e.key === "?") handleDecide("maybe");
      if (e.key === "Enter" && decision) submitDecision();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [decision, exclReason]);

  function handleDecide(d: DecisionValue) {
    setDecision(d);
    if (d !== "exclude") setExclReason(null);
  }

  async function submitDecision() {
    if (!article || !decision) return;
    if (decision === "exclude" && !exclReason) return;
    setSubmitting(true);
    try {
      await api.screening.decide(projectId, article.id, {
        decision,
        exclusion_reason: exclReason ?? undefined,
        time_ms: Date.now() - startTime.current,
      });
      await loadNext();
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm"
        style={{ color: "rgba(var(--ink),0.35)" }}>
        Carregando...
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Top bar */}
      <div
        className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex-1">
          <div className="text-sm font-semibold tracking-tight">Title / Abstract Screening</div>
          {stats && (
            <div className="flex items-center gap-2 mt-0.5">
              <div
                className="w-48 h-0.5 rounded-full overflow-hidden"
                style={{ background: "rgba(var(--ink),0.08)" }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${(stats.my_screened / stats.total) * 100}%`,
                    background: "#2E5FA3",
                    transition: "width 0.3s ease",
                  }}
                />
              </div>
              <span className="text-xs" style={{ color: "rgba(var(--ink),0.38)" }}>
                {stats.my_screened} / {stats.total}
                {stats.kappa !== null && (
                  <span className="ml-2" style={{ color: "#2E8B57" }}>
                    κ {stats.kappa.toFixed(2)}
                  </span>
                )}
              </span>
            </div>
          )}
        </div>
        <div className="flex gap-1.5">
          <button className="px-2.5 py-1 rounded text-xs transition-all"
            style={{ background: "rgba(var(--ink),0.07)", color: "rgba(var(--ink),0.5)" }}>
            Filter
          </button>
          <button className="px-2.5 py-1 rounded text-xs transition-all"
            style={{ background: "rgba(var(--ink),0.07)", color: "rgba(var(--ink),0.5)" }}>
            Sort
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-y-auto flex">
        {/* Article area */}
        <div className="flex-1 overflow-y-auto flex justify-center p-5">
          <div className="w-full max-w-[672px]">

            {done ? (
              <DoneState stats={stats} />
            ) : !article ? (
              <div className="text-center py-20 text-sm" style={{ color: "rgba(var(--ink),0.35)" }}>
                Nenhum artigo disponível
              </div>
            ) : (
              <>
                {/* Article number */}
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs" style={{ color: "rgba(var(--ink),0.26)" }}>
                    {position} / {stats?.total ?? "—"}
                  </span>
                  <div className="flex-1 h-px" style={{ background: "rgba(var(--ink),0.06)" }} />
                </div>

                {/* Article card */}
                <div
                  className="rounded-lg mb-3"
                  style={{ background: "var(--bg-card)", padding: "20px 22px" }}
                >
                  {/* Title */}
                  <h2
                    className="text-sm font-semibold leading-relaxed mb-2"
                    style={{ letterSpacing: "-0.015em", color: "rgba(var(--ink),0.92)" }}
                  >
                    {article.title}
                  </h2>

                  {/* Meta */}
                  <div
                    className="text-xs mb-3 flex flex-wrap gap-1"
                    style={{ color: "rgba(var(--ink),0.3)" }}
                  >
                    {article.authors && <span>{article.authors}</span>}
                    {article.year && <><span>·</span><span>{article.year}</span></>}
                    {article.journal && <><span>·</span><em style={{ color: "rgba(var(--ink),0.5)" }}>{article.journal}</em></>}
                  </div>

                  {/* Abstract */}
                  {article.abstract && (
                    <p
                      className="text-xs leading-relaxed mb-4"
                      style={{ color: "rgba(var(--ink),0.52)", lineHeight: 1.8 }}
                    >
                      {article.abstract.length > 600
                        ? article.abstract.slice(0, 600) + "…"
                        : article.abstract}
                    </p>
                  )}

                  {/* PICOTT overlay */}
                  {article.picott_match && (
                    <div
                      className="rounded px-3 py-2.5 mb-4"
                      style={{
                        background: "rgba(var(--ink),0.03)",
                        borderLeft: "2px solid rgba(46,95,163,0.4)",
                      }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className="text-xs font-semibold uppercase tracking-widest"
                          style={{ color: "rgba(var(--ink),0.22)" }}
                        >
                          PICOTT
                        </span>
                        {article.picott_score !== null && (
                          <span
                            className="text-xs font-bold"
                            style={{ color: "#2E5FA3" }}
                          >
                            ⬆ {Math.round(article.picott_score * 100)}% match
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {Object.entries(article.picott_match).map(([k, v]) => (
                          <span
                            key={k}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs"
                            style={{ background: "rgba(var(--ink),0.05)" }}
                          >
                            <span className="text-[9px] font-black" style={{ color: PICOTT_COLORS[k] ?? "#5B8FCF" }}>
                              {k}
                            </span>
                            <span style={{ color: "rgba(var(--ink),0.55)" }}>
                              {typeof v === "object" ? v.text : String(v)}
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Decision buttons */}
                  <div className="flex gap-2 mb-2">
                    <DecisionBtn
                      variant="include"
                      active={decision === "include"}
                      onClick={() => handleDecide("include")}
                      icon={<CheckCircle size={15} />}
                      label="Incluir"
                    />
                    <DecisionBtn
                      variant="maybe"
                      active={decision === "maybe"}
                      onClick={() => handleDecide("maybe")}
                      icon={<HelpCircle size={15} />}
                      label="Talvez"
                    />
                    <DecisionBtn
                      variant="exclude"
                      active={decision === "exclude"}
                      onClick={() => handleDecide("exclude")}
                      icon={<XCircle size={15} />}
                      label="Excluir"
                    />
                    <button
                      className="w-9 rounded flex items-center justify-center transition-all"
                      style={{
                        background: "rgba(var(--ink),0.06)",
                        color: "rgba(var(--ink),0.32)",
                      }}
                    >
                      <Mic size={14} />
                    </button>
                  </div>

                  {/* Exclusion reasons */}
                  {decision === "exclude" && (
                    <div
                      className="rounded mt-2 px-3 py-2.5"
                      style={{
                        background: "rgba(248,113,113,0.05)",
                        borderLeft: "2px solid rgba(248,113,113,0.4)",
                      }}
                    >
                      <div
                        className="text-xs font-semibold uppercase tracking-wider mb-2"
                        style={{ color: "#F87171" }}
                      >
                        Motivo de exclusão
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {EXCLUSION_REASONS.map((r) => (
                          <button
                            key={r}
                            onClick={() => setExclReason(r)}
                            className="px-2.5 py-1 rounded-full text-xs transition-all border-0"
                            style={{
                              background:
                                exclReason === r
                                  ? "rgba(248,113,113,0.18)"
                                  : "rgba(var(--ink),0.05)",
                              color: exclReason === r ? "#F87171" : "rgba(var(--ink),0.48)",
                            }}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Keyboard hints */}
                  <div className="flex justify-center gap-5 mt-3">
                    {[
                      { key: "I", label: "Incluir" },
                      { key: "?", label: "Talvez" },
                      { key: "E", label: "Excluir" },
                    ].map(({ key, label }) => (
                      <span key={key} className="text-xs" style={{ color: "rgba(var(--ink),0.22)" }}>
                        <kbd
                          className="font-mono mr-1 px-1.5 py-0.5 rounded"
                          style={{
                            border: "1px solid rgba(var(--ink),0.1)",
                            background: "rgba(var(--ink),0.06)",
                            fontSize: 10,
                          }}
                        >
                          {key}
                        </kbd>
                        {label}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Navigation */}
                <div className="flex justify-between items-center">
                  <button
                    className="px-3 py-1.5 rounded text-xs transition-all"
                    style={{
                      background: "rgba(var(--ink),0.06)",
                      color: "rgba(var(--ink),0.48)",
                    }}
                    onClick={loadNext}
                  >
                    ← Anterior
                  </button>
                  <span className="text-xs" style={{ color: "rgba(var(--ink),0.25)" }}>
                    {position} / {stats?.total}
                  </span>
                  <button
                    onClick={submitDecision}
                    disabled={!decision || (decision === "exclude" && !exclReason) || submitting}
                    className="px-4 py-1.5 rounded text-xs font-semibold transition-all disabled:opacity-30"
                    style={{
                      background: "rgba(46,95,163,0.15)",
                      color: "#5B8FCF",
                    }}
                  >
                    {submitting ? "Salvando..." : "Próximo →"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right panel */}
        <RightPanel projectId={projectId} stats={stats} />
      </div>
    </div>
  );
}

function DecisionBtn({
  variant,
  active,
  onClick,
  icon,
  label,
}: {
  variant: "include" | "maybe" | "exclude";
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  const colors = {
    include: { base: "rgba(46,139,87,0.1)", active: "rgba(46,139,87,0.22)", text: "#2E8B57" },
    maybe:   { base: "rgba(251,191,36,0.1)",  active: "rgba(251,191,36,0.22)",  text: "#FBBF24" },
    exclude: { base: "rgba(248,113,113,0.1)", active: "rgba(248,113,113,0.22)", text: "#F87171" },
  };
  const c = colors[variant];
  return (
    <button
      onClick={onClick}
      className="flex-1 py-2 rounded flex items-center justify-center gap-1.5 text-xs font-semibold transition-all border-0"
      style={{
        background: active ? c.active : c.base,
        color: c.text,
      }}
    >
      {icon}
      {label}
    </button>
  );
}

function RightPanel({ projectId, stats }: { projectId: string; stats: ScreeningStats | null }) {
  return (
    <aside
      className="flex-shrink-0 overflow-y-auto"
      style={{
        width: 248,
        background: "var(--bg-surface)",
        borderLeft: "1px solid var(--border)",
      }}
    >
      {stats && (
        <>
          <div className="p-3.5" style={{ borderBottom: "1px solid rgba(var(--ink),0.05)" }}>
            <div
              className="text-xs font-semibold uppercase tracking-wider mb-3"
              style={{ color: "rgba(var(--ink),0.22)" }}
            >
              Progresso
            </div>
            {[
              { label: "Total", value: stats.total, color: undefined },
              { label: "Triados", value: stats.screened, color: "#5B8FCF" },
              { label: "Restantes", value: stats.remaining, color: undefined },
              { label: "Incluídos", value: stats.included, color: "#2E8B57" },
              { label: "Excluídos", value: stats.excluded, color: "#F87171" },
              { label: "Conflitos", value: stats.conflicts, color: "#FBBF24" },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex justify-between items-center py-1"
                style={{ borderBottom: "1px solid rgba(var(--ink),0.04)" }}>
                <span className="text-xs" style={{ color: "rgba(var(--ink),0.4)" }}>{label}</span>
                <span className="text-xs font-semibold" style={{ color: color ?? "rgba(var(--ink),0.75)" }}>
                  {value}
                </span>
              </div>
            ))}
          </div>

          <div className="p-3.5">
            <div
              className="text-xs font-semibold uppercase tracking-wider mb-2"
              style={{ color: "rgba(var(--ink),0.22)" }}
            >
              Inter-rater
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs" style={{ color: "rgba(var(--ink),0.4)" }}>Kappa (κ)</span>
              <span
                className="text-sm font-bold"
                style={{ color: stats.kappa !== null ? "#2E8B57" : "rgba(var(--ink),0.25)" }}
              >
                {stats.kappa !== null ? stats.kappa.toFixed(2) : "—"}
              </span>
            </div>
            {stats.kappa === null && (
              <p className="text-xs mt-1" style={{ color: "rgba(var(--ink),0.22)" }}>
                Disponível após {10 - stats.kappa_n} decisões pareadas
              </p>
            )}
          </div>
        </>
      )}
    </aside>
  );
}

function DoneState({ stats }: { stats: ScreeningStats | null }) {
  return (
    <div className="text-center py-20">
      <div className="text-3xl mb-4">🎉</div>
      <h2 className="text-lg font-semibold mb-2">Triagem concluída!</h2>
      <p className="text-sm mb-6" style={{ color: "rgba(var(--ink),0.45)" }}>
        Você triou todos os {stats?.total} artigos.
        {stats?.conflicts !== undefined && stats.conflicts > 0 && (
          <> Há {stats.conflicts} conflito{stats.conflicts !== 1 ? "s" : ""} para resolver.</>
        )}
      </p>
      {stats && (
        <div className="inline-flex gap-6 px-6 py-4 rounded-lg"
          style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
          <Stat label="Incluídos" value={stats.included} color="#2E8B57" />
          <Stat label="Excluídos" value={stats.excluded} color="#F87171" />
          <Stat label="Conflitos" value={stats.conflicts} color="#FBBF24" />
          {stats.kappa !== null && (
            <Stat label="κ" value={stats.kappa.toFixed(2)} color="#5B8FCF" />
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="text-center">
      <div className="text-xl font-bold" style={{ color }}>{value}</div>
      <div className="text-xs mt-0.5" style={{ color: "rgba(var(--ink),0.35)" }}>{label}</div>
    </div>
  );
}
