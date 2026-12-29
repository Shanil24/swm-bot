import json

import numpy as np
import pandas as pd
import pytest

from app import bot, taal
from app.antwoorden import ANTWOORDEN, BEGROETINGEN, TALEN, links
from app.config import DATA_MAP, TRAINING_PAD, lees_drempel
from ml import train
from ml.data import BUITEN, INTENTS, KERN, WATER_INTENTS, laad_alles, laad_dataset, normaliseer, splits
from ml.evaluate import evalueer
from ml.train import maak_model, maak_onderwerpmodel


@pytest.fixture(scope="module")
def m():
    return evalueer(bot.laad_model(), taal.laad_taalmodel(), bot.laad_onderwerpmodel(), 0.5)


def test_lege_en_ongeldige_vraag():
    for v in ("", "   ", None, 123):
        assert bot.antwoord_op(v) == ANTWOORDEN["nl"]["leeg"]


def test_te_lange_vraag():
    assert bot.antwoord_op("geen water uit de kraan " * 30) == ANTWOORDEN["nl"]["te_lang"]


def test_ongeldige_drempel(monkeypatch):
    for v in ("abc", "1.5", "nan"):
        monkeypatch.setenv("SWM_THRESHOLD", v)
        with pytest.raises(ValueError):
            lees_drempel()


def test_dataset_volledig_behouden():
    df, rapport = laad_dataset()
    assert len(df) == rapport["rijen_in_bestand"] == 207
    assert set(df["intent"]) == set(WATER_INTENTS)


def test_antwoorden_uit_de_opdracht_blijven_bewaard():
    in_csv = laad_dataset()[1]["antwoorden_in_extra_kolommen"]
    assert set(in_csv) == {*WATER_INTENTS, "onbekend"}
    assert ANTWOORDEN["nl"]["onbekend"] == in_csv["onbekend"] == "Dat weet ik niet. Een medewerker helpt u verder."


@pytest.mark.parametrize("t", TALEN)
def test_antwoordbibliotheek_is_volledig_en_klantvriendelijk(t):
    assert set(ANTWOORDEN[t]) == set(ANTWOORDEN["nl"]) >= {*INTENTS, "onbekend", BUITEN, "leeg", "te_lang"}
    for sleutel, tekst in [*ANTWOORDEN[t].items(), *[("begroeting", b) for b in BEGROETINGEN[t]]]:
        assert len(tekst) <= 600, sleutel
        for woord in ("illustratief", "illustrative", "intent", "confidence", "model", "drempel", "threshold"):
            assert woord not in tekst.lower(), (sleutel, woord)
    for i in WATER_INTENTS:
        assert links(i, t) and all(link["url"].startswith("https://swm.sr/") for link in links(i, t))


def test_opschonen(tmp_path):
    pad = tmp_path / "v.csv"
    pad.write_text("vraag,intent,Unnamed: 2,Unnamed: 3\ngeen water,Storing,storing,Meld het\nGeen  water,storing,,\n",
                   encoding="utf-8")
    df, rapport = laad_dataset(pad)
    assert len(df) == 1 and rapport["dubbele_vragen"] == 1
    assert rapport["antwoorden_in_extra_kolommen"] == {"storing": "Meld het"}


def test_split_heeft_geen_overlap():
    tr, te = splits(laad_alles()[0])
    assert (len(tr), len(te)) == (729, 183)
    # De oorspronkelijke verdeling is niet veranderd door de latere aanvullingen.
    assert (tr["bron"].isin(KERN).sum(), te["bron"].isin(KERN).sum()) == (425, 107)
    assert not set(tr["vraag"].map(normaliseer)) & set(te["vraag"].map(normaliseer))
    engels = te[te["bron"] == "engels"]["intent"].value_counts()
    assert all(engels[i] == 10 for i in WATER_INTENTS)


def test_eigen_vragen_veranderen_de_officiele_testset_niet():
    alleen_officieel = splits(laad_dataset()[0].assign(bron="officieel"))[1]
    te = splits(laad_alles()[0])[1]
    assert list(te[te["bron"] == "officieel"]["vraag"]) == list(alleen_officieel["vraag"])
    assert len(alleen_officieel) == 42


def test_losse_testbestanden_zitten_niet_in_de_training():
    tr = set(splits(laad_alles()[0])[0]["vraag"].map(normaliseer))
    for naam in ("gemengd.csv", "buiten_scope.csv", "buiten_scope_engels.csv", "praktijktest.csv", "eigen/buiten_onderwerp.csv"):
        assert not tr & set(pd.read_csv(DATA_MAP / naam)["vraag"].map(normaliseer)), naam


def test_modelkeuze_ziet_geen_testvragen(monkeypatch):
    gezien = []

    def stop(X, y):
        gezien.extend(X)
        raise InterruptedError

    monkeypatch.setattr(train, "zoek_beste", stop)
    with pytest.raises(InterruptedError):
        train.main()
    assert len(gezien) == 729 and not set(gezien) & set(splits(laad_alles()[0])[1]["vraag"])


def test_opgeslagen_modellen_zijn_reproduceerbaar_en_zagen_alleen_trainingsdata():
    t = json.loads(TRAINING_PAD.read_text(encoding="utf-8"))
    tr, te = splits(laad_alles()[0])
    nieuw = maak_model(t["tfidf"]["analyzer"], tuple(t["tfidf"]["ngram_range"]), t["tfidf"]["sublinear_tf"], t["C"])
    swm = tr[tr["intent"] != BUITEN]
    nieuw.fit(swm["vraag"], swm["intent"])
    np.testing.assert_allclose(
        nieuw.predict_proba(te["vraag"]), bot.laad_model().predict_proba(te["vraag"]), atol=1e-6)
    np.testing.assert_allclose(maak_onderwerpmodel(tr["vraag"], tr["intent"]).predict_proba(te["vraag"]),
                               bot.laad_onderwerpmodel().predict_proba(te["vraag"]), atol=1e-6)
    assert set(taal.laad_taalmodel()["tfidf"].vocabulary_) == set(
        maak_model("char_wb", (1, 4)).fit(tr["vraag"], tr["taal"])["tfidf"].vocabulary_)


@pytest.mark.parametrize("t", TALEN)
def test_schooleisen_per_taal(m, t):
    d = m["per_taal"][t]
    assert d["water"]["aantal"] == {"nl": 42, "en": 50}[t]
    assert d["water"]["accuracy"] >= 0.80
    assert next(p["recall"] for p in d["per_intent"] if p["intent"] == "storing") >= 0.90


@pytest.mark.parametrize("intent", WATER_INTENTS)
@pytest.mark.parametrize("t", TALEN)
def test_minstens_tien_ongeziene_vragen_per_intent_en_taal(m, t, intent):
    """Nederlands: officiele testvragen plus eigen vragen. Engels: het Engelse testdeel."""
    metingen = [m["per_taal"][t], m["eigen_vragen"]] if t == "nl" else [m["per_taal"][t]]
    rijen = [p for d in metingen for p in d["per_intent"] if p["intent"] == intent]
    aantal, goed = sum(p["aantal"] for p in rijen), sum(p["goed"] for p in rijen)
    assert aantal >= 10
    # Geen eis uit de opdracht, wel een ondergrens tegen achteruitgang.
    assert goed / aantal >= (0.9 if intent == "storing" else 0.7)


def test_gegeven_antwoorden_zijn_bijna_altijd_goed(m):
    for d in (*m["per_taal"].values(), m["eigen_vragen"]):
        assert d["correct_van_beantwoord"] / d["beantwoord"] >= 0.95


def test_gemengde_taal(m):
    assert len(m["gemengd"]) >= 15
    assert sum(g["intent"] == g["voorspeld"] for g in m["gemengd"]) / len(m["gemengd"]) >= 0.80


def test_taalherkenning(m):
    for d in m["taalherkenning"].values():
        assert d["antwoord_in_juiste_taal"] / d["aantal"] >= 0.95


def _eerste5(m, t):
    return sum(not b["beantwoord"] for b in [b for b in m["buiten_onderwerp"] if b["taal"] == t][:5])


def test_buiten_onderwerp_minstens_4_van_5(m):
    assert _eerste5(m, "nl") >= 4


def test_buiten_onderwerp_engels_minstens_4_van_5(m):
    assert _eerste5(m, "en") >= 4


def test_intentmodel_kent_alleen_de_zes_intents():
    assert set(bot.laad_model().classes_) == set(INTENTS)
    assert set(bot.laad_onderwerpmodel().classes_) == {"swm", BUITEN}


def test_onderwerpmodel_houdt_weinig_goede_swm_vragen_tegen():
    te = splits(laad_alles()[0])[1]
    swm = te[te["bron"].isin(KERN)]
    tegen = bot.laad_onderwerpmodel().predict(swm["vraag"]) == BUITEN
    assert tegen.mean() <= 0.05


def test_aanvullingen_apart_gemeten(m):
    for d in m["aanvulling"].values():
        assert d["aantal"] >= 10 and d["goed"] / d["aantal"] >= 0.7
        assert d["buiten_geweigerd"] / d["buiten_aantal"] >= 0.7


def test_praktijktest_geeft_elke_soort_vraag_de_juiste_reactie(m):
    """Geen eis uit de opdracht, wel een ondergrens tegen achteruitgang."""
    praktijk = m["categorieen"]["praktijk"]
    assert praktijk["aantal"] == 70 and sum(map(sum, praktijk["matrix"]["waarden"])) == 70
    assert praktijk["accuracy"] >= 0.85
    assert praktijk["swm_als_off_topic"] == 0 and praktijk["off_topic_als_swm"] <= 3
