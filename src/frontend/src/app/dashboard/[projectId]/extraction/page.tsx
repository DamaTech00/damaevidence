"use client";

import { useState } from "react";

/* ──────────────────────────────────────────────────────────────────────────
 * Data Extraction — tE2 vs ADT systematic review (PROSPERO CRD420261381840).
 * Frontend-only demo: hardcoded, illustrative extraction data for the MVP.
 * ────────────────────────────────────────────────────────────────────────── */

type OutcomeKey = "BMD" | "LDL" | "Flushes" | "VTE" | "Fractures";

const OUTCOME_COLOR: Record<OutcomeKey, string> = {
  BMD: "#2E8B57",
  LDL: "#5B8FCF",
  Flushes: "#F472B6",
  VTE: "#F87171",
  Fractures: "#FBBF24",
};

type Design = "RCT" | "cohort";

interface EffectRow {
  outcome: OutcomeKey;
  measure: "MD" | "RR";
  estimate: string; // formatted with unit
  variance: string; // SE / 95% CI summary
  ai: boolean; // AI-extracted from full text
}

interface Study {
  id: string;
  author: string;
  year: number;
  design: Design;
  n: number;
  country: string;
  setting: string;
  intervention: string;
  comparator: string;
  followUp: string;
  outcomes: OutcomeKey[];
  status: "verified" | "double" | "awaiting";
  // expanded form
  picoMatch: string;
  randomization: string;
  allocation: string;
  outcomeDefs: string;
  effects: EffectRow[];
  notes: string;
}

const STUDIES: Study[] = [
  {
    id: "langley2021",
    author: "Langley (PATCH)",
    year: 2021,
    design: "RCT",
    n: 1694,
    country: "United Kingdom",
    setting: "Multicentre (52 sites)",
    intervention: "tE2 — FemSeven transdermal patches",
    comparator: "LHRH agonist (conventional ADT)",
    followUp: "36 months",
    outcomes: ["BMD", "Fractures", "LDL", "Flushes", "VTE"],
    status: "double",
    picoMatch: "Full match — men with locally advanced / metastatic prostate cancer; transdermal oestradiol vs LHRH agonist; all five protocol outcomes reported.",
    randomization: "Central computer-generated 1:1 randomisation, minimisation with random element (stratified by centre, age, disease stage).",
    allocation: "Concealed — central telephone/web allocation service independent of recruiting clinicians.",
    outcomeDefs: "BMD = % change from baseline at lumbar spine (DXA). Fractures = clinically confirmed symptomatic fractures. LDL = mmol/L at 12 mo. Hot flushes = patient-reported incidence. VTE = confirmed DVT/PE.",
    effects: [
      { outcome: "BMD", measure: "MD", estimate: "+3.6% (lumbar spine)", variance: "95% CI 2.4 to 4.8 · SE 0.61", ai: false },
      { outcome: "Fractures", measure: "RR", estimate: "0.68", variance: "95% CI 0.44 to 1.05", ai: false },
      { outcome: "LDL", measure: "MD", estimate: "-0.31 mmol/L", variance: "95% CI -0.44 to -0.18 · SE 0.066", ai: true },
      { outcome: "Flushes", measure: "RR", estimate: "0.36", variance: "95% CI 0.27 to 0.48", ai: false },
      { outcome: "VTE", measure: "RR", estimate: "1.15", variance: "95% CI 0.71 to 1.86", ai: true },
    ],
    notes: "Anchor / index trial. LDL and VTE event counts auto-extracted from the results tables and supplementary appendix; both confirmed by reviewer FD.",
  },
  {
    id: "ockrim2006",
    author: "Ockrim",
    year: 2006,
    design: "RCT",
    n: 40,
    country: "United Kingdom",
    setting: "Single centre",
    intervention: "tE2 — transdermal oestradiol patches",
    comparator: "LHRH agonist",
    followUp: "12 months",
    outcomes: ["BMD", "Flushes"],
    status: "double",
    picoMatch: "Match — small randomised pilot; transdermal oestradiol vs LHRH; reports BMD and hot flushes only.",
    randomization: "Randomised allocation; method described as 'computer-generated list' (limited detail).",
    allocation: "Unclear — concealment mechanism not explicitly reported.",
    outcomeDefs: "BMD = % change at lumbar spine (DXA) at 12 mo. Hot flushes = self-reported presence/absence.",
    effects: [
      { outcome: "BMD", measure: "MD", estimate: "+4.1% (lumbar spine)", variance: "95% CI 1.0 to 7.2 · SE 1.58", ai: false },
      { outcome: "Flushes", measure: "RR", estimate: "0.45", variance: "95% CI 0.22 to 0.92", ai: true },
    ],
    notes: "Small N — wide CIs. Flush risk ratio reconstructed from reported event counts (AI-assisted), reviewer-confirmed.",
  },
  {
    id: "russell2022",
    author: "Russell",
    year: 2022,
    design: "RCT",
    n: 210,
    country: "Australia",
    setting: "Multicentre",
    intervention: "tE2 — transdermal patch",
    comparator: "Standard ADT",
    followUp: "12 months",
    outcomes: ["BMD", "LDL", "VTE"],
    status: "verified",
    picoMatch: "Match — randomised; transdermal oestradiol vs standard ADT; reports BMD, LDL and VTE safety.",
    randomization: "1:1 randomisation via web-based system, stratified by site and baseline testosterone.",
    allocation: "Concealed — web-based central allocation.",
    outcomeDefs: "BMD = % change at lumbar spine (DXA) at 12 mo. LDL = mmol/L. VTE = confirmed DVT/PE during follow-up.",
    effects: [
      { outcome: "BMD", measure: "MD", estimate: "+2.8% (lumbar spine)", variance: "95% CI 1.1 to 4.5 · SE 0.87", ai: false },
      { outcome: "LDL", measure: "MD", estimate: "-0.22 mmol/L", variance: "95% CI -0.45 to 0.01 · SE 0.117", ai: true },
      { outcome: "VTE", measure: "RR", estimate: "1.22", variance: "95% CI 0.48 to 3.10", ai: true },
    ],
    notes: "LDL change-from-baseline and VTE counts auto-extracted from full text; reviewer verification complete.",
  },
  {
    id: "gilbert2018",
    author: "Gilbert",
    year: 2018,
    design: "RCT",
    n: 154,
    country: "United Kingdom",
    setting: "Multicentre",
    intervention: "tE2 — transdermal oestradiol",
    comparator: "LHRH agonist",
    followUp: "24 months",
    outcomes: ["BMD", "Flushes"],
    status: "awaiting",
    picoMatch: "Match — randomised; transdermal oestradiol vs LHRH; reports BMD and hot flushes.",
    randomization: "Randomised; allocation sequence computer-generated (block randomisation).",
    allocation: "Probably concealed — sequentially numbered allocation; detail partial.",
    outcomeDefs: "BMD = % change at lumbar spine (DXA) at 24 mo. Hot flushes = patient-reported incidence.",
    effects: [
      { outcome: "BMD", measure: "MD", estimate: "+3.0% (lumbar spine)", variance: "95% CI 0.6 to 5.4 · SE 1.22", ai: true },
      { outcome: "Flushes", measure: "RR", estimate: "0.41", variance: "95% CI 0.25 to 0.67", ai: false },
    ],
    notes: "BMD mean difference auto-extracted from a figure — flagged for second-reviewer verification before locking.",
  },
  {
    id: "dahl2019",
    author: "Dahl",
    year: 2019,
    design: "cohort",
    n: 280,
    country: "Norway",
    setting: "Prospective cohort",
    intervention: "tE2 — transdermal oestradiol",
    comparator: "Surgical / medical castration",
    followUp: "24 months",
    outcomes: ["LDL", "VTE"],
    status: "awaiting",
    picoMatch: "Partial — non-randomised cohort; transdermal oestradiol vs castration; reports LDL and VTE. Flag for sensitivity analysis (design).",
    randomization: "Not applicable — observational cohort (no randomisation).",
    allocation: "Not applicable — treatment by clinical indication; adjusted for confounders.",
    outcomeDefs: "LDL = mmol/L at 24 mo (adjusted). VTE = registry-confirmed thromboembolic events.",
    effects: [
      { outcome: "LDL", measure: "MD", estimate: "-0.26 mmol/L", variance: "95% CI -0.49 to -0.03 · SE 0.117", ai: true },
      { outcome: "VTE", measure: "RR", estimate: "1.30", variance: "95% CI 0.52 to 3.25", ai: true },
    ],
    notes: "Non-randomised — to be excluded in the RCT-only sensitivity analysis. Adjusted estimates auto-extracted; awaiting second-reviewer verification.",
  },
];

/* Pooled reference badges for the header strip */
const POOLED: { outcome: OutcomeKey; label: string; value: string }[] = [
  { outcome: "BMD", label: "BMD", value: "MD +3.4%" },
  { outcome: "LDL", label: "LDL", value: "MD -0.28 mmol/L" },
  { outcome: "Flushes", label: "Hot flushes", value: "RR 0.39" },
  { outcome: "VTE", label: "VTE", value: "RR 1.18" },
  { outcome: "Fractures", label: "Fractures", value: "RR 0.71" },
];

const STATUS_META: Record<Study["status"], { label: string; color: string }> = {
  verified: { label: "verified", color: "#2E8B57" },
  double: { label: "double-extracted", color: "#5B8FCF" },
  awaiting: { label: "awaiting verification", color: "#FBBF24" },
};

/* ── Small components ───────────────────────────────────────────────────────── */
function OutcomeBadge({ o }: { o: OutcomeKey }) {
  const c = OUTCOME_COLOR[o];
  return (
    <span
      className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full"
      style={{ background: `${c}22`, color: c }}
    >
      {o}
    </span>
  );
}

function DesignBadge({ d }: { d: Design }) {
  const c = d === "RCT" ? "#2E8B57" : "#818CF8";
  return (
    <span
      className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide"
      style={{ background: `${c}1f`, color: c }}
    >
      {d}
    </span>
  );
}

/* tiny ✦ AI marker */
function AiMark() {
  return (
    <span
      title="auto-extracted from full text — reviewer-confirmed"
      className="text-[10px] font-bold"
      style={{ color: "#818CF8" }}
    >
      ✦
    </span>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────────── */
export default function ExtractionPage() {
  const [selectedId, setSelectedId] = useState<string>(STUDIES[0].id);
  const selected = STUDIES.find((s) => s.id === selectedId)!;

  // outcome coverage: how many studies report each outcome
  const coverage = (Object.keys(OUTCOME_COLOR) as OutcomeKey[]).map((o) => ({
    outcome: o,
    count: STUDIES.filter((s) => s.outcomes.includes(o)).length,
  }));

  const doubleCount = STUDIES.filter((s) => s.status === "double").length;
  const awaitingCount = STUDIES.filter((s) => s.status === "awaiting").length;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Topbar */}
      <div
        className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="text-sm font-semibold tracking-tight">Data Extraction</div>
        <span className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
          tE2 vs ADT · protocol-driven extraction grid · AI proposes, you confirm
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-[1000px] mx-auto flex flex-col gap-4">

          {/* Progress stats */}
          <div
            className="rounded-lg px-4 py-3 flex items-center gap-4 flex-wrap"
            style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
          >
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-bold" style={{ color: "#2E8B57" }}>18</span>
              <span className="text-[11px]" style={{ color: "rgba(var(--ink),0.4)" }}>/ 18 studies extracted</span>
            </div>
            <span style={{ color: "rgba(var(--ink),0.15)" }}>·</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-bold" style={{ color: "#5B8FCF" }}>14</span>
              <span className="text-[11px]" style={{ color: "rgba(var(--ink),0.4)" }}>double-extracted</span>
            </div>
            <span style={{ color: "rgba(var(--ink),0.15)" }}>·</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-bold" style={{ color: "#FBBF24" }}>4</span>
              <span className="text-[11px]" style={{ color: "rgba(var(--ink),0.4)" }}>awaiting verification</span>
            </div>
            <div className="flex-1" />
            <div className="flex items-center gap-1.5">
              <div className="w-32 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(var(--ink),0.08)" }}>
                <div className="h-full rounded-full" style={{ width: "100%", background: "#2E8B57" }} />
              </div>
              <span className="text-[11px] font-bold" style={{ color: "#2E8B57" }}>100%</span>
            </div>
          </div>

          {/* AI-assisted note + legend */}
          <div
            className="rounded-lg px-4 py-3 text-xs flex items-start gap-2"
            style={{ background: "rgba(129,140,248,0.07)", borderLeft: "2px solid rgba(129,140,248,0.45)", color: "rgba(var(--ink),0.6)", lineHeight: 1.6 }}
          >
            <span style={{ color: "#818CF8", fontWeight: 700 }}>✦ AI-assisted</span>
            <span>
              fields marked with <AiMark /> were auto-extracted from the full text by the model and are awaiting (or have
              passed) human confirmation. Nothing is locked into the dataset until a reviewer verifies it — the AI proposes,
              you confirm, and the provenance stays traceable.
            </span>
          </div>

          {/* Extraction TABLE */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "rgba(var(--ink),0.3)" }}>
              Extraction grid · {STUDIES.length} included studies shown
            </div>
            <div
              className="rounded-lg overflow-hidden"
              style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
            >
              <table className="w-full" style={{ borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(var(--ink),0.08)" }}>
                    {["Study", "Design", "N", "Country", "Intervention (tE2 form)", "Comparator", "Follow-up", "Outcomes reported"].map((h) => (
                      <th
                        key={h}
                        className="text-left px-3 py-2 text-[10px] font-semibold uppercase tracking-wider"
                        style={{ color: "rgba(var(--ink),0.3)" }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {STUDIES.map((s, i) => {
                    const active = s.id === selectedId;
                    const sm = STATUS_META[s.status];
                    return (
                      <tr
                        key={s.id}
                        onClick={() => setSelectedId(s.id)}
                        className="cursor-pointer transition-all"
                        style={{
                          background: active
                            ? "rgba(46,95,163,0.10)"
                            : i % 2 === 1
                            ? "rgba(var(--ink),0.02)"
                            : "transparent",
                          borderLeft: active ? "2px solid #2E5FA3" : "2px solid transparent",
                          borderBottom: "1px solid rgba(var(--ink),0.04)",
                        }}
                      >
                        <td className="px-3 py-2.5">
                          <div className="font-semibold" style={{ color: active ? "#5B8FCF" : "rgba(var(--ink),0.85)" }}>
                            {s.author} {s.year}
                          </div>
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: sm.color }} />
                            <span className="text-[9px]" style={{ color: sm.color }}>{sm.label}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5"><DesignBadge d={s.design} /></td>
                        <td className="px-3 py-2.5 font-semibold" style={{ color: "rgba(var(--ink),0.7)" }}>{s.n.toLocaleString()}</td>
                        <td className="px-3 py-2.5" style={{ color: "rgba(var(--ink),0.55)" }}>{s.country}</td>
                        <td className="px-3 py-2.5" style={{ color: "rgba(var(--ink),0.55)" }}>{s.intervention}</td>
                        <td className="px-3 py-2.5" style={{ color: "rgba(var(--ink),0.55)" }}>{s.comparator}</td>
                        <td className="px-3 py-2.5" style={{ color: "rgba(var(--ink),0.55)" }}>{s.followUp}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex gap-1 flex-wrap">
                            {s.outcomes.map((o) => <OutcomeBadge key={o} o={o} />)}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="text-[10px] mt-1.5" style={{ color: "rgba(var(--ink),0.3)" }}>
              Click any row to open the full extraction form below. ({doubleCount} double-extracted · {awaitingCount} awaiting in this view)
            </div>
          </div>

          {/* Two-column: coverage summary + pooled reference */}
          <div className="grid grid-cols-2 gap-4">
            {/* Outcome coverage */}
            <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
              <div className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "rgba(var(--ink),0.3)" }}>
                Outcome coverage
              </div>
              <div className="flex flex-col gap-2">
                {coverage.map((c) => (
                  <div key={c.outcome} className="flex items-center gap-2">
                    <span style={{ width: 70 }}><OutcomeBadge o={c.outcome} /></span>
                    <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(var(--ink),0.08)" }}>
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${(c.count / STUDIES.length) * 100}%`, background: OUTCOME_COLOR[c.outcome] }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold" style={{ color: "rgba(var(--ink),0.5)", width: 56, textAlign: "right" }}>
                      {c.count} / {STUDIES.length}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pooled reference badges */}
            <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
              <div className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "rgba(var(--ink),0.3)" }}>
                Pooled effect (reference)
              </div>
              <div className="flex flex-col gap-1.5">
                {POOLED.map((p) => (
                  <div
                    key={p.outcome}
                    className="flex items-center justify-between rounded px-2.5 py-1.5"
                    style={{ background: "rgba(var(--ink),0.02)" }}
                  >
                    <span className="flex items-center gap-2 text-[11px]" style={{ color: "rgba(var(--ink),0.6)" }}>
                      <OutcomeBadge o={p.outcome} />
                      {p.label}
                    </span>
                    <span className="text-[11px] font-bold" style={{ color: OUTCOME_COLOR[p.outcome] }}>{p.value}</span>
                  </div>
                ))}
              </div>
              <div className="text-[10px] mt-2" style={{ color: "rgba(var(--ink),0.3)" }}>
                Random-effects pooled estimates — carried over to the meta-analysis module.
              </div>
            </div>
          </div>

          {/* Expanded extraction form */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>
                Extraction form
              </div>
              <span className="text-[11px]" style={{ color: "rgba(var(--ink),0.4)" }}>
                {selected.author} {selected.year} · {selected.design} · n = {selected.n.toLocaleString()}
              </span>
            </div>

            <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
              {/* header row */}
              <div className="flex items-center justify-between pb-3 mb-3" style={{ borderBottom: "1px solid rgba(var(--ink),0.06)" }}>
                <div className="flex items-center gap-2.5">
                  <DesignBadge d={selected.design} />
                  <span className="text-sm font-semibold" style={{ color: "rgba(var(--ink),0.85)" }}>
                    {selected.author} {selected.year}
                  </span>
                  <span className="text-[11px]" style={{ color: "rgba(var(--ink),0.4)" }}>
                    {selected.country} · {selected.setting}
                  </span>
                </div>
                {(() => {
                  const sm = STATUS_META[selected.status];
                  return (
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      style={{ background: `${sm.color}1f`, color: sm.color }}
                    >
                      {sm.label}
                    </span>
                  );
                })()}
              </div>

              {/* descriptive fields */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 mb-4">
                {[
                  { k: "PICO match", v: selected.picoMatch, wide: true },
                  { k: "Intervention", v: selected.intervention },
                  { k: "Comparator", v: selected.comparator },
                  { k: "Follow-up", v: selected.followUp },
                  { k: "Sample size (N)", v: selected.n.toLocaleString() },
                  { k: "Randomization method", v: selected.randomization, wide: true },
                  { k: "Allocation concealment", v: selected.allocation, wide: true },
                  { k: "Outcome definitions", v: selected.outcomeDefs, wide: true },
                ].map((f) => (
                  <div key={f.k} className={f.wide ? "col-span-2" : ""}>
                    <div className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "rgba(var(--ink),0.3)" }}>
                      {f.k}
                    </div>
                    <div className="text-[12px]" style={{ color: "rgba(var(--ink),0.7)", lineHeight: 1.5 }}>
                      {f.v}
                    </div>
                  </div>
                ))}
              </div>

              {/* effect estimates per outcome */}
              <div className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: "rgba(var(--ink),0.3)" }}>
                Effect estimate &amp; variance per outcome
              </div>
              <div
                className="rounded-lg overflow-hidden mb-4"
                style={{ border: "1px solid rgba(var(--ink),0.06)" }}
              >
                <table className="w-full" style={{ borderCollapse: "collapse", fontSize: 11.5 }}>
                  <thead>
                    <tr style={{ background: "rgba(var(--ink),0.02)", borderBottom: "1px solid rgba(var(--ink),0.06)" }}>
                      {["Outcome", "Measure", "Estimate", "Variance / 95% CI", "Source"].map((h) => (
                        <th key={h} className="text-left px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {selected.effects.map((e, i) => (
                      <tr key={e.outcome} style={{ background: i % 2 === 1 ? "rgba(var(--ink),0.02)" : "transparent" }}>
                        <td className="px-3 py-2"><OutcomeBadge o={e.outcome} /></td>
                        <td className="px-3 py-2 font-semibold" style={{ color: "rgba(var(--ink),0.55)" }}>{e.measure}</td>
                        <td className="px-3 py-2 font-semibold" style={{ color: OUTCOME_COLOR[e.outcome] }}>{e.estimate}</td>
                        <td className="px-3 py-2" style={{ color: "rgba(var(--ink),0.55)" }}>{e.variance}</td>
                        <td className="px-3 py-2">
                          {e.ai ? (
                            <span className="flex items-center gap-1 text-[10px]" style={{ color: "#818CF8" }}>
                              <AiMark /> auto-extracted
                            </span>
                          ) : (
                            <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.4)" }}>manual</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* notes */}
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: "rgba(var(--ink),0.3)" }}>
                  Reviewer notes
                </div>
                <div
                  className="text-[12px] rounded px-3 py-2"
                  style={{ background: "rgba(var(--ink),0.02)", color: "rgba(var(--ink),0.6)", lineHeight: 1.55 }}
                >
                  {selected.notes}
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
