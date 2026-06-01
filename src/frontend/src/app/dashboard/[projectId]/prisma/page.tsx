"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, type PrismaReport, getAccessToken } from "@/lib/api";
import { CheckCircle, Circle, MinusCircle, Copy, Check } from "lucide-react";

export default function PrismaPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [report, setReport] = useState<PrismaReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"diagram" | "checklist" | "methods">("diagram");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.prisma.report(projectId)
      .then(setReport)
      .finally(() => setLoading(false));
  }, [projectId]);

  async function copyMethods() {
    if (!report) return;
    await navigator.clipboard.writeText(report.methods_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm"
        style={{ color: "rgba(var(--ink),0.35)" }}>
        Gerando PRISMA...
      </div>
    );
  }

  if (!report) return null;
  const { flow, checklist } = report;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Top bar */}
      <div
        className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex-1">
          <div className="text-sm font-semibold tracking-tight">PRISMA 2020</div>
          <div className="text-xs" style={{ color: "rgba(var(--ink),0.3)" }}>
            Diagrama gerado em tempo real · {flow.included.studies_included} estudos incluídos
          </div>
        </div>
        <div className="flex gap-1">
          <a
            href={`${api.prisma.svgUrl(projectId)}&download=true`}
            className="px-3 py-1.5 rounded text-xs font-medium transition-all"
            style={{ background: "rgba(var(--ink),0.07)", color: "rgba(var(--ink),0.5)" }}
          >
            ↓ SVG
          </a>
        </div>
      </div>

      {/* Tabs */}
      <div
        className="flex gap-0 flex-shrink-0 px-5"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        {(["diagram", "checklist", "methods"] as const).map((t) => {
          const labels = { diagram: "Diagrama", checklist: `Checklist (${checklist.complete}/27)`, methods: "Texto de Métodos" };
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-4 py-2.5 text-xs font-medium transition-all border-b-2 -mb-px"
              style={{
                borderColor: tab === t ? "#2E5FA3" : "transparent",
                color: tab === t ? "#5B8FCF" : "rgba(var(--ink),0.38)",
                background: "transparent",
              }}
            >
              {labels[t]}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">

        {/* ── DIAGRAM ── */}
        {tab === "diagram" && (
          <div className="flex gap-6 p-6">
            {/* SVG embed */}
            <div className="flex-1">
              <img
                src={api.prisma.svgUrl(projectId)}
                alt="PRISMA 2020 flow diagram"
                className="w-full max-w-[720px] rounded-lg"
                style={{ border: "1px solid rgba(var(--ink),0.07)" }}
              />
              <p className="text-xs mt-2" style={{ color: "rgba(var(--ink),0.25)" }}>
                {report.citation}
              </p>
            </div>

            {/* Numbers summary */}
            <div className="w-56 flex-shrink-0 flex flex-col gap-3">
              <PhaseCard
                title="Identificação"
                color="#5B8FCF"
                rows={[
                  { label: "Registros", value: flow.identification.records_identified },
                  { label: "Duplicatas", value: flow.identification.duplicates_removed, red: true },
                  { label: "Únicos", value: flow.identification.records_after_dedup, bold: true },
                ]}
              />
              <PhaseCard
                title="Triagem"
                color="#5B8FCF"
                rows={[
                  { label: "Triados", value: flow.screening.records_screened },
                  { label: "Excluídos", value: flow.screening.records_excluded, red: true },
                  {
                    label: "Progresso",
                    value: `${flow.screening.progress_pct}%`,
                    amber: flow.screening.in_progress,
                    green: !flow.screening.in_progress,
                  },
                ]}
              />
              <PhaseCard
                title="Elegibilidade"
                color="#5B8FCF"
                rows={[
                  { label: "Full-texts", value: flow.eligibility.fulltext_assessed },
                  { label: "Excluídos", value: flow.eligibility.fulltext_excluded, red: true },
                ]}
              />
              <PhaseCard
                title="Incluídos"
                color="#2E8B57"
                rows={[
                  { label: "Estudos", value: flow.included.studies_included, green: true, bold: true },
                  { label: "Síntese qual.", value: flow.included.qualitative_synthesis },
                  { label: "Metanálise", value: flow.included.quantitative_synthesis || "—" },
                ]}
              />
            </div>
          </div>
        )}

        {/* ── CHECKLIST ── */}
        {tab === "checklist" && (
          <div className="p-6 max-w-2xl">
            {/* Progress bar */}
            <div className="flex items-center gap-3 mb-6 p-4 rounded-lg"
              style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
              <div className="flex-1">
                <div className="flex justify-between text-xs mb-1.5">
                  <span style={{ color: "rgba(var(--ink),0.55)" }}>Completude do relatório</span>
                  <span style={{ color: "#5B8FCF", fontWeight: 600 }}>{checklist.pct}%</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden"
                  style={{ background: "rgba(var(--ink),0.08)" }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${checklist.pct}%`, background: "#2E5FA3" }}
                  />
                </div>
              </div>
              <div className="flex gap-4 text-xs flex-shrink-0">
                <span style={{ color: "#2E8B57" }}>✓ {checklist.complete}</span>
                <span style={{ color: "#FBBF24" }}>◐ {checklist.partial}</span>
                <span style={{ color: "rgba(var(--ink),0.3)" }}>○ {checklist.pending}</span>
              </div>
            </div>

            {/* Group by section */}
            {Object.entries(
              checklist.items.reduce((acc, item) => {
                (acc[item.section] ??= []).push(item);
                return acc;
              }, {} as Record<string, typeof checklist.items>)
            ).map(([section, items]) => (
              <div key={section} className="mb-5">
                <div
                  className="text-xs font-semibold uppercase tracking-wider mb-2"
                  style={{ color: "rgba(var(--ink),0.3)", letterSpacing: "0.08em" }}
                >
                  {section}
                </div>
                <div className="flex flex-col gap-1">
                  {items.map((item) => (
                    <div
                      key={item.number}
                      className="flex items-start gap-3 px-3 py-2.5 rounded"
                      style={{ background: "rgba(var(--ink),0.03)" }}
                    >
                      <div className="flex-shrink-0 mt-0.5">
                        {item.status === "complete" && <CheckCircle size={14} color="#2E8B57" />}
                        {item.status === "partial" && <MinusCircle size={14} color="#FBBF24" />}
                        {item.status === "pending" && <Circle size={14} color="rgba(var(--ink),0.2)" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono"
                            style={{ color: "rgba(var(--ink),0.28)" }}>
                            {item.number}
                          </span>
                          <span className="text-xs"
                            style={{ color: item.status === "pending" ? "rgba(var(--ink),0.38)" : "rgba(var(--ink),0.72)" }}>
                            {item.item}
                          </span>
                          {item.auto_assessed && (
                            <span className="text-[9px] px-1.5 py-px rounded"
                              style={{ background: "rgba(46,95,163,0.15)", color: "#5B8FCF" }}>
                              auto
                            </span>
                          )}
                        </div>
                        {item.notes && (
                          <p className="text-xs mt-0.5" style={{ color: "rgba(var(--ink),0.28)" }}>
                            {item.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── METHODS TEXT ── */}
        {tab === "methods" && (
          <div className="p-6 max-w-2xl">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold">Parágrafo de Métodos</h3>
                <p className="text-xs mt-0.5" style={{ color: "rgba(var(--ink),0.35)" }}>
                  Gerado a partir dos dados reais · pronto para colar no manuscrito
                </p>
              </div>
              <button
                onClick={copyMethods}
                className="flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium transition-all"
                style={{
                  background: copied ? "rgba(46,139,87,0.15)" : "rgba(46,95,163,0.15)",
                  color: copied ? "#2E8B57" : "#5B8FCF",
                }}
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? "Copiado!" : "Copiar"}
              </button>
            </div>

            <div
              className="p-5 rounded-lg text-sm leading-relaxed"
              style={{
                background: "var(--bg-card)",
                border: "1px solid rgba(var(--ink),0.07)",
                color: "rgba(var(--ink),0.72)",
                lineHeight: 1.85,
              }}
            >
              {report.methods_text}
            </div>

            <div
              className="mt-4 p-3 rounded text-xs leading-relaxed"
              style={{
                background: "rgba(46,95,163,0.07)",
                borderLeft: "2px solid rgba(46,95,163,0.4)",
                color: "rgba(var(--ink),0.45)",
              }}
            >
              <strong style={{ color: "#5B8FCF" }}>Citação obrigatória: </strong>
              {report.citation}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

function PhaseCard({
  title,
  color,
  rows,
}: {
  title: string;
  color: string;
  rows: { label: string; value: string | number; red?: boolean; green?: boolean; amber?: boolean; bold?: boolean }[];
}) {
  return (
    <div
      className="rounded-lg p-3"
      style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
    >
      <div className="text-xs font-semibold mb-2" style={{ color }}>
        {title}
      </div>
      {rows.map(({ label, value, red, green, amber, bold }) => (
        <div key={label} className="flex justify-between items-center py-0.5">
          <span className="text-xs" style={{ color: "rgba(var(--ink),0.38)" }}>{label}</span>
          <span
            className="text-xs"
            style={{
              color: red ? "#F87171" : green ? "#2E8B57" : amber ? "#FBBF24" : "rgba(var(--ink),0.72)",
              fontWeight: bold ? 700 : 500,
            }}
          >
            {value}
          </span>
        </div>
      ))}
    </div>
  );
}
