import { ModulePreview } from "@/components/layout/ModulePreview";

const ROB_DOMAINS = [
  { d: "D1 · Randomização", risk: "low" },
  { d: "D2 · Desvios", risk: "some" },
  { d: "D3 · Dados faltantes", risk: "low" },
  { d: "D4 · Mensuração", risk: "low" },
  { d: "D5 · Seleção do resultado", risk: "high" },
];
const RISK_COLOR: Record<string, string> = { low: "#2E8B57", some: "#FBBF24", high: "#F87171" };
const RISK_LABEL: Record<string, string> = { low: "Baixo", some: "Algumas preocupações", high: "Alto" };

export default function ExtractionPage() {
  return (
    <ModulePreview
      eyebrow="Revisão"
      title="Extração de dados & RoB-2"
      phase="fase2"
      icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>}
      intro="Extraia os dados dos estudos incluídos com a ficha do protocolo — com pré-preenchimento por IA a partir do PDF — e avalie o risco de viés (RoB-2). A IA propõe, você confirma; cada campo fica rastreável."
      features={[
        "Ficha de extração configurável (desfechos, N, medidas)",
        "Pré-preenchimento por IA a partir do texto completo",
        "RoB-2 com domínios pré-avaliados pela IA",
        "Confirmação humana obrigatória e rastreável (IA declarada)",
      ]}
      mock={
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "rgba(var(--ink),0.3)" }}>
            RoB-2 preliminar (pré-avaliado por IA) — Langley 2021
          </div>
          <div className="flex flex-col gap-1.5">
            {ROB_DOMAINS.map((r) => (
              <div key={r.d} className="flex items-center gap-3 text-xs">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: RISK_COLOR[r.risk] }} />
                <span style={{ color: "rgba(var(--ink),0.7)", flex: 1 }}>{r.d}</span>
                <span style={{ color: RISK_COLOR[r.risk], fontWeight: 600 }}>{RISK_LABEL[r.risk]}</span>
              </div>
            ))}
          </div>
        </div>
      }
    />
  );
}
