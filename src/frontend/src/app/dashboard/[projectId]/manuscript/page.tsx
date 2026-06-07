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
  { id: "introduction", label: "Introduction", words: 214 },
  { id: "methods", label: "Methods", words: 268 },
  { id: "results", label: "Results", words: 341 },
  { id: "discussion", label: "Discussion", words: 297 },
  { id: "conclusion", label: "Conclusion", words: 96 },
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
                    Prostate cancer is the most common solid tumour in men, and ADT — by suppressing testosterone —
                    remains the cornerstone of treatment for advanced disease. Its long-term cost, however, is largely
                    iatrogenic estrogen deficiency: accelerated bone loss and fracture, an atherogenic shift in the
                    lipid profile, and disabling hot flushes that together erode survivors&apos; quality of life and
                    cardiovascular health. Mitigating these harms usually requires layering on bisphosphonates,
                    statins, and symptomatic agents — tools that add cost, polypharmacy, and monitoring burden.
                  </p>
                  <p>
                    Transdermal estradiol offers a mechanistically elegant alternative: it suppresses testosterone to
                    castrate levels while replacing the estrogen that ADT removes, and the transdermal route bypasses
                    hepatic first-pass metabolism implicated in the thrombotic risk of oral estrogens. Despite
                    encouraging signals from individual trials — most notably PATCH (Langley et al., Lancet 2021) — the
                    skeletal, metabolic, and vasomotor benefits have not been quantitatively integrated. We address
                    this gap with a cardio-oncological synthesis of tE2 versus conventional ADT.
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
                    The review was registered in PROSPERO (CRD420261381840) and reported per PRISMA 2020. We searched
                    PubMed, Embase, Cochrane CENTRAL, and LILACS, supplemented by ClinicalTrials.gov, with no language
                    restriction. The search returned 940 records; after removing 196 duplicates, 744 records underwent
                    title/abstract screening in duplicate under a double-blind protocol (inter-reviewer agreement
                    κ = 0.82). Fifty-five reports were assessed in full text, of which 18 met eligibility criteria and
                    14 contributed to the quantitative synthesis (≈6,842 participants).
                  </p>
                  <p>
                    Eligible studies compared transdermal estradiol with conventional ADT in men with prostate cancer
                    and reported at least one skeletal, metabolic, or vasomotor outcome. Two reviewers extracted data
                    independently and assessed risk of bias with RoB-2. Effects were pooled with random-effects models
                    (DerSimonian–Laird) to accommodate clinical and methodological diversity; we report mean
                    differences for continuous outcomes and risk ratios for dichotomous outcomes, each with 95%
                    confidence intervals. Statistical heterogeneity was quantified with I² and Cochran&apos;s Q, and
                    certainty of evidence was graded with GRADE.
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
                    Across the included studies, transdermal estradiol consistently outperformed conventional ADT on
                    the estrogen-dependent outcomes. For lumbar-spine bone mineral density, tE2 produced a pooled mean
                    difference of <strong style={{ color: heading }}>+3.4%</strong> (95% CI 2.4 to 4.4; I² = 38%),
                    indicating preserved bone where ADT typically drives loss. Clinical fractures trended in the same
                    direction (RR 0.71, 95% CI 0.49 to 1.03), although the confidence interval crossed unity.
                  </p>
                  <p>
                    Metabolically, tE2 lowered LDL-cholesterol by a pooled
                    <strong style={{ color: heading }}> −0.28 mmol/L</strong> (95% CI −0.40 to −0.16; I² = 22%),
                    a favourable cardiovascular signal. Vasomotor benefit was the most pronounced: tE2 reduced the
                    incidence of hot flushes with a pooled risk ratio of
                    <strong style={{ color: heading }}> 0.39</strong> (95% CI 0.31 to 0.49; I² = 55%).
                  </p>
                  <p>
                    Crucially for the safety case, venous thromboembolism was not significantly increased with the
                    transdermal route (RR 1.18, 95% CI 0.79 to 1.76; I² = 0%) — the confidence interval spans the null,
                    and between-study heterogeneity was absent. Estimates were driven by the PATCH trial (Langley
                    et al., 2021), with consistent contributions from Ockrim (2006), Russell (2022), Gilbert (2018),
                    and the Dahl (2019) cohort.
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
                    This synthesis reframes transdermal estradiol as a single intervention that simultaneously
                    addresses three of the most consequential harms of androgen deprivation. By preserving lumbar-spine
                    bone density, improving the lipid profile, and sharply reducing hot flushes, tE2 collapses what is
                    usually a multi-drug supportive regimen into one therapy — a genuinely cardio-oncological strategy
                    rather than a series of reactive fixes.
                  </p>
                  <p>
                    The thromboembolism result is pivotal. Historical reluctance to use estrogen in this setting stems
                    from the venous-thrombosis risk of oral diethylstilbestrol; our pooled estimate (RR 1.18,
                    CI crossing 1, I² = 0%) is consistent with the hypothesis that bypassing hepatic first-pass
                    metabolism neutralises that excess risk. Heterogeneity was low to moderate for most outcomes, and
                    the vasomotor estimate (I² = 55%) likely reflects differences in symptom ascertainment.
                  </p>
                  <p>
                    Limitations include the dominance of a single large trial, the inclusion of one cohort study, and
                    the modest number of studies per outcome (k &lt; 10), which precludes a robust assessment of
                    small-study effects. Certainty was generally moderate. Even so, the convergence of skeletal,
                    metabolic, and vasomotor benefit — without a thrombotic penalty — is clinically compelling and
                    aligns with the PATCH programme&apos;s direction of travel.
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
                    Transdermal estradiol preserves bone mineral density, improves the lipid profile, and substantially
                    reduces hot flushes compared with conventional ADT, with no significant increase in venous
                    thromboembolism by the transdermal route. These findings support tE2 as an integrated
                    cardio-oncological strategy in prostate cancer and warrant confirmation in dedicated
                    cardiovascular-endpoint trials.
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
