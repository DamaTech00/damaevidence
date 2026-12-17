"""
Decision support for meta-analysis planning.

Deterministic rules, no model call: the same inputs always give the same advice,
every suggestion carries the reason for it, and nothing here needs a key or
sends data anywhere. It is a methodological checklist for the person doing the
analysis, not a substitute for a statistician's review. R snippets use the
`meta` package and are sketches to adapt, not tested code for the user's data.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator

OutcomeType = Literal["binary", "continuous", "time_to_event", "proportion", "correlation", "diagnostic"]
Design = Literal["rct", "observational", "mixed"]


class MetaInputs(BaseModel):
    outcome_type: OutcomeType
    k: int = Field(..., ge=1, le=2000, description="Number of studies that can be pooled")
    design: Design = "rct"
    i2: float | None = Field(None, ge=0, le=100, description="Heterogeneity so far, in %")
    has_zero_cells: bool = False
    rare_events: bool = False  # event rate < ~1% in most studies
    same_scale: bool = True  # continuous: all studies use the same measurement scale
    clinical_heterogeneity: bool = True  # populations/interventions differ in ways that matter
    has_rob_assessment: bool = False
    pre_specified_subgroups: bool = False

    @model_validator(mode="after")
    def _sane(self):
        return self


class Suggestion(BaseModel):
    id: str
    category: str
    level: Literal["recommended", "consider", "warning"]
    title: str
    why: str
    r_snippet: str | None = None


def _s(id_, cat, level, title, why, r=None) -> Suggestion:
    return Suggestion(id=id_, category=cat, level=level, title=title, why=why, r_snippet=r)


def suggest(x: MetaInputs) -> list[Suggestion]:
    out: list[Suggestion] = []

    # ── Can we pool at all? ────────────────────────────────────────────────
    if x.k < 2:
        out.append(_s("no-pool", "pooling", "warning", "One study: nothing to pool",
                      "A meta-analysis needs at least two studies. Report the single estimate with its CI, or widen the search."))
        return out
    if x.k < 5:
        out.append(_s("few-studies", "pooling", "warning", f"Only {x.k} studies: treat the pooled result as fragile",
                      "With so few studies the between-study variance is barely estimable and I², funnel plots and meta-regression are unreliable. "
                      "Say so in the limitations; a Bayesian sensitivity analysis with a weakly informative prior on τ is worth considering."))

    # ── Effect measure ─────────────────────────────────────────────────────
    ot = x.outcome_type
    if ot == "binary":
        out.append(_s("sm-binary", "effect_measure", "recommended",
                      "Effect measure: risk ratio (RR)" if x.design == "rct" else "Effect measure: odds ratio (OR), or adjusted estimates",
                      "RR is easier to interpret for trials and for common outcomes. OR is the usual choice for case-control designs and for adjusted observational estimates." if x.design != "rct"
                      else "RR is easier to interpret than OR when the outcome is common, and it avoids overstating the effect. Add RD (risk difference) as a secondary measure if absolute effects matter for the decision.",
                      "m <- metabin(event.e, n.e, event.c, n.c, studlab = study, data = dat,\n             sm = \"RR\", method = \"MH\", random = TRUE, common = FALSE)"))
    elif ot == "continuous":
        if x.same_scale:
            out.append(_s("sm-continuous-md", "effect_measure", "recommended", "Effect measure: mean difference (MD)",
                          "All studies use the same scale, so MD keeps the result in clinical units that readers can interpret.",
                          "m <- metacont(n.e, mean.e, sd.e, n.c, mean.c, sd.c, studlab = study, data = dat,\n              sm = \"MD\", random = TRUE, common = FALSE)"))
        else:
            out.append(_s("sm-continuous-smd", "effect_measure", "recommended", "Effect measure: standardised mean difference (Hedges' g)",
                          "Scales differ between studies, so results must be standardised. Re-express the pooled SMD on a familiar scale to make it interpretable.",
                          "m <- metacont(n.e, mean.e, sd.e, n.c, mean.c, sd.c, studlab = study, data = dat,\n              sm = \"SMD\", method.smd = \"Hedges\", random = TRUE, common = FALSE)"))
    elif ot == "time_to_event":
        out.append(_s("sm-hr", "effect_measure", "recommended", "Effect measure: hazard ratio (HR), pooled on the log scale",
                      "Pool log(HR) with its standard error by generic inverse variance. Take adjusted HRs from the papers; do not reconstruct from event counts.",
                      "m <- metagen(TE = loghr, seTE = se_loghr, studlab = study, data = dat,\n             sm = \"HR\", random = TRUE, common = FALSE)"))
    elif ot == "proportion":
        out.append(_s("sm-prop", "effect_measure", "recommended", "Pool proportions with a transformation (logit or Freeman–Tukey)",
                      "Raw proportions near 0 or 1 break the normal approximation. Use PLOGIT, or PFT when many studies sit at the extremes, and back-transform for reporting.",
                      "m <- metaprop(event, n, studlab = study, data = dat, sm = \"PLOGIT\",\n              random = TRUE, common = FALSE)"))
    elif ot == "correlation":
        out.append(_s("sm-cor", "effect_measure", "recommended", "Pool correlations on Fisher's z",
                      "Correlations are bounded and skewed; Fisher's z is approximately normal. Back-transform to r for reporting.",
                      "m <- metacor(cor, n, studlab = study, data = dat, sm = \"ZCOR\", random = TRUE, common = FALSE)"))
    elif ot == "diagnostic":
        out.append(_s("sm-dta", "effect_measure", "warning", "Diagnostic accuracy needs a bivariate model",
                      "Sensitivity and specificity are correlated across studies and share a threshold effect. Pooling each separately is misleading. Use a bivariate / HSROC model (e.g. the `mada` package), which is outside this checklist."))
        return out  # the rest of the generic advice does not apply

    # ── Model ─────────────────────────────────────────────────────────────
    homogeneous = (x.i2 is not None and x.i2 < 25) and not x.clinical_heterogeneity
    if homogeneous:
        out.append(_s("model-common", "model", "consider", "Common-effect model is defensible; still report random-effects",
                      "Studies look clinically and statistically alike. A low I² is not proof of homogeneity with few studies, so show the random-effects estimate next to it."))
    else:
        out.append(_s("model-random", "model", "recommended", "Random-effects model as the primary analysis",
                      "Populations, interventions or settings differ, so a single true effect is implausible. Random-effects estimates the average of a distribution of effects and reports the uncertainty honestly."))

    if x.k >= 3:
        out.append(_s("tau-reml", "model", "recommended", "Estimate τ² with REML (or Paule–Mandel), not DerSimonian–Laird",
                      "DerSimonian–Laird underestimates between-study variance, especially with few studies, and makes the CI too narrow.",
                      "# add to the meta call:\nmethod.tau = \"REML\""))
        out.append(_s("ci-hk", "model", "recommended" if x.k < 10 else "consider", "Confidence interval: Hartung–Knapp adjustment",
                      "The usual Wald interval is too narrow when k is small or heterogeneity is present; Hartung–Knapp has much better coverage. Check it does not give a narrower interval than the Wald one (use the ad hoc variance correction).",
                      "method.random.ci = \"HK\", adhoc.hakn.ci = \"IQWiG6\""))
        out.append(_s("pi", "reporting", "recommended", "Report the prediction interval",
                      "The CI says where the average effect lies; the prediction interval says what a new study might find. It is the honest summary of heterogeneity.",
                      "prediction = TRUE"))

    # ── Special data situations ───────────────────────────────────────────
    if ot == "binary" and (x.has_zero_cells or x.rare_events):
        out.append(_s("rare-events", "data", "recommended", "Rare events / zero cells: avoid the default 0.5 correction",
                      "Adding 0.5 to zero cells biases the estimate and can reverse its direction with inverse-variance weighting. Prefer Mantel–Haenszel without correction, Peto OR (only for balanced arms and small effects), or a binomial-normal GLMM as sensitivity analysis.",
                      "m <- metabin(..., sm = \"OR\", method = \"MH\", incr = 0, allstudies = FALSE)\n# sensitivity:\nm_glmm <- metabin(..., sm = \"OR\", method = \"GLMM\")"))
    if x.design in ("observational", "mixed"):
        out.append(_s("observational", "data", "recommended", "Pool adjusted estimates and keep designs separate",
                      "Raw event counts from observational studies carry confounding. Pool the most adjusted estimate each study reports (generic inverse variance) and analyse randomised and non-randomised studies separately. GRADE starts at low certainty for observational evidence.",
                      "m <- metagen(TE, seTE, studlab = study, data = dat, sm = \"RR\", subgroup = design)"))

    # ── Heterogeneity ─────────────────────────────────────────────────────
    if x.i2 is not None and x.i2 >= 75:
        out.append(_s("high-i2", "heterogeneity", "warning", f"I² = {x.i2:.0f}%: question whether one pooled number makes sense",
                      "Substantial heterogeneity means the average may describe no real study. Look for a clinical or methodological reason before pooling, lean on the prediction interval, and consider presenting a narrative synthesis or subgroups instead."))
    if x.pre_specified_subgroups:
        out.append(_s("subgroup", "heterogeneity", "consider", "Run only the subgroups declared in the protocol",
                      "Subgroup analyses chosen after seeing the data are hypothesis-generating. Test the interaction (difference between subgroups), not the p-values within each, and keep at least two studies per subgroup.",
                      "subgroup = covariate, tau.common = FALSE"))
    if x.k >= 10:
        out.append(_s("metareg", "heterogeneity", "consider", "Meta-regression is possible, with at most one covariate per ~10 studies",
                      "Below roughly ten studies per covariate, meta-regression overfits and finds spurious moderators.",
                      "metareg(m, ~ covariate)"))
    else:
        out.append(_s("no-metareg", "heterogeneity", "warning", "Skip meta-regression and statistical bias tests",
                      f"With k = {x.k}, meta-regression and funnel-plot tests have too little power and too many false alarms."))

    # ── Bias, robustness, certainty ───────────────────────────────────────
    if x.k >= 10:
        out.append(_s("pub-bias", "bias", "recommended", "Assess small-study effects: funnel plot and a regression test",
                      "At ten or more studies a funnel plot is interpretable. Use Egger for continuous outcomes; for binary outcomes prefer Peters or Harbord, because Egger's test is biased for log odds ratios. Asymmetry has other causes than publication bias.",
                      "funnel(m)\nmetabias(m, method.bias = \"Peters\")  # binary; use \"Egger\" for continuous"))
    else:
        out.append(_s("pub-bias-skip", "bias", "consider", "Do not test for publication bias; describe how you searched instead",
                      "Below ten studies the tests cannot distinguish bias from chance. State the search strategy, registry and grey-literature checks, and rate the domain in GRADE with that in mind."))
    if x.k >= 3:
        out.append(_s("loo", "robustness", "recommended", "Leave-one-out sensitivity analysis",
                      "Shows whether one study drives the result.", "metainf(m, pooled = \"random\")"))
    out.append(_s("rob-sens", "robustness", "recommended" if x.has_rob_assessment else "consider",
                  "Sensitivity analysis excluding studies at high risk of bias",
                  "If the conclusion changes when high-risk studies are removed, the certainty of the evidence is lower than the pooled estimate suggests."
                  + ("" if x.has_rob_assessment else " Complete the risk-of-bias assessment first (RoB 2 for trials, ROBINS-I for non-randomised studies).")))
    out.append(_s("grade", "reporting", "recommended", "Rate certainty with GRADE and report it next to every pooled result",
                  "Risk of bias, inconsistency, indirectness, imprecision and publication bias each move certainty down; a pooled number without a certainty rating overstates what is known."))
    out.append(_s("prisma", "reporting", "recommended", "Report with PRISMA 2020 and register the analysis plan",
                  "Pre-registering the effect measure, model and subgroups in PROSPERO or OSF is what protects the analysis from being shaped by the results."))
    return out
