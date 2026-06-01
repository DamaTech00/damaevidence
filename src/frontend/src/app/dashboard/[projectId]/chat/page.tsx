import { ModulePreview } from "@/components/layout/ModulePreview";

const MESSAGES = [
  { who: "Co-revisor", color: "#0891B2", mine: false, text: "Terminei minha triagem 🎉 faltam 2 conflitos pra resolver" },
  { who: "Fernanda", color: "#2E5FA3", mine: true, text: "Boa! Resolvo hoje à noite. Árbitro, dá o desempate no c-2?" },
  { who: "Dama ✦", color: "#244E86", mine: false, ai: true, text: "📌 Lembrete: triagem dupla-cega vence em 4 dias (15/06). 242 registros restantes." },
];

const DEADLINES = [
  { task: "Triagem dupla-cega", date: "15/06", left: "4 dias", color: "#FBBF24", status: "em andamento" },
  { task: "Resolução de conflitos", date: "18/06", left: "7 dias", color: "#5B8FCF", status: "pendente" },
  { task: "Extração de dados", date: "30/06", left: "19 dias", color: "rgba(var(--ink),0.4)", status: "não iniciado" },
];

const PEOPLE = [
  { name: "Fernanda", role: "Revisor 1", on: true },
  { name: "Co-revisor", role: "Revisor 2", on: true },
  { name: "Árbitro", role: "Arbitragem", on: false },
  { name: "Dama ✦", role: "Copiloto IA", on: true },
];

export default function ChatPage() {
  return (
    <ModulePreview
      eyebrow="Equipe"
      title="Chat da Equipe & Copiloto"
      phase="fase2"
      icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>}
      intro="O espaço de comunicação da revisão: um canal geral do grupo, mensagens privadas entre os revisores, e lembretes automáticos de prazos. O copiloto Dama ✦ participa do chat como um membro — avisa de pendências e responde sobre o projeto."
      features={[
        "Canal geral do grupo + mensagens diretas (privadas) entre revisores",
        "Lembretes automáticos de prazos (triagem, conflitos, extração)",
        "Dama ✦ como participante: avisa pendências e aponta lacunas",
        "Histórico ligado às decisões e ao estado do projeto",
      ]}
      mockBare
      mock={
        <>
          {/* ── Chat preview ── */}
          <div className="rounded-lg overflow-hidden" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
            <div className="flex" style={{ minHeight: 230 }}>
              {/* people rail */}
              <div className="flex-shrink-0 p-3" style={{ width: 150, borderRight: "1px solid rgba(var(--ink),0.06)" }}>
                <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: "rgba(var(--ink),0.3)" }}>Canais</div>
                <div className="text-xs px-2 py-1 rounded mb-3" style={{ background: "rgba(46,95,163,0.16)", color: "rgba(var(--ink),0.9)" }}># Geral</div>
                <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: "rgba(var(--ink),0.3)" }}>Mensagens diretas</div>
                <div className="flex flex-col gap-1.5">
                  {PEOPLE.map((p) => (
                    <div key={p.name} className="flex items-center gap-1.5 text-xs" style={{ color: "rgba(var(--ink),0.55)" }}>
                      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: p.on ? "#2E8B57" : "rgba(var(--ink),0.2)" }} />
                      {p.name}
                    </div>
                  ))}
                </div>
              </div>

              {/* messages */}
              <div className="flex-1 flex flex-col">
                <div className="px-3 py-2 text-xs flex items-center gap-2" style={{ borderBottom: "1px solid rgba(var(--ink),0.06)", background: "rgba(251,191,36,0.08)", color: "#FBBF24" }}>
                  📌 Prazo fixado: Triagem dupla-cega — 15/06 (faltam 4 dias)
                </div>
                <div className="flex-1 p-3 flex flex-col gap-2.5">
                  {MESSAGES.map((m, i) => (
                    <div key={i} className={`flex gap-2 ${m.mine ? "flex-row-reverse" : ""}`}>
                      <div className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-white" style={{ background: m.color }}>
                        {m.ai ? "✦" : m.who[0]}
                      </div>
                      <div className="max-w-[78%]">
                        <div className="text-[10px] mb-0.5" style={{ color: "rgba(var(--ink),0.35)" }}>{m.who}</div>
                        <div className="text-xs px-2.5 py-1.5 rounded-lg" style={{ background: m.mine ? "#1F3864" : m.ai ? "rgba(46,95,163,0.12)" : "rgba(var(--ink),0.06)", color: m.mine ? "rgba(255,255,255,0.92)" : "rgba(var(--ink),0.8)" }}>
                          {m.text}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── Deadlines ── */}
          <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
            <div className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "rgba(var(--ink),0.3)" }}>Prazos & lembretes</div>
            <div className="flex flex-col gap-1.5">
              {DEADLINES.map((d) => (
                <div key={d.task} className="flex items-center gap-3 text-xs px-3 py-2 rounded" style={{ background: "rgba(var(--ink),0.03)" }}>
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: d.color }} />
                  <span style={{ color: "rgba(var(--ink),0.72)", flex: 1 }}>{d.task}</span>
                  <span style={{ color: "rgba(var(--ink),0.4)" }}>{d.date}</span>
                  <span style={{ color: d.color, fontWeight: 600, width: 64, textAlign: "right" }}>{d.left}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      }
    />
  );
}
