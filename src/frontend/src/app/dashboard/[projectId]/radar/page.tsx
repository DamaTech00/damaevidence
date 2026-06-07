"use client";

import { useState } from "react";

/* ── Áreas e cores ─────────────────────────────────────────────────────────── */
const AREAS = ["All", "Cardiology", "Cardio-oncology", "Urology"] as const;
type Area = (typeof AREAS)[number];

const AREA_COLOR: Record<string, string> = {
  Cardiology: "#E0567A",
  "Cardio-oncology": "#818CF8",
  Urology: "#2E8B57",
};

/* ── Dados de exemplo (cruzam com o tema cardio-oncológico + próstata) ──────── */
type Urgency = "urgent" | "high" | "med" | "ok";
const URG_COLOR: Record<Urgency, string> = {
  urgent: "#F87171",
  high: "#FB923C",
  med: "#FBBF24",
  ok: "#5B8FCF",
};

const CONGRESSES: {
  name: string; org: string; areas: Area[]; deadline: string; daysLeft: number; urg: Urgency; match: number; cfm?: boolean;
}[] = [
  { name: "IC-OS Annual Conference", org: "Int'l Cardio-Oncology Society", areas: ["Cardio-oncology", "Cardiology"], deadline: "Feb 28, 2026", daysLeft: 22, urg: "high", match: 95, cfm: true },
  { name: "ESC Congress", org: "European Society of Cardiology", areas: ["Cardiology", "Cardio-oncology"], deadline: "Feb 14, 2026", daysLeft: 8, urg: "urgent", match: 84, cfm: true },
  { name: "ASCO GU — Genitourinary Cancers Symposium", org: "ASCO · ASTRO · SUO", areas: ["Cardio-oncology", "Urology"], deadline: "Sep 12, 2026", daysLeft: 98, urg: "ok", match: 92 },
  { name: "EAU Congress", org: "European Association of Urology", areas: ["Urology"], deadline: "Nov 1, 2026", daysLeft: 148, urg: "ok", match: 80 },
  { name: "Brazilian Congress of Cardiology", org: "Brazilian Society of Cardiology (SBC)", areas: ["Cardiology"], deadline: "Jun 30, 2026", daysLeft: 24, urg: "med", match: 71, cfm: true },
  { name: "AUA Annual Meeting", org: "American Urological Association", areas: ["Urology"], deadline: "Dec 5, 2026", daysLeft: 182, urg: "ok", match: 78 },
];

const JOURNALS: {
  name: string; publisher: string; areas: Area[]; qualis: string; impact: number; oa: string; match: number;
}[] = [
  { name: "JACC: CardioOncology", publisher: "American College of Cardiology", areas: ["Cardio-oncology", "Cardiology"], qualis: "A1", impact: 12.4, oa: "hybrid", match: 93 },
  { name: "Cardio-Oncology", publisher: "BMC", areas: ["Cardio-oncology"], qualis: "A2", impact: 3.2, oa: "full OA", match: 90 },
  { name: "European Urology", publisher: "EAU · Elsevier", areas: ["Urology"], qualis: "A1", impact: 24.3, oa: "hybrid", match: 86 },
  { name: "The Lancet Oncology", publisher: "Elsevier", areas: ["Cardio-oncology", "Urology"], qualis: "A1", impact: 51.1, oa: "hybrid", match: 82 },
  { name: "Arquivos Brasileiros de Cardiologia", publisher: "SBC", areas: ["Cardiology"], qualis: "A2", impact: 1.9, oa: "full OA", match: 66 },
  { name: "International Braz J Urol", publisher: "Brazilian Soc. of Urology", areas: ["Urology"], qualis: "B1", impact: 2.7, oa: "full OA", match: 64 },
];

const FACTORS = [
  { label: "Estimated evidence volume", pct: 82, note: "~24 eligible studies" },
  { label: "Novelty (gap in the literature)", pct: 74, note: "few recent SRs" },
  { label: "Data availability", pct: 88, note: "well-reported outcomes" },
  { label: "Alignment with your profile", pct: 90, note: "cardio-oncology + EBM" },
];

/* ── Componentes ───────────────────────────────────────────────────────────── */
function AreaTag({ a }: { a: Area }) {
  const c = AREA_COLOR[a] ?? "#5B8FCF";
  return (
    <span
      className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full"
      style={{ background: `${c}22`, color: c }}
    >
      {a}
    </span>
  );
}

function MatchBar({ v }: { v: number }) {
  const c = v >= 85 ? "#2E8B57" : "#5B8FCF";
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-14 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(var(--ink),0.08)" }}>
        <div className="h-full rounded-full" style={{ width: `${v}%`, background: c }} />
      </div>
      <span className="text-[11px] font-bold" style={{ color: c, width: 30, textAlign: "right" }}>{v}%</span>
    </div>
  );
}

export default function RadarPage() {
  const [area, setArea] = useState<Area>("All");
  const inArea = (areas: Area[]) => area === "All" || areas.includes(area);
  const congs = CONGRESSES.filter((c) => inArea(c.areas)).sort((a, b) => b.match - a.match);
  const jours = JOURNALS.filter((j) => inArea(j.areas)).sort((a, b) => b.match - a.match);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Topbar */}
      <div
        className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="text-sm font-semibold tracking-tight">Dissemination Radar</div>
        <span className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
          where to present and publish — matched to your topic
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-[920px] mx-auto flex flex-col gap-4">

          {/* Sugestão da IA */}
          <div
            className="rounded-lg px-4 py-3 text-xs"
            style={{ background: "rgba(46,95,163,0.07)", borderLeft: "2px solid rgba(46,95,163,0.4)", color: "rgba(var(--ink),0.6)", lineHeight: 1.6 }}
          >
            <span style={{ color: "#5B8FCF", fontWeight: 600 }}>✦ AI suggestion · </span>
            your topic sits at the intersection of <strong>cardio-oncology × urology</strong>. For clinical impact,
            prioritize <strong>JACC: CardioOncology</strong> (93% match) and the <strong>IC-OS</strong> conference;
            for national reach with <strong>CFM</strong> accreditation, consider the <strong>SBC Congress</strong>.
          </div>

          {/* Filtro por área */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] uppercase tracking-wider mr-1" style={{ color: "rgba(var(--ink),0.3)" }}>
              Area
            </span>
            {AREAS.map((a) => {
              const active = area === a;
              const c = a === "All" ? "#5B8FCF" : AREA_COLOR[a];
              return (
                <button
                  key={a}
                  onClick={() => setArea(a)}
                  className="text-xs px-3 py-1 rounded-full transition-all border-0"
                  style={{
                    background: active ? `${c}22` : "rgba(var(--ink),0.05)",
                    color: active ? c : "rgba(var(--ink),0.5)",
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {a}
                </button>
              );
            })}
          </div>

          {/* Viabilidade */}
          <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
            <div className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "rgba(var(--ink),0.3)" }}>
              Feasibility test
            </div>
            <div className="flex gap-4 items-center">
              <div className="flex-shrink-0 text-center px-4 py-2 rounded-lg" style={{ background: "rgba(46,139,87,0.1)", border: "1px solid rgba(46,139,87,0.3)" }}>
                <div className="text-2xl font-bold" style={{ color: "#2E8B57" }}>78</div>
                <div className="text-[10px]" style={{ color: "rgba(var(--ink),0.4)" }}>feasibility</div>
              </div>
              <div className="flex-1 flex flex-col gap-1.5">
                {FACTORS.map((f) => (
                  <div key={f.label} className="flex items-center gap-2">
                    <span className="text-[11px] flex-shrink-0" style={{ color: "rgba(var(--ink),0.6)", width: 168 }}>{f.label}</span>
                    <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(var(--ink),0.08)" }}>
                      <div className="h-full rounded-full" style={{ width: `${f.pct}%`, background: "#5B8FCF" }} />
                    </div>
                    <span className="text-[10px] flex-shrink-0" style={{ color: "rgba(var(--ink),0.35)", width: 120 }}>{f.note}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Congressos */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>
                Conferences {area !== "All" && <span style={{ color: AREA_COLOR[area] }}>· {area}</span>}
              </div>
              <span className="text-[11px]" style={{ color: "rgba(var(--ink),0.3)" }}>{congs.length} events</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {congs.map((c) => (
                <div key={c.name} className="rounded-lg p-3 transition-all" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold leading-snug" style={{ color: "rgba(var(--ink),0.85)" }}>{c.name}</span>
                    {c.cfm && (
                      <span className="text-[8px] font-bold px-1.5 py-0.5 rounded flex-shrink-0" style={{ background: "rgba(46,139,87,0.15)", color: "#2E8B57" }}>CFM</span>
                    )}
                  </div>
                  <div className="text-[10px] mb-2" style={{ color: "rgba(var(--ink),0.4)" }}>{c.org}</div>
                  <div className="flex gap-1 mb-2.5 flex-wrap">
                    {c.areas.map((a) => <AreaTag key={a} a={a} />)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] flex items-center gap-1" style={{ color: URG_COLOR[c.urg] }}>
                      <span style={{ width: 5, height: 5, borderRadius: "50%", background: URG_COLOR[c.urg], display: "inline-block" }} />
                      {c.deadline} · {c.daysLeft}d
                    </span>
                    <MatchBar v={c.match} />
                  </div>
                </div>
              ))}
              {congs.length === 0 && (
                <div className="text-xs col-span-2 py-6 text-center" style={{ color: "rgba(var(--ink),0.3)" }}>
                  No conferences in this area.
                </div>
              )}
            </div>
          </div>

          {/* Revistas */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.3)" }}>
                Journals {area !== "All" && <span style={{ color: AREA_COLOR[area] }}>· {area}</span>}
              </div>
              <span className="text-[11px]" style={{ color: "rgba(var(--ink),0.3)" }}>{jours.length} journals</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {jours.map((j) => (
                <div key={j.name} className="rounded-lg p-3 transition-all" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold leading-snug" style={{ color: "rgba(var(--ink),0.85)" }}>{j.name}</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded flex-shrink-0" style={{ background: j.qualis.startsWith("A") ? "rgba(46,139,87,0.15)" : "rgba(91,143,207,0.15)", color: j.qualis.startsWith("A") ? "#2E8B57" : "#5B8FCF" }}>
                      Qualis {j.qualis}
                    </span>
                  </div>
                  <div className="text-[10px] mb-2" style={{ color: "rgba(var(--ink),0.4)" }}>{j.publisher}</div>
                  <div className="flex gap-1 mb-2.5 flex-wrap">
                    {j.areas.map((a) => <AreaTag key={a} a={a} />)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.45)" }}>
                      IF {j.impact.toFixed(1)} · {j.oa}
                    </span>
                    <MatchBar v={j.match} />
                  </div>
                </div>
              ))}
              {jours.length === 0 && (
                <div className="text-xs col-span-2 py-6 text-center" style={{ color: "rgba(var(--ink),0.3)" }}>
                  No journals in this area.
                </div>
              )}
            </div>
          </div>

          {/* Materiais (após escolher alvo) */}
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { k: "Graphical Abstract", s: "generate with AI" },
              { k: "Poster", s: "conference template" },
              { k: "LaTeX / Manuscript", s: "target format" },
            ].map((m) => (
              <div key={m.k} className="rounded-lg px-3 py-4 text-center" style={{ border: "1px dashed rgba(var(--ink),0.15)" }}>
                <div className="text-xs font-semibold" style={{ color: "rgba(var(--ink),0.55)" }}>{m.k}</div>
                <div className="text-[10px] mt-0.5" style={{ color: "rgba(var(--ink),0.3)" }}>{m.s}</div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}
