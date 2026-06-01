import { ModulePreview } from "@/components/layout/ModulePreview";

export default function ManuscriptPage() {
  return (
    <ModulePreview
      eyebrow="Revisão"
      title="Manuscrito"
      phase="fase2"
      icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="m11.5 13-2.5 2.5L11.5 18"/><path d="m16 13 2.5 2.5L16 18"/></svg>}
      intro="Transforme os dados reais da revisão em um rascunho de manuscrito — métodos, resultados, tabela de características dos estudos e figuras — pronto para você revisar e submeter. Os números nunca são inventados: vêm da síntese."
      features={[
        "Métodos gerados a partir dos dados reais (busca, triagem, κ)",
        "Tabela de características dos estudos incluídos",
        "Resultados com os números da metanálise",
        "Declaração de uso de IA gerada automaticamente",
      ]}
    />
  );
}
