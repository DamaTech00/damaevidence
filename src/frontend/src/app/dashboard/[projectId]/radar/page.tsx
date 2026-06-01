import { ModulePreview } from "@/components/layout/ModulePreview";

const FACTORS = [
  { label: "Volume de evidência estimado", pct: 82, note: "~24 estudos elegíveis" },
  { label: "Ineditismo (gap na literatura)", pct: 74, note: "poucas RS recentes" },
  { label: "Disponibilidade de dados", pct: 88, note: "desfechos bem reportados" },
  { label: "Alinhamento com seu perfil", pct: 90, note: "cardio-oncologia + MBE" },
];

const VENUES = [
  { name: "BMC Medical Research Methodology", fit: 88, kind: "Periódico" },
  { name: "Systematic Reviews (BMC)", fit: 81, kind: "Periódico" },
  { name: "Cochrane Colloquium", fit: 72, kind: "Congresso" },
  { name: "JAMA Network Open", fit: 63, kind: "Periódico" },
];

export default function RadarPage() {
  return (
    <ModulePreview
      eyebrow="Publicação · ciclo completo"
      title="Radar de Disseminação"
      phase="fase2"
      icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="2.5"/><path d="M12 12a8 8 0 0 1 8-8"/><path d="M12 12a4 4 0 0 1 4-4"/><circle cx="12" cy="12" r="10"/></svg>}
      intro="O Radar acompanha a ideia do começo ao fim. Antes do protocolo: você joga a ideia (ou a IA gera, cura e refina hipóteses) e roda um teste de viabilidade com score. Quando a ideia 'decola', o Radar aponta onde publicar — e esse alvo molda o protocolo. Depois de publicar, ele acompanha o alcance."
      features={[
        "Entrada de ideias + curadoria por IA (gera, compara e melhora hipóteses)",
        "Teste de viabilidade com score (volume de evidência, gap, dados, perfil)",
        "Sugestão de onde publicar — e o alvo molda o protocolo",
        "Pós-publicação: citações, menções e oportunidades de divulgação",
      ]}
      mockBare
      mock={
        <>
          {/* ── 1. Ideia & Viabilidade ── */}
          <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
            <div className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "rgba(var(--ink),0.3)" }}>
              1 · Ideia & teste de viabilidade
            </div>

            {/* idea input */}
            <div className="text-xs px-3 py-2.5 rounded mb-3 flex items-center justify-between" style={{ background: "rgba(var(--ink),0.04)", color: "rgba(var(--ink),0.45)" }}>
              <span>“Estradiol transdérmico e desfechos cardiometabólicos no câncer de próstata…”</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded flex-shrink-0 ml-2" style={{ background: "rgba(46,95,163,0.2)", color: "#5B8FCF" }}>✦ refinar ideia</span>
            </div>

            <div className="flex gap-4 items-center">
              {/* score */}
              <div className="flex-shrink-0 text-center px-4 py-2 rounded-lg" style={{ background: "rgba(46,139,87,0.1)", border: "1px solid rgba(46,139,87,0.3)" }}>
                <div className="text-2xl font-bold" style={{ color: "#2E8B57" }}>78</div>
                <div className="text-[10px]" style={{ color: "rgba(var(--ink),0.4)" }}>viabilidade</div>
              </div>
              {/* factors */}
              <div className="flex-1 flex flex-col gap-1.5">
                {FACTORS.map((f) => (
                  <div key={f.label} className="flex items-center gap-2">
                    <span className="text-[11px] flex-shrink-0" style={{ color: "rgba(var(--ink),0.6)", width: 168 }}>{f.label}</span>
                    <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(var(--ink),0.08)" }}>
                      <div className="h-full rounded-full" style={{ width: `${f.pct}%`, background: "#5B8FCF" }} />
                    </div>
                    <span className="text-[10px] flex-shrink-0" style={{ color: "rgba(var(--ink),0.35)", width: 110 }}>{f.note}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── 2. Onde publicar ── */}
          <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
            <div className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: "rgba(var(--ink),0.3)" }}>
              2 · Onde publicar
            </div>
            <div className="text-[11px] mb-3" style={{ color: "rgba(var(--ink),0.4)" }}>
              O alvo molda o protocolo (escopo, PRISMA, limites de palavras, formato).
            </div>
            <div className="flex flex-col gap-1.5">
              {VENUES.map((v) => (
                <div key={v.name} className="flex items-center gap-3 text-xs px-3 py-2 rounded" style={{ background: "rgba(var(--ink),0.03)" }}>
                  <span className="text-[9px] px-1.5 py-0.5 rounded flex-shrink-0" style={{ background: "rgba(46,95,163,0.15)", color: "#5B8FCF" }}>{v.kind}</span>
                  <span style={{ color: "rgba(var(--ink),0.72)", flex: 1 }}>{v.name}</span>
                  <div className="w-20 h-1.5 rounded-full overflow-hidden flex-shrink-0" style={{ background: "rgba(var(--ink),0.08)" }}>
                    <div className="h-full rounded-full" style={{ width: `${v.fit}%`, background: v.fit >= 80 ? "#2E8B57" : "#5B8FCF" }} />
                  </div>
                  <span className="font-semibold flex-shrink-0" style={{ color: v.fit >= 80 ? "#2E8B57" : "#5B8FCF", width: 34, textAlign: "right" }}>{v.fit}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── 3. Disseminação ── */}
          <div className="rounded-lg p-4" style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}>
            <div className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "rgba(var(--ink),0.3)" }}>
              3 · Disseminação (após publicar)
            </div>
            <div className="flex gap-3">
              {[
                { k: "Citações", v: "—", s: "monitor ativo" },
                { k: "Menções", v: "—", s: "redes & mídia" },
                { k: "Altmetric", v: "—", s: "impacto social" },
              ].map((x) => (
                <div key={x.k} className="flex-1 text-center py-2.5 rounded" style={{ background: "rgba(var(--ink),0.03)" }}>
                  <div className="text-lg font-bold" style={{ color: "rgba(var(--ink),0.55)" }}>{x.v}</div>
                  <div className="text-[11px]" style={{ color: "rgba(var(--ink),0.6)" }}>{x.k}</div>
                  <div className="text-[9px]" style={{ color: "rgba(var(--ink),0.3)" }}>{x.s}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      }
    />
  );
}
