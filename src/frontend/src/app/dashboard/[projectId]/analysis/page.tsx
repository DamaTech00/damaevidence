"use client";

import { useState } from "react";

/* ──────────────────────────────────────────────────────────────────────────
 * Meta-analysis — tE2 vs ADT (REAL data, as submitted to 81º CBC/WCC 2026,
 * abstract ID 19921, PROSPERO CRD420261381840).
 * 3 independent trial entities (PATCH/STAMPEDE, SPCG-5, FinnProstate; n=3,053).
 * Pooled estimates are taken from the submitted abstract. Per-study CIs are NOT
 * fabricated — the forest plot summarizes the POOLED estimate per outcome.
 * ────────────────────────────────────────────────────────────────────────── */

const TRIALS = [
  { name: "PATCH / STAMPEDE", design: "RCT (phase 2/3)", route: "Transdermal estradiol (patch)", comp: "LHRH agonist", n: "1,694", note: "Largest entity · Langley, Lancet 2021" },
  { name: "SPCG-5", design: "RCT", route: "Polyestradiol phosphate (parenteral)", comp: "Orchiectomy / MAB", n: "—", note: "CV mortality 3.5% vs 3.1%" },
  { name: "FinnProstate", design: "RCT", route: "Intramuscular PEP (IM)", comp: "LHRH / orchiectomy", n: "—", note: "↑ CV risk with IM-PEP only in M0 disease" },
];

type Cert = "High" | "Moderate" | "Low" | "Very low" | "—";
interface Out {
  key: string; label: string; domain: string; measure: "HR" | "RR" | "—";
  effect?: number; lo?: number; hi?: number; cert: Cert; favor: "tE2" | "ADT" | "comparable" | "inconclusive";
  i2?: number; note: string;
}

const OUTCOMES: Out[] = [
  { key: "os",    label: "Overall survival",            domain: "Efficacy",  measure: "HR", effect: 0.99, lo: 0.69, hi: 1.43, cert: "Moderate", favor: "comparable",   note: "No survival penalty" },
  { key: "frac",  label: "Clinical fractures (10-yr)",  domain: "Skeletal",  measure: "RR", effect: 0.49, lo: 0.33, hi: 0.72, cert: "High",     favor: "tE2",          note: "51% reduction · NNT = 19" },
  { key: "flush", label: "Hot flushes",                 domain: "Vasomotor", measure: "RR", effect: 0.40, lo: 0.35, hi: 0.46, cert: "High",     favor: "tE2",          note: "Marked reduction" },
  { key: "metab", label: "Fasting glucose & lipids",    domain: "Metabolic", measure: "—",                                     cert: "—",        favor: "tE2",          note: "Improved (narrative synthesis)" },
  { key: "gyne",  label: "Gynecomastia",                domain: "Harm",      measure: "RR", effect: 2.12, lo: 0.94, hi: 4.78, cert: "Moderate", favor: "ADT",          note: "Main trade-off" },
  { key: "cvm",   label: "Cardiovascular mortality",    domain: "CV safety", measure: "RR", effect: 1.18, lo: 0.28, hi: 5.02, cert: "Very low", favor: "inconclusive", i2: 63.5, note: "Inconclusive · I² = 63.5%" },
];

const CERT_COLOR: Record<string, string> = { High: "#2E8B57", Moderate: "#5B8FCF", Low: "#FBBF24", "Very low": "#F87171", "—": "rgba(var(--ink),0.4)" };

const fmt = (v?: number) => (v === undefined ? "—" : v.toFixed(2));

/* ── Forest plot across OUTCOMES (pooled), ratio scale, null = 1 ───────────── */
function OutcomeForest({ rows }: { rows: Out[] }) {
  const data = rows.filter((r) => r.effect !== undefined);
  const vals = [...data.flatMap((r) => [r.lo!, r.hi!]), 1];
  const min = Math.min(...vals) * 0.9, max = Math.max(...vals) * 1.05;
  const lmin = Math.log(min), lmax = Math.log(max);
  const W = 230, L = 196;
  const x = (v: number) => L + ((Math.log(v) - lmin) / (lmax - lmin)) * W;
  const rowH = 30, top = 6;
  const H = data.length * rowH + 34;

  const color = (r: Out) => {
    const sig = !(r.lo! < 1 && r.hi! > 1);
    if (!sig) return "#9aa3b2";
    return r.effect! < 1 ? "#2E8B57" : "#F87171";
  };

  return (
    <svg viewBox={`0 0 ${L + W + 96} ${H}`} style={{ width: "100%", fontSize: 11 }}>
      <line x1={x(1)} y1={top} x2={x(1)} y2={data.length * rowH + top} stroke="rgba(127,127,127,0.5)" strokeWidth="1" strokeDasharray="3 3" />
      {data.map((r, i) => {
        const y = top + i * rowH + rowH / 2;
        const c = color(r);
        return (
          <g key={r.key}>
            <text x={4} y={y + 3} fill="rgba(127,127,127,0.95)" style={{ fontSize: 10.5 }}>{r.label}</text>
            <line x1={x(r.lo!)} y1={y} x2={x(r.hi!)} y2={y} stroke={c} strokeWidth="1.4" />
            <rect x={x(r.effect!) - 4} y={y - 4} width={8} height={8} fill={c} />
            <text x={L + W + 6} y={y + 3} fill="rgba(127,127,127,0.7)" style={{ fontSize: 9.5 }}>
              {r.measure} {fmt(r.effect)} [{fmt(r.lo)}, {fmt(r.hi)}]
            </text>
          </g>
        );
      })}
      <text x={x(1) - 6} y={data.length * rowH + top + 22} textAnchor="end" fill="rgba(127,127,127,0.55)" style={{ fontSize: 9 }}>← favors tE2</text>
      <text x={x(1) + 6} y={data.length * rowH + top + 22} fill="rgba(127,127,127,0.55)" style={{ fontSize: 9 }}>favors ADT →</text>
    </svg>
  );
}

/* ── Validity warnings (computed from the REAL data) ───────────────────────── */
type Warn = { level: "high" | "med" | "info" | "ok"; text: string };
function warnings(): Warn[] {
  const w: Warn[] = [];
  w.push({ level: "high", text: "Only 3 independent trial entities (k = 3) — small-study effects & publication bias cannot be assessed (k < 10)" });
  w.push({ level: "high", text: "CV mortality: high heterogeneity (I² = 63.5%) and very wide CI (0.28–5.02) → inconclusive, very-low certainty (GRADE)" });
  w.push({ level: "med", text: "PATCH/STAMPEDE dominates the pooled weight — results are sensitive to this single program" });
  w.push({ level: "info", text: "Intramuscular (FinnProstate) vs transdermal routes differ in CV signal — pre-specified route subgroup recommended" });
  return w;
}
const WC: Record<string, string> = { high: "#F87171", med: "#FBBF24", info: "#5B8FCF", ok: "#2E8B57" };
const WI: Record<string, string> = { high: "⛔", med: "⚠", info: "ℹ", ok: "✓" };

const R_CODE = `# Meta-analysis — tE2 vs ADT  (random-effects, Hartung-Knapp-Sidik-Jonkman)
library(meta)

# 3 independent trial entities (PATCH/STAMPEDE counted once)
m <- metabin(event.e, n.e, event.c, n.c, studlab = trial,
             sm = "RR", method.tau = "SJ", hakn = TRUE,   # Sidik-Jonkman + Hartung-Knapp
             common = FALSE, random = TRUE)
forest(m); metabias(m)        # k = 3 → publication-bias tests under-powered
# CV mortality: I^2 = 63.5% (substantial) → GRADE certainty: very low`;

export default function AnalysisPage() {
  const [tab, setTab] = useState<"sof" | "forest" | "code">("sof");

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}>
        <div className="text-sm font-semibold tracking-tight">Meta-analysis</div>
        <span className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
          tE2 vs ADT · 3 trial entities · n = 3,053 · random-effects (Hartung-Knapp)
        </span>
      </div>

      <div className="flex-1 overflow-y-auto flex">
        <div className="flex-1 overflow-y-auto p-5">
          <div className="max-w-[680px] mx-auto flex flex-col gap-4">

            {/* trial entities */}
            <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
              <div className="flex items-center justify-between mb-3">
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>
                  Included trial entities
                </div>
                <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.35)" }}>PATCH/STAMPEDE counted once</span>
              </div>
              <div className="flex flex-col gap-2">
                {TRIALS.map((t) => (
                  <div key={t.name} className="rounded px-3 py-2" style={{ background: "rgba(var(--ink),0.03)" }}>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold" style={{ color: "rgba(var(--ink),0.85)" }}>{t.name}</span>
                      <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.4)" }}>{t.design} · n = {t.n}</span>
                    </div>
                    <div className="text-[10.5px] mt-0.5" style={{ color: "rgba(var(--ink),0.5)" }}>
                      {t.route} <span style={{ color: "rgba(var(--ink),0.3)" }}>vs</span> {t.comp}
                    </div>
                    <div className="text-[10px] mt-0.5" style={{ color: "rgba(var(--ink),0.38)" }}>{t.note}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* tabs */}
            <div className="flex gap-1.5">
              {([["sof", "Summary of Findings"], ["forest", "Forest (outcomes)"], ["code", "R code"]] as const).map(([k, lbl]) => (
                <button key={k} onClick={() => setTab(k)}
                  className="text-xs px-3 py-1.5 rounded-md border-0 transition-all"
                  style={{ background: tab === k ? "rgba(46,95,163,0.14)" : "rgba(var(--ink),0.04)", color: tab === k ? "#5B8FCF" : "rgba(var(--ink),0.5)", fontWeight: tab === k ? 600 : 400 }}>
                  {lbl}
                </button>
              ))}
            </div>

            {tab === "sof" && (
              <div className="rounded-lg overflow-hidden" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
                <div className="grid text-[10px] uppercase tracking-wider px-3 py-2"
                  style={{ gridTemplateColumns: "1.5fr 1.1fr 0.8fr", color: "rgba(var(--ink),0.35)", borderBottom: "1px solid rgba(var(--ink),0.06)" }}>
                  <span>Outcome</span><span>Effect (95% CI)</span><span>Certainty</span>
                </div>
                {OUTCOMES.map((o) => (
                  <div key={o.key} className="grid items-center px-3 py-2.5"
                    style={{ gridTemplateColumns: "1.5fr 1.1fr 0.8fr", borderBottom: "1px solid rgba(var(--ink),0.04)" }}>
                    <div>
                      <div className="text-[12px] font-semibold" style={{ color: "rgba(var(--ink),0.82)" }}>{o.label}</div>
                      <div className="text-[10px]" style={{ color: "rgba(var(--ink),0.4)" }}>{o.domain} · {o.note}</div>
                    </div>
                    <div className="text-[12px] font-semibold" style={{ color: o.favor === "tE2" ? "#2E8B57" : o.favor === "ADT" ? "#F87171" : "rgba(var(--ink),0.7)" }}>
                      {o.measure === "—" ? "narrative" : `${o.measure} ${fmt(o.effect)} [${fmt(o.lo)}, ${fmt(o.hi)}]`}
                    </div>
                    <div>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full" style={{ background: `${CERT_COLOR[o.cert]}22`, color: CERT_COLOR[o.cert] }}>
                        {o.cert}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "forest" && (
              <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
                <div className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: "rgba(var(--ink),0.3)" }}>
                  Pooled effect by outcome
                </div>
                <div className="text-[10px] mb-2" style={{ color: "rgba(var(--ink),0.38)" }}>
                  ratio scale (log), null = 1 · one row per outcome (pooled estimate)
                </div>
                <OutcomeForest rows={OUTCOMES} />
              </div>
            )}

            {tab === "code" && (
              <div className="rounded-lg overflow-hidden" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
                <div className="flex items-center justify-between px-3 py-2" style={{ borderBottom: "1px solid rgba(var(--ink),0.06)" }}>
                  <span className="text-[11px] font-semibold" style={{ color: "rgba(var(--ink),0.5)" }}>Reproducible R code</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: "rgba(46,95,163,0.15)", color: "#5B8FCF" }}>copy</span>
                </div>
                <pre className="px-3 py-3 overflow-x-auto" style={{ fontSize: 10.5, lineHeight: 1.6, color: "rgba(var(--ink),0.6)", fontFamily: "ui-monospace, monospace" }}>
{R_CODE}
                </pre>
              </div>
            )}

            {/* validity checks */}
            <div className="rounded-lg p-3.5" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
              <div className="flex items-center justify-between mb-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>Validity checks</div>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold" style={{ background: "rgba(248,113,113,0.15)", color: "#F87171" }}>
                  {warnings().filter((w) => w.level === "high" || w.level === "med").length} flags
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                {warnings().map((w, i) => (
                  <div key={i} className="flex items-start gap-2 rounded px-2.5 py-1.5 text-[11px]"
                    style={{ background: `${WC[w.level]}14`, color: WC[w.level], lineHeight: 1.5 }}>
                    <span style={{ flexShrink: 0 }}>{WI[w.level]}</span><span>{w.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* sidebar */}
        <aside className="flex-shrink-0 overflow-y-auto" style={{ width: 264, background: "var(--bg-surface)", borderLeft: "1px solid var(--border)" }}>
          <div className="p-3.5" style={{ borderBottom: "1px solid rgba(var(--ink),0.05)" }}>
            <div className="text-xs font-semibold uppercase tracking-wider mb-2.5" style={{ color: "rgba(var(--ink),0.22)" }}>Method</div>
            {[
              ["Model", "Random-effects"],
              ["Adjustment", "Hartung-Knapp-Sidik-Jonkman"],
              ["Risk of bias", "Cochrane RoB 2.0"],
              ["Certainty", "GRADE"],
              ["Databases", "PubMed · CENTRAL · BVS · Europe PMC"],
              ["Search", "April 2026"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between py-1" style={{ borderBottom: "1px solid rgba(var(--ink),0.04)" }}>
                <span className="text-[10.5px]" style={{ color: "rgba(var(--ink),0.4)" }}>{k}</span>
                <span className="text-[10.5px] font-semibold text-right" style={{ color: "rgba(var(--ink),0.72)", maxWidth: 150 }}>{v}</span>
              </div>
            ))}
          </div>

          <div className="p-3.5" style={{ borderBottom: "1px solid rgba(var(--ink),0.05)" }}>
            <div className="text-xs font-semibold uppercase tracking-wider mb-2.5" style={{ color: "rgba(var(--ink),0.22)" }}>Risk of bias (RoB 2.0)</div>
            <p className="text-[11px]" style={{ color: "rgba(var(--ink),0.5)", lineHeight: 1.5 }}>
              All trials showed <strong style={{ color: "#2E8B57" }}>low-to-moderate</strong> risk of bias.
            </p>
          </div>

          <div className="p-3.5">
            <div className="text-xs font-semibold uppercase tracking-wider mb-2.5" style={{ color: "rgba(var(--ink),0.22)" }}>CV mortality — per trial</div>
            {[
              { t: "PATCH (n=1,694)", v: "HR 1.11 [0.80–1.53]", c: "rgba(var(--ink),0.7)" },
              { t: "SPCG-5", v: "3.5% vs 3.1%", c: "rgba(var(--ink),0.7)" },
              { t: "FinnProstate (IM-PEP)", v: "↑ risk only in M0", c: "#FBBF24" },
              { t: "Pooled", v: "RR 1.18 [0.28–5.02]", c: "#F87171" },
            ].map((r) => (
              <div key={r.t} className="flex justify-between items-center py-1">
                <span className="text-[10.5px]" style={{ color: "rgba(var(--ink),0.5)" }}>{r.t}</span>
                <span className="text-[10px] font-semibold" style={{ color: r.c }}>{r.v}</span>
              </div>
            ))}
            <p className="text-[10px] mt-2" style={{ color: "rgba(var(--ink),0.38)", lineHeight: 1.5 }}>
              No signal of excess CV mortality for transdermal formulations; IM results heterogeneous by stage.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
