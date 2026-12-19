import sys
from pathlib import Path

import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).parent.parent))

import bot  # noqa: E402
from train import BASIS, laad_split, maak_model  # noqa: E402


def test_lege_vraag():
    assert bot.antwoord_op("") == bot.LEEG
    assert bot.antwoord_op("   ") == bot.LEEG


def test_geen_tekst():
    assert bot.antwoord_op(None) == bot.LEEG
    assert bot.antwoord_op(123) == bot.LEEG


def test_te_lange_vraag():
    assert bot.antwoord_op("water " * 200) == bot.TE_LANG


def test_bekende_vraag_geeft_storing_antwoord():
    assert bot.antwoord_op("Er komt geen water uit mijn kraan") == bot.ANTWOORDEN["storing"]


def test_pure_functie():
    vraag = "Hoe geef ik mijn meterstand door?"
    assert bot.antwoord_op(vraag) == bot.antwoord_op(vraag)


def test_buiten_onderwerp_minstens_4_van_5_onbekend():
    buiten = pd.read_csv(BASIS / "data" / "buiten_onderwerp.csv", encoding="utf-8")["vraag"].tolist()[:5]
    onbekend = sum(bot.antwoord_op(v) == bot.ONBEKEND for v in buiten)
    assert onbekend >= 4


@pytest.fixture(scope="module")
def rapport():
    X_train, X_test, y_train, y_test = laad_split()
    model = maak_model().fit(X_train, y_train)
    return model, X_test, y_test


def test_accuracy_minimaal_80_procent(rapport):
    model, X_test, y_test = rapport
    assert model.score(X_test, y_test) >= 0.80


def test_recall_storing_minimaal_90_procent(rapport):
    # De gewone testset bevat maar 6 storing-vragen (1 fout = 83%). Daarom tellen
    # we ook de tweede, onafhankelijke testset van 12 storing-vragen mee.
    model, X_test, y_test = rapport
    tweede = pd.read_csv(BASIS / "data" / "testset_storing.csv", encoding="utf-8")
    vragen = list(X_test[y_test == "storing"]) + list(tweede["vraag"])
    recall = (model.predict(vragen) == "storing").mean()
    assert recall >= 0.90
