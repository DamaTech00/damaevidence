import { ModulePreview } from "@/components/layout/ModulePreview";

const FOREST = [
  { study: "Langley 2021",  smd: -0.42, lo: -0.71, hi: -0.13 },
  { study: "Ockrim 2006",   smd: -0.31, lo: -0.68, hi: 0.06 },
  { study: "Wibowo 2016",   smd: -0.55, lo: -0.92, hi: -0.18 },
  { study: "Russell 2017",  smd: -0.28, lo: -0.59, hi: 0.03 },
];
const POOLED = { smd: -0.39, lo: -0.55, hi: -0.23 };

// map an effect value in [-1, 0.4] to an x% across the plot
const X = (v: number) => ((v + 1) / 1.4) * 100;

export default function AnalysisPage() {
  return (
    <ModulePreview
      eyebrow="Revisão"
      title="Análise estatística & GRADE"
      phase="fase2"
      icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><rect x="7" y="11" width="3" height="7"/><rect x="12" y="7" width="3" height="11"/><rect x="17" y="13" width="3" height="5"/></svg>}
      intro="Metanálise integrada (no estilo RevMan), rodando R por baixo: forest plots, heterogeneidade, análises de subgrupos e sensibilidade, e GRADE da certeza da evidência. Os números vêm direto da extração — nada digitado duas vezes."
      features={[
        "Forest plots (efeitos aleatórios e fixos)",
        "Heterogeneidade (I², τ²) e teste Q",
        "Subgrupos e análise de sensibilidade",
        "GRADE da certeza da evidência",
      ]}
      mock={
        <div>
          <div className="text-xs font-semibold mb-3" style={{ color: "rgba(var(--ink),0.55)" }}>
            Forest plot — LDL colesterol (DM padronizada)
          </div>
          <div className="flex flex-col gap-2 relative">
            {/* zero line */}
            <div className="absolute top-0 bottom-8" style={{ left: `${X(0)}%`, width: 1, background: "rgba(var(--ink),0.15)" }} />
            {FOREST.map((f) => (
              <div key={f.study} className="flex items-center gap-2 text-xs">
                <span className="w-24 flex-shrink-0" style={{ color: "rgba(var(--ink),0.55)" }}>{f.study}</span>
                <div className="relative flex-1 h-4">
                  <div className="absolute top-1/2" style={{ left: `${X(f.lo)}%`, width: `${X(f.hi) - X(f.lo)}%`, height: 1, background: "rgba(91,143,207,0.6)" }} />
                  <div className="absolute w-2 h-2 rounded-sm" style={{ left: `calc(${X(f.smd)}% - 4px)`, top: "calc(50% - 4px)", background: "#5B8FCF" }} />
                </div>
              </div>
            ))}
            {/* pooled diamond */}
            <div className="flex items-center gap-2 text-xs pt-1" style={{ borderTop: "1px solid rgba(var(--ink),0.06)" }}>
              <span className="w-24 flex-shrink-0 font-semibold" style={{ color: "#2E8B57" }}>Total (12 estudos)</span>
              <div className="relative flex-1 h-4">
                <div className="absolute" style={{ left: `calc(${X(POOLED.smd)}% - 6px)`, top: "calc(50% - 5px)", width: 12, height: 10, background: "#2E8B57", clipPath: "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)" }} />
              </div>
            </div>
          </div>
          <div className="flex justify-between text-[10px] mt-2" style={{ color: "rgba(var(--ink),0.3)" }}>
            <span>← favorece estradiol</span>
            <span>I² = 18% · DM −0.39 [−0.55, −0.23]</span>
          </div>
        </div>
      }
    />
  );
}
