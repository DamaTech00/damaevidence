"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  api,
  type ConflictItem,
  type DecisionValue,
} from "@/lib/api";
import { CheckCircle, XCircle, HelpCircle, Sparkles, ChevronDown, ChevronUp } from "lucide-react";

const EXCLUSION_REASONS = [
  "Wrong population", "Wrong intervention", "Wrong comparator",
  "Wrong outcome", "Wrong study design", "Wrong time frame",
  "Not original research", "Language", "Other",
];

const DECISION_LABELS: Record<DecisionValue, { label: string; color: string; icon: React.ReactNode }> = {
  include: { label: "Incluir",  color: "#2E8B57", icon: <CheckCircle size={14} /> },
  maybe:   { label: "Talvez",   color: "#FBBF24", icon: <HelpCircle size={14} /> },
  exclude: { label: "Excluir",  color: "#F87171", icon: <XCircle size={14} /> },
};

export default function ConflictsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.conflicts.list(projectId)
      .then((r) => { setConflicts(r.items); setTotal(r.total); })
      .finally(() => setLoading(false));
  }, [projectId]);

  function onResolved(articleId: string) {
    setConflicts((prev) => prev.filter((c) => c.article.id !== articleId));
    setTotal((t) => t - 1);
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm"
        style={{ color: "rgba(var(--ink),0.35)" }}>
        Carregando conflitos...
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Top bar */}
      <div
        className="h-[50px] px-5 flex items-center gap-3 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex-1">
          <div className="text-sm font-semibold tracking-tight">Resolução de Conflitos</div>
          <div className="text-xs" style={{ color: "rgba(var(--ink),0.3)" }}>
            Blind levantado · visão lado a lado
          </div>
        </div>
        <span
          className="text-xs font-semibold px-2.5 py-1 rounded-full"
          style={{ background: "rgba(251,191,36,0.15)", color: "#FBBF24" }}
        >
          {conflicts.length} pendente{conflicts.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-5 py-5">
        <div className="max-w-3xl mx-auto flex flex-col gap-4">

          {conflicts.length === 0 ? (
            <div
              className="text-center py-20 rounded-lg text-sm"
              style={{
                border: "1px dashed rgba(var(--ink),0.1)",
                color: "rgba(var(--ink),0.3)",
              }}
            >
              🎉 Nenhum conflito pendente!
            </div>
          ) : (
            conflicts.map((conflict) => (
              <ConflictCard
                key={conflict.article.id}
                conflict={conflict}
                projectId={projectId}
                onResolved={() => onResolved(conflict.article.id)}
              />
            ))
          )}

        </div>
      </div>
    </div>
  );
}

function ConflictCard({
  conflict,
  projectId,
  onResolved,
}: {
  conflict: ConflictItem;
  projectId: string;
  onResolved: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [arbDecision, setArbDecision] = useState<DecisionValue | null>(null);
  const [arbReason, setArbReason] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resolved, setResolved] = useState(false);

  const { article, reviewer_1, reviewer_2 } = conflict;

  async function loadAi() {
    if (aiText) return;
    setAiLoading(true);
    try {
      const r = await api.conflicts.aiAnalysis(projectId, article.id);
      setAiText(r.analysis);
    } catch (e: any) {
      setAiText("Erro ao carregar análise da IA: " + e.message);
    } finally {
      setAiLoading(false);
    }
  }

  async function arbitrate() {
    if (!arbDecision) return;
    if (arbDecision === "exclude" && !arbReason) return;
    setSubmitting(true);
    try {
      await api.conflicts.arbitrate(projectId, article.id, {
        decision: arbDecision,
        exclusion_reason: arbReason ?? undefined,
      });
      setResolved(true);
      setTimeout(onResolved, 600);
    } catch (e: any) {
      alert("Erro: " + e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (resolved) {
    return (
      <div
        className="rounded-lg px-4 py-3 text-sm flex items-center gap-2"
        style={{
          background: "rgba(46,139,87,0.08)",
          border: "1px solid rgba(46,139,87,0.25)",
          color: "#2E8B57",
        }}
      >
        <CheckCircle size={14} />
        Conflito resolvido — {article.title.slice(0, 60)}…
      </div>
    );
  }

  const r1 = DECISION_LABELS[reviewer_1.decision];
  const r2 = DECISION_LABELS[reviewer_2.decision];

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{
        background: "var(--bg-card)",
        border: "1px solid rgba(251,191,36,0.25)",
        borderLeft: "3px solid rgba(251,191,36,0.5)",
      }}
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-3">
        <div
          className="text-[10px] font-bold uppercase tracking-wider mb-2 inline-block px-2 py-0.5 rounded"
          style={{ background: "rgba(251,191,36,0.14)", color: "#FBBF24" }}
        >
          Conflito
        </div>
        <h3
          className="text-sm font-semibold leading-relaxed mb-1"
          style={{ color: "rgba(var(--ink),0.88)" }}
        >
          {article.title}
        </h3>
        <div className="text-xs" style={{ color: "rgba(var(--ink),0.32)" }}>
          {[article.authors, article.year, article.journal]
            .filter(Boolean)
            .join(" · ")}
        </div>
      </div>

      {/* Reviewer decisions — side by side */}
      <div className="grid grid-cols-2 gap-2 px-4 pb-3">
        {[
          { rev: reviewer_1, meta: r1 },
          { rev: reviewer_2, meta: r2 },
        ].map(({ rev, meta }, i) => (
          <div
            key={i}
            className="rounded p-3"
            style={{ background: "rgba(var(--ink),0.04)" }}
          >
            <div className="flex items-center gap-2 mb-2">
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                style={{
                  background: i === 0
                    ? "linear-gradient(135deg,#1F3864,#2E5FA3)"
                    : "linear-gradient(135deg,#0E7490,#0891B2)",
                }}
              >
                {rev.name[0].toUpperCase()}
              </div>
              <div>
                <div className="text-xs font-semibold" style={{ color: "rgba(var(--ink),0.75)" }}>
                  {rev.name}
                </div>
                <div className="text-[10px]" style={{ color: "rgba(var(--ink),0.3)" }}>
                  Reviewer {i + 1}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 mb-1" style={{ color: meta.color }}>
              {meta.icon}
              <span className="text-xs font-bold">{meta.label}</span>
            </div>
            {rev.exclusion_reason && (
              <div
                className="text-[11px] px-2 py-0.5 rounded inline-block"
                style={{ background: "rgba(248,113,113,0.12)", color: "#F87171" }}
              >
                {rev.exclusion_reason}
              </div>
            )}
            {rev.note && (
              <p className="text-[11px] mt-1.5" style={{ color: "rgba(var(--ink),0.42)" }}>
                {rev.note}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* AI analysis */}
      <div
        className="mx-4 mb-3 rounded"
        style={{
          background: "rgba(46,95,163,0.07)",
          borderLeft: "2px solid rgba(46,95,163,0.35)",
        }}
      >
        <button
          onClick={() => { setExpanded(!expanded); if (!expanded) loadAi(); }}
          className="flex items-center gap-2 w-full px-3 py-2 text-left"
        >
          <Sparkles size={13} style={{ color: "#5B8FCF" }} />
          <span className="text-xs font-semibold flex-1" style={{ color: "#5B8FCF" }}>
            Análise IA — por que divergiram?
          </span>
          {expanded
            ? <ChevronUp size={13} style={{ color: "#5B8FCF" }} />
            : <ChevronDown size={13} style={{ color: "#5B8FCF" }} />
          }
        </button>
        {expanded && (
          <div className="px-3 pb-3">
            {aiLoading ? (
              <div className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
                Analisando...
              </div>
            ) : aiText ? (
              <p className="text-xs leading-relaxed" style={{ color: "rgba(var(--ink),0.6)" }}>
                {aiText}
              </p>
            ) : null}
          </div>
        )}
      </div>

      {/* Arbitration */}
      <div
        className="px-4 pb-4 pt-2"
        style={{ borderTop: "1px solid rgba(var(--ink),0.06)" }}
      >
        <div className="text-xs font-semibold uppercase tracking-wider mb-2"
          style={{ color: "rgba(var(--ink),0.25)" }}>
          Arbitrar
        </div>
        <div className="flex gap-2 mb-2">
          {(["include", "maybe", "exclude"] as DecisionValue[]).map((d) => {
            const meta = DECISION_LABELS[d];
            return (
              <button
                key={d}
                onClick={() => { setArbDecision(d); if (d !== "exclude") setArbReason(null); }}
                className="flex-1 py-1.5 rounded flex items-center justify-center gap-1 text-xs font-semibold transition-all border-0"
                style={{
                  background: arbDecision === d
                    ? d === "include" ? "rgba(46,139,87,0.2)"
                      : d === "maybe" ? "rgba(251,191,36,0.2)"
                      : "rgba(248,113,113,0.2)"
                    : "rgba(var(--ink),0.06)",
                  color: arbDecision === d ? meta.color : "rgba(var(--ink),0.45)",
                }}
              >
                {meta.icon}
                {meta.label}
              </button>
            );
          })}
        </div>

        {arbDecision === "exclude" && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {EXCLUSION_REASONS.map((r) => (
              <button
                key={r}
                onClick={() => setArbReason(r)}
                className="px-2 py-0.5 rounded-full text-xs border-0 transition-all"
                style={{
                  background: arbReason === r ? "rgba(248,113,113,0.18)" : "rgba(var(--ink),0.05)",
                  color: arbReason === r ? "#F87171" : "rgba(var(--ink),0.45)",
                }}
              >
                {r}
              </button>
            ))}
          </div>
        )}

        <button
          onClick={arbitrate}
          disabled={!arbDecision || (arbDecision === "exclude" && !arbReason) || submitting}
          className="w-full py-2 rounded text-xs font-semibold transition-all disabled:opacity-30"
          style={{ background: "rgba(46,95,163,0.2)", color: "#5B8FCF" }}
        >
          {submitting ? "Salvando..." : "Confirmar arbitragem"}
        </button>
      </div>
    </div>
  );
}
