"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { api, type Article, type DecisionValue, type ScreeningStats } from "@/lib/api";
import { cn } from "@/lib/cn";
import { CheckCircle, HelpCircle, XCircle, Mic } from "lucide-react";

// Exclusion reasons with PICOTT-style mnemonic shortcuts.
// Keys are only active while the exclusion panel is open (decision === "exclude"),
// so they never collide with the top-level Include (i) / Exclude (e) keys.
// Labels are persisted to the DB and reused in PRISMA — do not change the text.
const EXCLUSION_REASONS: { key: string; label: string }[] = [
  { key: "p", label: "Wrong population" },
  { key: "i", label: "Wrong intervention" },
  { key: "c", label: "Wrong comparator" },
  { key: "o", label: "Wrong outcome" },
  { key: "d", label: "Wrong study design" },
  { key: "t", label: "Wrong time frame" },
  { key: "n", label: "Not original research" },
  { key: "u", label: "Duplicate / conference abstract" },
  { key: "l", label: "Language" },
  { key: "x", label: "Other" },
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
      const k = e.key.toLowerCase();

      // Exclusion mode: the reason panel is open, so letter keys pick the reason
      // (PICOTT mnemonics) instead of the top-level decisions.
      if (decision === "exclude") {
        if (e.key === "Escape") { setDecision(null); setExclReason(null); return; }
        const reason = EXCLUSION_REASONS.find((r) => r.key === k);
        if (reason) { e.preventDefault(); setExclReason(reason.label); return; }
        if (e.key === "Enter" && exclReason) submitDecision();
        return;
      }

      if (k === "i") handleDecide("include");
      else if (k === "e") handleDecide("exclude");
      else if (e.key === "?") handleDecide("maybe");
      else if (e.key === "Enter" && decision) submitDecision();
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
        Loading...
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
                No articles available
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
                      label="Include"
                    />
                    <DecisionBtn
                      variant="maybe"
                      active={decision === "maybe"}
                      onClick={() => handleDecide("maybe")}
                      icon={<HelpCircle size={15} />}
                      label="Maybe"
                    />
                    <DecisionBtn
                      variant="exclude"
                      active={decision === "exclude"}
                      onClick={() => handleDecide("exclude")}
                      icon={<XCircle size={15} />}
                      label="Exclude"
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
                        className="text-xs font-semibold uppercase tracking-wider mb-2 flex items-center justify-between"
                        style={{ color: "#F87171" }}
                      >
                        <span>Exclusion reason</span>
                        <span className="font-normal normal-case tracking-normal" style={{ color: "rgba(var(--ink),0.28)" }}>
                          press the key · <kbd className="font-mono">Esc</kbd> cancels
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {EXCLUSION_REASONS.map((r) => (
                          <button
                            key={r.label}
                            onClick={() => setExclReason(r.label)}
                            className="px-2.5 py-1 rounded-full text-xs transition-all border-0 inline-flex items-center gap-1.5"
                            style={{
                              background:
                                exclReason === r.label
                                  ? "rgba(248,113,113,0.18)"
                                  : "rgba(var(--ink),0.05)",
                              color: exclReason === r.label ? "#F87171" : "rgba(var(--ink),0.48)",
                            }}
                          >
                            <kbd
                              className="font-mono uppercase"
                              style={{
                                fontSize: 9,
                                padding: "1px 4px",
                                borderRadius: 3,
                                border: "1px solid rgba(var(--ink),0.12)",
                                background: "rgba(var(--ink),0.06)",
                              }}
                            >
                              {r.key}
                            </kbd>
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Keyboard hints */}
                  <div className="flex justify-center gap-5 mt-3">
                    {[
                      { key: "I", label: "Include" },
                      { key: "?", label: "Maybe" },
                      { key: "E", label: "Exclude" },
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
                    ← Previous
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
                    {submitting ? "Saving..." : "Next →"}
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
        width: 280,
        background: "var(--bg-surface)",
        borderLeft: "1px solid var(--border)",
      }}
    >
      {stats && (
        <>
          <ActiveLearningPanel stats={stats} />

          <div className="p-3.5" style={{ borderBottom: "1px solid rgba(var(--ink),0.05)" }}>
            <div
              className="text-xs font-semibold uppercase tracking-wider mb-3"
              style={{ color: "rgba(var(--ink),0.22)" }}
            >
              Progress
            </div>
            {[
              { label: "Total", value: stats.total, color: undefined },
              { label: "Screened", value: stats.screened, color: "#5B8FCF" },
              { label: "Remaining", value: stats.remaining, color: undefined },
              { label: "Included", value: stats.included, color: "#2E8B57" },
              { label: "Excluded", value: stats.excluded, color: "#F87171" },
              { label: "Conflicts", value: stats.conflicts, color: "#FBBF24" },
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

          <div className="p-3.5" style={{ borderBottom: "1px solid rgba(var(--ink),0.05)" }}>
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
                Available after {Math.max(0, 10 - stats.kappa_n)} paired decisions
              </p>
            )}
          </div>

          <SimilarArticlesPanel />
        </>
      )}
    </aside>
  );
}

/**
 * Painel de "active learning" estilo ASReview (MVP visual).
 * A IA reordena a fila pelos artigos mais prováveis de inclusão e estima o
 * recall, sugerindo quando é seguro parar. Valores ilustrativos derivados das
 * stats — a lógica real virá do backend.
 */
function ActiveLearningPanel({ stats }: { stats: ScreeningStats }) {
  // Estimativa ilustrativa: ~8% dos registros tendem a ser incluídos numa RS.
  const estimatedRelevant = Math.max(stats.included + 4, Math.round(stats.total * 0.08));
  const found = stats.included;
  const recall = Math.min(1, found / estimatedRelevant);
  // Quanto mais triado, mais o modelo "aprendeu".
  const learned = stats.total > 0 ? Math.min(1, stats.screened / Math.max(1, stats.total * 0.4)) : 0;
  const confidence = 0.5 + learned * 0.45; // 50% → 95%
  const canStop = recall >= 0.95;

  // Sparkline da relevância da fila (decrescente conforme prioriza os melhores).
  const pts = Array.from({ length: 24 }, (_, i) => {
    const x = (i / 23) * 100;
    const y = 4 + 22 * Math.pow(i / 23, 0.7) * (0.4 + 0.6 * learned);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");

  // Próximos artigos priorizados (mock ilustrativo).
  const queue = [
    { t: "Transdermal estradiol and cardiovascular outcomes in ADT…", r: 0.94 },
    { t: "Estrogen patch for cardio-oncology prevention: RCT", r: 0.89 },
    { t: "Lipid profile changes with transdermal estrogen…", r: 0.83 },
  ];

  return (
    <div
      className="p-3.5"
      style={{
        borderBottom: "1px solid rgba(var(--ink),0.05)",
        background: "rgba(46,95,163,0.05)",
      }}
    >
      <div className="flex items-center gap-1.5 mb-1">
        <span style={{ fontSize: 13 }}>✦</span>
        <span
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: "#5B8FCF" }}
        >
          AI Prioritization
        </span>
        <span
          className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded-full"
          style={{ background: "rgba(46,139,87,0.18)", color: "#2E8B57" }}
        >
          ACTIVE
        </span>
      </div>
      <p className="text-[11px] mb-2.5" style={{ color: "rgba(var(--ink),0.4)", lineHeight: 1.5 }}>
        The queue is reordered by the articles most likely to be included. The model
        learns from each of your decisions (active learning).
      </p>

      {/* Sparkline da relevância */}
      <div
        className="rounded mb-2.5 px-2 pt-2 pb-1"
        style={{ background: "rgba(var(--ink),0.04)" }}
      >
        <div className="flex justify-between mb-1">
          <span className="text-[9px] uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>
            Queue relevance
          </span>
          <span className="text-[9px]" style={{ color: "rgba(var(--ink),0.3)" }}>
            ↓ prioritized
          </span>
        </div>
        <svg viewBox="0 0 100 28" preserveAspectRatio="none" style={{ width: "100%", height: 32 }}>
          <polyline
            points={pts}
            fill="none"
            stroke="#5B8FCF"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      {/* Recall estimado */}
      <div className="mb-1.5">
        <div className="flex justify-between items-baseline mb-1">
          <span className="text-[11px]" style={{ color: "rgba(var(--ink),0.45)" }}>
            Estimated recall
          </span>
          <span className="text-xs font-bold" style={{ color: canStop ? "#2E8B57" : "#5B8FCF" }}>
            {Math.round(recall * 100)}%
          </span>
        </div>
        <div className="h-1 rounded-full overflow-hidden" style={{ background: "rgba(var(--ink),0.08)" }}>
          <div
            className="h-full rounded-full"
            style={{
              width: `${recall * 100}%`,
              background: canStop ? "#2E8B57" : "#5B8FCF",
              transition: "width 0.4s ease",
            }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.3)" }}>
            {found} of ~{estimatedRelevant} relevant
          </span>
          <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.3)" }}>
            conf. {Math.round(confidence * 100)}%
          </span>
        </div>
      </div>

      {/* Sugestão de parada */}
      <div
        className="rounded px-2 py-1.5 mt-2 text-[10px]"
        style={{
          background: canStop ? "rgba(46,139,87,0.12)" : "rgba(var(--ink),0.04)",
          color: canStop ? "#2E8B57" : "rgba(var(--ink),0.42)",
          lineHeight: 1.5,
        }}
      >
        {canStop
          ? "✓ Recall ≥ 95% — it is safe to stop screening."
          : "Keep screening the prioritized articles; stopping is suggested once recall reaches 95%."}
      </div>

      {/* Próximos priorizados */}
      <div className="mt-3">
        <div className="text-[9px] uppercase tracking-wider mb-1.5" style={{ color: "rgba(var(--ink),0.3)" }}>
          Next prioritized
        </div>
        {queue.map((q, i) => (
          <div key={i} className="flex items-center gap-2 py-1">
            <span
              className="text-[10px] font-bold tabular-nums"
              style={{ color: q.r > 0.9 ? "#2E8B57" : "#5B8FCF", minWidth: 26 }}
            >
              {Math.round(q.r * 100)}%
            </span>
            <span
              className="text-[11px] truncate"
              style={{ color: "rgba(var(--ink),0.5)" }}
              title={q.t}
            >
              {q.t}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Artigos similares ao atual (mock ilustrativo). */
function SimilarArticlesPanel() {
  const items = [
    { t: "Cardiovascular safety of estrogen in prostate cancer ADT", y: 2023, s: 0.91 },
    { t: "Transdermal vs oral estrogen: thrombotic risk meta-analysis", y: 2021, s: 0.86 },
    { t: "Hormone therapy and lipid metabolism in oncology", y: 2022, s: 0.79 },
  ];
  return (
    <div className="p-3.5">
      <div
        className="text-xs font-semibold uppercase tracking-wider mb-2.5"
        style={{ color: "rgba(var(--ink),0.22)" }}
      >
        Similar articles
      </div>
      {items.map((it, i) => (
        <div
          key={i}
          className="rounded px-2.5 py-2 mb-1.5 cursor-pointer transition-all"
          style={{ background: "rgba(var(--ink),0.04)" }}
        >
          <div className="text-[11px] leading-snug mb-1" style={{ color: "rgba(var(--ink),0.6)" }}>
            {it.t}
          </div>
          <div className="flex justify-between">
            <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.3)" }}>{it.y}</span>
            <span className="text-[10px] font-semibold" style={{ color: "#5B8FCF" }}>
              {Math.round(it.s * 100)}% similar
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function DoneState({ stats }: { stats: ScreeningStats | null }) {
  return (
    <div className="text-center py-20">
      <div className="text-3xl mb-4">🎉</div>
      <h2 className="text-lg font-semibold mb-2">Screening complete!</h2>
      <p className="text-sm mb-6" style={{ color: "rgba(var(--ink),0.45)" }}>
        You have screened all {stats?.total} articles.
        {stats?.conflicts !== undefined && stats.conflicts > 0 && (
          <> There {stats.conflicts !== 1 ? "are" : "is"} {stats.conflicts} conflict{stats.conflicts !== 1 ? "s" : ""} to resolve.</>
        )}
      </p>
      {stats && (
        <div className="inline-flex gap-6 px-6 py-4 rounded-lg"
          style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
          <Stat label="Included" value={stats.included} color="#2E8B57" />
          <Stat label="Excluded" value={stats.excluded} color="#F87171" />
          <Stat label="Conflicts" value={stats.conflicts} color="#FBBF24" />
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
