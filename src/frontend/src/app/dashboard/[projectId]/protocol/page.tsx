import { ModulePreview } from "@/components/layout/ModulePreview";

export default function ProtocolPage() {
  return (
    <ModulePreview
      eyebrow="Projeto"
      title="Protocolo & Equipe"
      phase="mvp"
      icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 2h6a2 2 0 0 1 2 2v0H7v0a2 2 0 0 1 2-2Z"/><path d="M7 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2"/><path d="M9 12h6M9 16h6"/></svg>}
      intro="Tudo começa aqui: a pergunta de pesquisa estruturada em PICOTT, o registro do protocolo (PROSPERO) e a equipe de revisores com seus papéis. É o protocolo que alimenta o PICOTT overlay e os critérios de elegibilidade em todas as telas seguintes."
      features={[
        "Pergunta estruturada PICOTT (População, Intervenção, Comparador, Desfecho, Tipo de estudo, Tempo)",
        "Vínculo ao registro PROSPERO",
        "Critérios de inclusão e exclusão versionados",
        "Equipe e papéis (Revisor 1, Revisor 2, Árbitro) com modo cego",
      ]}
    />
  );
}
