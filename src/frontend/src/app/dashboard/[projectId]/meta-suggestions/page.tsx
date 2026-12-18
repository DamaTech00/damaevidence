"use client";

import { useState } from "react";
import { apiExtra, DEMO_MODE, type MetaInputs, type MetaSuggestion } from "@/lib/api";
import { Notice, buttonStyle, card, errMsg, inputStyle } from "@/components/account/AccountShell";

const OUTCOMES = [
  { v: "binary", l: "Binary (events)" },
  { v: "continuous", l: "Continuous (means)" },
  { v: "time_to_event", l: "Time to event (HR)" },
  { v: "proportion", l: "Proportion (single arm)" },
  { v: "correlation", l: "Correlation" },
  { v: "diagnostic", l: "Diagnostic accuracy" },
];

const LEVEL_COLOR = { recommended: "#2E8B57", consider: "#5B8FCF", warning: "#FBBF24" } as const;

export default function MetaSuggestionsPage() {
  const [f, setF] = useState<MetaInputs>({
    outcome_type: "binary", k: 5, design: "rct", i2: null, has_zero_cells: false, rare_events: false,
    same_scale: true, clinical_heterogeneity: true, has_rob_assessment: false, pre_specified_subgroups: false,
  });
  const [out, setOut] = useState<{ suggestions: MetaSuggestion[]; disclaimer: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const bool = (key: keyof MetaInputs, label: string) => (
    <label className="flex items-center gap-2">
      <input type="checkbox" checked={Boolean(f[key])} onChange={(e) => setF({ ...f, [key]: e.target.checked })} />
      {label}
    </label>
  );

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try { setOut(await apiExtra.analysis.metaSuggestions(f)); } catch (err) { setError(errMsg(err)); }
  }

  return (
    <div className="h-full overflow-y-auto p-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-xl font-bold tracking-tight">Meta-analysis suggestions</h1>
        <p className="text-sm mt-1 mb-4" style={{ color: "rgba(var(--ink),0.45)" }}>
          Answer a few questions about your data and get a planning checklist with R code. Fixed rules, no AI.
        </p>
        {DEMO_MODE && <Notice tone="warn">Demo mode: this screen needs the real backend.</Notice>}
        <form onSubmit={run} style={card} className="grid grid-cols-2 gap-3 text-sm">
          <label>Outcome type
            <select style={inputStyle} value={f.outcome_type} onChange={(e) => setF({ ...f, outcome_type: e.target.value })}>
              {OUTCOMES.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
            </select>
          </label>
          <label>Studies that can be pooled (k)
            <input style={inputStyle} type="number" min={1} max={2000} value={f.k} onChange={(e) => setF({ ...f, k: Number(e.target.value) || 1 })} />
          </label>
          <label>Design
            <select style={inputStyle} value={f.design} onChange={(e) => setF({ ...f, design: e.target.value })}>
              <option value="rct">Randomised trials</option>
              <option value="observational">Observational</option>
              <option value="mixed">Mixed</option>
            </select>
          </label>
          <label>I² so far (%, optional)
            <input style={inputStyle} type="number" min={0} max={100} value={f.i2 ?? ""} onChange={(e) => setF({ ...f, i2: e.target.value === "" ? null : Number(e.target.value) })} />
          </label>
          <div className="col-span-2 grid grid-cols-2 gap-2">
            {bool("has_zero_cells", "Some studies have zero events")}
            {bool("rare_events", "Rare events (<1%)")}
            {bool("same_scale", "Same measurement scale in all studies")}
            {bool("clinical_heterogeneity", "Populations/interventions differ")}
            {bool("has_rob_assessment", "Risk of bias already assessed")}
            {bool("pre_specified_subgroups", "Subgroups pre-specified")}
          </div>
          <div className="col-span-2">
            <button type="submit" style={{ ...buttonStyle, background: "#244E86", color: "white" }} disabled={DEMO_MODE}>Get suggestions</button>
          </div>
        </form>
        {error && <Notice tone="error">{error}</Notice>}
        {out && (
          <div className="mt-6 space-y-3">
            {out.suggestions.map((s) => (
              <div key={s.id} style={{ ...card, borderLeft: `4px solid ${LEVEL_COLOR[s.level]}` }} className="text-sm">
                <div className="font-semibold">{s.title} <span className="text-xs font-normal" style={{ color: LEVEL_COLOR[s.level] }}>{s.level}</span></div>
                <div className="mt-1" style={{ color: "rgba(var(--ink),0.65)" }}>{s.why}</div>
                {s.r_snippet && <pre className="mt-2 p-2 text-xs overflow-x-auto rounded" style={{ background: "rgba(var(--ink),0.06)" }}>{s.r_snippet}</pre>}
              </div>
            ))}
            <Notice tone="info">{out.disclaimer}</Notice>
          </div>
        )}
      </div>
    </div>
  );
}
