"use client";

import { useState } from "react";
import {
  Bone,
  Flame,
  HeartPulse,
  Activity,
  Palette,
  LayoutTemplate,
  Sparkles,
  Download,
  ArrowDown,
  Equal,
} from "lucide-react";

/* ──────────────────────────────────────────────────────────────────────────
 * Graphical Abstract — Transdermal estradiol (tE2) vs standard ADT.
 * REAL data as submitted to 81º CBC / WCC 2026, PROSPERO CRD420261381840.
 * Evidence base: 3 independent trial entities (PATCH/STAMPEDE, SPCG-5,
 * FinnProstate), total n = 3,053. Inside the white artboard fixed colors are OK.
 * Nothing here is invented — every number maps to the submitted abstract.
 * ────────────────────────────────────────────────────────────────────────── */

type Tone = "good" | "neutral";
type TrendK = "down" | "flat";

interface Tile {
  key: string;
  label: string;
  sub: string;
  value: string;
  caption: string;
  trend: TrendK;
  tone: Tone;
  icon: React.ReactNode;
}

const TILES: Tile[] = [
  {
    key: "frac",
    label: "Skeletal",
    sub: "Clinical fractures (10-yr)",
    value: "RR 0.49",
    caption: "−51% · NNT 19",
    trend: "down",
    tone: "good",
    icon: <Bone size={18} strokeWidth={1.9} />,
  },
  {
    key: "flush",
    label: "Vasomotor",
    sub: "Hot flushes",
    value: "RR 0.40",
    caption: "[0.35, 0.46]",
    trend: "down",
    tone: "good",
    icon: <Flame size={18} strokeWidth={1.9} />,
  },
  {
    key: "os",
    label: "Survival",
    sub: "Overall survival",
    value: "HR 0.99",
    caption: "comparable [0.69, 1.43]",
    trend: "flat",
    tone: "neutral",
    icon: <Activity size={18} strokeWidth={1.9} />,
  },
  {
    key: "cvm",
    label: "CV safety",
    sub: "Cardiovascular mortality",
    value: "RR 1.18",
    caption: "inconclusive · I² 63.5%",
    trend: "flat",
    tone: "neutral",
    icon: <HeartPulse size={18} strokeWidth={1.9} />,
  },
];

const PALETTES = [
  { name: "Clinical Blue", a: "#2E5FA3", b: "#5B8FCF" },
  { name: "Cardio", a: "#2E8B57", b: "#818CF8" },
  { name: "Warm", a: "#B45309", b: "#FBBF24" },
];

const TEMPLATES = ["Flow", "Split", "Stacked"];

/* ── The designed artboard (white canvas → fixed colors allowed) ───────────── */
function Artboard({ accent, accent2 }: { accent: string; accent2: string }) {
  return (
    <div
      style={{
        width: 720,
        height: 460,
        background: "#ffffff",
        borderRadius: 14,
        boxShadow: "0 10px 40px rgba(15,23,42,0.18), 0 2px 8px rgba(15,23,42,0.08)",
        border: "1px solid rgba(15,23,42,0.06)",
        overflow: "hidden",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
      }}
    >
      {/* accent top rule */}
      <div style={{ height: 6, background: `linear-gradient(90deg, ${accent} 0%, ${accent2} 100%)` }} />

      {/* Header */}
      <div style={{ padding: "18px 28px 10px" }}>
        <div
          style={{
            fontSize: 9,
            letterSpacing: 1.4,
            fontWeight: 700,
            textTransform: "uppercase",
            color: accent,
          }}
        >
          Systematic Review &amp; Meta-analysis · Cardio-oncology
        </div>
        <div
          style={{
            fontSize: 18,
            fontWeight: 800,
            lineHeight: 1.2,
            color: "#0f1f33",
            marginTop: 6,
            maxWidth: 600,
          }}
        >
          Transdermal Estradiol as an Integrated Cardio-Oncological Strategy in
          Prostate Cancer
        </div>
        <div style={{ fontSize: 10, color: "#5b6675", marginTop: 6 }}>
          F. Damasceno de Souza, M. Milet de Oliveira Regis Vasconcelos, B. Alkan,
          I. Feyissa, R. Sobral Neves, K. Eskandar · Meta-Analysis Academy
        </div>
      </div>

      {/* PICO flow */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          padding: "4px 28px 14px",
        }}
      >
        <PicoBox
          title="Prostate cancer"
          sub="men on ADT"
          tone="#334155"
          bg="#f1f5f9"
          glyph={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="7" r="4" />
              <path d="M5.5 21a6.5 6.5 0 0 1 13 0" />
            </svg>
          }
        />
        <FlowArrow color={accent} />
        <PicoBox
          title="Non-oral estradiol"
          sub="tE2 (transdermal)"
          tone="#fff"
          bg={accent}
          glyph={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="6" width="16" height="12" rx="3" />
              <path d="M9 12h6M12 9v6" />
            </svg>
          }
        />
        <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 600, margin: "0 2px" }}>vs</span>
        <PicoBox
          title="Standard ADT"
          sub="comparator"
          tone="#475569"
          bg="#e2e8f0"
          glyph={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="m8 12 3 3 5-6" />
            </svg>
          }
        />
      </div>

      {/* Outcome tiles */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 12,
          padding: "0 28px",
          flex: 1,
        }}
      >
        {TILES.map((t) => {
          const green = "#2E8B57";
          const neutral = "#64748b";
          const c = t.tone === "good" ? green : neutral;
          const TrendIcon = t.trend === "down" ? ArrowDown : Equal;
          return (
            <div
              key={t.key}
              style={{
                border: `1px solid ${c}33`,
                background: `${c}0d`,
                borderRadius: 10,
                padding: "12px 12px 10px",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ color: c, display: "flex" }}>{t.icon}</span>
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    background: `${c}1f`,
                    color: c,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <TrendIcon size={13} strokeWidth={2.6} />
                </span>
              </div>
              <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: "#94a3b8" }}>
                {t.label}
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#0f1f33", lineHeight: 1 }}>{t.value}</div>
              <div style={{ fontSize: 9.5, color: "#5b6675" }}>{t.sub}</div>
              <div style={{ fontSize: 9, color: c, fontWeight: 700 }}>
                {t.tone === "good" ? `favors tE2 · ${t.caption}` : t.caption}
              </div>
            </div>
          );
        })}
      </div>

      {/* Trade-off note */}
      <div style={{ padding: "10px 28px 0", display: "flex", alignItems: "center", gap: 8 }}>
        <span
          style={{
            fontSize: 8.5,
            fontWeight: 700,
            letterSpacing: 0.4,
            textTransform: "uppercase",
            color: "#B45309",
            background: "#fef3c7",
            border: "1px solid #fcd9a3",
            borderRadius: 5,
            padding: "3px 7px",
          }}
        >
          Main trade-off
        </span>
        <span style={{ fontSize: 9.5, color: "#5b6675" }}>
          Gynecomastia RR 2.12 [0.94, 4.78] · metabolic profile improved (fasting
          glucose &amp; cholesterol)
        </span>
      </div>

      {/* Footer */}
      <div
        style={{
          marginTop: 10,
          padding: "9px 28px",
          borderTop: "1px solid #eef2f7",
          background: "#f8fafc",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span style={{ fontSize: 9.5, color: "#64748b", fontWeight: 500 }}>
          3 trial entities · n = 3,053 · PRISMA 2020 · PROSPERO CRD420261381840
        </span>
        <span style={{ fontSize: 9.5, color: accent, fontWeight: 800, letterSpacing: 0.5 }}>
          Dama Evidence
        </span>
      </div>
    </div>
  );
}

function PicoBox({
  title,
  sub,
  tone,
  bg,
  glyph,
}: {
  title: string;
  sub: string;
  tone: string;
  bg: string;
  glyph: React.ReactNode;
}) {
  return (
    <div
      style={{
        background: bg,
        borderRadius: 10,
        padding: "10px 14px",
        display: "flex",
        alignItems: "center",
        gap: 9,
        minWidth: 150,
        border: bg.startsWith("#f") || bg.startsWith("#e") ? "1px solid rgba(15,23,42,0.06)" : "none",
      }}
    >
      <span style={{ display: "flex", flexShrink: 0 }}>{glyph}</span>
      <div>
        <div style={{ fontSize: 11.5, fontWeight: 800, color: tone, lineHeight: 1.15 }}>{title}</div>
        <div style={{ fontSize: 9, color: tone === "#fff" ? "rgba(255,255,255,0.78)" : "#94a3b8" }}>{sub}</div>
      </div>
    </div>
  );
}

function FlowArrow({ color }: { color: string }) {
  return (
    <svg width="34" height="20" viewBox="0 0 34 20" fill="none">
      <path d="M2 10h26" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
      <path d="m25 4 7 6-7 6" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export default function GraphicalAbstractPage() {
  const [palette, setPalette] = useState(0);
  const [template, setTemplate] = useState(0);
  const pal = PALETTES[palette];

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Topbar */}
      <div
        className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="text-sm font-semibold tracking-tight">Graphical Abstract</div>
        <span className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
          tE2 vs ADT · one-panel visual · journal &amp; social-ready
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-[860px] mx-auto flex flex-col items-center gap-5">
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

            {/* Palette */}
            <div className="flex items-center gap-1.5">
              <Palette size={14} style={{ color: "rgba(var(--ink),0.4)" }} />
              {PALETTES.map((p, i) => (
                <button
                  key={p.name}
                  onClick={() => setPalette(i)}
                  title={p.name}
                  className="rounded-full border-0 transition-all"
                  style={{
                    width: 20,
                    height: 20,
                    background: `linear-gradient(135deg, ${p.a}, ${p.b})`,
                    outline: palette === i ? "2px solid var(--bg-base)" : "none",
                    boxShadow: palette === i ? `0 0 0 2px ${p.a}` : "none",
                    cursor: "pointer",
                  }}
                />
              ))}
            </div>

            <div className="flex-1" />

            <button
              className="text-[11px] px-2.5 py-1 rounded-md flex items-center gap-1.5 border-0"
              style={{ background: "rgba(129,140,248,0.14)", color: "#818CF8", fontWeight: 600 }}
            >
              <Sparkles size={13} /> Regenerate with AI
            </button>
            <button
              className="text-[11px] px-2.5 py-1 rounded-md flex items-center gap-1.5 border-0"
              style={{ background: "rgba(46,139,87,0.14)", color: "#2E8B57", fontWeight: 600 }}
            >
              <Download size={13} /> PNG
            </button>
            <button
              className="text-[11px] px-2.5 py-1 rounded-md flex items-center gap-1.5 border-0"
              style={{ background: "rgba(46,95,163,0.12)", color: "#5B8FCF", fontWeight: 600 }}
            >
              <Download size={13} /> SVG
            </button>
          </div>

          {/* The artboard */}
          <Artboard accent={pal.a} accent2={pal.b} />

          {/* Template thumbnails */}
          <div className="w-full">
            <div
              className="text-[11px] font-semibold uppercase tracking-wider mb-2"
              style={{ color: "rgba(var(--ink),0.3)" }}
            >
              Layouts
            </div>
            <div className="grid grid-cols-3 gap-3">
              {TEMPLATES.map((t, i) => (
                <button
                  key={t}
                  onClick={() => setTemplate(i)}
                  className="rounded-lg p-2 text-left border-0 transition-all"
                  style={{
                    background: "var(--bg-card)",
                    border:
                      template === i
                        ? "1px solid rgba(46,95,163,0.5)"
                        : "1px solid rgba(var(--ink),0.07)",
                    boxShadow: template === i ? "0 0 0 1px rgba(46,95,163,0.3)" : "none",
                    cursor: "pointer",
                  }}
                >
                  <ThumbSvg variant={i} accent={pal.a} accent2={pal.b} />
                  <div
                    className="text-[11px] font-semibold mt-1.5"
                    style={{ color: template === i ? "#5B8FCF" : "rgba(var(--ink),0.6)" }}
                  >
                    {t}
                  </div>
                  <div className="text-[10px]" style={{ color: "rgba(var(--ink),0.35)" }}>
                    {["PICO → 4 outcomes", "title left · tiles right", "vertical narrative"][i]}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Tiny layout preview thumbnails (on a white mini-canvas) */
function ThumbSvg({ variant, accent, accent2 }: { variant: number; accent: string; accent2: string }) {
  return (
    <svg viewBox="0 0 160 100" style={{ width: "100%", borderRadius: 6, background: "#fff", display: "block" }}>
      <rect x="0" y="0" width="160" height="100" rx="6" fill="#fff" stroke="rgba(15,23,42,0.08)" />
      <rect x="0" y="0" width="160" height="4" rx="2" fill={accent} />
      {variant === 0 && (
        <>
          <rect x="10" y="12" width="90" height="6" rx="2" fill="#0f1f33" opacity="0.8" />
          <rect x="10" y="22" width="120" height="3" rx="1.5" fill="#94a3b8" />
          <rect x="14" y="36" width="34" height="16" rx="3" fill="#e2e8f0" />
          <path d="M50 44h14" stroke={accent} strokeWidth="2" />
          <rect x="66" y="36" width="34" height="16" rx="3" fill={accent} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={12 + i * 35} y="64" width="30" height="26" rx="3" fill={`${accent2}22`} stroke={`${accent2}55`} />
          ))}
        </>
      )}
      {variant === 1 && (
        <>
          <rect x="10" y="12" width="64" height="6" rx="2" fill="#0f1f33" opacity="0.8" />
          <rect x="10" y="24" width="58" height="3" rx="1.5" fill="#94a3b8" />
          <rect x="10" y="34" width="60" height="14" rx="3" fill={accent} />
          <rect x="10" y="54" width="60" height="14" rx="3" fill="#e2e8f0" />
          {[0, 1].map((r) =>
            [0, 1].map((c) => (
              <rect key={`${r}${c}`} x={84 + c * 36} y={14 + r * 40} width="32" height="34" rx="3" fill={`${accent2}22`} stroke={`${accent2}55`} />
            ))
          )}
        </>
      )}
      {variant === 2 && (
        <>
          <rect x="20" y="10" width="120" height="6" rx="2" fill="#0f1f33" opacity="0.8" />
          <rect x="60" y="22" width="40" height="12" rx="3" fill={accent} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x="24" y={40 + i * 14} width="112" height="10" rx="3" fill={`${accent2}22`} stroke={`${accent2}55`} />
          ))}
        </>
      )}
    </svg>
  );
}
