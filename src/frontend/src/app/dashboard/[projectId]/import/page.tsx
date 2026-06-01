import { ModulePreview } from "@/components/layout/ModulePreview";

export default function ImportPage() {
  return (
    <ModulePreview
      eyebrow="Projeto"
      title="Importação & Deduplicação"
      phase="mvp"
      icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>}
      intro="Importe referências de várias bases (PubMed/MEDLINE, Embase, Cochrane CENTRAL) em RIS, BibTeX ou .nbib, e o Dama remove duplicatas automaticamente. A contagem por fonte entra direto no fluxograma PRISMA, sem retrabalho."
      features={[
        "Import RIS · BibTeX · .nbib de múltiplas bases",
        "Deduplicação automática por DOI e título",
        "Contagem por fonte alimenta o PRISMA automaticamente",
        "Fila de triagem priorizada pelo match com o PICOTT",
      ]}
    />
  );
}
