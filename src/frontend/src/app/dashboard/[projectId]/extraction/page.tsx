"use client";

import { useState } from "react";
import { Check, Minus, Sparkles, ShieldCheck, FileText } from "lucide-react";

/* ──────────────────────────────────────────────────────────────────────────
 * Data Extraction — tE2 vs ADT (REAL data, as submitted to 81º CBC/WCC 2026,
 * abstract ID 19921, PROSPERO CRD420261381840).
 * 3 independent trial entities (PATCH/STAMPEDE, SPCG-5, FinnProstate; n = 3,053).
 * Per-trial figures exist ONLY for CV mortality. All other outcomes are
 * pooled-only (shown as "—" per study). Nothing here is fabricated; unknown
 * per-trial values are rendered as "—".
 * ────────────────────────────────────────────────────────────────────────── */

interface Study {
  name: string;
  design: string;
  route: string;
  comp: string;
  n: string;
  rob: string;
  note: string;
}

const STUDIES: Study[] = [
  { name: "PATCH / STAMPEDE", design: "RCT (phase 2/3)", route: "Transdermal estradiol (patch)", comp: "LHRH agonist", n: "1,694", rob: "Low–moderate", note: "Langley, Lancet 2021" },
  { name: "SPCG-5", design: "RCT", route: "Polyestradiol phosphate (parenteral)", comp: "Orchiectomy / MAB", n: "—", rob: "Low–moderate", note: "" },
  { name: "FinnProstate", design: "RCT", route: "Intramuscular polyestradiol phosphate (IM-PEP)", comp: "LHRH / orchiectomy", n: "—", rob: "Low–moderate", note: "" },
];

const ROB_COLOR = "#2E8B57"; // all entities low–moderate

/* ── Outcomes-reported matrix (studies × outcomes) ─────────────────────────── */
const OUTCOME_COLS = [
  { key: "os", label: "Overall survival" },
  { key: "frac", label: "Clinical fractures" },
  { key: "flush", label: "Hot flushes" },
  { key: "metab", label: "Fasting glucose / lipids" },
  { key: "gyne", label: "Gynecomastia" },
  { key: "cvm", label: "CV mortality" },
];

// true = outcome reported by that entity. CV mortality reported by all three.
const REPORTED: Record<string, Record<string, boolean>> = {
  "PATCH / STAMPEDE": { os: true, frac: true, flush: true, metab: true, gyne: true, cvm: true },
  "SPCG-5":           { os: true, frac: true, flush: true, metab: true, gyne: true, cvm: true },
  "FinnProstate":     { os: true, frac: true, flush: true, metab: true, gyne: true, cvm: true },
};

/* ── CV mortality — the only outcome with per-trial figures ────────────────── */
const CV_ROWS = [
  { study: "PATCH / STAMPEDE", figure: "HR 1.11 [0.80–1.53]", detail: "1% vs 2%", color: "rgba(var(--ink),0.7)" },
  { study: "SPCG-5", figure: "3.5% vs 3.1%", detail: "event rates (tE2 vs comparator)", color: "rgba(var(--ink),0.7)" },
  { study: "FinnProstate", figure: "↑ risk with IM-PEP", detail: "only in M0 disease", color: "#FBBF24" },
  { study: "Pooled (random-effects)", figure: "RR 1.18 [0.28–5.02]", detail: "I² = 63.5% · inconclusive", color: "#F87171" },
];

/* ── Pooled outcomes reference (NOT per-study) ─────────────────────────────── */
const POOLED = [
  { label: "Overall survival", measure: "HR 0.99 [0.69–1.43]", color: "rgba(var(--ink),0.7)" },
  { label: "Clinical fractures", measure: "RR 0.49 [0.33–0.72]", color: "#2E8B57", extra: "NNT = 19" },
  { label: "Hot flushes", measure: "RR 0.40 [0.35–0.46]", color: "#2E8B57" },
  { label: "Gynecomastia", measure: "RR 2.12 [0.94–4.78]", color: "#F87171" },
  { label: "CV mortality", measure: "RR 1.18 [0.28–5.02]", color: "#F87171" },
];

export default function ExtractionPage() {
  const [view, setView] = useState<"matrix" | "cv">("matrix");

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* topbar */}
      <div
        className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="text-sm font-semibold tracking-tight">Data Extraction</div>
        <span className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
          tE2 vs ADT · 3 trial entities · n = 3,053 · double-extracted
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-[760px] mx-auto flex flex-col gap-4">

          {/* header strip */}
          <div
            className="rounded-lg px-4 py-3 flex items-center justify-between flex-wrap gap-2"
            style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
          >
            <div className="flex items-center gap-3">
              <span
                className="flex items-center justify-center rounded-md"
                style={{ width: 30, height: 30, background: "rgba(46,139,87,0.14)" }}
              >
                <ShieldCheck size={16} color="#2E8B57" />
              </span>
              <div>
                <div className="text-[12.5px] font-semibold" style={{ color: "rgba(var(--ink),0.85)" }}>
                  3 of 3 studies extracted
                </div>
                <div className="text-[10.5px]" style={{ color: "rgba(var(--ink),0.42)" }}>
                  double-extracted · RoB 2.0 complete
                </div>
              </div>
            </div>
            <span
              className="flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full"
              style={{ background: "rgba(129,140,248,0.15)", color: "#818CF8" }}
            >
              <Sparkles size={11} /> AI auto-extracted
            </span>
          </div>

          {/* study characteristics */}
          <div className="rounded-lg overflow-hidden" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
            <div className="flex items-center justify-between px-3 pt-3 pb-2">
              <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>
                Study characteristics
              </div>
              <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.35)" }}>
                Total n = 3,053 · PATCH/STAMPEDE counted once
              </span>
            </div>
            <div className="overflow-x-auto">
              <div
                className="grid text-[10px] uppercase tracking-wider px-3 py-2 min-w-[680px]"
                style={{ gridTemplateColumns: "1.3fr 1fr 1.5fr 1.1fr 0.5fr 0.9fr", color: "rgba(var(--ink),0.35)", borderBottom: "1px solid rgba(var(--ink),0.06)" }}
              >
                <span>Study</span><span>Design</span><span>Intervention (route)</span><span>Comparator</span><span>N</span><span>RoB 2.0</span>
              </div>
              {STUDIES.map((s) => (
                <div
                  key={s.name}
                  className="grid items-center px-3 py-2.5 min-w-[680px]"
                  style={{ gridTemplateColumns: "1.3fr 1fr 1.5fr 1.1fr 0.5fr 0.9fr", borderBottom: "1px solid rgba(var(--ink),0.04)" }}
                >
                  <div>
                    <div className="text-[11.5px] font-semibold" style={{ color: "rgba(var(--ink),0.82)" }}>{s.name}</div>
                    {s.note && <div className="text-[9.5px]" style={{ color: "rgba(var(--ink),0.38)" }}>{s.note}</div>}
                  </div>
                  <span className="text-[10.5px]" style={{ color: "rgba(var(--ink),0.55)" }}>{s.design}</span>
                  <span className="text-[10.5px]" style={{ color: "rgba(var(--ink),0.55)" }}>{s.route}</span>
                  <span className="text-[10.5px]" style={{ color: "rgba(var(--ink),0.55)" }}>{s.comp}</span>
                  <span className="text-[11px] font-semibold" style={{ color: "rgba(var(--ink),0.7)" }}>{s.n}</span>
                  <span>
                    <span
                      className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full"
                      style={{ background: `${ROB_COLOR}22`, color: ROB_COLOR }}
                    >
                      {s.rob}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* view switch */}
          <div className="flex gap-1.5">
            {([["matrix", "Outcomes reported"], ["cv", "CV mortality detail"]] as const).map(([k, lbl]) => (
              <button
                key={k}
                onClick={() => setView(k)}
                className="text-xs px-3 py-1.5 rounded-md border-0 transition-all"
                style={{
                  background: view === k ? "rgba(46,95,163,0.14)" : "rgba(var(--ink),0.04)",
                  color: view === k ? "#5B8FCF" : "rgba(var(--ink),0.5)",
                  fontWeight: view === k ? 600 : 400,
                }}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* outcomes-reported matrix */}
          {view === "matrix" && (
            <div className="rounded-lg overflow-hidden" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
              <div className="px-3 pt-3 pb-1 text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>
                Outcomes reported (study × outcome)
              </div>
              <div className="px-3 pb-2 text-[10px]" style={{ color: "rgba(var(--ink),0.38)" }}>
                ✓ = reported by that entity · per-trial values only available for CV mortality
              </div>
              <div className="overflow-x-auto">
                <div
                  className="grid items-center px-3 py-2 min-w-[640px]"
                  style={{ gridTemplateColumns: "1.4fr repeat(6, 1fr)", borderBottom: "1px solid rgba(var(--ink),0.06)" }}
                >
                  <span className="text-[10px] uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.35)" }}>Study</span>
                  {OUTCOME_COLS.map((c) => (
                    <span key={c.key} className="text-[9.5px] text-center leading-tight" style={{ color: "rgba(var(--ink),0.45)" }}>{c.label}</span>
                  ))}
                </div>
                {STUDIES.map((s) => (
                  <div
                    key={s.name}
                    className="grid items-center px-3 py-2.5 min-w-[640px]"
                    style={{ gridTemplateColumns: "1.4fr repeat(6, 1fr)", borderBottom: "1px solid rgba(var(--ink),0.04)" }}
                  >
                    <span className="text-[11px] font-semibold" style={{ color: "rgba(var(--ink),0.78)" }}>{s.name}</span>
                    {OUTCOME_COLS.map((c) => {
                      const yes = REPORTED[s.name]?.[c.key];
                      return (
                        <span key={c.key} className="flex justify-center">
                          {yes
                            ? <Check size={14} color="#2E8B57" strokeWidth={2.5} />
                            : <Minus size={13} color="rgba(var(--ink),0.22)" />}
                        </span>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CV mortality detail panel */}
          {view === "cv" && (
            <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
              <div className="flex items-center justify-between mb-1">
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>
                  CV mortality — per-trial extraction
                </div>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold" style={{ background: "rgba(248,113,113,0.15)", color: "#F87171" }}>
                  I² = 63.5%
                </span>
              </div>
              <div className="text-[10px] mb-3" style={{ color: "rgba(var(--ink),0.38)" }}>
                Only outcome with per-trial figures · all other outcomes are pooled-only
              </div>
              <div className="flex flex-col gap-2">
                {CV_ROWS.map((r) => (
                  <div
                    key={r.study}
                    className="rounded px-3 py-2 flex items-center justify-between"
                    style={{ background: "rgba(var(--ink),0.03)" }}
                  >
                    <div>
                      <div className="text-[11.5px] font-semibold" style={{ color: "rgba(var(--ink),0.82)" }}>{r.study}</div>
                      <div className="text-[10px]" style={{ color: "rgba(var(--ink),0.42)" }}>{r.detail}</div>
                    </div>
                    <span className="text-[11.5px] font-semibold" style={{ color: r.color }}>{r.figure}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* pooled outcomes reference */}
          <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
            <div className="flex items-center justify-between mb-1">
              <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>
                Pooled outcomes
              </div>
              <span className="flex items-center gap-1 text-[10px]" style={{ color: "rgba(var(--ink),0.4)" }}>
                <FileText size={11} /> random-effects · Hartung-Knapp
              </span>
            </div>
            <div className="text-[10px] mb-3" style={{ color: "rgba(var(--ink),0.38)" }}>
              pooled (not per-study) — reference values for the extracted outcomes
            </div>
            <div className="flex flex-col gap-1.5">
              {POOLED.map((p) => (
                <div
                  key={p.label}
                  className="flex items-center justify-between py-1.5 px-2 rounded"
                  style={{ borderBottom: "1px solid rgba(var(--ink),0.04)" }}
                >
                  <span className="text-[11.5px] font-semibold" style={{ color: "rgba(var(--ink),0.75)" }}>{p.label}</span>
                  <span className="flex items-center gap-2">
                    {p.extra && (
                      <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded-full" style={{ background: "rgba(46,139,87,0.15)", color: "#2E8B57" }}>
                        {p.extra}
                      </span>
                    )}
                    <span className="text-[11.5px] font-semibold" style={{ color: p.color }}>{p.measure}</span>
                  </span>
                </div>
              ))}
            </div>
            <div
              className="mt-2 text-[10px] flex items-center gap-1.5 px-2 py-1.5 rounded"
              style={{ background: "rgba(91,143,207,0.12)", color: "#5B8FCF" }}
            >
              <span style={{ flexShrink: 0 }}>ℹ</span>
              <span>These are pooled estimates across all 3 entities — not extracted per study.</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
