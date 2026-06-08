"use client";

import { useState } from "react";
import {
  LayoutTemplate,
  Maximize2,
  FileDown,
  QrCode,
  Bone,
  Flame,
  HeartPulse,
  Activity,
  Users,
} from "lucide-react";

/* ──────────────────────────────────────────────────────────────────────────
 * Scientific Poster — Transdermal estradiol (tE2) vs standard ADT.
 * REAL data as submitted to 81º CBC / WCC 2026, PROSPERO CRD420261381840.
 * Evidence base: 3 independent trial entities (PATCH/STAMPEDE, SPCG-5,
 * FinnProstate), total n = 3,053; phase 2/3 RCTs; PRISMA 2020.
 * Inside the white poster, fixed colors are allowed. Screening counts are NOT
 * fabricated — the flow ends at the real "3 trial entities · n = 3,053".
 * ────────────────────────────────────────────────────────────────────────── */

const ACCENT = "#2E5FA3";

interface ForestRow {
  label: string;
  measure: string;
  effect: number;
  lo: number;
  hi: number;
  text: string;
  favors: "tE2" | "ADT" | "neutral";
  icon: React.ReactNode;
  note?: string;
}

/* Ratio outcomes (HR/RR) — pooled estimates from the submitted abstract. */
const FOREST: ForestRow[] = [
  { label: "Clinical fractures (10-yr)", measure: "RR", effect: 0.49, lo: 0.33, hi: 0.72, text: "RR 0.49 [0.33, 0.72]", favors: "tE2", icon: <Bone size={12} />, note: "−51% · NNT 19" },
  { label: "Hot flushes", measure: "RR", effect: 0.40, lo: 0.35, hi: 0.46, text: "RR 0.40 [0.35, 0.46]", favors: "tE2", icon: <Flame size={12} /> },
  { label: "Overall survival", measure: "HR", effect: 0.99, lo: 0.69, hi: 1.43, text: "HR 0.99 [0.69, 1.43]", favors: "neutral", icon: <Activity size={12} />, note: "comparable" },
  { label: "Cardiovascular mortality", measure: "RR", effect: 1.18, lo: 0.28, hi: 5.02, text: "RR 1.18 [0.28, 5.02]", favors: "neutral", icon: <HeartPulse size={12} />, note: "I² 63.5% · inconclusive" },
  { label: "Gynecomastia", measure: "RR", effect: 2.12, lo: 0.94, hi: 4.78, text: "RR 2.12 [0.94, 4.78]", favors: "ADT", icon: <Users size={12} />, note: "main trade-off" },
];

/* Mini forest plot — true log(ratio) scale, null = 1. */
function ForestMini() {
  const W = 150;
  const vals = [...FOREST.flatMap((r) => [r.lo, r.hi]), 1];
  const min = Math.min(...vals) * 0.9;
  const max = Math.max(...vals) * 1.05;
  const lmin = Math.log(min);
  const lmax = Math.log(max);
  const x = (v: number) => ((Math.log(v) - lmin) / (lmax - lmin)) * W;
  const nullX = x(1);

  const colorOf = (r: ForestRow) =>
    r.favors === "tE2" ? "#2E8B57" : r.favors === "ADT" ? "#F87171" : "#64748b";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {FOREST.map((r) => {
        const c = colorOf(r);
        const sq = 6;
        return (
          <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 7.5 }}>
            <span style={{ color: c, display: "flex", flexShrink: 0 }}>{r.icon}</span>
            <span style={{ width: 84, color: "#334155", fontWeight: 600, flexShrink: 0, lineHeight: 1.1 }}>{r.label}</span>
            <svg width={W} height="14" style={{ flexShrink: 0 }}>
              <line x1={nullX} y1="1" x2={nullX} y2="13" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 2" />
              <line x1={x(r.lo)} y1="7" x2={x(r.hi)} y2="7" stroke={c} strokeWidth="1.4" />
              <rect x={x(r.effect) - sq / 2} y={7 - sq / 2} width={sq} height={sq} fill={c} />
            </svg>
            <span style={{ width: 100, color: c, fontWeight: 700, textAlign: "right", flexShrink: 0 }}>{r.text}</span>
          </div>
        );
      })}
      <div style={{ display: "flex", justifyContent: "center", gap: 40, fontSize: 6.5, color: "#94a3b8", marginTop: 2 }}>
        <span>← favors tE2</span>
        <span>favors ADT →</span>
      </div>
      <div style={{ fontSize: 6.8, color: "#94a3b8", marginTop: 1 }}>
        Metabolic outcomes (narrative): improved fasting glucose &amp; cholesterol with tE2.
      </div>
    </div>
  );
}

function Section({
  title,
  children,
  flush = false,
}: {
  title: string;
  children: React.ReactNode;
  flush?: boolean;
}) {
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #e6ebf2",
        borderRadius: 7,
        overflow: "hidden",
        marginBottom: flush ? 0 : 9,
      }}
    >
      <div
        style={{
          background: `${ACCENT}0f`,
          borderBottom: `2px solid ${ACCENT}`,
          padding: "4px 9px",
          fontSize: 9,
          fontWeight: 800,
          letterSpacing: 0.5,
          textTransform: "uppercase",
          color: ACCENT,
        }}
      >
        {title}
      </div>
      <div style={{ padding: "8px 9px", fontSize: 8.2, lineHeight: 1.5, color: "#334155" }}>{children}</div>
    </div>
  );
}

/* Schematic / illustrative evidence-flow box (NOT a screening-count PRISMA). */
function FlowBox({ n, label, accent = false }: { n: string; label: string; accent?: boolean }) {
  return (
    <div
      style={{
        background: accent ? ACCENT : "#f1f5f9",
        border: `1px solid ${accent ? ACCENT : "#dbe3ec"}`,
        borderRadius: 5,
        padding: "5px 6px",
        textAlign: "center",
        flex: 1,
      }}
    >
      <div style={{ fontSize: 12, fontWeight: 800, color: accent ? "#fff" : "#0f1f33", lineHeight: 1 }}>{n}</div>
      <div style={{ fontSize: 6.5, color: accent ? "rgba(255,255,255,0.85)" : "#64748b", marginTop: 2, lineHeight: 1.1 }}>
        {label}
      </div>
    </div>
  );
}

function FlowArrow() {
  return (
    <svg width="16" height="20" viewBox="0 0 16 20" style={{ flexShrink: 0, alignSelf: "center" }}>
      <path d="M3 10h8" stroke="#94a3b8" strokeWidth="1.4" />
      <path d="m9 6 4 4-4 4" stroke="#94a3b8" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* QR placeholder built from a deterministic grid */
function QrPlaceholder({ size = 64 }: { size?: number }) {
  const n = 11;
  const cell = size / n;
  const on = (r: number, c: number) => ((r * 7 + c * 13 + r * c) % 5 < 2);
  const finder = (r: number, c: number) =>
    (r < 3 && c < 3) || (r < 3 && c > n - 4) || (r > n - 4 && c < 3);
  return (
    <svg width={size} height={size} style={{ background: "#fff", borderRadius: 4 }}>
      {Array.from({ length: n }).map((_, r) =>
        Array.from({ length: n }).map((_, c) => {
          const dark = finder(r, c) ? ((r % 3 !== 1 || c % 3 !== 1) ? true : false) : on(r, c);
          return dark ? (
            <rect key={`${r}-${c}`} x={c * cell} y={r * cell} width={cell} height={cell} fill="#0f1f33" />
          ) : null;
        })
      )}
    </svg>
  );
}

/* The poster artboard (white canvas → fixed colors allowed) */
function Poster() {
  const TRIALS = [
    { name: "PATCH / STAMPEDE", detail: "transdermal estradiol patch vs LHRH agonist · largest entity" },
    { name: "SPCG-5", detail: "polyestradiol phosphate (parenteral) vs orchiectomy / MAB" },
    { name: "FinnProstate", detail: "intramuscular PEP vs LHRH / orchiectomy" },
  ];

  return (
    <div
      style={{
        width: 720,
        background: "#fff",
        borderRadius: 8,
        boxShadow: "0 14px 50px rgba(15,23,42,0.2), 0 2px 8px rgba(15,23,42,0.08)",
        border: "1px solid rgba(15,23,42,0.06)",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      {/* Header band */}
      <div
        style={{
          background: `linear-gradient(110deg, ${ACCENT} 0%, #24487e 100%)`,
          padding: "16px 22px 14px",
          color: "#fff",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 9, letterSpacing: 1.4, fontWeight: 700, textTransform: "uppercase", color: "rgba(255,255,255,0.7)" }}>
              81º Brazilian Congress of Cardiology · World Congress of Cardiology (WCC) 2026
            </div>
            <div style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.18, marginTop: 6, maxWidth: 560 }}>
              Transdermal Estradiol as an Integrated Cardio-Oncological Strategy in Prostate Cancer
            </div>
            <div style={{ fontSize: 10, marginTop: 7, color: "rgba(255,255,255,0.92)" }}>
              F. Damasceno de Souza, M. Milet de Oliveira Regis Vasconcelos, B. Alkan, I. Feyissa, R. Sobral Neves, K. Eskandar
            </div>
            <div style={{ fontSize: 8.5, marginTop: 2, color: "rgba(255,255,255,0.7)" }}>
              Meta-Analysis Academy · Universidade Municipal de São Caetano do Sul (USCS)
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, flexShrink: 0 }}>
            <div style={{ background: "#fff", padding: 4, borderRadius: 6 }}>
              <QrPlaceholder size={58} />
            </div>
            <span style={{ fontSize: 7, color: "rgba(255,255,255,0.85)" }}>Scan for full review</span>
          </div>
        </div>
      </div>

      {/* Key-numbers strip */}
      <div style={{ display: "flex", gap: 0, background: "#f8fafc", borderBottom: "1px solid #e6ebf2" }}>
        {[
          { v: "3", l: "trial entities" },
          { v: "3,053", l: "participants" },
          { v: "Phase 2/3", l: "RCTs" },
          { v: "PRISMA 2020", l: "reporting standard" },
        ].map((k, i) => (
          <div
            key={k.l}
            style={{
              flex: 1,
              textAlign: "center",
              padding: "8px 4px",
              borderRight: i < 3 ? "1px solid #e6ebf2" : "none",
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 800, color: ACCENT, lineHeight: 1 }}>{k.v}</div>
            <div style={{ fontSize: 7.5, color: "#64748b", marginTop: 2 }}>{k.l}</div>
          </div>
        ))}
      </div>

      {/* Body — 2 columns */}
      <div style={{ display: "flex", gap: 11, padding: "12px 14px 14px", background: "#fbfcfe" }}>
        {/* Left column */}
        <div style={{ flex: 1 }}>
          <Section title="Background">
            Androgen-deprivation therapy (ADT) is the backbone of advanced prostate-cancer care, but its
            estrogen-depleted state drives <strong>cardiovascular toxicity</strong>, the <strong>metabolic syndrome</strong>{" "}
            and <strong>bone loss</strong> — with a reported 10-year clinical-fracture incidence of about{" "}
            <strong>10.5%</strong>. Non-oral estradiol restores estrogenic signalling while suppressing testosterone,
            bypassing the hepatic first-pass thrombotic risk of oral estrogens.
          </Section>

          <Section title="Objective">
            To compare non-oral (transdermal) estradiol (tE2) with standard ADT in men with prostate cancer across
            survival, skeletal, vasomotor, metabolic and cardiovascular outcomes in a single integrated
            cardio-oncological synthesis.
          </Section>

          <Section title="Methods">
            <div style={{ marginBottom: 7 }}>
              Phase 2/3 randomised controlled trials. Searches in <strong>PubMed</strong>, <strong>CENTRAL</strong>,{" "}
              <strong>BVS</strong> and <strong>Europe PMC</strong>. Risk of bias by <strong>RoB 2.0</strong>; certainty
              by <strong>GRADE</strong>; random-effects pooling with <strong>Hartung-Knapp</strong> adjustment.
              Registered: PROSPERO CRD420261381840.
            </div>
            <div style={{ display: "flex", alignItems: "stretch", gap: 2, marginBottom: 7 }}>
              <FlowBox n="RCTs" label="phase 2/3" />
              <FlowArrow />
              <FlowBox n="3" label="trial entities" />
              <FlowArrow />
              <FlowBox n="3,053" label="participants included" accent />
            </div>
            <div style={{ fontSize: 6.6, color: "#94a3b8", marginBottom: 6 }}>
              Schematic — illustrative evidence flow (not a screening-count diagram).
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {TRIALS.map((t) => (
                <div key={t.name} style={{ display: "flex", gap: 6, alignItems: "baseline" }}>
                  <span style={{ fontSize: 8, fontWeight: 800, color: ACCENT, minWidth: 96, flexShrink: 0 }}>{t.name}</span>
                  <span style={{ fontSize: 7.4, color: "#64748b", lineHeight: 1.3 }}>{t.detail}</span>
                </div>
              ))}
            </div>
          </Section>
        </div>

        {/* Right column */}
        <div style={{ flex: 1 }}>
          <Section title="Results · Pooled effects (tE2 vs standard ADT)">
            <ForestMini />
          </Section>

          <Section title="Conclusion">
            In men on ADT for prostate cancer, non-oral estradiol delivers <strong>comparable overall survival</strong>{" "}
            (HR 0.99) while <strong>halving clinical fractures</strong> (RR 0.49, NNT 19), <strong>markedly reducing hot
            flushes</strong> (RR 0.40) and <strong>improving the metabolic profile</strong>. Cardiovascular mortality is{" "}
            <strong>inconclusive</strong> (RR 1.18, I² 63.5%) with no excess signal for the transdermal route;{" "}
            <strong>gynecomastia is the main trade-off</strong> (RR 2.12). tE2 is a credible integrated
            cardio-oncological strategy warranting confirmatory evaluation.
          </Section>

          <Section title="References" flush>
            <div style={{ marginBottom: 3 }}>
              1. Langley RE, et al. Transdermal estradiol vs LHRH agonists (PATCH/STAMPEDE): cardiovascular and
              skeletal outcomes. <em>Lancet</em> 2021.
            </div>
            <div>
              2. SPCG-5 and FinnProstate trial reports on parenteral/intramuscular estrogen in prostate cancer.
            </div>
            <div style={{ marginTop: 5, fontSize: 7, color: "#94a3b8" }}>
              Funding: none. Conflicts: none declared. Generated with Dama Evidence.
            </div>
          </Section>
        </div>
      </div>

      {/* Footer bar */}
      <div
        style={{
          background: ACCENT,
          color: "#fff",
          padding: "6px 14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 8,
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <QrCode size={11} /> dama-evidence.org/r/te2-adt
        </span>
        <span style={{ fontWeight: 700, letterSpacing: 0.5 }}>
          3 trial entities · n = 3,053 · PROSPERO CRD420261381840
        </span>
      </div>
    </div>
  );
}

const SIZES = ["A0 (portrait)", "A1", "Letter"];
const TEMPLATES = ["Classic 2-col", "Banner header", "Modular"];

export default function PosterPage() {
  const [size, setSize] = useState(0);
  const [template, setTemplate] = useState(0);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Topbar */}
      <div
        className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="text-sm font-semibold tracking-tight">Scientific Poster</div>
        <span className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
          tE2 vs ADT · conference layout · pre-filled from your review
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-[820px] mx-auto flex flex-col items-center gap-5">
          {/* Toolbar */}
          <div
            className="w-full rounded-lg px-3 py-2 flex items-center gap-2 flex-wrap"
            style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
          >
            {/* Template */}
            <div className="flex items-center gap-1.5">
              <LayoutTemplate size={14} style={{ color: "rgba(var(--ink),0.4)" }} />
              <span className="text-[11px] mr-1" style={{ color: "rgba(var(--ink),0.4)" }}>
                Template
              </span>
              {TEMPLATES.map((t, i) => (
                <button
                  key={t}
                  onClick={() => setTemplate(i)}
                  className="text-[11px] px-2 py-0.5 rounded-full border-0 transition-all"
                  style={{
                    background: template === i ? "rgba(46,95,163,0.14)" : "rgba(var(--ink),0.05)",
                    color: template === i ? "#5B8FCF" : "rgba(var(--ink),0.5)",
                    fontWeight: template === i ? 600 : 400,
                  }}
                >
                  {t}
                </button>
              ))}
            </div>

            <div style={{ width: 1, height: 18, background: "rgba(var(--ink),0.1)" }} />

            {/* Size */}
            <div className="flex items-center gap-1.5">
              <Maximize2 size={14} style={{ color: "rgba(var(--ink),0.4)" }} />
              {SIZES.map((s, i) => (
                <button
                  key={s}
                  onClick={() => setSize(i)}
                  className="text-[11px] px-2 py-0.5 rounded-full border-0 transition-all"
                  style={{
                    background: size === i ? "rgba(46,139,87,0.14)" : "rgba(var(--ink),0.05)",
                    color: size === i ? "#2E8B57" : "rgba(var(--ink),0.5)",
                    fontWeight: size === i ? 600 : 400,
                  }}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="flex-1" />

            <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.3)" }}>
              841 × 1189 mm · 300 dpi
            </span>
            <button
              className="text-[11px] px-2.5 py-1 rounded-md flex items-center gap-1.5 border-0"
              style={{ background: "rgba(46,95,163,0.12)", color: "#5B8FCF", fontWeight: 600 }}
            >
              <FileDown size={13} /> Export PDF
            </button>
          </div>

          {/* The poster (scaled down to fit) */}
          <div
            style={{
              transform: "scale(0.92)",
              transformOrigin: "top center",
              marginBottom: -36,
            }}
          >
            <Poster />
          </div>
        </div>
      </div>
    </div>
  );
}
