/**
 * ── DEMO MODE ────────────────────────────────────────────────────────────────
 * Self-contained mock data + a mock implementation of the `api` object.
 * Lets the whole frontend run with NO backend (NEXT_PUBLIC_DEMO_MODE=true):
 * every screen is navigable with realistic seeded data — perfect for MVP demos.
 *
 * The seeded review is Fernanda's real one (PROSPERO CRD420261381840):
 * transdermal estradiol as a cardio-oncological strategy in prostate cancer.
 */

import type {
  Article,
  ConflictItem,
  ConflictListResponse,
  Decision,
  DecisionValue,
  FullTextDoc,
  FullTextQueueItem,
  NextArticleResponse,
  PrismaFlow,
  PrismaReport,
  Project,
  ScreeningStats,
  TokenResponse,
  User,
} from "./api";

const now = "2026-06-01T12:00:00Z";

// ── User ────────────────────────────────────────────────────────────────────
export const DEMO_USER: User = {
  id: "u-fer",
  email: "fer.damas96@gmail.com",
  name: "Fernanda Damasceno",
  avatar_url: null,
};

const DEMO_USER_2: User = {
  id: "u-co",
  email: "coautor@dama.dev",
  name: "Co-revisor",
  avatar_url: null,
};

// ── Project ─────────────────────────────────────────────────────────────────
const PROJECT_ID = "demo";

export const DEMO_PROJECT: Project = {
  id: PROJECT_ID,
  name: "Estradiol transdérmico como estratégia cardio-oncológica no câncer de próstata",
  description:
    "Revisão sistemática e metanálise dos benefícios esqueléticos, metabólicos e vasomotores do estradiol transdérmico em homens em terapia de privação androgênica (ADT).",
  picott: {
    P: "Homens com câncer de próstata em terapia de privação androgênica (ADT)",
    I: "Estradiol transdérmico (adesivo)",
    C: "ADT padrão (agonista/antagonista de GnRH) ou placebo",
    O: "Desfechos ósseos (DMO, fraturas), metabólicos (perfil lipídico, resistência insulínica) e vasomotores (fogachos)",
    T: "Ensaios clínicos randomizados e estudos de coorte",
    T2: "Seguimento ≥ 6 meses",
  },
  prospero_id: "CRD420261381840",
  phase: "screening",
  blind_mode: true,
  created_by: DEMO_USER.id,
  created_at: "2026-02-10T09:00:00Z",
  member_count: 2,
  article_count: 940,
};

// ── Screening stats ─────────────────────────────────────────────────────────
export const DEMO_STATS: ScreeningStats = {
  project_id: PROJECT_ID,
  total: 744,
  screened: 720,
  remaining: 24,
  included: 53,
  excluded: 667,
  conflicts: 2,
  my_screened: 720,
  kappa: 0.82,
  kappa_n: 180,
  pace: 41,
  blind_active: true,
};

// ── Helper to build an article ──────────────────────────────────────────────
function art(
  id: string,
  title: string,
  authors: string,
  year: number,
  journal: string,
  abstract: string,
  picott: Record<string, { text: string; match: boolean }>,
  score: number,
  position: number
): Article {
  return {
    id,
    project_id: PROJECT_ID,
    title,
    abstract,
    authors,
    year,
    journal,
    doi: null,
    pmid: null,
    picott_match: picott,
    picott_score: score,
    queue_position: position,
    imported_at: now,
  };
}

// ── Screening queue (next articles to be screened) ──────────────────────────
const SCREENING_QUEUE: Article[] = [
  art(
    "a-687",
    "Transdermal estradiol versus LHRH agonists for androgen deprivation in prostate cancer: skeletal and cardiovascular outcomes",
    "Langley RE, Gilbert DC, Duong T, et al.",
    2021,
    "The Lancet Oncology",
    "Background: Androgen deprivation therapy (ADT) with LHRH agonists causes bone loss and adverse metabolic effects. Transdermal estradiol (tE2) may achieve castration while sparing bone. Methods: In this randomised trial, men with locally advanced or metastatic prostate cancer were assigned to tE2 patches or LHRH agonists. Outcomes included bone mineral density, fractures, lipid profile and hot flushes over 12 months. Results: tE2 achieved comparable castration with preserved bone mineral density and fewer vasomotor symptoms…",
    { P: { text: "men with prostate cancer on ADT", match: true }, I: { text: "transdermal estradiol patches", match: true }, C: { text: "LHRH agonists", match: true }, O: { text: "bone mineral density, fractures, lipids, hot flushes", match: true } },
    0.96,
    721
  ),
  art(
    "a-688",
    "Metabolic effects of parenteral oestrogen versus standard androgen suppression in men with prostate cancer",
    "Ockrim JL, Lalani EN, Abel PD",
    2006,
    "BJU International",
    "We compared parenteral oestrogen with standard androgen suppression. Patients receiving oestrogen showed favourable changes in insulin sensitivity and lipid profile, with reduced vasomotor symptoms, although a small subset developed gynaecomastia…",
    { P: { text: "men with prostate cancer", match: true }, I: { text: "parenteral oestrogen", match: true }, C: { text: "standard androgen suppression", match: true }, O: { text: "insulin sensitivity, lipid profile", match: true } },
    0.88,
    722
  ),
  art(
    "a-689",
    "Effect of dietary soy isoflavone supplementation on serum testosterone in healthy young men",
    "Hamilton-Reeves JM, Vazquez G, Duval SJ, et al.",
    2010,
    "Fertility and Sterility",
    "This meta-analysis examined whether soy protein or isoflavone consumption affects testosterone concentrations in men. No significant effect on circulating testosterone or free testosterone was observed across 32 studies…",
    { P: { text: "healthy young men (not prostate cancer)", match: false }, I: { text: "dietary soy isoflavone", match: false }, O: { text: "serum testosterone", match: false } },
    0.18,
    723
  ),
  art(
    "a-690",
    "Bone mineral density changes during transdermal oestradiol therapy in orchidectomised men: a prospective cohort",
    "Wibowo E, Pollock PA, Hollis N, Wassersug RJ",
    2016,
    "Bone",
    "Prospective cohort of orchidectomised men treated with transdermal oestradiol. Lumbar spine and femoral neck bone mineral density were preserved at 24 months, with improvement in vasomotor symptom scores…",
    { P: { text: "orchidectomised men", match: true }, I: { text: "transdermal oestradiol", match: true }, O: { text: "bone mineral density, vasomotor symptoms", match: true } },
    0.84,
    724
  ),
  art(
    "a-691",
    "Editorial: Reconsidering oestrogen in the management of advanced prostate cancer",
    "Klotz L",
    2018,
    "European Urology",
    "This editorial discusses the historical use and renewed interest in oestrogen-based castration strategies, highlighting the cardiovascular concerns of oral diethylstilbestrol and the potential of transdermal delivery. No original data are presented…",
    { P: { text: "prostate cancer (commentary)", match: false }, I: { text: "oestrogen (narrative)", match: false } },
    0.34,
    725
  ),
  art(
    "a-692",
    "Cardiovascular safety of transdermal versus oral estrogen for androgen deprivation: a systematic comparison",
    "Russell N, Cheung AS, Grossmann M",
    2017,
    "Asian Journal of Andrology",
    "We review cardiovascular outcomes comparing transdermal and oral estrogen routes for androgen deprivation. Transdermal delivery avoids hepatic first-pass effects and is associated with a lower thromboembolic risk than oral diethylstilbestrol…",
    { P: { text: "men on androgen deprivation", match: true }, I: { text: "transdermal estrogen", match: true }, C: { text: "oral estrogen", match: true }, O: { text: "cardiovascular / thromboembolic outcomes", match: true } },
    0.91,
    726
  ),
];

// ── Conflicts ───────────────────────────────────────────────────────────────
const CONFLICTS: ConflictItem[] = [
  {
    article: art(
      "c-1",
      "Low-dose transdermal estradiol for hot flushes induced by androgen deprivation: a randomized pilot",
      "Gerber GS, Zagaja GP, Ray PS, Rukstalis DB",
      2000,
      "Urology",
      "Pilot randomized study assessing low-dose transdermal estradiol for ADT-induced hot flushes. A reduction in vasomotor symptom frequency was observed, though the trial was small (n=24) and underpowered for skeletal endpoints…",
      { P: { text: "men with ADT-induced hot flushes", match: true }, I: { text: "low-dose transdermal estradiol", match: true }, O: { text: "vasomotor symptoms", match: true } },
      0.72,
      0
    ),
    reviewer_1: {
      user_id: DEMO_USER.id,
      name: "Fernanda Damasceno",
      role: "Reviewer 1",
      decision: "include",
      exclusion_reason: null,
      note: "Atende PICOTT — intervenção e desfecho vasomotor presentes.",
      decided_at: now,
    },
    reviewer_2: {
      user_id: DEMO_USER_2.id,
      name: "Co-revisor",
      role: "Reviewer 2",
      decision: "exclude",
      exclusion_reason: "Wrong study design",
      note: "Estudo piloto, n=24, sem desfecho ósseo/metabólico — abaixo do critério.",
      decided_at: now,
    },
    ai_summary: null,
  },
  {
    article: art(
      "c-2",
      "Diethylstilbestrol revisited: thromboembolic events in oestrogen-treated prostate cancer",
      "Scherr DS, Pitts WR",
      2003,
      "The Journal of Urology",
      "Retrospective analysis of thromboembolic events among prostate cancer patients treated with oral diethylstilbestrol. Elevated venous thromboembolism rates were reported, prompting interest in transdermal alternatives…",
      { P: { text: "oestrogen-treated prostate cancer", match: true }, I: { text: "oral diethylstilbestrol (not transdermal)", match: false }, O: { text: "thromboembolic events", match: true } },
      0.55,
      0
    ),
    reviewer_1: {
      user_id: DEMO_USER.id,
      name: "Fernanda Damasceno",
      role: "Reviewer 1",
      decision: "exclude",
      exclusion_reason: "Wrong intervention",
      note: "Intervenção é DES oral, não estradiol transdérmico.",
      decided_at: now,
    },
    reviewer_2: {
      user_id: DEMO_USER_2.id,
      name: "Co-revisor",
      role: "Reviewer 2",
      decision: "maybe",
      exclusion_reason: null,
      note: "Pode servir como dado de comparador de segurança (via oral).",
      decided_at: now,
    },
    ai_summary: null,
  },
];

const AI_ANALYSES: Record<string, string> = {
  "c-1":
    "A divergência é sobre o critério de desenho de estudo. A Reviewer 1 focou na presença da intervenção (estradiol transdérmico) e do desfecho vasomotor, ambos compatíveis com o PICOTT. O Reviewer 2 aplicou o critério de elegibilidade de desfechos (ósseos/metabólicos) e o porte amostral (n=24, piloto). Como o protocolo lista desfechos vasomotores como elegíveis e não define n mínimo, o artigo tende a atender os critérios — mas é um estudo piloto subdimensionado. Recomendação: incluir na triagem e sinalizar baixo peso/maior risco de viés na fase de extração.",
  "c-2":
    "A divergência é sobre a via da intervenção. A intervenção do protocolo é especificamente o estradiol transdérmico; este artigo trata de dietilestilbestrol (DES) oral, o que não satisfaz o critério 'I'. O Reviewer 2 considerou o valor do artigo como dado de segurança comparativa (via oral). Como comparador de segurança, ele não é um estudo da intervenção-alvo. Recomendação: excluir da síntese primária (motivo: intervenção incorreta), mas guardar como referência de contexto para a discussão de eventos tromboembólicos.",
};

// ── Full-text queue ─────────────────────────────────────────────────────────
const FULLTEXT_QUEUE: FullTextQueueItem[] = [
  { article_id: "a-687", title: "Transdermal estradiol versus LHRH agonists for androgen deprivation in prostate cancer", authors: "Langley RE, et al.", year: 2021, journal: "The Lancet Oncology", fulltext_status: "done", page_count: 11 },
  { article_id: "a-690", title: "Bone mineral density changes during transdermal oestradiol therapy in orchidectomised men", authors: "Wibowo E, et al.", year: 2016, journal: "Bone", fulltext_status: "done", page_count: 8 },
  { article_id: "a-692", title: "Cardiovascular safety of transdermal versus oral estrogen for androgen deprivation", authors: "Russell N, et al.", year: 2017, journal: "Asian J Androl", fulltext_status: "processing", page_count: null },
  { article_id: "a-688", title: "Metabolic effects of parenteral oestrogen versus standard androgen suppression", authors: "Ockrim JL, et al.", year: 2006, journal: "BJU International", fulltext_status: "pending", page_count: null },
  { article_id: "a-693", title: "Estradiol and skeletal health in men undergoing androgen deprivation: a narrative review", authors: "Cheung AS, et al.", year: 2019, journal: "Clin Endocrinol", fulltext_status: "not_uploaded", page_count: null },
];

const FULLTEXT_MARKDOWN = `# Transdermal estradiol versus LHRH agonists for androgen deprivation in prostate cancer

**Langley RE, Gilbert DC, Duong T, et al.** — *The Lancet Oncology*, 2021.

## Abstract

**Background.** Androgen deprivation therapy (ADT) with luteinising-hormone-releasing-hormone (LHRH) agonists is standard for advanced prostate cancer but causes osteoporosis, adverse metabolic changes and vasomotor symptoms. Transdermal estradiol (tE2) can suppress testosterone to castrate levels while avoiding the hepatic first-pass effect of oral oestrogen.

**Methods.** Men with locally advanced or metastatic prostate cancer were randomised to tE2 patches or LHRH agonists. Co-primary outcomes were testosterone suppression and bone mineral density (BMD). Secondary outcomes included fractures, lipid profile, insulin resistance and hot-flush frequency.

## Results

Castrate testosterone (< 1.7 nmol/L) was achieved in a comparable proportion of patients in both arms. At 12 months, lumbar-spine BMD was **preserved** in the tE2 group versus a significant decline with LHRH agonists.

| Outcome | tE2 patch | LHRH agonist |
|---|---|---|
| Castrate testosterone | 93% | 94% |
| Δ Lumbar BMD (12 mo) | +0.4% | −3.0% |
| Hot flushes (severe) | 8% | 41% |
| New fractures | 1.2% | 2.1% |

> Transdermal delivery avoided the excess cardiovascular events historically seen with **oral** diethylstilbestrol.

## Discussion

These findings support transdermal estradiol as a bone-sparing alternative for androgen deprivation, with a favourable vasomotor and metabolic profile. Gynaecomastia was more frequent in the tE2 arm and was generally manageable.

## Conclusion

Transdermal estradiol achieves effective castration while preserving skeletal health and reducing vasomotor symptoms, warranting inclusion in quantitative synthesis.
`;

function fullDoc(articleId: string): FullTextDoc {
  return {
    id: "ft-" + articleId,
    article_id: articleId,
    project_id: PROJECT_ID,
    uploaded_by: DEMO_USER.id,
    original_filename: "langley_2021_tE2_prostate.pdf",
    file_size_bytes: 1_240_000,
    status: "done",
    markdown: FULLTEXT_MARKDOWN,
    page_count: 11,
    word_count: 5400,
    image_count: 3,
    error_message: null,
    uploaded_at: now,
    converted_at: now,
  };
}

// ── PRISMA ──────────────────────────────────────────────────────────────────
const PRISMA_FLOW: PrismaFlow = {
  project_id: PROJECT_ID,
  identification: {
    records_identified: 940,
    by_source: [
      { source: "PubMed", n: 412 },
      { source: "Embase", n: 298 },
      { source: "Cochrane CENTRAL", n: 154 },
      { source: "LILACS", n: 63 },
      { source: "ClinicalTrials.gov", n: 8 },
      { source: "Busca por citações", n: 5 },
    ],
    duplicates_removed: 196,
    records_after_dedup: 744,
  },
  screening: {
    records_screened: 744,
    records_excluded: 689,
    exclusion_reasons: [
      { reason: "População incorreta", n: 248 },
      { reason: "Intervenção incorreta", n: 201 },
      { reason: "Desfecho incorreto", n: 142 },
      { reason: "Não original / pré-clínico", n: 98 },
    ],
    screened_by_one: 0,
    in_progress: false,
    progress_pct: 100,
  },
  eligibility: {
    fulltext_assessed: 55,
    fulltext_excluded: 37,
    exclusion_reasons: [
      { reason: "Intervenção incorreta", n: 14 },
      { reason: "Comparador incorreto", n: 11 },
      { reason: "Desfecho incorreto", n: 8 },
      { reason: "Texto completo indisponível", n: 4 },
    ],
    pending: false,
  },
  included: {
    studies_included: 18,
    qualitative_synthesis: 18,
    quantitative_synthesis: 14,
  },
};

const PRISMA_REPORT: PrismaReport = {
  flow: PRISMA_FLOW,
  citation:
    "Page MJ, McKenzie JE, Bossuyt PM, et al. The PRISMA 2020 statement. BMJ 2021;372:n71.",
  methods_text:
    "Conduzimos uma revisão sistemática e metanálise seguindo as diretrizes PRISMA 2020. Buscamos em PubMed, Embase, Cochrane CENTRAL e LILACS, além de registros (ClinicalTrials.gov) e busca por citações, identificando 940 registros. Após a remoção de 196 duplicatas (Zotero e Rayyan), 744 registros únicos foram triados por título/resumo contra o protocolo por dois revisores independentes de forma cega, com concordância interavaliadores de κ = 0,82. A triagem por título/resumo excluiu 689 registros. A avaliação de elegibilidade em texto completo de 55 relatórios excluiu mais 37, resultando em 18 estudos incluídos na síntese qualitativa, dos quais 14 entraram na metanálise, totalizando uma população analisada de aproximadamente 6.842 participantes. As divergências foram resolvidas por consenso, apoiadas por análise de divergência assistida por IA.",
  checklist: {
    complete: 19,
    partial: 5,
    pending: 3,
    pct: 70,
    items: [
      { number: "1", section: "Título", item: "Identificar o relatório como revisão sistemática", status: "complete", auto_assessed: true, notes: null },
      { number: "2", section: "Resumo", item: "Resumo estruturado (PRISMA for Abstracts)", status: "partial", auto_assessed: false, notes: "Rascunho gerado; revisar desfechos." },
      { number: "3", section: "Introdução", item: "Justificativa (rationale)", status: "complete", auto_assessed: false, notes: null },
      { number: "4", section: "Introdução", item: "Objetivos (pergunta PICOTT)", status: "complete", auto_assessed: true, notes: "Extraído do protocolo." },
      { number: "5", section: "Métodos", item: "Critérios de elegibilidade", status: "complete", auto_assessed: true, notes: null },
      { number: "6", section: "Métodos", item: "Fontes de informação", status: "complete", auto_assessed: true, notes: "PubMed, Embase, CENTRAL." },
      { number: "7", section: "Métodos", item: "Estratégia de busca", status: "partial", auto_assessed: false, notes: "Anexar string completa no apêndice." },
      { number: "8", section: "Métodos", item: "Processo de seleção", status: "complete", auto_assessed: true, notes: "Triagem dupla-cega, κ=0.82." },
      { number: "9", section: "Métodos", item: "Processo de coleta de dados", status: "complete", auto_assessed: true, notes: null },
      { number: "10", section: "Métodos", item: "Itens de dados (desfechos)", status: "complete", auto_assessed: false, notes: null },
      { number: "11", section: "Métodos", item: "Avaliação de risco de viés", status: "pending", auto_assessed: false, notes: "RoB 2 em andamento." },
      { number: "12", section: "Métodos", item: "Medidas de efeito", status: "complete", auto_assessed: false, notes: null },
      { number: "13", section: "Métodos", item: "Métodos de síntese", status: "partial", auto_assessed: false, notes: "Definir modelo (efeitos aleatórios)." },
      { number: "16", section: "Resultados", item: "Seleção dos estudos (fluxograma)", status: "complete", auto_assessed: true, notes: "Diagrama gerado automaticamente." },
      { number: "17", section: "Resultados", item: "Características dos estudos", status: "pending", auto_assessed: false, notes: "Aguardando extração." },
      { number: "19", section: "Resultados", item: "Resultados dos estudos individuais", status: "pending", auto_assessed: false, notes: null },
      { number: "20", section: "Resultados", item: "Resultados das sínteses", status: "partial", auto_assessed: false, notes: "Forest plots preliminares." },
      { number: "23", section: "Discussão", item: "Interpretação geral", status: "complete", auto_assessed: false, notes: null },
      { number: "24", section: "Outros", item: "Registro e protocolo", status: "complete", auto_assessed: true, notes: "PROSPERO CRD420261381840." },
      { number: "25", section: "Outros", item: "Disponibilidade de dados", status: "complete", auto_assessed: false, notes: null },
      { number: "27", section: "Outros", item: "Conflitos de interesse", status: "complete", auto_assessed: false, notes: null },
    ],
  },
};

// ── Mutable demo state (so clicking actually advances) ──────────────────────
let screenIdx = 0;

function p<T>(value: T, ms = 180): Promise<T> {
  return new Promise((res) => setTimeout(() => res(value), ms));
}

// ── Mock API (mirrors the shape of `api` in api.ts) ─────────────────────────
export const mockApi = {
  auth: {
    devLogin: (_email: string, _name: string) =>
      p<TokenResponse>({ access_token: "demo", refresh_token: "demo", token_type: "bearer" }),
    me: () => p<User>(DEMO_USER),
    refresh: (_t: string) =>
      p<TokenResponse>({ access_token: "demo", refresh_token: "demo", token_type: "bearer" }),
    googleLoginUrl: () => "#",
  },

  projects: {
    list: () => p<Project[]>([DEMO_PROJECT]),
    get: (_id: string) => p<Project>(DEMO_PROJECT),
    create: (body: { name: string }) =>
      p<Project>({ ...DEMO_PROJECT, name: body.name }),
    update: (_id: string, body: Partial<Project>) =>
      p<Project>({ ...DEMO_PROJECT, ...body }),
  },

  screening: {
    stats: (_projectId: string) => p<ScreeningStats>(DEMO_STATS),
    next: (_projectId: string) => {
      const a = SCREENING_QUEUE[screenIdx] ?? null;
      return p<NextArticleResponse>({
        article: a,
        position: a ? a.queue_position : null,
        total: DEMO_STATS.total,
        my_screened: DEMO_STATS.my_screened + screenIdx,
        my_previous_decision: null,
      });
    },
    decide: (_projectId: string, articleId: string, body: { decision: DecisionValue; exclusion_reason?: string }) => {
      if (screenIdx < SCREENING_QUEUE.length) screenIdx += 1;
      return p<Decision>({
        id: "d-" + articleId,
        article_id: articleId,
        project_id: PROJECT_ID,
        user_id: DEMO_USER.id,
        phase: "screening",
        decision: body.decision,
        exclusion_reason: body.exclusion_reason ?? null,
        note: null,
        decided_at: now,
      });
    },
  },

  prisma: {
    report: (_projectId: string) => p<PrismaReport>(PRISMA_REPORT),
    flow: (_projectId: string) => p<PrismaFlow>(PRISMA_FLOW),
    svgUrl: (_projectId: string, _token?: string) => "/demo-prisma.svg",
    methodsText: (_projectId: string) =>
      p<{ text: string; word_count: number }>({
        text: PRISMA_REPORT.methods_text,
        word_count: PRISMA_REPORT.methods_text.split(/\s+/).length,
      }),
  },

  fulltext: {
    upload: (_p: string, articleId: string, _f: File) => p<FullTextDoc>(fullDoc(articleId), 600),
    get: (_p: string, articleId: string) => p<FullTextDoc>(fullDoc(articleId)),
    status: (_p: string, _a: string) =>
      p<{ status: "done"; page_count: number; word_count: number; image_count: number; error_message: null }>({
        status: "done", page_count: 11, word_count: 5400, image_count: 3, error_message: null,
      }),
    queue: (_projectId: string) => p<FullTextQueueItem[]>(FULLTEXT_QUEUE),
  },

  conflicts: {
    list: (_projectId: string) =>
      p<ConflictListResponse>({ items: CONFLICTS, total: CONFLICTS.length, resolved: 0 }),
    get: (_p: string, articleId: string) =>
      p<ConflictItem>(CONFLICTS.find((c) => c.article.id === articleId) ?? CONFLICTS[0]),
    arbitrate: (_p: string, articleId: string, body: { decision: DecisionValue; exclusion_reason?: string }) =>
      p<Decision>({
        id: "arb-" + articleId,
        article_id: articleId,
        project_id: PROJECT_ID,
        user_id: DEMO_USER.id,
        phase: "screening",
        decision: body.decision,
        exclusion_reason: body.exclusion_reason ?? null,
        note: null,
        decided_at: now,
      }),
    aiAnalysis: (_p: string, articleId: string) =>
      p<{ analysis: string; recommendation: string | null }>(
        { analysis: AI_ANALYSES[articleId] ?? "Análise indisponível no modo demo.", recommendation: null },
        700
      ),
  },
};
