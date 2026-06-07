"use client";

import { useState } from "react";

/* ──────────────────────────────────────────────────────────────────────────
 * Meta-análise tE2 vs ADT — dados de exemplo derivados do PROSPERO
 * CRD420261381840 (estudo-chave: PATCH / Langley, Lancet 2021).
 * Valores ILUSTRATIVOS para o MVP visual.
 * ────────────────────────────────────────────────────────────────────────── */

type Measure = "MD" | "SMD" | "RR";
interface Study {
  author: string; year: number; n: number;
  effect: number; lo: number; hi: number; weight: number;
}
interface Outcome {
  key: string; label: string; domain: string; measure: Measure; unit?: string;
  favorLeft: string; favorRight: string;
  studies: Study[];
  pooled: { effect: number; lo: number; hi: number };
  i2: number; q: number; qp: number; tau2: number;
  grade: "High" | "Moderate" | "Low" | "Very low";
  interp: string;
}

const OUTCOMES: Outcome[] = [
  {
    key: "bmd", label: "Lumbar spine BMD", domain: "Skeletal", measure: "MD", unit: "% change",
    favorLeft: "favors ADT", favorRight: "favors tE2",
    studies: [
      { author: "Langley (PATCH)", year: 2021, n: 1694, effect: 3.6, lo: 2.4, hi: 4.8, weight: 41 },
      { author: "Ockrim", year: 2006, n: 40, effect: 4.1, lo: 1.0, hi: 7.2, weight: 12 },
      { author: "Russell", year: 2022, n: 210, effect: 2.8, lo: 1.1, hi: 4.5, weight: 25 },
      { author: "Gilbert", year: 2018, n: 154, effect: 3.0, lo: 0.6, hi: 5.4, weight: 22 },
    ],
    pooled: { effect: 3.4, lo: 2.4, hi: 4.4 },
    i2: 38, q: 4.8, qp: 0.19, tau2: 0.21, grade: "Moderate",
    interp: "tE2 preserves bone mineral density vs conventional ADT (significant difference).",
  },
  {
    key: "ldl", label: "LDL cholesterol", domain: "Metabolic", measure: "MD", unit: "mmol/L",
    favorLeft: "favors tE2", favorRight: "favors ADT",
    studies: [
      { author: "Langley (PATCH)", year: 2021, n: 1610, effect: -0.31, lo: -0.44, hi: -0.18, weight: 44 },
      { author: "Russell", year: 2022, n: 198, effect: -0.22, lo: -0.45, hi: 0.01, weight: 28 },
      { author: "Dahl (cohort)", year: 2019, n: 280, effect: -0.26, lo: -0.49, hi: -0.03, weight: 28 },
    ],
    pooled: { effect: -0.28, lo: -0.40, hi: -0.16 },
    i2: 22, q: 2.1, qp: 0.35, tau2: 0.08, grade: "Moderate",
    interp: "tE2 lowers LDL cholesterol relative to ADT (metabolic benefit).",
  },
  {
    key: "flush", label: "Hot flushes (incidence)", domain: "Vasomotor", measure: "RR",
    favorLeft: "favors tE2", favorRight: "favors ADT",
    studies: [
      { author: "Langley (PATCH)", year: 2021, n: 1694, effect: 0.36, lo: 0.27, hi: 0.48, weight: 48 },
      { author: "Ockrim", year: 2006, n: 40, effect: 0.45, lo: 0.22, hi: 0.92, weight: 16 },
      { author: "Gilbert", year: 2018, n: 154, effect: 0.41, lo: 0.25, hi: 0.67, weight: 36 },
    ],
    pooled: { effect: 0.39, lo: 0.31, hi: 0.49 },
    i2: 55, q: 6.7, qp: 0.08, tau2: 0.31, grade: "Moderate",
    interp: "tE2 strongly reduces hot flushes vs ADT (RR 0.39).",
  },
  {
    key: "vte", label: "Venous thromboembolism", domain: "CV / safety", measure: "RR",
    favorLeft: "favors tE2", favorRight: "favors ADT",
    studies: [
      { author: "Langley (PATCH)", year: 2021, n: 1694, effect: 1.15, lo: 0.71, hi: 1.86, weight: 62 },
      { author: "Russell", year: 2022, n: 210, effect: 1.22, lo: 0.48, hi: 3.10, weight: 22 },
      { author: "Dahl (cohort)", year: 2019, n: 280, effect: 1.30, lo: 0.52, hi: 3.25, weight: 16 },
    ],
    pooled: { effect: 1.18, lo: 0.79, hi: 1.76 },
    i2: 0, q: 0.2, qp: 0.91, tau2: 0.0, grade: "Low",
    interp: "No significant increase in VTE with the transdermal route (CI crosses 1).",
  },
  {
    key: "frac", label: "Clinical fractures", domain: "Skeletal", measure: "RR",
    favorLeft: "favors tE2", favorRight: "favors ADT",
    studies: [
      { author: "Langley (PATCH)", year: 2021, n: 1694, effect: 0.68, lo: 0.44, hi: 1.05, weight: 70 },
      { author: "Russell", year: 2022, n: 210, effect: 0.79, lo: 0.36, hi: 1.74, weight: 30 },
    ],
    pooled: { effect: 0.71, lo: 0.49, hi: 1.03 },
    i2: 0, q: 0.1, qp: 0.79, tau2: 0.0, grade: "Low",
    interp: "Trend toward fewer fractures with tE2 (borderline, CI touches 1).",
  },
];

const fmt = (v: number, m: Measure) => (m === "RR" ? v.toFixed(2) : (v > 0 ? "+" : "") + v.toFixed(2));

/* ── Forest plot (SVG) ─────────────────────────────────────────────────────── */
function ForestPlot({ o }: { o: Outcome }) {
  const null0 = o.measure === "RR" ? 1 : 0;
  const all = [...o.studies.flatMap((s) => [s.lo, s.hi]), o.pooled.lo, o.pooled.hi, null0];
  let min = Math.min(...all), max = Math.max(...all);
  const pad = (max - min) * 0.08 || 0.5;
  min -= pad; max += pad;
  const W = 240, L = 188; // largura da área do plot e da coluna de rótulos
  const x = (v: number) => L + ((v - min) / (max - min)) * W;
  const rowH = 26;
  const top = 8;
  const bodyH = o.studies.length * rowH;
  const totalH = bodyH + 54;

  return (
    <svg viewBox={`0 0 ${L + W + 70} ${totalH}`} style={{ width: "100%", fontSize: 11 }}>
      {/* linha do nulo */}
      <line x1={x(null0)} y1={top} x2={x(null0)} y2={bodyH + top} stroke="rgba(127,127,127,0.45)" strokeWidth="1" strokeDasharray="3 3" />
      {/* estudos */}
      {o.studies.map((s, i) => {
        const y = top + i * rowH + rowH / 2;
        const sq = 4 + (s.weight / 70) * 8;
        return (
          <g key={i}>
            <text x={4} y={y + 3} fill="rgba(127,127,127,0.95)" style={{ fontSize: 10.5 }}>
              {s.author} {s.year}
            </text>
            <line x1={x(s.lo)} y1={y} x2={x(s.hi)} y2={y} stroke="#5B8FCF" strokeWidth="1.3" />
            <rect x={x(s.effect) - sq / 2} y={y - sq / 2} width={sq} height={sq} fill="#2E5FA3" />
            <text x={L + W + 6} y={y + 3} fill="rgba(127,127,127,0.7)" style={{ fontSize: 9.5 }}>
              {fmt(s.effect, o.measure)} [{fmt(s.lo, o.measure)}, {fmt(s.hi, o.measure)}]
            </text>
          </g>
        );
      })}
      {/* diamante combinado */}
      {(() => {
        const y = top + bodyH + 12;
        const cx = x(o.pooled.effect);
        return (
          <g>
            <polygon
              points={`${x(o.pooled.lo)},${y} ${cx},${y - 6} ${x(o.pooled.hi)},${y} ${cx},${y + 6}`}
              fill="#2E8B57"
            />
            <text x={4} y={y + 3} fill="rgba(127,127,127,0.95)" style={{ fontSize: 10.5, fontWeight: 700 }}>
              Pooled (RE)
            </text>
            <text x={L + W + 6} y={y + 3} fill="#2E8B57" style={{ fontSize: 9.5, fontWeight: 700 }}>
              {fmt(o.pooled.effect, o.measure)} [{fmt(o.pooled.lo, o.measure)}, {fmt(o.pooled.hi, o.measure)}]
            </text>
          </g>
        );
      })()}
      {/* labels favorece */}
      <text x={x(null0) - 6} y={bodyH + top + 30} textAnchor="end" fill="rgba(127,127,127,0.55)" style={{ fontSize: 9 }}>
        ← {o.favorLeft}
      </text>
      <text x={x(null0) + 6} y={bodyH + top + 30} fill="rgba(127,127,127,0.55)" style={{ fontSize: 9 }}>
        {o.favorRight} →
      </text>
    </svg>
  );
}

function rCode(o: Outcome) {
  const eff = o.studies.map((s) => s.effect).join(", ");
  const lo = o.studies.map((s) => s.lo).join(", ");
  const hi = o.studies.map((s) => s.hi).join(", ");
  const labels = o.studies.map((s) => `"${s.author} ${s.year}"`).join(", ");
  return `# Meta-analysis — ${o.label}  (sm = "${o.measure}")
library(meta)

est <- c(${eff})
lo  <- c(${lo})
hi  <- c(${hi})
se  <- (hi - lo) / (2 * 1.96)
study <- c(${labels})

m <- metagen(TE = est, seTE = se, studlab = study,
             sm = "${o.measure}", method.tau = "DL",  # DerSimonian-Laird
             common = FALSE, random = TRUE)
forest(m)
# I^2 = ${o.i2}% | tau^2 = ${o.tau2} | Q = ${o.q} (p = ${o.qp})`;
}

/* ── Meta-analysis validity warnings ───────────────────────────────────────── */
type Warn = { level: "high" | "med" | "info" | "ok"; text: string };
function maWarnings(o: Outcome): Warn[] {
  const w: Warn[] = [];
  if (o.i2 >= 60)
    w.push({ level: "high", text: `High heterogeneity (I² = ${o.i2}%) — pooling may be unreliable; explore subgroups / sources` });
  else if (o.i2 >= 40)
    w.push({ level: "med", text: `Moderate heterogeneity (I² = ${o.i2}%) — interpret the pooled estimate with caution` });
  if (o.tau2 >= 0.3)
    w.push({ level: "med", text: `Elevated between-study variance (τ² = ${o.tau2.toFixed(2)})` });
  if (o.studies.length < 10)
    w.push({
      level: o.studies.length < 4 ? "high" : "med",
      text: `Few studies (k = ${o.studies.length}) — small-study effects & publication bias can't be assessed (k < 10)`,
    });
  const crosses = o.measure === "RR" ? o.pooled.lo < 1 && o.pooled.hi > 1 : o.pooled.lo < 0 && o.pooled.hi > 0;
  if (crosses)
    w.push({ level: "med", text: "Pooled CI crosses the null — not statistically significant" });
  if (o.studies.some((s) => /cohort/i.test(s.author)))
    w.push({ level: "info", text: "Mixed designs (RCT + cohort) — run a sensitivity analysis excluding non-randomized studies" });
  if (!w.some((x) => x.level === "high" || x.level === "med"))
    w.unshift({ level: "ok", text: "No major red flags for this outcome" });
  return w;
}
const WARN_COLOR: Record<string, string> = { high: "#F87171", med: "#FBBF24", info: "#5B8FCF", ok: "#2E8B57" };
const WARN_ICON: Record<string, string> = { high: "⛔", med: "⚠", info: "ℹ", ok: "✓" };

/* ── Página ────────────────────────────────────────────────────────────────── */
export default function AnalysisPage() {
  const [key, setKey] = useState(OUTCOMES[0].key);
  const o = OUTCOMES.find((x) => x.key === key)!;
  const hetColor = o.i2 >= 60 ? "#F87171" : o.i2 >= 40 ? "#FBBF24" : "#2E8B57";
  const gradeColor =
    o.grade === "High" ? "#2E8B57" : o.grade === "Moderate" ? "#5B8FCF" : o.grade === "Low" ? "#FBBF24" : "#F87171";

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}>
        <div className="text-sm font-semibold tracking-tight">Meta-analysis</div>
        <span className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
          tE2 vs ADT · {OUTCOMES.length} outcomes · random-effects model
        </span>
      </div>

      <div className="flex-1 overflow-y-auto flex">
        {/* principal */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="max-w-[640px] mx-auto flex flex-col gap-4">

            {/* recomendação IA */}
            <div className="rounded-lg px-4 py-3 text-xs"
              style={{ background: "rgba(46,95,163,0.07)", borderLeft: "2px solid rgba(46,95,163,0.4)", color: "rgba(var(--ink),0.6)", lineHeight: 1.6 }}>
              <span style={{ color: "#5B8FCF", fontWeight: 600 }}>✦ Recommendation · </span>
              {o.studies.length} studies · <strong>random-effects</strong> model (DerSimonian-Laird) recommended given the
              expected heterogeneity between RCT and cohort studies. {o.interp}
            </div>

            {/* método */}
            <div className="flex gap-2">
              {["Random-effects (DL)", "Fixed-effect (IV)"].map((mname, i) => (
                <div key={mname} className="flex-1 rounded-lg px-3 py-2 text-xs"
                  style={{
                    background: i === 0 ? "rgba(46,95,163,0.12)" : "rgba(var(--ink),0.04)",
                    border: i === 0 ? "1px solid rgba(46,95,163,0.4)" : "1px solid transparent",
                    color: i === 0 ? "#5B8FCF" : "rgba(var(--ink),0.45)",
                  }}>
                  <div className="font-semibold">{mname}</div>
                  <div className="text-[10px] mt-0.5" style={{ color: "rgba(var(--ink),0.35)" }}>
                    {i === 0 ? "✓ recommended for heterogeneity" : "assumes a single effect"}
                  </div>
                </div>
              ))}
            </div>

            {/* forest plot */}
            <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>
                  Forest plot · {o.label}
                </div>
                <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: "rgba(var(--ink),0.05)", color: "rgba(var(--ink),0.4)" }}>
                  {o.measure}
                </span>
              </div>
              <ForestPlot o={o} />
            </div>

            {/* heterogeneidade */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { k: "I²", v: `${o.i2}%`, c: hetColor },
                { k: "Cochran's Q", v: `${o.q} (p=${o.qp})`, c: "rgba(var(--ink),0.7)" },
                { k: "τ²", v: o.tau2.toFixed(2), c: "rgba(var(--ink),0.7)" },
              ].map((h) => (
                <div key={h.k} className="rounded-lg px-3 py-2.5 text-center" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
                  <div className="text-base font-bold" style={{ color: h.c }}>{h.v}</div>
                  <div className="text-[10px] mt-0.5" style={{ color: "rgba(var(--ink),0.4)" }}>{h.k}</div>
                </div>
              ))}
            </div>

            {/* MA validity warnings */}
            <div className="rounded-lg p-3.5" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
              <div className="flex items-center justify-between mb-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>
                  Validity checks
                </div>
                {(() => {
                  const n = maWarnings(o).filter((x) => x.level === "high" || x.level === "med").length;
                  return (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold"
                      style={{ background: n ? "rgba(251,191,36,0.15)" : "rgba(46,139,87,0.15)", color: n ? "#FBBF24" : "#2E8B57" }}>
                      {n ? `${n} flag${n > 1 ? "s" : ""}` : "clean"}
                    </span>
                  );
                })()}
              </div>
              <div className="flex flex-col gap-1.5">
                {maWarnings(o).map((wn, i) => (
                  <div key={i} className="flex items-start gap-2 rounded px-2.5 py-1.5 text-[11px]"
                    style={{ background: `${WARN_COLOR[wn.level]}14`, color: WARN_COLOR[wn.level], lineHeight: 1.5 }}>
                    <span style={{ flexShrink: 0 }}>{WARN_ICON[wn.level]}</span>
                    <span>{wn.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* código R */}
            <div className="rounded-lg overflow-hidden" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
              <div className="flex items-center justify-between px-3 py-2" style={{ borderBottom: "1px solid rgba(var(--ink),0.06)" }}>
                <span className="text-[11px] font-semibold" style={{ color: "rgba(var(--ink),0.5)" }}>Reproducible R code</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: "rgba(46,95,163,0.15)", color: "#5B8FCF" }}>copy</span>
              </div>
              <pre className="px-3 py-3 overflow-x-auto" style={{ fontSize: 10.5, lineHeight: 1.6, color: "rgba(var(--ink),0.6)", fontFamily: "ui-monospace, monospace" }}>
{rCode(o)}
              </pre>
            </div>
          </div>
        </div>

        {/* sidebar: desfechos + ROB-2 + GRADE */}
        <aside className="flex-shrink-0 overflow-y-auto" style={{ width: 264, background: "var(--bg-surface)", borderLeft: "1px solid var(--border)" }}>
          <div className="p-3.5" style={{ borderBottom: "1px solid rgba(var(--ink),0.05)" }}>
            <div className="text-xs font-semibold uppercase tracking-wider mb-2.5" style={{ color: "rgba(var(--ink),0.22)" }}>
              Outcomes
            </div>
            {OUTCOMES.map((x) => {
              const active = x.key === key;
              return (
                <button key={x.key} onClick={() => setKey(x.key)}
                  className="w-full text-left rounded px-2.5 py-2 mb-1 transition-all border-0"
                  style={{ background: active ? "rgba(46,95,163,0.14)" : "rgba(var(--ink),0.03)" }}>
                  <div className="text-[11px] font-semibold" style={{ color: active ? "#5B8FCF" : "rgba(var(--ink),0.7)" }}>
                    {x.label}
                  </div>
                  <div className="flex justify-between mt-0.5">
                    <span className="text-[9px]" style={{ color: "rgba(var(--ink),0.35)" }}>{x.domain}</span>
                    <span className="text-[9px] font-semibold" style={{ color: "rgba(var(--ink),0.45)" }}>
                      {fmt(x.pooled.effect, x.measure)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-3.5" style={{ borderBottom: "1px solid rgba(var(--ink),0.05)" }}>
            <div className="text-xs font-semibold uppercase tracking-wider mb-2.5" style={{ color: "rgba(var(--ink),0.22)" }}>
              Risk of bias (RoB-2)
            </div>
            {[
              { d: "Randomization", v: "low", c: "#2E8B57" },
              { d: "Deviations from intervention", v: "some concerns", c: "#FBBF24" },
              { d: "Missing data", v: "low", c: "#2E8B57" },
              { d: "Outcome measurement", v: "low", c: "#2E8B57" },
              { d: "Selective reporting", v: "low", c: "#2E8B57" },
            ].map((r) => (
              <div key={r.d} className="flex items-center justify-between py-1">
                <span className="text-[11px]" style={{ color: "rgba(var(--ink),0.5)" }}>{r.d}</span>
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full" style={{ background: `${r.c}22`, color: r.c }}>{r.v}</span>
              </div>
            ))}
          </div>

          <div className="p-3.5">
            <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "rgba(var(--ink),0.22)" }}>
              Certainty (GRADE)
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold px-2.5 py-1 rounded" style={{ background: `${gradeColor}22`, color: gradeColor }}>
                {o.grade}
              </span>
              <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.4)" }}>
                {o.label}
              </span>
            </div>
            <p className="text-[10px] mt-2" style={{ color: "rgba(var(--ink),0.4)", lineHeight: 1.5 }}>
              Downgraded for heterogeneity {o.i2 >= 40 ? "(high I²)" : "(imprecision)"} — RCT + cohort design.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
