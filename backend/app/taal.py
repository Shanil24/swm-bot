"""Taalherkenning met een eigen klein model (TF-IDF en Logistic Regression), getraind in ml/train.py."""
from functools import lru_cache

import joblib

from app.antwoorden import STANDAARD_TAAL
from app.config import TAALMODEL_PAD

# Zo zeker moet het taalmodel zijn. Anders is de taal onduidelijk en antwoordt de bot in het Nederlands.
GRENS = 0.7


@lru_cache(maxsize=1)
def laad_taalmodel():
    return joblib.load(TAALMODEL_PAD)


def herken(vraag: str) -> tuple[str, float]:
    """Geeft (taal, kans) terug."""
    model = laad_taalmodel()
    kansen = model.predict_proba([vraag])[0]
    i = kansen.argmax()
    return str(model.classes_[i]), float(kansen[i])


def kies_taal(vraag: str) -> str:
    """Detecteer de taal van de gebruikersvraag en antwoord in dezelfde taal."""
    taal, kans = herken(vraag)
    return taal if kans >= GRENS else STANDAARD_TAAL
