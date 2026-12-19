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

# LET OP: alle antwoorden zijn verzonnen voor onderwijsdoeleinden.
ANTWOORDEN = {
    "storing": "Er kan een storing zijn in uw buurt. Controleer eerst of uw buren ook geen water hebben. "
               "Heeft u na een uur nog steeds geen water, bel dan de storingsdienst van SWM.",
    "rekening": "U kunt uw waterrekening bekijken en betalen via de website of bij een betaalloket van SWM. "
                "Denkt u dat het bedrag niet klopt? Dien dan een bezwaar in via het contactformulier.",
    "meterstand": "U geeft uw meterstand door via het formulier op de website. "
                  "Lees de zwarte cijfers van uw watermeter af en vul ze in.",
    "verhuizing": "Gaat u verhuizen? Meld dit minimaal twee weken van tevoren via de website, "
                  "zodat wij uw oude aansluiting kunnen afsluiten en de nieuwe op naam kunnen zetten.",
    "nieuwe_aansluiting": "Een nieuwe aansluiting vraagt u aan met het aanvraagformulier op de website. "
                          "U heeft een geldig identiteitsbewijs en een bewijs van eigendom of huur nodig.",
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


def antwoord_op(vraag) -> str:
    if not isinstance(vraag, str) or not vraag.strip():
        return LEEG
    if len(vraag) > MAX_LENGTE:
        return TE_LANG
    intent, kans = voorspel(vraag.strip())
    if kans < DREMPEL:
        return ONBEKEND
    return ANTWOORDEN[intent]


def main():
    print("SWM-chatbot (typ 'stop' om te stoppen)")
    while True:
        vraag = input("U: ")
        if vraag.strip().lower() == "stop":
            break
        print("Bot:", antwoord_op(vraag))


if __name__ == "__main__":
    main()
