/* ──────────────────────────────────────────────────────────────────────────
 * LaTeX Export — .tex source (left) + compiled preview (right).
 * Frontend-only demo: hardcoded content, no API calls.
 * ────────────────────────────────────────────────────────────────────────── */

const TITLE =
  "Transdermal Estradiol as an Integrated Cardio-Oncological Strategy in Prostate Cancer: A Quantitative Synthesis of Skeletal, Metabolic, and Vasomotor Benefits";

const TEX = String.raw`\documentclass[11pt]{article}
\usepackage[utf8]{inputenc}
\usepackage{amsmath,booktabs,graphicx,authblk,geometry}
\geometry{margin=1in}

\title{Transdermal Estradiol as an Integrated Cardio-Oncological
  Strategy in Prostate Cancer: A Quantitative Synthesis of
  Skeletal, Metabolic, and Vasomotor Benefits}

\author[1]{Fernanda Damasceno de Souza}
\author[1]{Karine Eskandar}
\author[1]{Mariana Milet de Oliveira Regis Vasconcelos}
\author[1]{Begüm Alkan}
\author[1]{Ibrahim Feyissa}
\author[1]{Rodrigo Bartolomeu Sobral Neves}
\affil[1]{Meta-Analysis Academy}

\date{}

\begin{document}
\maketitle

\begin{abstract}
\noindent\textbf{Background.} Androgen-deprivation therapy (ADT) is the
backbone of advanced prostate-cancer treatment, but the resulting estrogen
deficiency drives bone loss, an adverse lipid profile, and vasomotor
symptoms. We quantified the effects of transdermal estradiol (tE2) versus
conventional ADT.

\noindent\textbf{Methods.} Following PRISMA 2020, we searched PubMed, Embase,
Cochrane CENTRAL, and LILACS plus ClinicalTrials.gov. Records were screened
in duplicate (double-blind, $\kappa = 0.82$). Random-effects models
(DerSimonian--Laird) pooled mean differences (MD) and risk ratios (RR).

\noindent\textbf{Results.} Eighteen studies (14 in the meta-analysis;
$\approx$6{,}842 participants) were included. tE2 preserved lumbar-spine BMD
(MD $+3.4\%$, 95\% CI 2.4 to 4.4; $I^2 = 38\%$), lowered LDL-cholesterol
(MD $-0.28$ mmol/L, 95\% CI $-0.40$ to $-0.16$; $I^2 = 22\%$), and reduced
hot flushes (RR $0.39$, 95\% CI 0.31 to 0.49; $I^2 = 55\%$). Venous
thromboembolism was not significantly increased (RR $1.18$, 95\% CI 0.79 to
1.76; $I^2 = 0\%$); fractures trended lower (RR $0.71$, 95\% CI 0.49 to 1.03).

\noindent\textbf{Conclusions.} Transdermal estradiol preserves bone,
improves the lipid profile, and reduces vasomotor symptoms versus
conventional ADT, without a significant increase in venous thromboembolism
by the transdermal route.
\end{abstract}

\section{Introduction}
ADT remains the cornerstone of advanced prostate-cancer therapy, but its
iatrogenic estrogen deficiency accelerates bone loss, shifts the lipid
profile, and provokes hot flushes. Mitigation usually demands additional
bisphosphonates, statins, and symptomatic agents. Transdermal estradiol
suppresses testosterone while replacing estrogen and, by bypassing hepatic
first-pass metabolism, may avoid the thrombotic risk of oral estrogens.

\section{Methods}
The review was registered in PROSPERO (CRD420261381840). Of 940 records,
196 duplicates were removed, leaving 744 for double-blind title/abstract
screening; 55 full texts were assessed and 18 studies included (14 pooled,
$\approx$6{,}842 participants). Effects were combined with random-effects
models (DerSimonian--Laird); heterogeneity was summarised with $I^2$.

\section{Results}
Versus ADT, tE2 preserved lumbar-spine BMD (MD $+3.4\%$) and lowered
LDL-cholesterol (MD $-0.28$ mmol/L). Hot flushes fell markedly
(RR $0.39$), while venous thromboembolism was not significantly increased
(RR $1.18$). The pooled estimates are summarised in Table~\ref{tab:pooled}.

\begin{table}[h]
\centering
\caption{Pooled random-effects estimates (tE2 vs.\ ADT).}
\label{tab:pooled}
\begin{tabular}{llll}
\toprule
Outcome & Measure & Estimate [95\% CI] & $I^2$ \\
\midrule
Lumbar-spine BMD     & MD & $+3.4\%$ [2.4, 4.4]       & 38\% \\
LDL-cholesterol      & MD & $-0.28$ [$-0.40$, $-0.16$] & 22\% \\
Hot flushes          & RR & $0.39$ [0.31, 0.49]        & 55\% \\
Venous thromboembolism & RR & $1.18$ [0.79, 1.76]      & 0\%  \\
Clinical fractures   & RR & $0.71$ [0.49, 1.03]        & 0\%  \\
\bottomrule
\end{tabular}
\end{table}

\section{Discussion}
tE2 collapses a multi-drug supportive regimen into a single therapy that
addresses bone, lipids, and vasomotor symptoms simultaneously. The null
thromboembolism signal ($I^2 = 0\%$) supports the first-pass-bypass
hypothesis. Limitations include reliance on one large trial and few studies
per outcome ($k < 10$).

\section{Conclusion}
Transdermal estradiol is a promising integrated cardio-oncological strategy
in prostate cancer and warrants dedicated cardiovascular-endpoint trials.

\bibliographystyle{vancouver}
\bibliography{references}

\end{document}`;

function Toolbar() {
  return (
    <div
      className="h-[50px] px-5 flex items-center gap-4 flex-shrink-0"
      style={{ background: "var(--bg-base)", borderBottom: "1px solid var(--border)" }}
    >
      <div className="text-sm font-semibold tracking-tight">LaTeX Export</div>
      <span className="text-xs" style={{ color: "rgba(var(--ink),0.35)" }}>
        article class · compiled preview · journal template ready
      </span>
      <div className="ml-auto flex items-center gap-2">
        <button
          className="text-[11px] px-2.5 py-1 rounded-md border-0 font-medium transition-all"
          style={{ background: "rgba(var(--ink),0.05)", color: "rgba(var(--ink),0.6)" }}
        >
          Recompile
        </button>
        <button
          className="text-[11px] px-2.5 py-1 rounded-md border-0 font-medium transition-all"
          style={{ background: "rgba(var(--ink),0.05)", color: "rgba(var(--ink),0.6)" }}
        >
          Download .tex
        </button>
        <button
          className="text-[11px] px-2.5 py-1 rounded-md border-0 font-semibold transition-all"
          style={{ background: "rgba(46,95,163,0.14)", color: "#5B8FCF" }}
        >
          Download .pdf
        </button>
      </div>
    </div>
  );
}

const POOLED: { outcome: string; measure: string; est: string; i2: string }[] = [
  { outcome: "Lumbar-spine BMD", measure: "MD", est: "+3.4% [2.4, 4.4]", i2: "38%" },
  { outcome: "LDL-cholesterol", measure: "MD", est: "−0.28 [−0.40, −0.16]", i2: "22%" },
  { outcome: "Hot flushes", measure: "RR", est: "0.39 [0.31, 0.49]", i2: "55%" },
  { outcome: "Venous thromboembolism", measure: "RR", est: "1.18 [0.79, 1.76]", i2: "0%" },
  { outcome: "Clinical fractures", measure: "RR", est: "0.71 [0.49, 1.03]", i2: "0%" },
];

export default function LatexPage() {
  const serif = "Georgia, 'Times New Roman', serif";

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Toolbar />

      <div className="flex-1 overflow-hidden flex">
        {/* ── Source pane ─────────────────────────────────────────────── */}
        <div
          className="flex-1 overflow-hidden flex flex-col"
          style={{ borderRight: "1px solid var(--border)" }}
        >
          <div
            className="px-5 py-2.5 flex items-center justify-between flex-shrink-0"
            style={{ borderBottom: "1px solid rgba(var(--ink),0.06)" }}
          >
            <span
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: "rgba(var(--ink),0.3)" }}
            >
              Source · main.tex
            </span>
            <span
              className="text-[10px] px-1.5 py-0.5 rounded"
              style={{ background: "rgba(46,95,163,0.15)", color: "#5B8FCF" }}
            >
              LaTeX
            </span>
          </div>
          <div className="flex-1 overflow-auto p-4" style={{ background: "var(--bg-base)" }}>
            <pre
              className="text-[11.5px]"
              style={{
                fontFamily: "ui-monospace, monospace",
                lineHeight: 1.65,
                color: "rgba(var(--ink),0.62)",
                whiteSpace: "pre",
              }}
            >
              {TEX}
            </pre>
          </div>
        </div>

        {/* ── Compiled preview pane ───────────────────────────────────── */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <div
            className="px-5 py-2.5 flex items-center justify-between flex-shrink-0"
            style={{ borderBottom: "1px solid rgba(var(--ink),0.06)" }}
          >
            <span
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: "rgba(var(--ink),0.3)" }}
            >
              Compiled preview
            </span>
            <span
              className="text-[10px] px-1.5 py-0.5 rounded inline-flex items-center gap-1"
              style={{ background: "rgba(46,139,87,0.15)", color: "#2E8B57" }}
            >
              ✓ compiled · 0 errors
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-6" style={{ background: "var(--bg-base)" }}>
            <div
              className="max-w-[640px] mx-auto rounded-lg px-10 py-9"
              style={{ background: "var(--bg-card)", border: "1px solid rgba(var(--ink),0.07)" }}
            >
              {/* Title */}
              <h1
                className="text-center font-bold leading-snug mb-5"
                style={{ fontFamily: serif, fontSize: 19, color: "rgba(var(--ink),0.88)" }}
              >
                {TITLE}
              </h1>

              {/* Authors */}
              <div
                className="text-center mb-1"
                style={{ fontFamily: serif, fontSize: 13.5, color: "rgba(var(--ink),0.78)" }}
              >
                Fernanda Damasceno de Souza · Karine Eskandar · Mariana Milet de Oliveira Regis
                Vasconcelos · Begüm Alkan · Ibrahim Feyissa · Rodrigo Bartolomeu Sobral Neves
              </div>
              <div
                className="text-center mb-7 italic"
                style={{ fontFamily: serif, fontSize: 12, color: "rgba(var(--ink),0.5)" }}
              >
                Meta-Analysis Academy
              </div>

              {/* Abstract */}
              <div className="mb-6" style={{ fontFamily: serif }}>
                <div
                  className="text-center font-bold mb-2"
                  style={{ fontSize: 13, color: "rgba(var(--ink),0.8)" }}
                >
                  Abstract
                </div>
                <div
                  className="text-justify space-y-2"
                  style={{ fontSize: 12.5, lineHeight: 1.7, color: "rgba(var(--ink),0.72)" }}
                >
                  <p>
                    <strong>Background.</strong> Androgen-deprivation therapy (ADT) is the backbone of
                    advanced prostate-cancer treatment, but the resulting estrogen deficiency drives bone
                    loss, an adverse lipid profile, and vasomotor symptoms. We quantified the effects of
                    transdermal estradiol (tE2) versus conventional ADT.
                  </p>
                  <p>
                    <strong>Methods.</strong> Following PRISMA 2020, we searched PubMed, Embase, Cochrane
                    CENTRAL, and LILACS plus ClinicalTrials.gov. Records were screened in duplicate
                    (double-blind, κ = 0.82). Random-effects models (DerSimonian–Laird) pooled mean
                    differences (MD) and risk ratios (RR).
                  </p>
                  <p>
                    <strong>Results.</strong> Eighteen studies (14 in the meta-analysis; ≈6,842
                    participants) were included. tE2 preserved lumbar-spine BMD (MD +3.4%, 95% CI 2.4 to
                    4.4; I² = 38%), lowered LDL-cholesterol (MD −0.28 mmol/L, 95% CI −0.40 to −0.16;
                    I² = 22%), and reduced hot flushes (RR 0.39, 95% CI 0.31 to 0.49; I² = 55%). Venous
                    thromboembolism was not significantly increased (RR 1.18, 95% CI 0.79 to 1.76;
                    I² = 0%); fractures trended lower (RR 0.71, 95% CI 0.49 to 1.03).
                  </p>
                  <p>
                    <strong>Conclusions.</strong> Transdermal estradiol preserves bone, improves the lipid
                    profile, and reduces vasomotor symptoms versus conventional ADT, without a significant
                    increase in venous thromboembolism by the transdermal route.
                  </p>
                </div>
              </div>

              {/* Section 1 */}
              <div className="mb-4" style={{ fontFamily: serif }}>
                <div className="font-bold mb-1" style={{ fontSize: 13.5, color: "rgba(var(--ink),0.82)" }}>
                  1&nbsp;&nbsp;Introduction
                </div>
                <p
                  className="text-justify"
                  style={{ fontSize: 12.5, lineHeight: 1.7, color: "rgba(var(--ink),0.72)" }}
                >
                  ADT remains the cornerstone of advanced prostate-cancer therapy, but its iatrogenic
                  estrogen deficiency accelerates bone loss, shifts the lipid profile, and provokes hot
                  flushes. Transdermal estradiol suppresses testosterone while replacing estrogen and, by
                  bypassing hepatic first-pass metabolism, may avoid the thrombotic risk of oral estrogens.
                </p>
              </div>

              {/* Section 2 */}
              <div className="mb-4" style={{ fontFamily: serif }}>
                <div className="font-bold mb-1" style={{ fontSize: 13.5, color: "rgba(var(--ink),0.82)" }}>
                  2&nbsp;&nbsp;Methods
                </div>
                <p
                  className="text-justify"
                  style={{ fontSize: 12.5, lineHeight: 1.7, color: "rgba(var(--ink),0.72)" }}
                >
                  Registered in PROSPERO (CRD420261381840). Of 940 records, 196 duplicates were removed,
                  leaving 744 for double-blind screening; 55 full texts were assessed and 18 studies
                  included (14 pooled, ≈6,842 participants). Effects were combined with random-effects
                  models; heterogeneity was summarised with I².
                </p>
              </div>

              {/* Section 3 + table */}
              <div className="mb-4" style={{ fontFamily: serif }}>
                <div className="font-bold mb-1" style={{ fontSize: 13.5, color: "rgba(var(--ink),0.82)" }}>
                  3&nbsp;&nbsp;Results
                </div>
                <p
                  className="text-justify mb-3"
                  style={{ fontSize: 12.5, lineHeight: 1.7, color: "rgba(var(--ink),0.72)" }}
                >
                  Versus ADT, tE2 preserved lumbar-spine BMD and lowered LDL-cholesterol. Hot flushes fell
                  markedly, while venous thromboembolism was not significantly increased. The pooled
                  estimates are summarised in Table&nbsp;1.
                </p>

                <div
                  className="text-center italic mb-1.5"
                  style={{ fontSize: 11.5, color: "rgba(var(--ink),0.55)" }}
                >
                  Table 1. Pooled random-effects estimates (tE2 vs. ADT).
                </div>
                <table className="w-full" style={{ fontSize: 11.5, color: "rgba(var(--ink),0.72)" }}>
                  <thead>
                    <tr style={{ borderTop: "1.5px solid rgba(var(--ink),0.4)", borderBottom: "1px solid rgba(var(--ink),0.25)" }}>
                      <th className="text-left py-1.5 font-semibold">Outcome</th>
                      <th className="text-left py-1.5 font-semibold">Measure</th>
                      <th className="text-left py-1.5 font-semibold">Estimate [95% CI]</th>
                      <th className="text-right py-1.5 font-semibold">I²</th>
                    </tr>
                  </thead>
                  <tbody>
                    {POOLED.map((r, i) => (
                      <tr
                        key={r.outcome}
                        style={{
                          borderBottom:
                            i === POOLED.length - 1
                              ? "1.5px solid rgba(var(--ink),0.4)"
                              : "1px solid rgba(var(--ink),0.08)",
                        }}
                      >
                        <td className="py-1.5">{r.outcome}</td>
                        <td className="py-1.5">{r.measure}</td>
                        <td className="py-1.5" style={{ fontFamily: "ui-monospace, monospace", fontSize: 11 }}>
                          {r.est}
                        </td>
                        <td className="py-1.5 text-right">{r.i2}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Section 4 */}
              <div className="mb-4" style={{ fontFamily: serif }}>
                <div className="font-bold mb-1" style={{ fontSize: 13.5, color: "rgba(var(--ink),0.82)" }}>
                  4&nbsp;&nbsp;Discussion
                </div>
                <p
                  className="text-justify"
                  style={{ fontSize: 12.5, lineHeight: 1.7, color: "rgba(var(--ink),0.72)" }}
                >
                  tE2 collapses a multi-drug supportive regimen into a single therapy addressing bone,
                  lipids, and vasomotor symptoms. The null thromboembolism signal (I² = 0%) supports the
                  first-pass-bypass hypothesis. Limitations include reliance on one large trial and few
                  studies per outcome (k &lt; 10).
                </p>
              </div>

              {/* Section 5 */}
              <div style={{ fontFamily: serif }}>
                <div className="font-bold mb-1" style={{ fontSize: 13.5, color: "rgba(var(--ink),0.82)" }}>
                  5&nbsp;&nbsp;Conclusion
                </div>
                <p
                  className="text-justify"
                  style={{ fontSize: 12.5, lineHeight: 1.7, color: "rgba(var(--ink),0.72)" }}
                >
                  Transdermal estradiol is a promising integrated cardio-oncological strategy in prostate
                  cancer and warrants dedicated cardiovascular-endpoint trials.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
