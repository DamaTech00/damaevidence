import { ModulePreview } from "@/components/layout/ModulePreview";

export default function GraphicalAbstractPage() {
  return (
    <ModulePreview
      eyebrow="Publicação"
      title="Graphical Abstract"
      phase="fase2"
      icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4.5-4.5L5 21"/></svg>}
      intro="Gere um resumo gráfico do estudo a partir do PICOTT e dos achados — pronto para periódico e redes. O visual que faz a sua revisão ser compreendida (e compartilhada) em segundos."
      features={[
        "Layout a partir do PICOTT e dos resultados",
        "Exportação em alta resolução",
        "Versões para periódico e para redes sociais",
        "Identidade visual consistente com o pôster e o manuscrito",
      ]}
    />
  );
}
