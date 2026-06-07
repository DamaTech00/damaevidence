"use client";

import { useState } from "react";

/* ──────────────────────────────────────────────────────────────────────────
 * Import & Deduplication — tE2 vs ADT systematic review (ADT review).
 * Demo data: search results per database → dedup → unique records.
 * Frontend-only mock for the English demo.
 * ────────────────────────────────────────────────────────────────────────── */

type Fmt = "RIS" | "BibTeX" | "CSV" | ".nbib" | "EndNote XML";

const FMT_COLOR: Record<Fmt, string> = {
  RIS: "#5B8FCF",
  BibTeX: "#818CF8",
  CSV: "#2E8B57",
  ".nbib": "#2E5FA3",
  "EndNote XML": "#FBBF24",
};

const SUPPORTED: Fmt[] = ["RIS", "BibTeX", "CSV", ".nbib", "EndNote XML"];

type Batch = {
  file: string;
  database: string;
  fmt: Fmt;
  count: number;
  date: string;
};

const BATCHES: Batch[] = [
  { file: "PubMed_2026-05.nbib", database: "PubMed / MEDLINE", fmt: ".nbib", count: 412, date: "May 28, 2026" },
  { file: "Embase.ris", database: "Embase", fmt: "RIS", count: 298, date: "May 28, 2026" },
  { file: "CochraneCENTRAL.csv", database: "Cochrane CENTRAL", fmt: "CSV", count: 154, date: "May 29, 2026" },
  { file: "LILACS.ris", database: "LILACS", fmt: "RIS", count: 63, date: "May 29, 2026" },
  { file: "ClinicalTrials.bib", database: "ClinicalTrials.gov", fmt: "BibTeX", count: 8, date: "May 30, 2026" },
  { file: "citations.ris", database: "Citation searching", fmt: "RIS", count: 5, date: "May 30, 2026" },
];

const TOTAL = 940;
const DUPLICATES = 196;
const UNIQUE = 744;

function FmtBadge({ f }: { f: Fmt }) {
  const c = FMT_COLOR[f];
  return (
    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded flex-shrink-0" style={{ background: `${c}22`, color: c }}>
      {f}
    </span>
  );
}

/* ── Per-source bar chart (counts) ─────────────────────────────────────────── */
function SourceBars() {
  const max = Math.max(...BATCHES.map((b) => b.count));
  return (
    <div className="flex flex-col gap-2">
      {BATCHES.map((b) => {
        const c = FMT_COLOR[b.fmt];
        return (
          <div key={b.file} className="flex items-center gap-2">
            <span className="text-[10px] flex-shrink-0" style={{ color: "rgba(var(--ink),0.55)", width: 132 }}>
              {b.database}
            </span>
            <div className="flex-1 h-3.5 rounded overflow-hidden" style={{ background: "rgba(var(--ink),0.05)" }}>
              <div className="h-full rounded flex items-center justify-end pr-1.5" style={{ width: `${(b.count / max) * 100}%`, background: c, minWidth: 26 }}>
                <span className="text-[9px] font-bold" style={{ color: "rgba(255,255,255,0.95)" }}>{b.count}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── Dedup funnel ──────────────────────────────────────────────────────────── */
function Funnel() {
  const steps = [
    { label: "Records identified", value: TOTAL, color: "#5B8FCF" },
    { label: "Duplicates removed", value: DUPLICATES, color: "#F87171", sub: true },
    { label: "Unique records", value: UNIQUE, color: "#2E8B57" },
  ];
  return (
    <div className="flex items-center gap-2">
      {/* identified */}
      <div className="flex-1 flex flex-col items-center">
        <div className="w-full h-9 rounded-lg flex items-center justify-center" style={{ background: "rgba(91,143,207,0.16)", border: "1px solid rgba(91,143,207,0.35)" }}>
          <span className="text-sm font-bold" style={{ color: "#5B8FCF" }}>{TOTAL}</span>
        </div>
        <span className="text-[9px] mt-1 text-center" style={{ color: "rgba(var(--ink),0.4)" }}>identified</span>
      </div>
      <div className="flex flex-col items-center flex-shrink-0">
        <span style={{ color: "rgba(var(--ink),0.25)" }}>→</span>
        <span className="text-[9px] font-semibold" style={{ color: "#F87171" }}>−{DUPLICATES}</span>
      </div>
      {/* unique */}
      <div className="flex-1 flex flex-col items-center">
        <div className="w-full h-9 rounded-lg flex items-center justify-center" style={{ background: "rgba(46,139,87,0.16)", border: "1px solid rgba(46,139,87,0.35)" }}>
          <span className="text-sm font-bold" style={{ color: "#2E8B57" }}>{UNIQUE}</span>
        </div>
        <span className="text-[9px] mt-1 text-center" style={{ color: "rgba(var(--ink),0.4)" }}>unique → screening</span>
      </div>
    </div>
  );
}

export default function ImportPage() {
  const [dragOver, setDragOver] = useState(false);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Topbar */}
      <div
        className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="text-sm font-semibold tracking-tight">Import &amp; Deduplication</div>
        <span className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
          tE2 vs ADT · {BATCHES.length} sources · {TOTAL} records → {UNIQUE} unique
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-[920px] mx-auto flex flex-col gap-4">

          {/* AI suggestion */}
          <div
            className="rounded-lg px-4 py-3 text-xs"
            style={{ background: "rgba(46,95,163,0.07)", borderLeft: "2px solid rgba(46,95,163,0.4)", color: "rgba(var(--ink),0.6)", lineHeight: 1.6 }}
          >
            <span style={{ color: "#5B8FCF", fontWeight: 600 }}>✦ Dama · </span>
            Imported <strong>{TOTAL} records</strong> across {BATCHES.length} sources. I matched on DOI first, then fuzzy
            title (Levenshtein ≥ 0.9) and removed <strong>{DUPLICATES} duplicates</strong>. The remaining{" "}
            <strong>{UNIQUE} unique records</strong> are ready for double-blind screening — these counts feed the PRISMA
            flow diagram automatically.
          </div>

          {/* Upload zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); }}
            className="rounded-lg px-4 py-8 flex flex-col items-center justify-center text-center transition-all cursor-pointer"
            style={{
              border: `2px dashed ${dragOver ? "#5B8FCF" : "rgba(var(--ink),0.18)"}`,
              background: dragOver ? "rgba(91,143,207,0.06)" : "transparent",
            }}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#5B8FCF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" />
            </svg>
            <div className="text-sm font-semibold mt-2.5" style={{ color: "rgba(var(--ink),0.7)" }}>
              Drop .ris / .bib / .csv / .nbib files or click to browse
            </div>
            <div className="text-[11px] mt-1" style={{ color: "rgba(var(--ink),0.35)" }}>
              Export from PubMed, Embase, Cochrane, LILACS or ClinicalTrials.gov and drop them here
            </div>
            <div className="flex gap-1.5 mt-3 flex-wrap justify-center">
              {SUPPORTED.map((f) => (
                <span key={f} className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: `${FMT_COLOR[f]}18`, color: FMT_COLOR[f] }}>
                  {f}
                </span>
              ))}
            </div>
          </div>

          {/* Imported batches */}
          <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>
                Imported batches
              </div>
              <span className="text-[11px]" style={{ color: "rgba(var(--ink),0.3)" }}>{TOTAL} records total</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {BATCHES.map((b) => (
                <div key={b.file} className="flex items-center gap-3 px-3 py-2 rounded" style={{ background: "rgba(var(--ink),0.03)" }}>
                  <FmtBadge f={b.fmt} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold truncate" style={{ color: "rgba(var(--ink),0.8)" }}>{b.file}</div>
                    <div className="text-[10px]" style={{ color: "rgba(var(--ink),0.4)" }}>{b.database} · {b.date}</div>
                  </div>
                  <span className="text-xs font-bold flex-shrink-0" style={{ color: "rgba(var(--ink),0.6)", width: 48, textAlign: "right" }}>
                    {b.count}
                  </span>
                  <span className="text-[10px] font-semibold flex items-center gap-1 flex-shrink-0" style={{ color: "#2E8B57", width: 84 }}>
                    <span style={{ color: "#2E8B57" }}>✓</span> imported
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Two-column: dedup summary + per-source bars */}
          <div className="grid grid-cols-2 gap-4">
            {/* Dedup summary */}
            <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
              <div className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "rgba(var(--ink),0.3)" }}>
                Deduplication
              </div>
              <Funnel />
              <div className="grid grid-cols-3 gap-2 mt-4">
                {[
                  { k: "Identified", v: TOTAL, c: "#5B8FCF" },
                  { k: "Duplicates", v: DUPLICATES, c: "#F87171" },
                  { k: "Unique", v: UNIQUE, c: "#2E8B57" },
                ].map((s) => (
                  <div key={s.k} className="rounded-lg px-2 py-2 text-center" style={{ background: "rgba(var(--ink),0.03)" }}>
                    <div className="text-base font-bold" style={{ color: s.c }}>{s.v}</div>
                    <div className="text-[9px] mt-0.5" style={{ color: "rgba(var(--ink),0.4)" }}>{s.k}</div>
                  </div>
                ))}
              </div>
              <div className="text-[10px] mt-3" style={{ color: "rgba(var(--ink),0.4)", lineHeight: 1.5 }}>
                Method: <strong style={{ color: "rgba(var(--ink),0.55)" }}>Zotero &amp; Rayyan</strong> + fuzzy title / DOI
                matching. {((DUPLICATES / TOTAL) * 100).toFixed(1)}% of records were duplicates.
              </div>
            </div>

            {/* Per-source bars */}
            <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
              <div className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "rgba(var(--ink),0.3)" }}>
                Records per source
              </div>
              <SourceBars />
            </div>
          </div>

          {/* Send to screening */}
          <div className="flex items-center justify-between rounded-lg px-4 py-3" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
            <div className="text-xs" style={{ color: "rgba(var(--ink),0.5)", lineHeight: 1.5 }}>
              <strong style={{ color: "rgba(var(--ink),0.75)" }}>{UNIQUE} unique records</strong> ready · double-blind
              screening due <span style={{ color: "#FBBF24", fontWeight: 600 }}>Jun 15</span>
            </div>
            <button
              className="text-xs font-semibold px-4 py-2 rounded-lg border-0 transition-all flex items-center gap-1.5"
              style={{ background: "#2E5FA3", color: "rgba(255,255,255,0.95)" }}
            >
              Send {UNIQUE} unique records to Screening
              <span>→</span>
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
