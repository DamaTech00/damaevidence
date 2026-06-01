import { ModulePreview } from "@/components/layout/ModulePreview";

export default function PosterPage() {
  return (
    <ModulePreview
      eyebrow="Publicação"
      title="Pôster Científico"
      phase="fase2"
      icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 7h10M7 11h6M7 15h8"/></svg>}
      intro="Monte um pôster científico do estudo com um clique, no padrão de congressos — seções pré-preenchidas com métodos, resultados e o fluxograma PRISMA. Do dado ao pôster sem diagramar do zero."
      features={[
        "Template de congresso (A0)",
        "Seções pré-preenchidas (métodos, resultados, PRISMA)",
        "Forest plot e diagrama embutidos automaticamente",
        "Exportação em PDF pronta para impressão",
      ]}
    />
  );
}
