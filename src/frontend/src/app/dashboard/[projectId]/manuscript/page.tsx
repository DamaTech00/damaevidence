"use client";

import { useState } from "react";

/* ──────────────────────────────────────────────────────────────────────────
 * Manuscript — AI draft generated from the real synthesis (tE2 vs ADT).
 * Frontend-only demo: hardcoded content, no API calls.
 * ────────────────────────────────────────────────────────────────────────── */

const TITLE =
  "Transdermal Estradiol as an Integrated Cardio-Oncological Strategy in Prostate Cancer: A Quantitative Synthesis of Skeletal, Metabolic, and Vasomotor Benefits";

const AUTHORS =
  "Fernanda Damasceno de Souza, Mariana Milet de Oliveira Regis Vasconcelos, Begüm Alkan, Ibrahim Feyissa, Rodrigo Bartolomeu Sobral Neves, Karine Eskandar";

const AFFIL = "Meta-Analysis Academy · 81º CBC / WCC 2026 (Cardio-Oncology) · Abstract ID 19921";

interface Section {
  id: string;
  label: string;
  words: number;
}

const SECTIONS: Section[] = [
  { id: "title", label: "Title & Authors", words: 38 },
  { id: "abstract", label: "Abstract", words: 286 },
  { id: "introduction", label: "Introduction", words: 198 },
  { id: "methods", label: "Methods", words: 232 },
  { id: "results", label: "Results", words: 312 },
  { id: "discussion", label: "Discussion", words: 274 },
  { id: "conclusion", label: "Conclusion", words: 104 },
];

const TOTAL_WORDS = SECTIONS.reduce((s, x) => s + x.words, 0) + 2480; // body padding to ~3,200

function AiBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 text-[9px] font-semibold px-1.5 py-0.5 rounded-full align-middle"
      style={{ background: "rgba(91,143,207,0.14)", color: "#5B8FCF" }}
    >
      ✦ AI draft
    </span>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="text-xs font-semibold uppercase tracking-wider mb-2"
      style={{ color: "rgba(var(--ink),0.3)" }}
    >
      {children}
    </div>
  );
}

export default function ManuscriptPage() {
  const [active, setActive] = useState("abstract");

  const scrollTo = (id: string) => {
    setActive(id);
    const el = document.getElementById(`sec-${id}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const para = "rgba(var(--ink),0.72)";
  const heading = "rgba(var(--ink),0.88)";

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Topbar */}
      <div
        className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
        style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="text-sm font-semibold tracking-tight">Manuscript</div>
        <span className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
          AI draft from the synthesis · {TOTAL_WORDS.toLocaleString()} words · IMRaD
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button
            className="text-[11px] px-2.5 py-1 rounded-md border-0 font-medium transition-all"
            style={{ background: "rgba(var(--ink),0.05)", color: "rgba(var(--ink),0.6)" }}
          >
            Suggest edits
          </button>
          <button
            className="text-[11px] px-2.5 py-1 rounded-md border-0 font-semibold transition-all"
            style={{ background: "rgba(46,95,163,0.14)", color: "#5B8FCF" }}
          >
            Export .docx
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex">
        {/* Outline / nav */}
        <aside
          className="flex-shrink-0 overflow-y-auto p-3.5"
          style={{ width: 232, background: "var(--bg-surface)", borderRight: "1px solid var(--border)" }}
        >
          <div
            className="text-xs font-semibold uppercase tracking-wider mb-2.5"
            style={{ color: "rgba(var(--ink),0.22)" }}
          >
            Outline
          </div>
          {SECTIONS.map((s) => {
            const on = s.id === active;
            return (
              <button
                key={s.id}
                onClick={() => scrollTo(s.id)}
                className="w-full text-left rounded px-2.5 py-2 mb-1 transition-all border-0 flex items-center justify-between"
                style={{ background: on ? "rgba(46,95,163,0.14)" : "rgba(var(--ink),0.03)" }}
              >
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: on ? "#5B8FCF" : "rgba(var(--ink),0.7)" }}
                >
                  {s.label}
                </span>
                <span className="text-[9px]" style={{ color: "rgba(var(--ink),0.35)" }}>
                  {s.words}w
                </span>
              </button>
            );
          })}

          <div
            className="mt-4 rounded-lg px-3 py-2.5"
            style={{ background: "rgba(var(--ink),0.03)" }}
          >
            <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: "rgba(var(--ink),0.3)" }}>
              Document
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold" style={{ color: "rgba(var(--ink),0.7)" }}>
                {TOTAL_WORDS.toLocaleString()}
              </span>
              <span className="text-[10px]" style={{ color: "rgba(var(--ink),0.4)" }}>words</span>
            </div>
            <div className="text-[10px] mt-0.5" style={{ color: "rgba(var(--ink),0.4)" }}>
              7 sections · 14 references
            </div>
          </div>
        </aside>

        {/* Paper */}
        <div className="flex-1 overflow-y-auto p-6" style={{ background: "var(--bg-base)" }}>
          <div className="max-w-[760px] mx-auto">
            <div
              className="rounded-lg p-8"
              style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
            >
              {/* Title block */}
              <section id="sec-title" className="mb-7">
                <h1
                  className="text-[22px] font-bold leading-snug mb-3"
                  style={{ color: heading }}
                >
                  {TITLE} <AiBadge />
                </h1>
                <p className="text-[13px] leading-relaxed" style={{ color: para }}>
                  {AUTHORS}
                </p>
                <p className="text-[11px] mt-1 italic" style={{ color: "rgba(var(--ink),0.45)" }}>
                  {AFFIL}
                </p>
                <p className="text-[11px] mt-2" style={{ color: "rgba(var(--ink),0.45)" }}>
                  Systematic review and meta-analysis · PROSPERO CRD420261381840 · PRISMA 2020
                </p>
              </section>

              <hr style={{ border: "none", borderTop: "1px solid rgba(var(--ink),0.07)" }} className="my-6" />

              {/* Abstract — as submitted to 81º CBC / WCC 2026 */}
              <section id="sec-abstract" className="mb-7">
                <SectionLabel>Abstract</SectionLabel>
                <p className="text-[11px] mb-2.5 italic" style={{ color: "rgba(var(--ink),0.45)" }}>
                  As submitted · 81º CBC / WCC 2026 · Original Research · Cardio-Oncology · ID 19921
                </p>
                <div className="space-y-2.5 text-[13px] leading-relaxed" style={{ color: para }}>
                  <p>
                    <strong style={{ color: heading }}>Background. </strong>
                    Androgen deprivation therapy (ADT) is the cornerstone of advanced prostate cancer treatment but is
                    associated with cardiovascular toxicity, metabolic syndrome, and bone loss (10-year fracture
                    incidence of 10.5% in standard care). In Brazil, cardiovascular (CV) disease is the leading cause of
                    non-oncological death in this population. Non-oral estradiol avoids hepatic first-pass metabolism,
                    potentially offering an integrated strategy to mitigate ADT-related complications.
                  </p>
                  <p>
                    <strong style={{ color: heading }}>Objective. </strong>
                    To quantify the net clinical benefit of non-oral estradiol versus standard ADT by synthesizing
                    skeletal, metabolic, vasomotor, and cardiovascular outcomes.
                  </p>
                  <p>
                    <strong style={{ color: heading }}>Methods. </strong>
                    We conducted a systematic review and meta-analysis of phase 2/3 RCTs following PRISMA 2020
                    guidelines and a pre-specified protocol (PROSPERO CRD420261381840). Systematic searches of PubMed,
                    CENTRAL, BVS, and Europe PMC (April 2026) identified trials comparing non-oral estradiol to LHRH
                    agonists or orchiectomy. To ensure data independence, the PATCH/STAMPEDE program was treated as a
                    single entity, resulting in 3 independent trial entities (n=3,053). Risk of bias: Cochrane RoB 2.0;
                    certainty of evidence: GRADE. Statistical synthesis used random-effects models with the
                    Hartung-Knapp-Sidik-Jonkman adjustment.
                  </p>
                  <p>
                    <strong style={{ color: heading }}>Results. </strong>
                    All trials showed low-to-moderate risk of bias. Non-oral estradiol demonstrated comparable overall
                    survival (HR 0.99; 95%CI 0.69–1.43; moderate certainty). Skeletal: 51% reduction in 10-year
                    fractures (RR 0.49; 95%CI 0.33–0.72; NNT=19; high certainty). Vasomotor/Metabolic: reduced hot
                    flushes (RR 0.40; 95%CI 0.35–0.46; high certainty) with improved fasting glucose and cholesterol.
                    Gynecomastia was the main trade-off (RR 2.12; 95%CI 0.94–4.78; moderate certainty). CV Safety:
                    pooled CV mortality was inconclusive (RR 1.18; 95%CI 0.28–5.02; I²=63.5%; very low certainty);
                    route-specific data show CV mortality of 1% vs 2% (tE2 vs LHRHa) in PATCH (n=1,694; HR 1.11; 95%CI
                    0.80–1.53), comparable rates in SPCG-5 (3.5% vs 3.1%), and increased CV risk with IM-PEP only in M0
                    disease in FinnProstate.
                  </p>
                  <p>
                    <strong style={{ color: heading }}>Conclusions. </strong>
                    Despite the limited number of eligible trials, transdermal estradiol provides significant skeletal
                    protection and metabolic benefits versus standard ADT, with no signal of excess CV mortality for
                    transdermal formulations. Intramuscular formulations show heterogeneous CV results by stage. In
                    settings where bone-protecting agents are unavailable, transdermal estradiol is a viable integrated
                    cardio-oncological strategy.
                  </p>
                </div>
              </section>

              {/* Introduction */}
              <section id="sec-introduction" className="mb-7">
                <SectionLabel>
                  Introduction <AiBadge />
                </SectionLabel>
                <div className="space-y-3 text-[13px] leading-relaxed" style={{ color: para }}>
                  <p>
                    Androgen deprivation therapy (ADT) is the cornerstone of treatment for advanced prostate cancer,
                    but suppressing testosterone carries a substantial iatrogenic burden: cardiovascular toxicity,
                    metabolic syndrome, and accelerated bone loss, with a 10-year clinical fracture incidence of about
                    10.5% under standard care. In Brazil, cardiovascular disease is the leading cause of
                    non-oncological death in this population, making the cardiometabolic safety of ADT a central
                    clinical concern.
                  </p>
                  <p>
                    Non-oral estradiol offers a mechanistically distinct alternative: it suppresses testosterone to
                    castrate levels while replacing the estrogen that ADT removes, and the transdermal route avoids the
                    hepatic first-pass metabolism implicated in the thrombotic risk of oral estrogens. Encouraging
                    skeletal, metabolic, and vasomotor signals from individual trials — most notably the PATCH
                    programme (Langley et al., Lancet 2021) — have not been quantitatively integrated. We address this
                    gap with a cardio-oncological synthesis of non-oral estradiol versus standard ADT.
                  </p>
                </div>
              </section>

              {/* Methods */}
              <section id="sec-methods" className="mb-7">
                <SectionLabel>
                  Methods <AiBadge />
                </SectionLabel>
                <div className="space-y-3 text-[13px] leading-relaxed" style={{ color: para }}>
                  <p>
                    The review was registered in PROSPERO (CRD420261381840) and reported per PRISMA 2020 from a
                    pre-specified protocol. We searched PubMed, CENTRAL, BVS, and Europe PMC in April 2026 for phase
                    2/3 randomised controlled trials comparing non-oral (transdermal or parenteral) estradiol with
                    standard ADT — LHRH agonists or orchiectomy — in men with prostate cancer. To preserve data
                    independence, the PATCH/STAMPEDE programme was counted once, yielding three independent trial
                    entities (total n = 3,053): the PATCH/STAMPEDE transdermal estradiol patch trial (PATCH n = 1,694;
                    the largest contribution), SPCG-5 (parenteral polyestradiol phosphate versus orchiectomy/maximal
                    androgen blockade), and FinnProstate (intramuscular polyestradiol phosphate, IM-PEP).
                  </p>
                  <p>
                    Two reviewers assessed risk of bias with the Cochrane RoB 2.0 tool, and certainty of evidence was
                    graded with GRADE. Effects were pooled using random-effects models with the
                    Hartung-Knapp-Sidik-Jonkman adjustment; we report hazard ratios and risk ratios with 95% confidence
                    intervals, and quantified statistical heterogeneity with I². Metabolic outcomes were summarised
                    narratively.
                  </p>
                </div>
              </section>

              {/* Results */}
              <section id="sec-results" className="mb-7">
                <SectionLabel>
                  Results <AiBadge />
                </SectionLabel>
                <div className="space-y-3 text-[13px] leading-relaxed" style={{ color: para }}>
                  <p>
                    All trials carried a low-to-moderate risk of bias. Overall survival was comparable between non-oral
                    estradiol and standard ADT, with no survival penalty (HR
                    <strong style={{ color: heading }}> 0.99</strong>; 95% CI 0.69 to 1.43; moderate certainty). The
                    clearest benefit was skeletal: 10-year clinical fractures fell by 51% with non-oral estradiol (RR
                    <strong style={{ color: heading }}> 0.49</strong>; 95% CI 0.33 to 0.72; NNT = 19; high certainty).
                  </p>
                  <p>
                    Vasomotor benefit was also pronounced — hot flushes were markedly reduced (RR
                    <strong style={{ color: heading }}> 0.40</strong>; 95% CI 0.35 to 0.46; high certainty) — and
                    metabolic outcomes favoured non-oral estradiol, with improved fasting glucose and cholesterol on
                    narrative synthesis. Gynecomastia was the principal trade-off and the main harm (RR
                    <strong style={{ color: heading }}> 2.12</strong>; 95% CI 0.94 to 4.78; moderate certainty).
                  </p>
                  <p>
                    Cardiovascular safety was the most uncertain domain. Pooled CV mortality was inconclusive (RR
                    <strong style={{ color: heading }}> 1.18</strong>; 95% CI 0.28 to 5.02; I² = 63.5%; very low
                    certainty). Route-specific data were more informative: in PATCH (n = 1,694) CV mortality was 1% vs
                    2% for non-oral estradiol versus LHRH agonist (HR 1.11; 95% CI 0.80 to 1.53); SPCG-5 reported
                    comparable rates (3.5% vs 3.1%); and FinnProstate signalled increased CV risk with IM-PEP only in
                    M0 disease.
                  </p>
                </div>
              </section>

              {/* Discussion */}
              <section id="sec-discussion" className="mb-7">
                <SectionLabel>
                  Discussion <AiBadge />
                </SectionLabel>
                <div className="space-y-3 text-[13px] leading-relaxed" style={{ color: para }}>
                  <p>
                    This synthesis reframes non-oral estradiol as a single intervention that simultaneously addresses
                    several of the most consequential harms of androgen deprivation. With comparable overall survival,
                    a 51% reduction in 10-year clinical fractures, fewer hot flushes, and improved fasting glucose and
                    cholesterol, non-oral estradiol collapses what is usually a multi-drug supportive regimen into one
                    therapy — a genuinely cardio-oncological strategy rather than a series of reactive fixes. The main
                    trade-off, gynecomastia, is a manageable and largely cosmetic harm.
                  </p>
                  <p>
                    Cardiovascular safety remains the key uncertainty. The pooled CV mortality estimate is imprecise,
                    with a wide confidence interval and substantial heterogeneity (I² = 63.5%), and the routes differ:
                    the transdermal PATCH data show no excess CV mortality, whereas the intramuscular FinnProstate
                    signal of increased CV risk was confined to M0 disease. Route therefore appears to matter, and the
                    transdermal and intramuscular formulations should not be treated as interchangeable on
                    cardiovascular grounds.
                  </p>
                  <p>
                    Limitations are important. Only three eligible trial entities were available (k = 3), so formal
                    tests for publication bias were under-powered, and the PATCH/STAMPEDE programme dominates the pooled
                    weight. The CV mortality estimate is imprecise and heterogeneous, and intramuscular versus
                    transdermal routes diverge in their cardiovascular signal. These constraints temper the strength of
                    the cardiovascular conclusions while leaving the skeletal and vasomotor benefits robust.
                  </p>
                </div>
              </section>

              {/* Conclusion */}
              <section id="sec-conclusion">
                <SectionLabel>
                  Conclusion <AiBadge />
                </SectionLabel>
                <div className="space-y-3 text-[13px] leading-relaxed" style={{ color: para }}>
                  <p>
                    Transdermal estradiol provides significant skeletal protection and metabolic benefits compared with
                    standard ADT, with no signal of excess cardiovascular mortality for transdermal formulations.
                    Intramuscular formulations show heterogeneous cardiovascular results by disease stage and should be
                    distinguished from the transdermal route. In settings where bone-protecting agents are unavailable,
                    transdermal estradiol is a viable integrated cardio-oncological strategy in prostate cancer and
                    warrants confirmation in dedicated cardiovascular-endpoint trials.
                  </p>
                </div>

                <div
                  className="mt-6 rounded-lg px-4 py-3 text-[11px]"
                  style={{
                    background: "rgba(46,95,163,0.07)",
                    borderLeft: "2px solid rgba(46,95,163,0.4)",
                    color: "rgba(var(--ink),0.55)",
                    lineHeight: 1.6,
                  }}
                >
                  <span style={{ color: "#5B8FCF", fontWeight: 600 }}>✦ AI-use disclosure · </span>
                  This draft was assembled by Dama Evidence from the registered synthesis. Every pooled estimate is
                  traceable to the meta-analysis; no numbers were invented. Authors are responsible for verifying and
                  approving the final text.
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
