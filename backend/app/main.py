"""REST API van de SWM-chatbot. Start met: uv run uvicorn app.main:app --port 8000

Vragen worden niet opgeslagen en niet gelogd.
"""
import logging
from contextlib import asynccontextmanager
from functools import lru_cache

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from app import bot, taal
from app.antwoorden import ANTWOORDEN, TALEN, links
from app.config import lees_drempel, lees_origins
from app.schemas import Antwoord, Vraag
from ml.data import INTENTS, WATER_INTENTS
from ml.evaluate import evalueer

JSON_FOUT = 'Het bericht is geen geldige JSON. Verwachte vorm: {"vraag": "uw tekst"}.'
HTTP_FOUTEN = {400: JSON_FOUT, 404: "Dit adres bestaat niet.", 405: "Deze methode is hier niet toegestaan."}

log = logging.getLogger("uvicorn.error")


class ModelNietBeschikbaar(Exception):
    pass


@lru_cache(maxsize=1)
def metrics() -> dict:
    """Eén keer berekend per serverstart, met het model dat ook de vragen beantwoordt."""
    return evalueer(bot.laad_model(), taal.laad_taalmodel(), bot.laad_onderwerpmodel(), lees_drempel())


def haal_metrics() -> dict:
    try:
        return metrics()
    except (FileNotFoundError, RuntimeError) as fout:
        raise ModelNietBeschikbaar(str(fout)) from fout


@asynccontextmanager
async def lifespan(_: FastAPI):
    lees_drempel()  # een foute instelling moet meteen opvallen
    try:
        haal_metrics()
    except ModelNietBeschikbaar as fout:
        log.error("Model niet beschikbaar: %s", fout)
    yield


app = FastAPI(title="SWM-chatbot API", version="1.0.0", lifespan=lifespan,
              description="Onderwijsproject. De antwoorden zijn illustratief.")
app.add_middleware(CORSMiddleware, allow_origins=lees_origins(),
                   allow_methods=["GET", "POST"], allow_headers=["Content-Type"])


@app.exception_handler(ModelNietBeschikbaar)
async def _geen_model(_: Request, __: ModelNietBeschikbaar):
    return JSONResponse({"fout": "Het model is niet beschikbaar. Train het eerst met: uv run python -m ml.train"}, 503)


@app.exception_handler(RequestValidationError)
async def _ongeldig(_: Request, fout: RequestValidationError):
    eerste = fout.errors()[0]
    if eerste["type"] == "value_error":  # onze eigen controle: deze tekst is voor de klant
        return JSONResponse({"fout": str(eerste["ctx"]["error"]), "code": "invoer"}, 422)
    # Technische details over de JSON zelf laten we weg.
    if eerste["type"] == "json_invalid":
        return JSONResponse({"fout": JSON_FOUT, "code": "formaat"}, 422)
    return JSONResponse({"fout": 'Stuur JSON in de vorm {"vraag": "uw tekst"}.', "code": "formaat"}, 422)


@app.exception_handler(HTTPException)
async def _http_fout(_: Request, fout: HTTPException):
    """Zelfde vorm voor fouten van het framework, zoals onleesbare tekens in de JSON (400)."""
    code = "formaat" if fout.status_code == 400 else "http"
    return JSONResponse({"fout": HTTP_FOUTEN.get(fout.status_code, "Het verzoek is mislukt."), "code": code},
                        fout.status_code, headers=fout.headers)


@app.get("/health")
def health():
    try:
        bot.laad_model()
        bot.laad_onderwerpmodel()
        taal.laad_taalmodel()
        geladen = True
    except FileNotFoundError:
        geladen = False
    return {"status": "ok" if geladen else "model_ontbreekt", "model_geladen": geladen, "drempel": lees_drempel()}


@app.post("/predict", response_model=Antwoord)
def predict(invoer: Vraag):
    try:
        return bot.beantwoord(invoer.vraag, taal=invoer.taal)
    except FileNotFoundError as fout:
        raise ModelNietBeschikbaar(str(fout)) from fout


@app.get("/model/metrics")
def model_metrics():
    return haal_metrics()


@app.get("/model/confusion-matrix")
def model_confusion_matrix():
    return haal_metrics()["confusion_matrix"]


@app.get("/model/intents")
def model_intents():
    verdeling = haal_metrics()["dataset"]["verdeling"]
    return {"intents": [
        {"intent": i, "aantal_voorbeelden": verdeling[i], "verplicht": i in WATER_INTENTS,
         "antwoord": {t: ANTWOORDEN[t][i] for t in TALEN}, "links": {t: links(i, t) for t in TALEN}}
        for i in INTENTS
    ]}
