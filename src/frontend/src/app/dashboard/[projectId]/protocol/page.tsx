"use client";

import {
  Pencil,
  ExternalLink,
  Check,
  ShieldCheck,
  FileText,
} from "lucide-react";

/* ──────────────────────────────────────────────────────────────────────────
 * Protocol & Team — meta-analysis tE2 vs ADT in prostate cancer.
 * PROSPERO CRD420261381840. Demo data (frontend-only, no API calls).
 * ────────────────────────────────────────────────────────────────────────── */

const PROJECT_TITLE =
  "Transdermal Estradiol as an Integrated Cardio-Oncological Strategy in Prostate Cancer: A Quantitative Synthesis of Skeletal, Metabolic, and Vasomotor Benefits";

/* ── PICOTT ─────────────────────────────────────────────────────────────────── */
const PICOTT: { key: string; label: string; color: string; text: string }[] = [
  {
    key: "P",
    label: "Population",
    color: "#5B8FCF",
    text: "Men with prostate cancer on androgen deprivation therapy (ADT).",
  },
  {
    key: "I",
    label: "Intervention",
    color: "#818CF8",
    text: "Transdermal estradiol (tE2) — estrogen patch / gel.",
  },
  {
    key: "C",
    label: "Comparator",
    color: "#FBBF24",
    text: "Conventional ADT (LHRH analogues / surgical castration).",
  },
  {
    key: "O",
    label: "Outcomes",
    color: "#2E8B57",
    text: "Skeletal (lumbar-spine BMD, clinical fractures); metabolic (LDL/HDL, fasting glucose/insulin, body composition); vasomotor (hot flushes); CV safety (venous thromboembolism).",
  },
  {
    key: "T",
    label: "Type of study",
    color: "#F472B6",
    text: "Randomized controlled trials (RCT) and cohort studies; timeframe ≥ 6 months of follow-up.",
  },
];

/* ── Eligibility ────────────────────────────────────────────────────────────── */
const INCLUSION: string[] = [
  "Adult men with histologically confirmed prostate cancer on ADT.",
  "Intervention arm receiving transdermal estradiol (patch or gel).",
  "Comparator on conventional ADT (LHRH analogue or surgical castration).",
  "Randomized controlled trial or cohort design.",
  "Follow-up of at least 6 months.",
  "Reports at least one extractable skeletal, metabolic, vasomotor or CV-safety outcome.",
];

const EXCLUSION: string[] = [
  "Wrong population (non-prostate malignancy or no ADT).",
  "No conventional-ADT comparator arm.",
  "Preclinical, in-vitro or animal studies.",
  "Follow-up shorter than 6 months.",
  "No extractable quantitative outcome (narrative / editorial only).",
  "Duplicate report of an already-included cohort.",
];

/* ── Databases ──────────────────────────────────────────────────────────────── */
const DATABASES: { name: string; note: string }[] = [
  { name: "PubMed", note: "MEDLINE — MeSH + free text" },
  { name: "Embase", note: "Emtree + free text" },
  { name: "Cochrane CENTRAL", note: "controlled trials register" },
  { name: "LILACS", note: "Latin-American literature" },
  { name: "ClinicalTrials.gov", note: "trial registry — grey literature" },
];

const BOOLEAN_QUERY = `("Prostatic Neoplasms"[Mesh] OR "prostate cancer"[tiab])
  AND ("Androgen Antagonists"[Mesh] OR "androgen deprivation"[tiab]
       OR ADT[tiab] OR "LHRH"[tiab] OR castration[tiab])
  AND ("Estradiol"[Mesh] OR "transdermal estradiol"[tiab]
       OR "estrogen patch"[tiab] OR "oestrogen patch"[tiab] OR tE2[tiab])
  AND (random*[tiab] OR cohort[tiab] OR trial[tiab])
Filters: Humans; English/Portuguese/Spanish; 1995/01/01–2026/05/31`;

/* ── Team ───────────────────────────────────────────────────────────────────── */
type Member = {
  name: string;
  role: string;
  status: "active" | "pending";
  screened: number; // %
  lead?: boolean;
};

const TEAM: Member[] = [
  { name: "Fernanda Damasceno de Souza", role: "Lead · First author", status: "active", screened: 100, lead: true },
  { name: "Karine Eskandar", role: "Reviewer 1", status: "active", screened: 96 },
  { name: "Mariana Milet de Oliveira Regis Vasconcelos", role: "Reviewer 2", status: "active", screened: 88 },
  { name: "Begüm Alkan", role: "Arbiter / third reviewer", status: "active", screened: 41 },
  { name: "Ibrahim Feyissa", role: "Data extraction", status: "pending", screened: 0 },
  { name: "Rodrigo Bartolomeu Sobral Neves", role: "Statistical reviewer", status: "pending", screened: 0 },
];

const initials = (n: string) =>
  n
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const AVATAR_COLORS = ["#5B8FCF", "#818CF8", "#2E8B57", "#F472B6", "#FBBF24", "#2E5FA3"];

/* ── Metadata ───────────────────────────────────────────────────────────────── */
const META: { k: string; v: string }[] = [
  { k: "PROSPERO", v: "CRD420261381840" },
  { k: "Registration date", v: "May 30, 2026" },
  { k: "Last search", v: "May 2026" },
  { k: "Reviewers", v: "2 + arbiter" },
  { k: "Blinding", v: "Double-blind" },
  { k: "Status", v: "Screening" },
];

/* ── Small bits ─────────────────────────────────────────────────────────────── */
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="text-xs font-semibold uppercase tracking-wider"
      style={{ color: "rgba(var(--ink),0.3)" }}
    >
      {children}
    </div>
  );
}

function EditButton() {
  return (
    <button
      className="flex-shrink-0 rounded p-1 transition-all border-0"
      style={{ background: "rgba(var(--ink),0.04)", color: "rgba(var(--ink),0.35)" }}
      title="Edit"
    >
      <Pencil size={11} />
    </button>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────────── */
export default function ProtocolPage() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Topbar */}
      <div
        className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="text-sm font-semibold tracking-tight">Protocol &amp; Team</div>
        <span className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
          PICOTT · PROSPERO registration · reviewers and roles
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-[820px] mx-auto flex flex-col gap-4">

          {/* Project title */}
          <div>
            <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: "rgba(var(--ink),0.3)" }}>
              Systematic review &amp; meta-analysis
            </div>
            <h1 className="text-sm font-semibold leading-snug" style={{ color: "rgba(var(--ink),0.9)" }}>
              {PROJECT_TITLE}
            </h1>
          </div>

          {/* 1 — PROSPERO registration card */}
          <div
            className="rounded-lg p-4"
            style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
          >
            <div className="flex items-center justify-between mb-3">
              <SectionLabel>Protocol registration</SectionLabel>
              <span
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1"
                style={{ background: "rgba(46,139,87,0.15)", color: "#2E8B57" }}
              >
                <ShieldCheck size={11} /> Registered
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10px]" style={{ color: "rgba(var(--ink),0.4)" }}>PROSPERO ID</div>
                <div className="text-sm font-bold font-mono" style={{ color: "rgba(var(--ink),0.85)" }}>
                  CRD420261381840
                </div>
              </div>
              <div>
                <div className="text-[10px]" style={{ color: "rgba(var(--ink),0.4)" }}>Registration date</div>
                <div className="text-sm font-semibold" style={{ color: "rgba(var(--ink),0.7)" }}>May 30, 2026</div>
              </div>
              <div>
                <div className="text-[10px]" style={{ color: "rgba(var(--ink),0.4)" }}>Target journal</div>
                <div className="text-sm font-semibold" style={{ color: "rgba(var(--ink),0.7)" }}>
                  BMC Medical Research Methodology
                </div>
              </div>
              <div>
                <div className="text-[10px]" style={{ color: "rgba(var(--ink),0.4)" }}>Inter-rater agreement</div>
                <div className="text-sm font-semibold" style={{ color: "rgba(var(--ink),0.7)" }}>κ = 0.82</div>
              </div>
            </div>
            <a
              href="#"
              className="inline-flex items-center gap-1.5 mt-3 text-xs font-semibold px-3 py-1.5 rounded-md transition-all"
              style={{ background: "rgba(46,95,163,0.12)", color: "#5B8FCF", border: "1px solid rgba(46,95,163,0.3)" }}
            >
              View on PROSPERO <ExternalLink size={12} />
            </a>
          </div>

          {/* 2 — PICOTT block */}
          <div
            className="rounded-lg p-4"
            style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
          >
            <div className="flex items-center justify-between mb-3">
              <SectionLabel>PICOTT question</SectionLabel>
              <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.3)" }}>structured</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {PICOTT.map((p) => (
                <div
                  key={p.key}
                  className="flex items-start gap-3 rounded-md px-2.5 py-2"
                  style={{ background: "rgba(var(--ink),0.03)" }}
                >
                  <span
                    className="flex-shrink-0 flex items-center justify-center text-[11px] font-bold rounded"
                    style={{ width: 22, height: 22, background: `${p.color}22`, color: p.color }}
                  >
                    {p.key}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: p.color }}>
                      {p.label}
                    </div>
                    <div className="text-xs mt-0.5" style={{ color: "rgba(var(--ink),0.6)", lineHeight: 1.5 }}>
                      {p.text}
                    </div>
                  </div>
                  <EditButton />
                </div>
              ))}
            </div>
          </div>

          {/* 3 — Eligibility criteria */}
          <div
            className="rounded-lg p-4"
            style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
          >
            <SectionLabel>Eligibility criteria</SectionLabel>
            <div className="grid grid-cols-2 gap-4 mt-3">
              <div>
                <div className="flex items-center gap-1.5 mb-2 text-[11px] font-semibold" style={{ color: "#2E8B57" }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#2E8B57", display: "inline-block" }} />
                  Inclusion
                </div>
                <ul className="flex flex-col gap-1.5">
                  {INCLUSION.map((c, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs" style={{ color: "rgba(var(--ink),0.6)", lineHeight: 1.5 }}>
                      <span style={{ color: "#2E8B57", flexShrink: 0 }}>+</span>
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-2 text-[11px] font-semibold" style={{ color: "#F87171" }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#F87171", display: "inline-block" }} />
                  Exclusion
                </div>
                <ul className="flex flex-col gap-1.5">
                  {EXCLUSION.map((c, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs" style={{ color: "rgba(var(--ink),0.6)", lineHeight: 1.5 }}>
                      <span style={{ color: "#F87171", flexShrink: 0 }}>−</span>
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* 4 — Search strategy */}
          <div
            className="rounded-lg p-4"
            style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
          >
            <div className="flex items-center justify-between mb-3">
              <SectionLabel>Search strategy</SectionLabel>
              <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.3)" }}>
                last search · May 2026
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 mb-3">
              {DATABASES.map((db) => (
                <div
                  key={db.name}
                  className="flex items-center gap-2 rounded-md px-2.5 py-2"
                  style={{ background: "rgba(var(--ink),0.03)" }}
                >
                  <span
                    className="flex-shrink-0 flex items-center justify-center rounded-full"
                    style={{ width: 16, height: 16, background: "rgba(46,139,87,0.15)", color: "#2E8B57" }}
                  >
                    <Check size={11} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold" style={{ color: "rgba(var(--ink),0.7)" }}>{db.name}</div>
                    <div className="text-[10px] truncate" style={{ color: "rgba(var(--ink),0.4)" }}>{db.note}</div>
                  </div>
                </div>
              ))}
            </div>

            <div
              className="rounded-md overflow-hidden"
              style={{ background: "var(--bg-surface)", border: "1px solid rgba(var(--ink),0.06)" }}
            >
              <div
                className="flex items-center justify-between px-3 py-1.5"
                style={{ borderBottom: "1px solid rgba(var(--ink),0.06)" }}
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "rgba(var(--ink),0.4)" }}>
                  Sample query · PubMed
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: "rgba(46,95,163,0.15)", color: "#5B8FCF" }}>
                  copy
                </span>
              </div>
              <pre
                className="px-3 py-3 overflow-x-auto"
                style={{ fontSize: 10.5, lineHeight: 1.6, color: "rgba(var(--ink),0.6)", fontFamily: "ui-monospace, monospace" }}
              >
{BOOLEAN_QUERY}
              </pre>
            </div>
          </div>

          {/* 5 — Team */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <SectionLabel>Team &amp; roles</SectionLabel>
              <span className="text-[11px]" style={{ color: "rgba(var(--ink),0.3)" }}>
                {TEAM.length} members · Meta-Analysis Academy
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {TEAM.map((m, i) => {
                const c = AVATAR_COLORS[i % AVATAR_COLORS.length];
                const active = m.status === "active";
                return (
                  <div
                    key={m.name}
                    className="rounded-lg p-3"
                    style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex-shrink-0 flex items-center justify-center text-[11px] font-bold rounded-full"
                        style={{ width: 32, height: 32, background: `${c}22`, color: c }}
                      >
                        {initials(m.name)}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold truncate" style={{ color: "rgba(var(--ink),0.85)" }}>
                            {m.name}
                          </span>
                          {m.lead && (
                            <span
                              className="text-[8px] font-bold px-1.5 py-0.5 rounded flex-shrink-0"
                              style={{ background: "rgba(91,143,207,0.15)", color: "#5B8FCF" }}
                            >
                              LEAD
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] truncate" style={{ color: "rgba(var(--ink),0.4)" }}>{m.role}</div>
                      </div>
                      <span
                        className="flex-shrink-0 flex items-center gap-1 text-[9px] font-semibold"
                        style={{ color: active ? "#2E8B57" : "#FBBF24" }}
                      >
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            background: active ? "#2E8B57" : "#FBBF24",
                            display: "inline-block",
                          }}
                        />
                        {active ? "active" : "pending"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-2.5">
                      <div
                        className="flex-1 h-1.5 rounded-full overflow-hidden"
                        style={{ background: "rgba(var(--ink),0.08)" }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${m.screened}%`, background: active ? "#5B8FCF" : "rgba(var(--ink),0.2)" }}
                        />
                      </div>
                      <span className="text-[10px] flex-shrink-0" style={{ color: "rgba(var(--ink),0.4)", width: 64, textAlign: "right" }}>
                        {m.screened}% screened
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 6 — Metadata grid */}
          <div
            className="rounded-lg p-4"
            style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
          >
            <div className="flex items-center gap-2 mb-3">
              <FileText size={13} style={{ color: "rgba(var(--ink),0.3)" }} />
              <SectionLabel>Protocol metadata</SectionLabel>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {META.map((m) => (
                <div key={m.k}>
                  <div className="text-[10px] uppercase tracking-wide" style={{ color: "rgba(var(--ink),0.3)" }}>
                    {m.k}
                  </div>
                  <div className="text-xs font-semibold mt-0.5" style={{ color: "rgba(var(--ink),0.7)" }}>
                    {m.v}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
