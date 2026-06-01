"""
Cohen's Kappa calculator for inter-rater reliability in screening.

κ = (p_o - p_e) / (1 - p_e)

where:
  p_o = observed agreement (proportion of items both raters agreed on)
  p_e = expected agreement by chance

Categories: include | maybe | exclude  →  3-category kappa
Returns None if fewer than MIN_PAIRS paired decisions exist.
"""

from collections import Counter

MIN_PAIRS = 10  # minimum paired decisions to report kappa


def cohen_kappa(
    rater1: list[str],
    rater2: list[str],
) -> float | None:
    """
    Compute Cohen's kappa from two lists of ratings (same length, same order).
    Both lists must contain values from {'include', 'maybe', 'exclude'}.
    Returns None if n < MIN_PAIRS.
    """
    if len(rater1) != len(rater2):
        raise ValueError("Rater lists must be the same length")

    n = len(rater1)
    if n < MIN_PAIRS:
        return None

    categories = {"include", "maybe", "exclude"}
    for v in rater1 + rater2:
        if v not in categories:
            raise ValueError(f"Unknown decision value: {v!r}")

    # Observed agreement
    p_o = sum(a == b for a, b in zip(rater1, rater2)) / n

    # Expected agreement
    counts1 = Counter(rater1)
    counts2 = Counter(rater2)
    p_e = sum(
        (counts1[cat] / n) * (counts2[cat] / n)
        for cat in categories
    )

    if p_e == 1.0:
        # Edge case: all in same category → kappa undefined (set to 1.0)
        return 1.0

    kappa = (p_o - p_e) / (1 - p_e)
    return round(kappa, 4)


def interpret_kappa(kappa: float | None) -> str:
    """Return a human-readable interpretation of kappa."""
    if kappa is None:
        return "Insufficient data"
    if kappa >= 0.81:
        return "Almost perfect agreement"
    if kappa >= 0.61:
        return "Substantial agreement"
    if kappa >= 0.41:
        return "Moderate agreement"
    if kappa >= 0.21:
        return "Fair agreement"
    if kappa >= 0.0:
        return "Slight agreement"
    return "Poor agreement (less than chance)"
