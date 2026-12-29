"""Stap 9-12: het opgeslagen model meten op de testset. Start met: uv run python -m ml.evaluate"""
import json

import numpy as np
import pandas as pd
from sklearn.metrics import confusion_matrix, precision_recall_fscore_support

from app.antwoorden import STANDAARD_TAAL, TALEN
from app.bot import ONBEKEND, kies_uitkomst
from app.config import DATA_MAP, RESULTATEN_MAP, TRAINING_PAD, lees_drempel
from app.taal import GRENS
from ml.data import BUITEN, INTENTS, KERN, WATER_INTENTS, laad_alles, normaliseer, splits, vingerafdruk

GROET = {"nl": "Hallo, ", "en": "Hello, "}


def _voorspel(model, vragen):
    kansen = model.predict_proba(vragen)
    return model.classes_[kansen.argmax(axis=1)], kansen.max(axis=1)


def meet(df: pd.DataFrame) -> dict:
    """Alle maten voor een tabel met kolommen intent, voorspeld en geen_antwoord."""
    y, pred = df["intent"].to_numpy(), df["voorspeld"].to_numpy()
    p, r, f, n = precision_recall_fscore_support(y, pred, labels=INTENTS, average=None, zero_division=0)
    matrix = confusion_matrix(y, pred, labels=INTENTS)
    aanwezig = n > 0  # gemiddelden alleen over intents die in deze vragen voorkomen
    goed, zeker = y == pred, ~df["geen_antwoord"].to_numpy()
    # De eisen van de opdracht gelden voor de vijf waterintents, dus die meten we ook apart.
    is_water = np.isin(y, WATER_INTENTS)
    w, b = slice(0, len(WATER_INTENTS)), INTENTS.index("begroeting")
    return {
        "aantal": len(df),
        "accuracy": float(goed.mean()),
        "precision": float(p[aanwezig].mean()),
        "recall": float(r[aanwezig].mean()),
        "f1": float(f[aanwezig].mean()),
        "beantwoord": int(zeker.sum()),
        "correct_van_beantwoord": int(goed[zeker].sum()),
        "water": {
            "aantal": int(is_water.sum()),
            "goed": int(goed[is_water].sum()),
            "accuracy": float(goed[is_water].mean()),
            "precision": float(p[w].mean()),
            "recall": float(r[w].mean()),
            "f1": float(f[w].mean()),
            "beantwoord": int((zeker & is_water).sum()),
            "correct_van_beantwoord": int((goed & zeker & is_water).sum()),
            "gezien_als_begroeting": int(matrix[w, b].sum()),
        },
        "per_intent": [
            {"intent": i, "precision": float(p[k]), "recall": float(r[k]), "f1": float(f[k]), "aantal": int(n[k]),
             "goed": int(matrix[k, k]),
             "false_positives": int(matrix[:, k].sum() - matrix[k, k]),
             "false_negatives": int(matrix[k].sum() - matrix[k, k])}
            for k, i in enumerate(INTENTS)
        ],
        "confusion_matrix": {"labels": INTENTS, "matrix": matrix.tolist()},
    }


CATEGORIEEN = ["swm", "begroeting", "off_topic"]


def meet_categorieen(d: pd.DataFrame) -> dict:
    """Krijgt elke soort vraag de juiste soort reactie? Rijen: soort vraag. Kolommen: reactie, met de doorverwijszin als vierde."""
    soort = np.select([d["intent"] == BUITEN, d["intent"] == "begroeting"], ["off_topic", "begroeting"], "swm")
    reactie = np.select([d["uitkomst"] == BUITEN, d["uitkomst"] == ONBEKEND, d["uitkomst"] == "begroeting"],
                        ["off_topic", "doorverwezen", "begroeting"], "swm")
    p, r, f, n = precision_recall_fscore_support(soort, reactie, labels=CATEGORIEEN, average=None, zero_division=0)
    kolommen = [*CATEGORIEEN, "doorverwezen"]
    matrix = confusion_matrix(soort, reactie, labels=kolommen)[:3]
    return {
        "aantal": len(d),
        "accuracy": float((soort == reactie).mean()),
        "precision": float(p.mean()),
        "recall": float(r.mean()),
        "f1": float(f.mean()),
        "per_categorie": [{"categorie": c, "precision": float(p[k]), "recall": float(r[k]), "f1": float(f[k]),
                           "aantal": int(n[k])} for k, c in enumerate(CATEGORIEEN)],
        "matrix": {"rijen": CATEGORIEEN, "kolommen": kolommen, "waarden": matrix.tolist()},
        "swm_juiste_intent": int((d["uitkomst"] == d["intent"])[soort == "swm"].sum()),
        "onterecht_doorverwezen": int(matrix[:2, 3].sum()),
        "swm_als_off_topic": int(matrix[0, 2]),
        "off_topic_als_swm": int(matrix[2, 0]),
    }


def voorspel_alles(vragen: pd.DataFrame, model, taalmodel, onderwerpmodel, drempel: float) -> pd.DataFrame:
    """Laat de drie modellen elke vraag beoordelen, met dezelfde beslisregel als de bot."""
    voorspeld, kans = _voorspel(model, vragen["vraag"])
    herkend, taalkans = _voorspel(taalmodel, vragen["vraag"])
    kolom = list(onderwerpmodel.classes_).index(BUITEN)
    off_topic = onderwerpmodel.predict_proba(vragen["vraag"])[:, kolom]
    uitkomst = [kies_uitkomst(i, k, o, drempel) for i, k, o in zip(voorspeld, kans, off_topic)]
    return vragen.assign(
        voorspeld=voorspeld, kans=kans, off_topic=off_topic, uitkomst=uitkomst,
        geen_antwoord=np.isin(uitkomst, [BUITEN, ONBEKEND]), herkend=herkend,
        # Zelfde regel als app.taal.kies_taal.
        antwoordtaal=np.where(taalkans >= GRENS, herkend, STANDAARD_TAAL))


def meet_begroetingen(test: pd.DataFrame, met_groet: pd.DataFrame, meting: dict) -> dict:
    """met_groet: de watervragen uit de testset met een begroeting ervoor. Daar telt de watervraag."""
    begroetingen = test[test["intent"] == "begroeting"]
    b = meting["per_intent"][INTENTS.index("begroeting")]
    beantwoord = ~met_groet["geen_antwoord"]
    return {
        **{k: b[k] for k in ("precision", "recall", "f1", "aantal")},
        "beantwoord": int((~begroetingen["geen_antwoord"]).sum()),
        "gezien_als_water": b["false_negatives"],
        "met_watervraag": {
            "aantal": len(met_groet),
            "goed": int((met_groet["voorspeld"] == met_groet["intent"]).sum()),
            "beantwoord": int(beantwoord.sum()),
            "beantwoord_als_begroeting": int((beantwoord & (met_groet["voorspeld"] == "begroeting")).sum()),
        },
    }


def meet_taalherkenning(test: pd.DataFrame, buiten: pd.DataFrame) -> dict:
    resultaat = {}
    for t in TALEN:
        van_test, van_buiten = test[test["taal"] == t], buiten[buiten["taal"] == t]
        resultaat[t] = {
            "aantal": len(van_test),
            "herkend": int((van_test["herkend"] == t).sum()),
            "antwoord_in_juiste_taal": int((van_test["antwoordtaal"] == t).sum()),
            "buiten_onderwerp_aantal": len(van_buiten),
            "buiten_onderwerp_juiste_taal": int((van_buiten["antwoordtaal"] == t).sum()),
        }
    return resultaat


def meet_aanvulling(vragen: pd.DataFrame) -> dict:
    """Het testdeel (20%) van de later toegevoegde vragen, apart van de oorspronkelijke testset."""
    swm, geen_swm = vragen[vragen["intent"] != BUITEN], vragen[vragen["intent"] == BUITEN]
    return {
        "aantal": len(swm),
        "goed": int((swm["voorspeld"] == swm["intent"]).sum()),
        "buiten_aantal": len(geen_swm),
        "buiten_geweigerd": int(geen_swm["geen_antwoord"].sum()),
    }


def toets_eisen(per_taal: dict, buiten: pd.DataFrame) -> list[dict]:
    """De drie meetbare eisen van de schoolopdracht, per taal."""
    def eis(sleutel, naam, taal, goed, aantal, minimaal, toelichting, **extra):
        # Met sleutel, goed en aantal kan de website de tekst in elke taal zelf opbouwen.
        return {"sleutel": sleutel, "goed": goed, "aantal": aantal, **extra, "naam": naam, "taal": taal, "waarde": goed / aantal, "eis": minimaal,
                "behaald": goed / aantal >= minimaal, "toelichting": toelichting}

    eisen = []
    for t in TALEN:
        water = per_taal[t]["water"]
        storing = per_taal[t]["per_intent"][INTENTS.index("storing")]
        geweigerd = buiten[buiten["taal"] == t]["geen_antwoord"]
        eerste5 = int(geweigerd[:5].sum())
        eisen += [
            eis("accuracy", "Accuracy op de vijf waterintents", t, water["goed"], water["aantal"], 0.8,
                f"{water['goed']} van {water['aantal']} testvragen goed"),
            eis("storing", "Recall van storing op de testset", t, storing["goed"], storing["aantal"], 0.9,
                f"{storing['goed']} van {storing['aantal']} storingsvragen herkend"),
            eis("buiten", "Vragen buiten het onderwerp niet beantwoord", t, eerste5, 5, 0.8,
                f"{eerste5} van de eerste 5 vragen; {int(geweigerd.sum())} van alle {len(geweigerd)}",
                goed_alle=int(geweigerd.sum()), aantal_alle=len(geweigerd)),
        ]
    return eisen


def meet_praktijktest(praktijk: pd.DataFrame) -> dict:
    """De vragen met label "onduidelijk" hebben geen goede intent. Die tellen we apart en niet mee in de scores."""
    onduidelijk = praktijk[praktijk["intent"] == "onduidelijk"]
    return {
        "praktijk": meet_categorieen(praktijk[praktijk["intent"] != "onduidelijk"]),
        "onduidelijk": {
            "aantal": len(onduidelijk),
            "doorverwezen": int((onduidelijk["uitkomst"] == ONBEKEND).sum()),
            "off_topic": int((onduidelijk["uitkomst"] == BUITEN).sum()),
        },
        "praktijkvragen": [
            {"vraag": r.vraag, "taal": r.taal, "verwacht": r.intent, "uitkomst": r.uitkomst, "voorspeld": r.voorspeld,
             "confidence": float(r.kans), "kans_off_topic": float(r.off_topic)}
            for r in praktijk.itertuples()
        ],
    }


def evalueer(model, taalmodel, onderwerpmodel, drempel: float) -> dict:
    """Meet de drie modellen samen, zoals de bot ze gebruikt. Alle cijfers worden hier berekend, niets staat vast in de code."""
    training = json.loads(TRAINING_PAD.read_text(encoding="utf-8"))
    df, rapport = laad_alles()
    if vingerafdruk(df) != training["dataset_vingerafdruk"]:
        raise RuntimeError("De dataset is gewijzigd na het trainen. Draai eerst: uv run python -m ml.train")

    def voorspel(vragen: pd.DataFrame) -> pd.DataFrame:
        return voorspel_alles(vragen, model, taalmodel, onderwerpmodel, drempel)

    def lees(naam: str, **extra) -> pd.DataFrame:
        return voorspel(pd.read_csv(DATA_MAP / naam, encoding="utf-8").assign(**extra))

    alle_testvragen = voorspel(splits(df)[1])
    is_kern = alle_testvragen["bron"].isin(KERN)
    test, aanvulling = alle_testvragen[is_kern], alle_testvragen[~is_kern]
    totaal = meet(test)
    per_taal = {t: meet(test[test["taal"] == t]) for t in TALEN}

    # Tweede, onafhankelijke test: de eigen Nederlandse vragen van de groep. Die trainen niet mee.
    eigen = pd.concat([lees("eigen/vragen.csv"), lees("eigen/testset_storing.csv")])
    sleutel = eigen["vraag"].map(normaliseer)
    eigen = eigen[~sleutel.isin(set(df["vraag"].map(normaliseer))) & ~sleutel.duplicated()]

    buiten = pd.concat([lees("buiten_scope.csv", taal="nl"), lees("buiten_scope_engels.csv", taal="en")])
    gemengd = lees("gemengd.csv")
    praktijk = lees("praktijktest.csv").replace({"intent": {"off_topic": BUITEN}})
    water = test[test["intent"].isin(WATER_INTENTS)]
    met_groet = voorspel(water.assign(vraag=water["taal"].map(GROET) + water["vraag"]))

    return {
        **{k: totaal[k] for k in ("accuracy", "precision", "recall", "f1", "per_intent", "confusion_matrix")},
        "per_taal": per_taal,
        "begroeting": meet_begroetingen(test, met_groet, totaal),
        "taalherkenning": meet_taalherkenning(test, buiten),
        "dataset": rapport,
        "training": training,
        "drempel": {
            "waarde": drempel,
            "test_beantwoord": totaal["beantwoord"],
            "test_doorverwezen": int((test["uitkomst"] == ONBEKEND).sum()),
            "test_off_topic": int((test["uitkomst"] == BUITEN).sum()),
            "test_correct_van_beantwoord": totaal["correct_van_beantwoord"],
        },
        "eigen_vragen": meet(eigen),
        "aanvulling": {t: meet_aanvulling(aanvulling[aanvulling["taal"] == t]) for t in TALEN},
        "gemengd": [
            {"vraag": r.vraag, "intent": r.intent, "voorspeld": r.voorspeld, "confidence": float(r.kans),
             "beantwoord": not r.geen_antwoord, "antwoordtaal": str(r.antwoordtaal)}
            for r in gemengd.itertuples()
        ],
        "buiten_onderwerp": [
            {"vraag": r.vraag, "taal": r.taal, "uitkomst": r.uitkomst, "confidence": float(r.kans),
             "kans_off_topic": float(r.off_topic), "beantwoord": not r.geen_antwoord}
            for r in buiten.itertuples()
        ],
        "categorieen": {
            "testset": meet_categorieen(pd.concat([test, buiten.assign(intent=BUITEN)])),
            **meet_praktijktest(praktijk),
        },
        "succescriteria": toets_eisen(per_taal, buiten),
    }


def teken(m: dict):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from sklearn.metrics import ConfusionMatrixDisplay

    cm = m["confusion_matrix"]
    ConfusionMatrixDisplay(np.array(cm["matrix"]), display_labels=cm["labels"]).plot(
        cmap="Blues", xticks_rotation=30, colorbar=False)
    plt.xlabel("Voorspelde intent")
    plt.ylabel("Werkelijke intent")
    plt.tight_layout()
    plt.savefig(RESULTATEN_MAP / "confusion_matrix.png", dpi=150)
    plt.close("all")

    verdeling = m["dataset"]["verdeling"]
    _, ax = plt.subplots(figsize=(7, 4))
    ax.bar_label(ax.bar(list(verdeling), list(verdeling.values()), color="#0066b0", width=0.6))
    ax.set(title="Aantal vragen per intent", ylabel="Aantal vragen")
    plt.tight_layout()
    plt.savefig(RESULTATEN_MAP / "vragen_per_intent.png", dpi=150)
    plt.close("all")


def main():
    from app.bot import laad_model, laad_onderwerpmodel
    from app.taal import laad_taalmodel

    m = evalueer(laad_model(), laad_taalmodel(), laad_onderwerpmodel(), lees_drempel())
    for naam, d in [("Nederlands", m["per_taal"]["nl"]), ("Engels", m["per_taal"]["en"]),
                    ("Eigen vragen (Nederlands, niet in training)", m["eigen_vragen"])]:
        print(f"\n== {naam}: {d['aantal']} vragen, accuracy {d['accuracy']:.3f}, F1 {d['f1']:.3f}")
        print(pd.DataFrame(d["per_intent"]).round(3).to_string(index=False))
        print("Water:", d["water"])
    print("\nConfusion matrix, beide talen")
    print(pd.DataFrame(m["confusion_matrix"]["matrix"], index=INTENTS, columns=INTENTS).to_string())
    for sleutel in ("begroeting", "drempel", "taalherkenning", "aanvulling"):
        print(f"{sleutel}: {m[sleutel]}")
    for c in m["succescriteria"]:
        print(f"[{'OK ' if c['behaald'] else 'NEE'}] {c['taal']} {c['naam']}: {c['waarde']:.2f} (eis {c['eis']:.2f}) - {c['toelichting']}")
    print("Buiten het onderwerp, toch beantwoord:", [b for b in m["buiten_onderwerp"] if b["beantwoord"]])
    print("Gemengde taal:")
    for g in m["gemengd"]:
        print(f"  {'goed' if g['intent'] == g['voorspeld'] else 'FOUT'} {g['confidence']:.2f} {g['voorspeld']} ({g['antwoordtaal']}) {g['vraag']}")
    c = m["categorieen"]
    for naam in ("testset", "praktijk"):
        print(f"\nCategorieen {naam}:", {k: v for k, v in c[naam].items() if k not in ("matrix", "per_categorie")})
        print(pd.DataFrame(c[naam]["per_categorie"]).round(3).to_string(index=False))
        print(pd.DataFrame(c[naam]["matrix"]["waarden"], c[naam]["matrix"]["rijen"], c[naam]["matrix"]["kolommen"]).to_string())
    print("Onduidelijk:", c["onduidelijk"])
    for v in c["praktijkvragen"]:
        print(f"  {'ok  ' if v['verwacht'] == v['uitkomst'] else '??  ' if v['verwacht'] == 'onduidelijk' else 'FOUT'} "
              f"{v['verwacht']} -> {v['uitkomst']} (intent {v['voorspeld']} {v['confidence']:.2f}, off-topic {v['kans_off_topic']:.2f}) {v['vraag']}")
    RESULTATEN_MAP.mkdir(exist_ok=True)
    (RESULTATEN_MAP / "metrics.json").write_text(
        json.dumps(m, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    teken(m)


if __name__ == "__main__":
    main()
