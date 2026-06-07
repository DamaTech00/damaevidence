"use client";

import { useState } from "react";
import {
  LayoutTemplate,
  Maximize2,
  FileDown,
  QrCode,
  Bone,
  Droplet,
  Flame,
  ShieldCheck,
  Activity,
} from "lucide-react";

/* ──────────────────────────────────────────────────────────────────────────
 * Scientific Poster — tE2 vs ADT (ASCO GU style)
 * Portrait artboard. Inside the white poster, fixed colors are allowed.
 * ────────────────────────────────────────────────────────────────────────── */

const ACCENT = "#2E5FA3";
const ACCENT_LT = "#5B8FCF";

interface ForestRow {
  label: string;
  measure: string;
  effect: number;
  lo: number;
  hi: number;
  text: string;
  favors: boolean;
  icon: React.ReactNode;
}

const FOREST: ForestRow[] = [
  { label: "Lumbar-spine BMD", measure: "MD %", effect: 3.4, lo: 2.4, hi: 4.4, text: "+3.4% [2.4, 4.4]", favors: true, icon: <Bone size={13} /> },
  { label: "LDL cholesterol", measure: "MD mmol/L", effect: -0.28, lo: -0.4, hi: -0.16, text: "−0.28 [−0.40, −0.16]", favors: true, icon: <Droplet size={13} /> },
  { label: "Hot flushes", measure: "RR", effect: 0.39, lo: 0.31, hi: 0.49, text: "RR 0.39 [0.31, 0.49]", favors: true, icon: <Flame size={13} /> },
  { label: "Clinical fractures", measure: "RR", effect: 0.71, lo: 0.49, hi: 1.03, text: "RR 0.71 [0.49, 1.03]", favors: true, icon: <Activity size={13} /> },
  { label: "Venous thromboembolism", measure: "RR", effect: 1.18, lo: 0.79, hi: 1.76, text: "RR 1.18 [0.79, 1.76]", favors: false, icon: <ShieldCheck size={13} /> },
];

/* Mini forest plot row mapped to a shared 0..1 scale around the null */
function ForestMini() {
  const W = 150;
  const x0 = 0; // left of strip
  // domain: use log-ish symmetric range; map ratio/diff onto fixed visual scale
  const min = -0.6;
  const max = 1.9;
  // For ratios we use the value directly; for diffs we normalize to comparable band.
  const norm = (r: ForestRow, v: number) => {
    // RR around 1 → map (v-1); MD around 0 → map v (scaled)
    const centered = r.measure.startsWith("RR") ? v - 1 : v / 4;
    return ((centered - min) / (max - min)) * W;
  };
  const nullX = ((0 - min) / (max - min)) * W;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {FOREST.map((r) => {
        const c = r.favors ? "#2E8B57" : "#64748b";
        const xe = norm(r, r.effect);
        const xlo = norm(r, r.lo);
        const xhi = norm(r, r.hi);
        const sq = 6;
        return (
          <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 7.5 }}>
            <span style={{ color: c, display: "flex", flexShrink: 0 }}>{r.icon}</span>
            <span style={{ width: 92, color: "#334155", fontWeight: 600, flexShrink: 0, lineHeight: 1.1 }}>{r.label}</span>
            <svg width={W} height="14" style={{ flexShrink: 0 }}>
              <line x1={nullX} y1="1" x2={nullX} y2="13" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 2" />
              <line x1={x0 + xlo} y1="7" x2={x0 + xhi} y2="7" stroke={c} strokeWidth="1.4" />
              <rect x={x0 + xe - sq / 2} y={7 - sq / 2} width={sq} height={sq} fill={c} />
            </svg>
            <span style={{ width: 96, color: c, fontWeight: 700, textAlign: "right", flexShrink: 0 }}>{r.text}</span>
          </div>
        );
      })}
      <div style={{ display: "flex", justifyContent: "center", gap: 40, fontSize: 6.5, color: "#94a3b8", marginTop: 2 }}>
        <span>← favors tE2</span>
        <span>favors ADT →</span>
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

/* PRISMA mini box */
function PrismaBox({ n, label, accent = false }: { n: string; label: string; accent?: boolean }) {
  return (
    <div
      style={{
        background: accent ? ACCENT : "#f1f5f9",
        border: `1px solid ${accent ? ACCENT : "#dbe3ec"}`,
        borderRadius: 5,
        padding: "5px 4px",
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

function PrismaArrow() {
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
  // deterministic pseudo-pattern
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
              ASCO GU · Genitourinary Cancers Symposium · Poster #142
            </div>
            <div style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.18, marginTop: 6, maxWidth: 560 }}>
              Transdermal Estradiol as an Integrated Cardio-Oncological Strategy in Prostate Cancer
            </div>
            <div style={{ fontSize: 10, marginTop: 7, color: "rgba(255,255,255,0.92)" }}>
              F. Damasceno de Souza, K. Eskandar, M. Milet, B. Alkan, I. Feyissa, R. Sobral Neves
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
          { v: "18", l: "studies included" },
          { v: "14", l: "in meta-analysis" },
          { v: "6,842", l: "participants" },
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
            Androgen-deprivation therapy (ADT) is the backbone of advanced prostate-cancer care, yet its
            estrogen-depleted state drives bone loss, adverse lipids, hot flushes and cardiovascular risk.
            Transdermal estradiol (tE2) restores estrogenic signalling while suppressing testosterone — bypassing
            the hepatic first-pass thrombotic risk of oral estrogens.
          </Section>

          <Section title="Objective">
            To compare tE2 with conventional ADT in men with prostate cancer across skeletal, metabolic,
            vasomotor and thromboembolic outcomes in a single integrated cardio-oncological synthesis.
          </Section>

          <Section title="Methods · PRISMA 2020">
            <div style={{ marginBottom: 7 }}>
              Searches in MEDLINE, Embase, CENTRAL and Web of Science through 2026; random-effects
              (DerSimonian–Laird) pooling; RoB-2 and GRADE applied. Registered: PROSPERO CRD420261381840.
            </div>
            <div style={{ display: "flex", alignItems: "stretch", gap: 2 }}>
              <PrismaBox n="940" label="records identified" />
              <PrismaArrow />
              <PrismaBox n="744" label="screened" />
              <PrismaArrow />
              <PrismaBox n="18" label="studies included" />
              <PrismaArrow />
              <PrismaBox n="14" label="meta-analysed" accent />
            </div>
          </Section>
        </div>

        {/* Right column */}
        <div style={{ flex: 1 }}>
          <Section title="Results · Pooled effects (tE2 vs ADT)">
            <ForestMini />
          </Section>

          <Section title="Conclusion">
            In men on ADT for prostate cancer, transdermal estradiol <strong>preserves bone mineral density</strong>,
            <strong> improves the lipid profile</strong> and <strong>markedly reduces hot flushes</strong>, with
            <strong> no significant excess of venous thromboembolism</strong> via the transdermal route. tE2 is a
            credible, integrated cardio-oncological alternative warranting confirmatory phase-III evaluation.
          </Section>

          <Section title="References" flush>
            <div style={{ marginBottom: 3 }}>
              1. Langley RE, et al. Cardiovascular outcomes in the PATCH trial. <em>Lancet</em> 2021.
            </div>
            <div>
              2. Russell N, et al. Estradiol and bone health on ADT. <em>Eur Urol</em> 2022.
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
        <span style={{ fontWeight: 700, letterSpacing: 0.5 }}>PROSPERO CRD420261381840</span>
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
