import pytest
from fastapi.testclient import TestClient

from app import bot, main, taal
from app.antwoorden import ANTWOORDEN, BEGROETINGEN, links

NL, EN = ANTWOORDEN["nl"], ANTWOORDEN["en"]

client = TestClient(main.app)


def vraag(tekst):
    return client.post("/predict", json={"vraag": tekst})


def test_health():
    assert client.get("/health").json() == {"status": "ok", "model_geladen": True, "drempel": 0.5}


@pytest.mark.parametrize("tekst, taal, intent", [
    ("Hoe geef ik mijn meterstand door?", "nl", "meterstand"),
    ("Waar kan ik mijn waterrekening bekijken?", "nl", "rekening"),
    ("Er komt geen water uit mijn kraan.", "nl", "storing"),
    ("Ik ga verhuizen. Wat moet ik doen?", "nl", "verhuizing"),
    ("Hoe vraag ik een nieuwe aansluiting aan?", "nl", "nieuwe_aansluiting"),
    ("How do I submit my meter reading?", "en", "meterstand"),
    ("Where can I view my water bill?", "en", "rekening"),
    ("No water is coming out of my tap.", "en", "storing"),
    ("I am moving house, what should I do?", "en", "verhuizing"),
    ("How do I apply for a new water connection?", "en", "nieuwe_aansluiting"),
])
def test_voorbeeldvragen_van_de_website(tekst, taal, intent):
    data = vraag(tekst).json()
    assert (data["intent"], data["taal"]) == (intent, taal)
    assert data["antwoord"] == ANTWOORDEN[taal][intent]
    assert data["links"] == links(intent, taal)
    assert not data["doorverwezen"]
    assert data["confidence"] == max(data["kansen"].values()) >= 0.5
    assert sum(data["kansen"].values()) == pytest.approx(1)


@pytest.mark.parametrize("tekst, taal", [
    *[(t, "nl") for t in ("Hallo", "Hoi", "Goedemorgen", "Goedemiddag", "Goedenavond", "Hoe gaat het?", "HALLO!!")],
    *[(t, "en") for t in ("Hello", "Hi there", "Good morning", "Good afternoon", "Good evening", "How are you?")],
])
def test_begroeting(tekst, taal):
    data = vraag(tekst).json()
    assert (data["intent"], data["taal"], data["doorverwezen"], data["links"]) == ("begroeting", taal, False, [])
    assert data["antwoord"] in BEGROETINGEN[taal]


def test_begroeting_herhaalt_niet_steeds_dezelfde_tekst():
    assert len({vraag("Hallo").json()["antwoord"] for _ in range(40)}) > 1


def test_kort_hi_wordt_begroet():
    assert vraag("Hi").json()["intent"] == "begroeting"


def test_ik_wil_mijn_meterstand_doorgeven():
    assert vraag("Ik wil mijn meterstand doorgeven.").json()["antwoord"] == NL["meterstand"]


@pytest.mark.parametrize("tekst, antwoord", [
    ("Hallo, er komt geen water uit mijn kraan", NL["storing"]),
    ("Hello, there is no water coming out of my tap", EN["storing"]),
])
def test_begroeting_met_watervraag_krijgt_antwoord_op_de_watervraag(tekst, antwoord):
    assert vraag(tekst).json()["antwoord"] == antwoord


@pytest.mark.parametrize("tekst, taal, zin", [
    ("Vertel me een grap.", "nl", "Sorry! Ik kan u alleen helpen met vragen over de diensten van SWM, zoals meterstanden, "
     "waterrekeningen, storingen, verhuizingen en nieuwe aansluitingen. Waarmee kan ik u helpen?"),
    ("What is the capital of France?", "en", EN["buiten_onderwerp"]),
    ("Tell me a joke.", "en", EN["buiten_onderwerp"]),
])
def test_duidelijk_off_topic_krijgt_uitleg_en_geen_doorverwijzing(tekst, taal, zin):
    data = vraag(tekst).json()
    assert (data["antwoord"], data["taal"], data["links"]) == (zin, taal, [])
    assert data["buiten_onderwerp"] and not data["doorverwezen"] and data["kans_off_topic"] >= 0.6


@pytest.mark.parametrize("confidence, off_topic", [(0.49, 0.1), (0.9, 0.55), (0.3, 0.59)])
def test_twijfel_geeft_de_verplichte_doorverwijszin(monkeypatch, confidence, off_topic):
    monkeypatch.setattr(bot, "voorspel", lambda _: {"storing": confidence, "rekening": 1 - confidence}
                        if confidence >= 0.5 else {"storing": confidence, "rekening": 0.1})
    monkeypatch.setattr(bot, "kans_off_topic", lambda _: off_topic)
    data = vraag("Er is iets met mijn water").json()
    assert data["antwoord"] == "Dat weet ik niet. Een medewerker helpt u verder."
    assert data["doorverwezen"] and not data["buiten_onderwerp"]
    assert data["links"][0]["url"] == "https://swm.sr/contact"


@pytest.mark.parametrize("confidence, off_topic, uitkomst", [
    (0.5, 0.49, "storing"), (0.49, 0.49, "onbekend"), (0.99, 0.5, "onbekend"), (0.99, 0.6, "buiten_onderwerp"),
])
def test_beslisregel_op_de_grenzen(confidence, off_topic, uitkomst):
    assert bot.kies_uitkomst("storing", confidence, off_topic, 0.5) == uitkomst


def test_onduidelijke_taal_valt_terug_op_nederlands(monkeypatch):
    monkeypatch.setattr(taal, "herken", lambda _: ("en", 0.69))
    assert vraag("factuur").json()["taal"] == "nl"
    monkeypatch.setattr(taal, "herken", lambda _: ("en", 0.7))
    assert vraag("factuur").json()["taal"] == "en"


def test_taal_wordt_per_vraag_herkend():
    vragen = ["No water is coming out of my tap.", "Er komt geen water uit mijn kraan.", "Where can I view my water bill?"]
    assert [vraag(v).json()["taal"] for v in vragen] == ["en", "nl", "en"]


@pytest.mark.parametrize("body", [{}, {"vraag": ""}, {"vraag": "   "}, {"vraag": None}, {"vraag": 12},
                                  {"vraag": "a" * 501}, []])
def test_ongeldige_invoer_geeft_nette_fout(body):
    r = client.post("/predict", json=body)
    assert r.status_code == 422
    assert isinstance(r.json()["fout"], str)


def test_foutmelding_bij_lege_en_te_lange_vraag():
    assert vraag(" ").json()["fout"] == NL["leeg"]
    assert vraag("Er komt geen water uit mijn kraan. " * 20).json()["fout"] == NL["te_lang"]
    assert vraag("There is no water coming out of my tap. " * 20).json()["fout"] == EN["te_lang"]


@pytest.mark.parametrize("inhoud, status", [
    (b"geen json", 422), (b"{x", 422), (b'{"vraag":"hoi",}', 422), (b"{'vraag':'hoi'}", 422), (b'{"vraag":"\xff"}', 400),
    (b"[" * 100_000, 400),
])
def test_kapotte_json_geeft_nette_melding(inhoud, status):
    r = client.post("/predict", content=inhoud, headers={"Content-Type": "application/json"})
    assert r.status_code == status
    assert r.json() == {"fout": main.JSON_FOUT, "code": "formaat"}


def test_alle_fouten_hebben_dezelfde_vorm():
    fouten = [client.post("/predict", json={}), client.post("/predict", json={"vraag": ""}),
              client.get("/predict"), client.get("/bestaat-niet")]
    assert [f.status_code for f in fouten] == [422, 422, 405, 404]
    assert [f.json()["code"] for f in fouten] == ["formaat", "invoer", "http", "http"]
    assert all(set(f.json()) == {"fout", "code"} for f in fouten)


@pytest.mark.parametrize("tekst, intent", [
    ("Mijn watermeter is kapot", "storing"), ("My water meter is broken", "storing"),
    ("Mijn nieuwbouwhuis heeft nog geen waterleiding", "nieuwe_aansluiting"),
])
def test_eerder_fout_beantwoorde_vragen(tekst, intent):
    data = vraag(tekst).json()
    assert (data["intent"], data["doorverwezen"]) == (intent, False)


def test_off_topic_gaat_voor_een_zekere_intent(monkeypatch):
    monkeypatch.setattr(bot, "voorspel", lambda _: {"storing": 0.99, "rekening": 0.01})
    data = vraag("Tell me a joke.").json()
    assert data["buiten_onderwerp"] and data["antwoord"] == EN["buiten_onderwerp"]


def test_geen_geheugen_tussen_vragen():
    eerst = vraag("Hoeveel kost dat?").json()
    vraag("Hoe vraag ik een nieuwe aansluiting aan?")
    assert vraag("Hoeveel kost dat?").json() == eerst


def test_vraag_wordt_niet_gelogd_of_opgeslagen(caplog, capfd):
    def bestanden():
        return {p: p.stat().st_mtime_ns for p in main.bot.MODEL_PAD.parent.parent.rglob("*")
                if p.is_file() and not {".venv", "__pycache__", ".pytest_cache"} & set(p.parts)}

    caplog.set_level(0)
    voor = bestanden()
    assert vraag("geheimwoord mijn kraan geeft geen water").status_code == 200
    assert vraag("geheimwoord" * 60).status_code == 422
    uit, fout = capfd.readouterr()
    assert "geheimwoord" not in caplog.text + uit + fout
    assert bestanden() == voor


def test_drempel_is_instelbaar(monkeypatch):
    monkeypatch.setenv("SWM_THRESHOLD", "1")
    assert vraag("Hoe geef ik mijn meterstand door?").json()["antwoord"] == NL["onbekend"]


def test_metrics_en_confusion_matrix_kloppen_met_elkaar():
    m = client.get("/model/metrics").json()
    cm = client.get("/model/confusion-matrix").json()
    assert cm == m["confusion_matrix"]
    totaal = sum(map(sum, cm["matrix"]))
    assert totaal == m["training"]["test_aantal"]
    assert m["accuracy"] == pytest.approx(sum(cm["matrix"][i][i] for i in range(6)) / totaal)


def test_intents():
    namen = {i["intent"] for i in client.get("/model/intents").json()["intents"]}
    assert namen == {"meterstand", "rekening", "storing", "verhuizing", "nieuwe_aansluiting", "begroeting"}


@pytest.mark.parametrize("pad, laad", [("MODEL_PAD", "laad_model"), ("ONDERWERPMODEL_PAD", "laad_onderwerpmodel")])
def test_zonder_model_503(monkeypatch, tmp_path, pad, laad):
    monkeypatch.setattr(bot, pad, tmp_path / "weg.joblib")
    getattr(bot, laad).cache_clear()
    main.metrics.cache_clear()
    try:
        assert vraag("geen water").status_code == 503
        assert client.get("/model/metrics").status_code == 503
        assert client.get("/health").json()["status"] == "model_ontbreekt"
    finally:
        getattr(bot, laad).cache_clear()
        main.metrics.cache_clear()


def test_cors_alleen_voor_frontend():
    goed = client.get("/health", headers={"Origin": "http://localhost:3000"})
    fout = client.get("/health", headers={"Origin": "https://example.com"})
    assert goed.headers["access-control-allow-origin"] == "http://localhost:3000"
    assert "access-control-allow-origin" not in fout.headers

@pytest.mark.parametrize("tekst, intent", [
    ("Er komt geen water uit mijn kraan.", "storing"),
    ("Where can I view my water bill?", "rekening"),
])
def test_gekozen_taal_bepaalt_het_antwoord_maar_niet_de_intent(tekst, intent):
    nl, en = (client.post("/predict", json={"vraag": tekst, "taal": t}).json() for t in ("nl", "en"))
    assert (nl["antwoord"], en["antwoord"]) == (NL[intent], EN[intent])
    assert (nl["links"], en["links"]) == (links(intent, "nl"), links(intent, "en"))
    assert nl["kansen"] == en["kansen"]


def test_gekozen_taal_geldt_ook_voor_meldingen():
    def fout(invoer):
        return client.post("/predict", json=invoer)
    assert fout({"vraag": " ", "taal": "en"}).json()["fout"] == EN["leeg"]
    assert fout({"vraag": "a" * 501, "taal": "en"}).json()["fout"] == EN["te_lang"]
    assert fout({"vraag": "Wie wordt de volgende president?", "taal": "en"}).json()["antwoord"] == EN["onbekend"]


def test_onbekende_taal_wordt_geweigerd():
    r = client.post("/predict", json={"vraag": "Hallo", "taal": "fr"})
    assert (r.status_code, r.json()["code"]) == (422, "formaat")
