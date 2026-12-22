"""Rol 6: de bot. antwoord_op(vraag) is een pure functie: geen geheugen tussen vragen."""
from functools import lru_cache
from pathlib import Path

import joblib

MODEL_PAD = Path(__file__).parent / "model.joblib"
DREMPEL = 0.5
MAX_LENGTE = 500

ONBEKEND = "Dat weet ik niet. Een medewerker helpt u verder."
LEEG = "Ik heb geen vraag ontvangen. Typ uw vraag en probeer het opnieuw."
TE_LANG = "Uw vraag is te lang. Probeer het korter te vragen (maximaal 500 tekens)."

# LET OP: dit is een onderwijsproject. De antwoorden zijn verzonnen en verwijzen alleen
# naar de publieke pagina's van swm.sr. Ze zijn geen uitspraak van SWM zelf.
ANTWOORDEN = {
    "storing": "Er kan een storing zijn in uw buurt. Controleer eerst of uw buren ook geen water hebben. "
               "Geef de storing daarna door via de website of bel 129.",
    "rekening": "U kunt uw rekening opvragen via Mijn SWM. Betalen kan online, bijvoorbeeld met Uni5Pay+, "
                "Mopé of internet- en mobiel bankieren.",
    "meterstand": "U geeft uw meterstand door via het formulier Meterstanden doorgeven op de website.",
    "verhuizing": "Gaat u verhuizen? Neemt u een woning over, geef dan een overschrijving door. "
                  "Stopt u met uw aansluiting, geef dan een opzegging door.",
    "nieuwe_aansluiting": "Een nieuwe aansluiting vraagt u aan via Aansluiting aanvragen op de website.",
}

LINKS = {
    "storing": {"url": "https://swm.sr/e-diensten/storing-doorgeven/", "label": "Storing doorgeven"},
    "rekening": {"url": "https://swm.sr/mijn-swm", "label": "Mijn SWM"},
    "meterstand": {"url": "https://swm.sr/e-diensten/meterstanden-doorgeven/", "label": "Meterstanden doorgeven"},
    "verhuizing": {"url": "https://swm.sr/e-diensten/overschrijving-doorgeven/", "label": "Overschrijving doorgeven"},
    "nieuwe_aansluiting": {"url": "https://swm.sr/e-diensten/aansluiting-aanvragen/", "label": "Aansluiting aanvragen"},
    "onbekend": {"url": "https://swm.sr/contact", "label": "Contact met SWM"},
}


@lru_cache(maxsize=1)
def _laad_model():
    return joblib.load(MODEL_PAD)


def voorspel(vraag: str):
    """Geeft (intent, kans) terug voor een vraag."""
    model = _laad_model()
    kansen = model.predict_proba([vraag])[0]
    i = kansen.argmax()
    return model.classes_[i], float(kansen[i])


def _beantwoord(vraag):
    if not isinstance(vraag, str) or not vraag.strip():
        return LEEG, None
    if len(vraag) > MAX_LENGTE:
        return TE_LANG, None
    intent, kans = voorspel(vraag.strip())
    if kans < DREMPEL:
        return ONBEKEND, "onbekend"
    return ANTWOORDEN[intent], intent


def antwoord_op(vraag) -> str:
    return _beantwoord(vraag)[0]


def antwoord_met_link(vraag) -> dict:
    """Voor de website: antwoord plus een link naar de juiste pagina op swm.sr."""
    tekst, intent = _beantwoord(vraag)
    return {"antwoord": tekst, "link": LINKS.get(intent)}


def main():
    print("SWM-chatbot (typ 'stop' om te stoppen)")
    while True:
        vraag = input("U: ")
        if vraag.strip().lower() == "stop":
            break
        print("Bot:", antwoord_op(vraag))


if __name__ == "__main__":
    main()
