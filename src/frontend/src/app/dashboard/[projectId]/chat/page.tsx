"use client";

import { useState } from "react";

/* ──────────────────────────────────────────────────────────────────────────
 * Team Chat & Copilot — tE2 vs ADT systematic review.
 * Team: Meta-Analysis Academy. Demo data, frontend-only.
 * ────────────────────────────────────────────────────────────────────────── */

type Channel = { id: string; name: string; unread?: number };
const CHANNELS: Channel[] = [
  { id: "general", name: "general" },
  { id: "full-text", name: "full-text", unread: 3 },
  { id: "conflicts", name: "conflicts", unread: 1 },
  { id: "extraction", name: "extraction" },
];

type Member = { name: string; initials: string; color: string; role: string; on: boolean };
const TEAM: Member[] = [
  { name: "Fernanda Damasceno de Souza", initials: "FD", color: "#2E5FA3", role: "Lead reviewer", on: true },
  { name: "Karine Eskandar", initials: "KE", color: "#2E8B57", role: "Reviewer 2", on: true },
  { name: "Mariana Milet", initials: "MM", color: "#818CF8", role: "Reviewer", on: true },
  { name: "Begüm Alkan", initials: "BA", color: "#E0567A", role: "Reviewer", on: false },
  { name: "Ibrahim Feyissa", initials: "IF", color: "#FB923C", role: "Reviewer", on: true },
  { name: "Rodrigo Sobral Neves", initials: "RS", color: "#0891B2", role: "Arbiter", on: false },
];

const COLOR_OF: Record<string, string> = Object.fromEntries(TEAM.map((m) => [m.name, m.color]));
const INITIALS_OF: Record<string, string> = Object.fromEntries(TEAM.map((m) => [m.name, m.initials]));

/* ── Message thread for #general ───────────────────────────────────────────── */
type TextMsg = { kind: "text"; who: string; time: string; text: string };
type AiCard =
  | { kind: "ai"; variant: "reminder"; time: string; title: string; body: string; meta: string; actions: string[] }
  | { kind: "ai"; variant: "stats"; time: string; title: string; stats: { k: string; v: string; c: string }[]; actions: string[] }
  | { kind: "ai"; variant: "alert"; time: string; title: string; body: string; meta: string; actions: string[] };
type Msg = TextMsg | AiCard;

const THREAD: Msg[] = [
  { kind: "text", who: "Fernanda Damasceno de Souza", time: "08:42", text: "Morning all ☀️ Picking screening back up — I'm through title/abstract on the PubMed batch. How's everyone tracking?" },
  { kind: "text", who: "Karine Eskandar", time: "08:51", text: "Done with my half of Embase. Flagged a few Russell 2022 satellite papers — same cohort, different outcomes." },
  {
    kind: "ai", variant: "reminder", time: "08:52",
    title: "Reminder · Double-blind screening",
    body: "Due Jun 15 — 242 records still need a second independent vote before the deadline.",
    meta: "242 records left · 8 days",
    actions: ["Open my queue", "Snooze"],
  },
  { kind: "text", who: "Mariana Milet", time: "09:03", text: "I'll take 120 of those today. Quick one: do conference abstracts with no full text count as 'include' at this stage, or park them in #conflicts?" },
  { kind: "text", who: "Ibrahim Feyissa", time: "09:10", text: "Include at T/A, decide at full-text. We can resolve the no-full-text ones together later this week." },
  {
    kind: "ai", variant: "stats", time: "09:11",
    title: "Screening progress · live",
    stats: [
      { k: "Screened", v: "720/744", c: "#5B8FCF" },
      { k: "Included", v: "53", c: "#2E8B57" },
      { k: "Inter-rater κ", v: "0.82", c: "#2E8B57" },
    ],
    actions: ["View PRISMA", "Export log"],
  },
  { kind: "text", who: "Begüm Alkan", time: "09:24", text: "κ of 0.82 is solid 👏 The disagreements are mostly on the comparator definition — pure ADT vs ADT + RT." },
  { kind: "text", who: "Rodrigo Sobral Neves", time: "09:31", text: "As arbiter I'll take the comparator conflicts. Send them to #conflicts and tag me." },
  {
    kind: "ai", variant: "alert", time: "09:33",
    title: "Heterogeneity alert · Hot flushes",
    body: "Pooled RR 0.39 [0.31, 0.49] but I² = 55%. Consider a pre-specified subgroup analysis (transdermal dose / trial design) before finalizing.",
    meta: "Outcome: Hot flushes (incidence) · k = 3",
    actions: ["Open analysis", "Plan subgroup"],
  },
  { kind: "text", who: "Fernanda Damasceno de Souza", time: "09:40", text: "Good catch — let's split by patch dose. Mariana, can you log the dose for each included trial in #extraction? 🙏" },
];

const AI_VARIANT_ICON: Record<string, string> = { reminder: "📌", stats: "📊", alert: "⚠" };

function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  const ai = name.startsWith("Dama");
  const color = ai ? "#2E5FA3" : COLOR_OF[name] ?? "#5B8FCF";
  const initials = ai ? "✦" : INITIALS_OF[name] ?? name.slice(0, 2).toUpperCase();
  return (
    <div
      className="rounded-full flex-shrink-0 flex items-center justify-center font-bold"
      style={{ width: size, height: size, background: color, color: "rgba(255,255,255,0.95)", fontSize: size * 0.36 }}
    >
      {initials}
    </div>
  );
}

/* ── AI copilot card ───────────────────────────────────────────────────────── */
function AiCardView({ c }: { c: AiCard }) {
  return (
    <div className="flex gap-2.5">
      <Avatar name="Dama ✦" />
      <div className="max-w-[82%] flex-1">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[11px] font-semibold" style={{ color: "#5B8FCF" }}>Dama ✦</span>
          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: "rgba(46,95,163,0.15)", color: "#5B8FCF" }}>AI copilot</span>
          <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.3)" }}>{c.time}</span>
        </div>
        <div
          className="rounded-lg overflow-hidden"
          style={{ background: "rgba(46,95,163,0.06)", borderLeft: "2px solid #5B8FCF", border: "1px solid rgba(46,95,163,0.18)" }}
        >
          <div className="px-3 py-2 flex items-center gap-2" style={{ borderBottom: "1px solid rgba(46,95,163,0.12)" }}>
            <span className="text-xs">{AI_VARIANT_ICON[c.variant]}</span>
            <span className="text-xs font-semibold" style={{ color: "rgba(var(--ink),0.78)" }}>{c.title}</span>
          </div>

          <div className="px-3 py-2.5">
            {c.variant === "stats" ? (
              <div className="grid grid-cols-3 gap-2">
                {c.stats.map((s) => (
                  <div key={s.k} className="rounded-lg px-2 py-2 text-center" style={{ background: "rgba(var(--ink),0.04)" }}>
                    <div className="text-sm font-bold" style={{ color: s.c }}>{s.v}</div>
                    <div className="text-[9px] mt-0.5" style={{ color: "rgba(var(--ink),0.4)" }}>{s.k}</div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="text-xs" style={{ color: "rgba(var(--ink),0.7)", lineHeight: 1.55 }}>{c.body}</div>
                <div className="text-[10px] mt-1.5 flex items-center gap-1.5" style={{ color: c.variant === "alert" ? "#FBBF24" : "rgba(var(--ink),0.4)" }}>
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: c.variant === "alert" ? "#FBBF24" : "#5B8FCF" }} />
                  {c.meta}
                </div>
              </>
            )}
          </div>

          <div className="px-3 pb-2.5 flex gap-1.5">
            {c.actions.map((a, i) => (
              <button
                key={a}
                className="text-[10px] font-semibold px-2.5 py-1 rounded-md border-0 transition-all"
                style={
                  i === 0
                    ? { background: "rgba(46,95,163,0.16)", color: "#5B8FCF" }
                    : { background: "rgba(var(--ink),0.05)", color: "rgba(var(--ink),0.45)" }
                }
              >
                {a}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TextMsgView({ m }: { m: TextMsg }) {
  const color = COLOR_OF[m.who] ?? "#5B8FCF";
  return (
    <div className="flex gap-2.5">
      <Avatar name={m.who} />
      <div className="max-w-[82%]">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-[11px] font-semibold" style={{ color }}>{m.who}</span>
          <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.3)" }}>{m.time}</span>
        </div>
        <div className="text-xs px-3 py-2 rounded-lg" style={{ background: "rgba(var(--ink),0.05)", color: "rgba(var(--ink),0.8)", lineHeight: 1.5 }}>
          {m.text}
        </div>
      </div>
    </div>
  );
}

export default function ChatPage() {
  const [active, setActive] = useState("general");

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Topbar */}
      <div
        className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="text-sm font-semibold tracking-tight">Team Chat</div>
        <span className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
          Meta-Analysis Academy · {TEAM.length} reviewers · Dama ✦ copilot
        </span>
      </div>

      <div className="flex-1 overflow-hidden flex">
        {/* LEFT: channels + members */}
        <aside className="flex-shrink-0 overflow-y-auto" style={{ width: 232, background: "var(--bg-surface)", borderRight: "1px solid var(--border)" }}>
          <div className="p-3.5" style={{ borderBottom: "1px solid rgba(var(--ink),0.05)" }}>
            <div className="text-xs font-semibold uppercase tracking-wider mb-2.5" style={{ color: "rgba(var(--ink),0.3)" }}>
              Channels
            </div>
            {CHANNELS.map((ch) => {
              const on = active === ch.id;
              return (
                <button
                  key={ch.id}
                  onClick={() => setActive(ch.id)}
                  className="w-full text-left rounded px-2.5 py-1.5 mb-1 flex items-center justify-between transition-all border-0"
                  style={{ background: on ? "rgba(46,95,163,0.14)" : "transparent" }}
                >
                  <span className="text-xs" style={{ color: on ? "#5B8FCF" : "rgba(var(--ink),0.6)", fontWeight: on ? 600 : 400 }}>
                    <span style={{ color: "rgba(var(--ink),0.3)" }}>#</span> {ch.name}
                  </span>
                  {ch.unread && (
                    <span className="text-[9px] font-bold px-1.5 rounded-full" style={{ background: "#F87171", color: "rgba(255,255,255,0.95)" }}>
                      {ch.unread}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Dama copilot entry */}
            <button
              onClick={() => setActive("dama")}
              className="w-full text-left rounded px-2.5 py-1.5 mt-1 flex items-center gap-2 transition-all border-0"
              style={{ background: active === "dama" ? "rgba(46,95,163,0.14)" : "rgba(46,95,163,0.06)", border: "1px solid rgba(46,95,163,0.18)" }}
            >
              <Avatar name="Dama ✦" size={18} />
              <span className="text-xs font-semibold" style={{ color: "#5B8FCF" }}>Dama ✦</span>
              <span className="text-[9px] ml-auto" style={{ color: "rgba(var(--ink),0.35)" }}>AI copilot</span>
            </button>
          </div>

          <div className="p-3.5">
            <div className="text-xs font-semibold uppercase tracking-wider mb-2.5" style={{ color: "rgba(var(--ink),0.3)" }}>
              Team · {TEAM.filter((m) => m.on).length} online
            </div>
            <div className="flex flex-col gap-2">
              {TEAM.map((m) => (
                <div key={m.name} className="flex items-center gap-2">
                  <div className="relative flex-shrink-0">
                    <Avatar name={m.name} size={24} />
                    <span
                      className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full"
                      style={{ background: m.on ? "#2E8B57" : "rgba(var(--ink),0.25)", border: "1.5px solid var(--bg-surface)" }}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium truncate" style={{ color: "rgba(var(--ink),0.7)" }}>{m.name}</div>
                    <div className="text-[9px] truncate" style={{ color: "rgba(var(--ink),0.35)" }}>{m.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* CENTER: thread */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* channel header */}
          <div className="px-5 py-2.5 flex items-center gap-2 flex-shrink-0" style={{ borderBottom: "1px solid rgba(var(--ink),0.06)" }}>
            <span className="text-sm font-semibold" style={{ color: "rgba(var(--ink),0.8)" }}>
              <span style={{ color: "rgba(var(--ink),0.3)" }}>#</span> {CHANNELS.find((c) => c.id === active)?.name ?? "general"}
            </span>
            <span className="text-[11px]" style={{ color: "rgba(var(--ink),0.35)" }}>
              · {TEAM.length} members · tE2 vs ADT review
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full ml-auto" style={{ background: "rgba(251,191,36,0.15)", color: "#FBBF24" }}>
              📌 Screening due Jun 15
            </span>
          </div>

          {/* messages */}
          <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
            <div className="text-center">
              <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: "rgba(var(--ink),0.05)", color: "rgba(var(--ink),0.35)" }}>
                Today · Jun 7
              </span>
            </div>
            {THREAD.map((m, i) =>
              m.kind === "ai" ? <AiCardView key={i} c={m} /> : <TextMsgView key={i} m={m} />
            )}
          </div>

          {/* input */}
          <div className="px-5 py-3 flex-shrink-0" style={{ borderTop: "1px solid rgba(var(--ink),0.06)" }}>
            <div className="flex items-center gap-2 rounded-lg px-3 py-2" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.1)" }}>
              <span className="text-xs flex-shrink-0" style={{ color: "rgba(var(--ink),0.3)" }}>＋</span>
              <input
                type="text"
                placeholder="Message #general… (use @Dama for the copilot)"
                className="flex-1 bg-transparent text-xs outline-none"
                style={{ color: "rgba(var(--ink),0.8)" }}
              />
              <button
                className="text-xs font-semibold px-3 py-1.5 rounded-md border-0 flex items-center gap-1 flex-shrink-0"
                style={{ background: "#2E5FA3", color: "rgba(255,255,255,0.95)" }}
              >
                Send <span>→</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
