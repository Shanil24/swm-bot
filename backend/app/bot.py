"""De bot. Elke vraag staat op zichzelf: er is geen geheugen en er wordt niets opgeslagen."""
from functools import lru_cache

import joblib

from app.antwoorden import ANTWOORDEN, STANDAARD_TAAL, kies_antwoord, links
from app.config import (
    MAX_LENGTE, MODEL_PAD, OFF_TOPIC_DUIDELIJK, OFF_TOPIC_GRENS, ONDERWERPMODEL_PAD, lees_drempel,
)
from app.taal import kies_taal
from ml.data import BUITEN

ONBEKEND = "onbekend"  # uitkomst waarbij een medewerker verder helpt


@lru_cache(maxsize=1)
def laad_model():
    return joblib.load(MODEL_PAD)


@lru_cache(maxsize=1)
def laad_onderwerpmodel():
    """Klein tweede model dat alleen bepaalt of een vraag over SWM gaat."""
    return joblib.load(ONDERWERPMODEL_PAD)


def voorspel(vraag: str) -> dict[str, float]:
    """Geeft de kans per intent, van hoog naar laag."""
    model = laad_model()
    kansen = model.predict_proba([vraag])[0]
    return dict(sorted(zip(model.classes_, map(float, kansen)), key=lambda k: -k[1]))


def kans_off_topic(vraag: str) -> float:
    """Kans dat de vraag niet over SWM gaat."""
    model = laad_onderwerpmodel()
    return float(model.predict_proba([vraag])[0][list(model.classes_).index(BUITEN)])


def kies_uitkomst(intent: str, confidence: float, off_topic: float, drempel: float) -> str:
    """De beslisregel van de bot: geef het antwoord van de intent, de off-topicmelding of de doorverwijszin."""
    if off_topic >= OFF_TOPIC_DUIDELIJK:
        return BUITEN  # duidelijk geen SWM-vraag: daar hoeft geen medewerker naar te kijken
    if confidence < drempel or off_topic >= OFF_TOPIC_GRENS:
        return ONBEKEND  # misschien wel een SWM-vraag: de verplichte doorverwijszin
    return intent


def beantwoord(vraag: str, drempel: float | None = None, taal: str | None = None) -> dict:
    """Classificeert een geldige vraag en kiest het antwoord, of verwijst door.

    taal is de taal die de bezoeker op de website koos. Zonder keuze antwoordt de bot in de taal van de vraag.
    De taal bepaalt alleen de tekst van het antwoord, nooit de intent.
    """
    vraag = vraag.strip()
    drempel = lees_drempel() if drempel is None else drempel
    kansen = voorspel(vraag)
    intent, confidence = next(iter(kansen.items()))
    off_topic = kans_off_topic(vraag)
    uitkomst = kies_uitkomst(intent, confidence, off_topic, drempel)
    taal = taal or kies_taal(vraag)
    return {
        "antwoord": kies_antwoord(uitkomst, taal),
        "taal": taal,
        "intent": intent,
        "confidence": confidence,
        "kansen": kansen,
        "drempel": drempel,
        "doorverwezen": uitkomst == ONBEKEND,
        "buiten_onderwerp": uitkomst == BUITEN,
        "kans_off_topic": off_topic,
        "links": links(uitkomst, taal),
    }


def controleer(vraag, taal: str | None = None) -> str | None:
    """Geeft een foutmelding voor ongeldige invoer, anders None."""
    if not isinstance(vraag, str) or not vraag.strip():
        return ANTWOORDEN[taal or STANDAARD_TAAL]["leeg"]  # zonder tekst is er geen taal te herkennen
    if len(vraag) > MAX_LENGTE:
        return ANTWOORDEN[taal or kies_taal(vraag[:MAX_LENGTE])]["te_lang"]
    return None


def antwoord_op(vraag) -> str:
    return controleer(vraag) or beantwoord(vraag)["antwoord"]


def main():
    print("SWM-chatbot (typ 'stop' om te stoppen)")
    while True:
        vraag = input("U: ")
        if vraag.strip().lower() == "stop":
            break
        print("Bot:", antwoord_op(vraag))


if __name__ == "__main__":
    main()
