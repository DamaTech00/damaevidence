"use client";

/**
 * Reusable "preview / roadmap" screen for modules whose UI is not built yet.
 * Lets the whole product vision be navigable in demos: every sidebar item is
 * clickable and shows what the module will do, with an honest phase badge.
 */

import type { ReactNode } from "react";

type Phase = "mvp" | "fase2";

const PHASE_META: Record<Phase, { label: string; color: string; bg: string }> = {
  mvp:   { label: "Parte do MVP · tela em construção", color: "#2E8B57", bg: "rgba(46,139,87,0.12)" },
  fase2: { label: "Roadmap · Fase 2",                  color: "#FBBF24", bg: "rgba(251,191,36,0.12)" },
};

export function ModulePreview({
  eyebrow,
  title,
  icon,
  phase,
  intro,
  features,
  mock,
  mockBare,
}: {
  eyebrow: string;
  title: string;
  icon: ReactNode;
  phase: Phase;
  intro: string;
  features: string[];
  mock?: ReactNode;
  /** When true, render `mock` without the default card wrapper (for rich multi-card mocks). */
  mockBare?: boolean;
}) {
  const ph = PHASE_META[phase];

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="max-w-2xl mx-auto">

        {/* Eyebrow */}
        <div
          className="text-xs font-semibold uppercase tracking-widest mb-3"
          style={{ color: "rgba(var(--ink),0.3)", letterSpacing: "0.1em" }}
        >
          {eyebrow}
        </div>

        {/* Title + icon */}
        <div className="flex items-center gap-3 mb-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: "rgba(46,95,163,0.15)", color: "#5B8FCF" }}
          >
            {icon}
          </div>
          <h1 className="text-xl font-bold tracking-tight">{title}</h1>
        </div>

        {/* Phase badge */}
        <span
          className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full mb-5"
          style={{ background: ph.bg, color: ph.color }}
        >
          {ph.label}
        </span>

        {/* Intro */}
        <p className="text-sm leading-relaxed mb-6" style={{ color: "rgba(var(--ink),0.6)", lineHeight: 1.8 }}>
          {intro}
        </p>

        {/* Optional mock illustration */}
        {mock && (
          mockBare ? (
            <div className="mb-6 flex flex-col gap-4">{mock}</div>
          ) : (
            <div
              className="rounded-lg p-4 mb-6"
              style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
            >
              {mock}
            </div>
          )
        )}

        {/* Capabilities */}
        <div
          className="text-xs font-semibold uppercase tracking-wider mb-3"
          style={{ color: "rgba(var(--ink),0.3)" }}
        >
          Como vai funcionar
        </div>
        <ul className="flex flex-col gap-2 mb-8">
          {features.map((f) => (
            <li
              key={f}
              className="flex items-start gap-3 text-sm px-3 py-2.5 rounded"
              style={{ background: "rgba(var(--ink),0.03)", color: "rgba(var(--ink),0.7)" }}
            >
              <span
                className="mt-0.5 flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold"
                style={{ background: "rgba(46,95,163,0.2)", color: "#5B8FCF" }}
              >
                ✓
              </span>
              {f}
            </li>
          ))}
        </ul>

        {/* Footer note */}
        <div
          className="text-xs leading-relaxed px-3 py-2.5 rounded"
          style={{
            background: "rgba(46,95,163,0.06)",
            borderLeft: "2px solid rgba(46,95,163,0.4)",
            color: "rgba(var(--ink),0.42)",
          }}
        >
          Esta é uma <strong style={{ color: "#5B8FCF" }}>prévia</strong> do módulo — faz parte do
          roadmap do Dama Evidence. A pré-visualização mostra o que ele vai fazer no fluxo completo
          da revisão sistemática.
        </div>
      </div>
    </div>
  );
}
