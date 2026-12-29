"""Stap 1-5: dataset laden, controleren, normaliseren en splitsen.

De CSV zelf wordt nooit overschreven: opschonen gebeurt in het geheugen en alles wat
wordt overgeslagen, staat in het rapport.
"""
import hashlib
import re
import unicodedata

import pandas as pd
from sklearn.model_selection import train_test_split

from app.config import DATA_MAP

DATASET = DATA_MAP / "vragen.csv"
BEGROETINGEN = DATA_MAP / "begroetingen.csv"
ENGELS = DATA_MAP / "engels.csv"
AANVULLING = DATA_MAP / "aanvulling.csv"  # watermeter (kapot of aflezen) en aansluiten op het net
BUITEN_TRAINING = DATA_MAP / "buiten_onderwerp_training.csv"
WATER_INTENTS = ["meterstand", "rekening", "storing", "verhuizing", "nieuwe_aansluiting"]  # verplicht
INTENTS = [*WATER_INTENTS, "begroeting"]  # intents met een eigen antwoord
BUITEN = "buiten_onderwerp"  # label van de vragen die niet over SWM gaan, alleen voor het onderwerpmodel
# De oorspronkelijke testset. Latere aanvullingen tellen daar niet in mee, zodat resultaten vergelijkbaar blijven.
KERN = ["officieel", "begroeting", "engels"]
RANDOM_STATE = 42
TEST_DEEL = 0.2


def normaliseer(tekst: str) -> str:
    """Kleine letters, geen accenten, enkele spaties. Spelfouten blijven bewust staan."""
    tekst = unicodedata.normalize("NFKD", tekst.lower())
    tekst = "".join(t for t in tekst if not unicodedata.combining(t))
    return re.sub(r"\s+", " ", tekst).strip()


def laad_dataset(pad=DATASET, taal="nl") -> tuple[pd.DataFrame, dict]:
    """Geeft (schone data, rapport). Extra kolommen worden gemeld, niet stil weggegooid."""
    ruw = pd.read_csv(pad, encoding="utf-8")
    ontbreekt = {"vraag", "intent"} - set(ruw.columns)
    if ontbreekt:
        raise ValueError(f"Kolommen ontbreken in {pad}: {sorted(ontbreekt)}")

    # In 'Unnamed: 2' en 'Unnamed: 3' staat een tweede tabel naast de vragen: intent en vast antwoord.
    # Die hoort niet bij de vraag op dezelfde rij, dus we lezen haar apart uit.
    extra = [k for k in ruw.columns if k not in ("vraag", "intent", "taal")]
    antwoorden = {}
    if extra:
        tabel = ruw[extra].dropna(how="all").astype(str)
        if len(extra) != 2:
            raise ValueError(f"Onverwachte extra kolommen in {pad}: {extra}")
        antwoorden = {i.strip(): a.strip() for i, a in tabel.itertuples(index=False) if i.strip() != "intent"}

    df = ruw[["vraag", "intent"]].copy()
    df["taal"] = ruw["taal"] if "taal" in ruw.columns else taal
    leeg = df["vraag"].isna() | df["intent"].isna() | (df["vraag"].astype(str).str.strip() == "")
    df = df[~leeg]
    df["intent"] = df["intent"].str.strip().str.lower().str.replace(" ", "_")
    onbekend = sorted(set(df["intent"]) - {*INTENTS, BUITEN})
    if onbekend:
        raise ValueError(f"Onbekende intents in {pad}: {onbekend}")

    sleutel = df["vraag"].map(normaliseer)
    tegenstrijdig = df.groupby(sleutel)["intent"].nunique()
    if (tegenstrijdig > 1).any():
        raise ValueError(f"Zelfde vraag, andere intent: {list(tegenstrijdig[tegenstrijdig > 1].index)}")
    # Dubbele vragen eruit: anders kan dezelfde vraag in training en test belanden.
    dubbel = sleutel.duplicated()
    df = df[~dubbel].reset_index(drop=True)

    return df, {
        "rijen_in_bestand": len(ruw),
        "lege_rijen": int(leeg.sum()),
        "dubbele_vragen": int(dubbel.sum()),
        "rijen_gebruikt": len(df),
        "extra_kolommen": extra,
        "antwoorden_in_extra_kolommen": antwoorden,
        "verdeling": {i: int((df["intent"] == i).sum()) for i in INTENTS},
    }


def laad_alles() -> tuple[pd.DataFrame, dict]:
    """Alle vragen met kolommen vraag, intent, taal en bron.

    officieel: de dataset van de opdracht (Nederlands en Sranan Tongo, taal = nl)
    begroeting: eigen begroetingen; engels: eigen Engelse vragen voor alle intents
    aanvulling: eigen vragen (nl en en) over onderwerpen die eerder fout gingen
    buiten_onderwerp: eigen vragen (nl en en) die niet over SWM gaan
    """
    delen = {}
    delen["officieel"], rapport = laad_dataset()
    delen["begroeting"], _ = laad_dataset(BEGROETINGEN)
    delen["engels"], _ = laad_dataset(ENGELS, taal="en")
    delen["aanvulling"], _ = laad_dataset(AANVULLING)
    delen["buiten_onderwerp"], _ = laad_dataset(BUITEN_TRAINING)
    df = pd.concat([d.assign(bron=bron) for bron, d in delen.items()], ignore_index=True)
    dubbel = df["vraag"].map(normaliseer).duplicated()
    if dubbel.any():
        raise ValueError(f"Vraag staat in twee bestanden: {list(df['vraag'][dubbel])}")
    rapport["per_bron"] = {bron: len(d) for bron, d in delen.items()}
    rapport["totaal"] = len(df)
    rapport["verdeling"] = {i: int((df["intent"] == i).sum()) for i in INTENTS}
    return df, rapport


def splits(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    """80% training, 20% test, met in beide delen dezelfde verhouding tussen de intents.

    Elke bron wordt apart gesplitst. Zo blijven de officiele testvragen altijd precies dezelfde,
    ook als wij eigen vragen toevoegen.
    """
    paren = [train_test_split(d, test_size=TEST_DEEL, stratify=d["intent"], random_state=RANDOM_STATE)
             for _, d in df.groupby("bron", sort=False)]
    return tuple(pd.concat(deel, ignore_index=True) for deel in zip(*paren))


def vingerafdruk(df: pd.DataFrame) -> str:
    """Hash van de data, zodat we merken dat een model op andere data is getraind."""
    return hashlib.sha256(df.to_csv(index=False, lineterminator="\n").encode()).hexdigest()[:16]


if __name__ == "__main__":
    _, rapport = laad_alles()
    for sleutel, waarde in rapport.items():
        print(f"{sleutel}: {waarde}")
