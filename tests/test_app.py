import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

import bot  # noqa: E402
from app import app  # noqa: E402


def test_homepagina_laadt():
    r = app.test_client().get("/")
    assert r.status_code == 200
    assert b"SWM Chatbot" in r.data


def test_api_geeft_antwoord():
    r = app.test_client().post("/api/vraag", json={"vraag": "Er komt geen water uit mijn kraan"})
    assert r.status_code == 200
    assert r.get_json()["antwoord"] == bot.ANTWOORDEN["storing"]


def test_api_zonder_vraag_geeft_nette_melding():
    r = app.test_client().post("/api/vraag", json={})
    assert r.get_json()["antwoord"] == bot.LEEG


def test_api_met_kapotte_json_crasht_niet():
    r = app.test_client().post("/api/vraag", data="geen json", content_type="application/json")
    assert r.status_code == 200
    assert r.get_json()["antwoord"] == bot.LEEG


def test_api_geeft_link_naar_swm_pagina():
    r = app.test_client().post("/api/vraag", json={"vraag": "Hoe geef ik mijn meterstand door?"})
    link = r.get_json()["link"]
    assert link["url"].startswith("https://swm.sr/")


def test_onbekende_vraag_verwijst_naar_contact():
    r = app.test_client().post("/api/vraag", json={"vraag": "Wie wordt de volgende president?"})
    data = r.get_json()
    assert data["antwoord"] == bot.ONBEKEND
    assert data["link"]["url"] == "https://swm.sr/contact"


def test_lege_vraag_geeft_geen_link():
    r = app.test_client().post("/api/vraag", json={"vraag": ""})
    assert r.get_json()["link"] is None
