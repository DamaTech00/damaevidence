import pytest

from app.services import chart_voice
from app.services.meta_suggest import MetaInputs, suggest


def ids(x):
    return {s.id for s in suggest(x)}


def test_single_study_is_not_poolable():
    out = suggest(MetaInputs(outcome_type="binary", k=1))
    assert [s.id for s in out] == ["no-pool"]


def test_small_k_gets_caution_not_bias_tests():
    got = ids(MetaInputs(outcome_type="binary", k=4))
    assert {"few-studies", "tau-reml", "ci-hk", "no-metareg", "pub-bias-skip"} <= got
    assert "pub-bias" not in got and "metareg" not in got


def test_ten_or_more_studies_unlocks_funnel_and_metareg():
    got = ids(MetaInputs(outcome_type="continuous", k=12))
    assert {"pub-bias", "metareg", "loo"} <= got and "pub-bias-skip" not in got


def test_binary_rare_events_avoids_default_correction():
    got = suggest(MetaInputs(outcome_type="binary", k=8, rare_events=True))
    s = next(x for x in got if x.id == "rare-events")
    assert "incr = 0" in s.r_snippet and "GLMM" in s.r_snippet


def test_effect_measure_follows_the_outcome():
    pick = lambda **kw: next(s for s in suggest(MetaInputs(k=6, **kw)) if s.category == "effect_measure")
    assert "RR" in pick(outcome_type="binary", design="rct").title
    assert "OR" in pick(outcome_type="binary", design="observational").title
    assert "SMD" in pick(outcome_type="continuous", same_scale=False).r_snippet
    assert "MD" in pick(outcome_type="continuous", same_scale=True).title
    assert "HR" in pick(outcome_type="time_to_event").title


def test_diagnostic_data_is_sent_to_a_bivariate_model():
    out = suggest(MetaInputs(outcome_type="diagnostic", k=9))
    assert [s.id for s in out] == ["sm-dta"] and out[0].level == "warning"


def test_high_heterogeneity_warns():
    assert "high-i2" in ids(MetaInputs(outcome_type="binary", k=9, i2=82))


async def test_suggestions_endpoint(client, world):
    _, h = await world.user("me@x.org")
    r = await client.post("/analysis/meta-suggestions", json={"outcome_type": "binary", "k": 6}, headers=h)
    assert r.status_code == 200 and r.json()["suggestions"] and "methodologist" in r.json()["disclaimer"]
    assert (await client.post("/analysis/meta-suggestions", json={"outcome_type": "binary", "k": 0}, headers=h)).status_code == 422
    assert (await client.post("/analysis/meta-suggestions", json={"outcome_type": "binary", "k": 3})).status_code == 401


# ── voice -> chart spec ──────────────────────────────────────────────────────

def test_portuguese_instruction():
    r = chart_voice.parse_rules(
        "Forest plot estilo RevMan, título Mortalidade em 28 dias, favorece tratamento à esquerda e favorece controle à direita, "
        "risco relativo, efeitos aleatórios, mostrar I2, sem pesos, ordenar por ano, fonte 14, em português"
    )
    s = r.spec
    assert s.template == "forest_revman5"
    assert s.title == "Mortalidade em 28 dias"
    assert s.favours_left == "tratamento" and s.favours_right == "controle"
    assert (s.effect_measure, s.model, s.show_i2, s.show_weights, s.sort_by, s.font_size, s.language) == ("RR", "random", True, False, "year", 14, "pt")
    assert len(r.understood) >= 8


def test_english_instruction():
    s = chart_voice.parse_rules("JAMA forest plot, odds ratio, common effect, show prediction interval, colorblind friendly").spec
    assert (s.template, s.effect_measure, s.model, s.show_prediction_interval, s.color_scheme) == ("forest_jama", "OR", "common", True, "colorblind")


def test_edits_build_on_the_current_spec():
    base = chart_voice.ChartSpec(template="forest_meta", font_size=12, title="Keep me")
    s = chart_voice.parse_rules("fonte maior, preto e branco", base).spec
    assert (s.title, s.font_size, s.color_scheme, s.template) == ("Keep me", 14, "mono", "forest_meta")


def test_other_templates_and_nonsense():
    assert chart_voice.parse_rules("gráfico de funil").spec.template == "funnel"
    assert chart_voice.parse_rules("semáforo de risco de viés").spec.template == "rob_traffic_light"
    assert chart_voice.parse_rules("fluxograma prisma").spec.template == "prisma_flow"
    r = chart_voice.parse_rules("blá blá nada a ver")
    assert r.understood == [] and r.ignored


def test_out_of_range_values_are_ignored():
    s = chart_voice.parse_rules("fonte 99, largura 50").spec
    assert s.font_size is None and s.width_px is None


def test_model_output_is_validated_not_trusted():
    base = chart_voice.parse_rules("forest plot")
    good = chart_voice.merge_ai(base, '```json\n{"title": "From the model", "color_scheme": "mono"}\n```')
    assert good.used_ai and good.spec.title == "From the model" and good.spec.color_scheme == "mono"
    # unknown field, wrong enum, injection-looking value, non-JSON: all rejected, rule result kept
    for bad in ('{"template": "forest_meta", "exec": "rm -rf /"}', '{"color_scheme": "neon"}', "not json", "[1,2]"):
        assert not chart_voice.merge_ai(base, bad).used_ai
    # the sentence that was understood by rules wins over the model
    won = chart_voice.merge_ai(chart_voice.parse_rules("JAMA forest plot"), '{"template": "funnel"}')
    assert won.spec.template == "forest_jama"


async def test_voice_endpoint_works_offline_and_never_calls_a_model_unless_asked(client, world, monkeypatch):
    from app.services import llm
    _, h = await world.user("me@x.org")

    async def must_not_run(*a, **k):
        raise AssertionError("model called without use_ai")

    monkeypatch.setattr(llm.LLMClient, "complete", must_not_run)
    r = await client.post("/charts/voice-spec", json={"transcript": "funil, preto e branco"}, headers=h)
    assert r.status_code == 200 and r.json()["spec"]["template"] == "funnel" and not r.json()["used_ai"]
    assert (await client.post("/charts/voice-spec", json={"transcript": "x" * 2000}, headers=h)).status_code == 422
    assert len((await client.get("/charts/templates", headers=h)).json()) == 6


async def test_voice_endpoint_can_use_the_users_model_when_asked(client, world, monkeypatch):
    from app.services import llm
    _, h = await world.user("me@x.org")
    await client.post("/ai/connections", json={"provider": "openrouter", "api_key": "or-12345678", "model": "any/model"}, headers=h)

    async def fake(self, prompt, *, system=None, max_tokens=800):
        assert system and "ONE JSON object" in system
        return llm.LLMResult('{"title": "Desfecho primário"}', 10, self.provider, self.model)

    monkeypatch.setattr(llm.LLMClient, "complete", fake)
    r = await client.post("/charts/voice-spec", json={"transcript": "deixa o gráfico mais limpo e com cara de desfecho", "use_ai": True}, headers=h)
    assert r.status_code == 200 and r.json()["used_ai"] and r.json()["spec"]["title"] == "Desfecho primário"
