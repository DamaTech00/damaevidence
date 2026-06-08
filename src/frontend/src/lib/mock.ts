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
  name: "Co-reviewer",
  avatar_url: null,
};

// ── Project ─────────────────────────────────────────────────────────────────
const PROJECT_ID = "demo";

export const DEMO_PROJECT: Project = {
  id: PROJECT_ID,
  name: "Transdermal estradiol as a cardio-oncology strategy in prostate cancer",
  description:
    "Systematic review and meta-analysis of the skeletal, metabolic and vasomotor benefits of transdermal estradiol in men on androgen deprivation therapy (ADT).",
  picott: {
    P: "Men with prostate cancer on androgen deprivation therapy (ADT)",
    I: "Transdermal estradiol (patch)",
    C: "Standard ADT (GnRH agonist/antagonist) or placebo",
    O: "Bone outcomes (BMD, fractures), metabolic (lipid profile, insulin resistance) and vasomotor (hot flushes)",
    T: "Randomized controlled trials and cohort studies",
    T2: "Follow-up ≥ 6 months",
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
  total: 229,
  screened: 220,
  remaining: 9,
  included: 14,
  excluded: 206,
  conflicts: 2,
  my_screened: 220,
  kappa: 0.82,
  kappa_n: 120,
  pace: 38,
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
      note: "Meets PICOTT — intervention and vasomotor outcome present.",
      decided_at: now,
    },
    reviewer_2: {
      user_id: DEMO_USER_2.id,
      name: "Co-reviewer",
      role: "Reviewer 2",
      decision: "exclude",
      exclusion_reason: "Wrong study design",
      note: "Pilot study, n=24, no bone/metabolic outcome — below the criterion.",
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
      note: "Intervention is oral DES, not transdermal estradiol.",
      decided_at: now,
    },
    reviewer_2: {
      user_id: DEMO_USER_2.id,
      name: "Co-reviewer",
      role: "Reviewer 2",
      decision: "maybe",
      exclusion_reason: null,
      note: "Could serve as a safety-comparator data point (oral route).",
      decided_at: now,
    },
    ai_summary: null,
  },
];

const AI_ANALYSES: Record<string, string> = {
  "c-1":
    "The disagreement is about the study-design criterion. Reviewer 1 focused on the presence of the intervention (transdermal estradiol) and the vasomotor outcome, both consistent with the PICOTT. Reviewer 2 applied the outcome eligibility criterion (bone/metabolic) and the sample size (n=24, pilot). Since the protocol lists vasomotor outcomes as eligible and does not define a minimum n, the article tends to meet the criteria — but it is an underpowered pilot study. Recommendation: include in screening and flag low weight / higher risk of bias at the extraction phase.",
  "c-2":
    "The disagreement is about the intervention route. The protocol's intervention is specifically transdermal estradiol; this article deals with oral diethylstilbestrol (DES), which does not satisfy the 'I' criterion. Reviewer 2 considered the article's value as comparative safety data (oral route). As a safety comparator, it is not a study of the target intervention. Recommendation: exclude from the primary synthesis (reason: wrong intervention), but keep it as a context reference for the discussion of thromboembolic events.",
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
// NOTE: included studies, databases, and n are REAL (as submitted, 81º CBC/WCC
// 2026; PROSPERO CRD420261381840). The upstream search-yield counts are
// ILLUSTRATIVE (kept internally consistent) pending the final search export.
const PRISMA_FLOW: PrismaFlow = {
  project_id: PROJECT_ID,
  identification: {
    records_identified: 287,
    by_source: [
      { source: "PubMed", n: 132 },
      { source: "CENTRAL", n: 71 },
      { source: "BVS", n: 49 },
      { source: "Europe PMC", n: 35 },
    ],
    duplicates_removed: 58,
    records_after_dedup: 229,
  },
  screening: {
    records_screened: 229,
    records_excluded: 214,
    exclusion_reasons: [
      { reason: "Wrong population", n: 96 },
      { reason: "Wrong intervention (not non-oral estradiol)", n: 71 },
      { reason: "Wrong outcome", n: 33 },
      { reason: "Not original / preclinical", n: 14 },
    ],
    screened_by_one: 0,
    in_progress: false,
    progress_pct: 100,
  },
  eligibility: {
    fulltext_assessed: 15,
    fulltext_excluded: 12,
    exclusion_reasons: [
      { reason: "Wrong comparator", n: 5 },
      { reason: "Not non-oral estradiol", n: 4 },
      { reason: "Overlapping/duplicate cohort", n: 2 },
      { reason: "Full text unavailable", n: 1 },
    ],
    pending: false,
  },
  included: {
    studies_included: 3,
    qualitative_synthesis: 3,
    quantitative_synthesis: 3,
  },
};

const PRISMA_REPORT: PrismaReport = {
  flow: PRISMA_FLOW,
  citation:
    "Page MJ, McKenzie JE, Bossuyt PM, et al. The PRISMA 2020 statement. BMJ 2021;372:n71.",
  methods_text:
    "We conducted a systematic review and meta-analysis of phase 2/3 randomized controlled trials following the PRISMA 2020 guidelines and a pre-specified protocol (PROSPERO CRD420261381840). We searched PubMed, CENTRAL, BVS, and Europe PMC (April 2026) for trials comparing non-oral (transdermal or parenteral) estradiol with LHRH agonists or orchiectomy. Records were screened by two independent reviewers in a blinded manner. To preserve data independence, the PATCH/STAMPEDE program was treated as a single entity, yielding 3 independent trial entities (PATCH/STAMPEDE, SPCG-5, FinnProstate; total n = 3,053). Risk of bias was assessed with the Cochrane RoB 2.0 tool and certainty of evidence with GRADE. Effects were pooled using random-effects models with the Hartung-Knapp-Sidik-Jonkman adjustment. (Search-yield counts shown in the flow diagram are illustrative, pending the final search export.)",
  checklist: {
    complete: 19,
    partial: 5,
    pending: 3,
    pct: 70,
    items: [
      { number: "1", section: "Title", item: "Identify the report as a systematic review", status: "complete", auto_assessed: true, notes: null },
      { number: "2", section: "Abstract", item: "Structured abstract (PRISMA for Abstracts)", status: "partial", auto_assessed: false, notes: "Draft generated; review outcomes." },
      { number: "3", section: "Introduction", item: "Rationale", status: "complete", auto_assessed: false, notes: null },
      { number: "4", section: "Introduction", item: "Objectives (PICOTT question)", status: "complete", auto_assessed: true, notes: "Extracted from the protocol." },
      { number: "5", section: "Methods", item: "Eligibility criteria", status: "complete", auto_assessed: true, notes: null },
      { number: "6", section: "Methods", item: "Information sources", status: "complete", auto_assessed: true, notes: "PubMed, Embase, CENTRAL." },
      { number: "7", section: "Methods", item: "Search strategy", status: "partial", auto_assessed: false, notes: "Attach the full string in the appendix." },
      { number: "8", section: "Methods", item: "Selection process", status: "complete", auto_assessed: true, notes: "Double-blind screening, κ=0.82." },
      { number: "9", section: "Methods", item: "Data collection process", status: "complete", auto_assessed: true, notes: null },
      { number: "10", section: "Methods", item: "Data items (outcomes)", status: "complete", auto_assessed: false, notes: null },
      { number: "11", section: "Methods", item: "Risk-of-bias assessment", status: "pending", auto_assessed: false, notes: "RoB 2 in progress." },
      { number: "12", section: "Methods", item: "Effect measures", status: "complete", auto_assessed: false, notes: null },
      { number: "13", section: "Methods", item: "Synthesis methods", status: "partial", auto_assessed: false, notes: "Define the model (random-effects)." },
      { number: "16", section: "Results", item: "Study selection (flow diagram)", status: "complete", auto_assessed: true, notes: "Diagram generated automatically." },
      { number: "17", section: "Results", item: "Study characteristics", status: "pending", auto_assessed: false, notes: "Awaiting extraction." },
      { number: "19", section: "Results", item: "Results of individual studies", status: "pending", auto_assessed: false, notes: null },
      { number: "20", section: "Results", item: "Results of syntheses", status: "partial", auto_assessed: false, notes: "Preliminary forest plots." },
      { number: "23", section: "Discussion", item: "General interpretation", status: "complete", auto_assessed: false, notes: null },
      { number: "24", section: "Other", item: "Registration and protocol", status: "complete", auto_assessed: true, notes: "PROSPERO CRD420261381840." },
      { number: "25", section: "Other", item: "Data availability", status: "complete", auto_assessed: false, notes: null },
      { number: "27", section: "Other", item: "Conflicts of interest", status: "complete", auto_assessed: false, notes: null },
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
        { analysis: AI_ANALYSES[articleId] ?? "Analysis unavailable in demo mode.", recommendation: null },
        700
      ),
  },
};
