import { ModulePreview } from "@/components/layout/ModulePreview";

export default function LatexPage() {
  return (
    <ModulePreview
      eyebrow="Publicação"
      title="Exportação LaTeX"
      phase="fase2"
      icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/></svg>}
      intro="Exporte o manuscrito e as figuras em LaTeX, prontos para submissão — no template do periódico-alvo. Para quem submete em revista que pede .tex, é o último passo sem dor de cabeça."
      features={[
        "Export .tex do manuscrito completo",
        "Figuras (forest plot, PRISMA) como assets vetoriais",
        "Template do periódico-alvo (ex.: BMC, JAMA)",
        "Bibliografia em .bib gerada da revisão",
      ]}
    />
  );
}
