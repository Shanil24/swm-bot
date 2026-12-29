"""Instellingen van de backend. Alles is te wijzigen met omgevingsvariabelen."""
import os
from pathlib import Path

BASIS = Path(__file__).resolve().parent.parent
DATA_MAP = BASIS / "data"
MODEL_PAD = BASIS / "models" / "model.joblib"
ONDERWERPMODEL_PAD = BASIS / "models" / "onderwerp.joblib"
TAALMODEL_PAD = BASIS / "models" / "taal.joblib"
TRAINING_PAD = BASIS / "models" / "training.json"
RESULTATEN_MAP = BASIS / "resultaten"

STANDAARD_DREMPEL = 0.5
# Kans dat een vraag niet over SWM gaat. Vanaf 0,5 geven we geen SWM-antwoord. Pas vanaf 0,6 is dat duidelijk genoeg
# voor de off-topicmelding; daartussen volgt de doorverwijszin. Gekozen met cross-validation op de trainingsdata.
OFF_TOPIC_GRENS = 0.5
OFF_TOPIC_DUIDELIJK = 0.6
MAX_LENGTE = 500


def lees_drempel() -> float:
    """Drempel uit SWM_THRESHOLD (standaard 0.5). Een ongeldige waarde geeft direct een fout."""
    ruw = os.getenv("SWM_THRESHOLD", str(STANDAARD_DREMPEL))
    try:
        waarde = float(ruw)
    except ValueError:
        raise ValueError(f"SWM_THRESHOLD moet een getal zijn, niet {ruw!r}") from None
    if not 0 <= waarde <= 1:
        raise ValueError(f"SWM_THRESHOLD moet tussen 0 en 1 liggen, niet {waarde}")
    return waarde


def lees_origins() -> list[str]:
    ruw = os.getenv("SWM_CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
    return [o.strip() for o in ruw.split(",") if o.strip()]
