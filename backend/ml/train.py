"""Stap 6-8: TF-IDF en Logistic Regression trainen. Start met: uv run python -m ml.train

De testset doet hier niet mee. Alle keuzes komen uit cross-validation op de trainingsdata.
"""
import json
import os
from itertools import product

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, log_loss
from sklearn.model_selection import (
    GridSearchCV, RepeatedStratifiedKFold, StratifiedKFold,
)
from sklearn.pipeline import Pipeline

from app.config import MODEL_PAD, ONDERWERPMODEL_PAD, STANDAARD_DREMPEL, TAALMODEL_PAD, RESULTATEN_MAP, TRAINING_PAD
from ml.data import BUITEN, INTENTS, KERN, RANDOM_STATE, laad_alles, normaliseer, splits, vingerafdruk

VECTORIZERS = [("word", (1, 1)), ("word", (1, 2)), ("char_wb", (2, 4)), ("char_wb", (3, 5)), ("char_wb", (2, 5))]
C_WAARDEN = [1, 3, 10, 30]


def maak_model(analyzer="char_wb", ngram=(3, 5), sublinear=False, c=10) -> Pipeline:
    return Pipeline([
        ("tfidf", TfidfVectorizer(
            preprocessor=normaliseer, analyzer=analyzer, ngram_range=ngram, sublinear_tf=sublinear)),
        # alpha = 1/C: scikit-learn 1.10 vervangt de parameter C door alpha.
        ("logreg", LogisticRegression(alpha=1 / c, max_iter=2000)),
    ])


def scores(model, X, y) -> dict[str, float]:
    """Alle maten met een enkele voorspelling: veel sneller dan per maat opnieuw voorspellen."""
    kansen = model.predict_proba(X)
    pred, storing = model.classes_[kansen.argmax(axis=1)], (y == "storing").to_numpy()
    return {
        "accuracy": float(np.mean(pred == y.to_numpy())),
        "f1": f1_score(y, pred, average="macro"),
        "logloss": -log_loss(y, kansen, labels=model.classes_),
        "storing": float(np.mean(pred[storing] == "storing")),
    }


def maak_onderwerpmodel(X, y) -> Pipeline:
    """Leert alleen: gaat de vraag over SWM of niet? Vaste instellingen, gekozen met cross-validation.
    class_weight="balanced": er zijn veel meer SWM-vragen dan andere, zonder weging laat het model te veel door.

    Dit staat los van het intentmodel. Als extra klasse in het intentmodel ging de recall van storing omlaag.
    """
    model = maak_model("char_wb", (3, 5), True, 30).set_params(logreg__class_weight="balanced")
    return model.fit(X, np.where(y == BUITEN, BUITEN, "swm"))


def cv_voorspelling(instelling: dict, X, y) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Cross-validation van de hele bot. Geeft (voorspelde intent, kans, herkend als SWM-vraag)."""
    voorspeld, kans, swm = np.empty(len(y), dtype=object), np.zeros(len(y)), np.zeros(len(y), dtype=bool)
    for tr, te in StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE).split(X, y):
        Xt, yt = X.iloc[tr], y.iloc[tr]
        model = maak_model(**instelling).fit(Xt[yt != BUITEN], yt[yt != BUITEN])
        kansen = model.predict_proba(X.iloc[te])
        voorspeld[te], kans[te] = model.classes_[kansen.argmax(axis=1)], kansen.max(axis=1)
        swm[te] = maak_onderwerpmodel(Xt, yt).predict(X.iloc[te]) != BUITEN
    return voorspeld, kans, swm


def antwoord_en_weiger(instelling: dict, X, y) -> tuple[float, float]:
    """Twee kanten van de doorverwijsregel, gemeten op alleen trainingsdata.

    goed_beantwoord: deel van de SWM-vragen dat bij cross-validation een goed antwoord krijgt.
    geweigerd: laat steeds een intent weg bij het trainen en bied die vragen aan als onbekend onderwerp.
    """
    voorspeld, kans, swm = cv_voorspelling(instelling, X, y)
    goed = (voorspeld == y.to_numpy()) & (kans >= STANDAARD_DREMPEL) & swm
    geweigerd = []
    for intent in INTENTS:
        weg = y == intent
        rest = ~weg & (y != BUITEN)
        kansen = maak_model(**instelling).fit(X[rest], y[rest]).predict_proba(X[weg])
        buiten = maak_onderwerpmodel(X[~weg], y[~weg]).predict(X[weg]) == BUITEN
        geweigerd.extend((kansen.max(axis=1) < STANDAARD_DREMPEL) | buiten)
    return float(goed[(y != BUITEN).to_numpy()].mean()), float(np.mean(geweigerd))


def zoek_beste(X, y) -> tuple[dict, pd.DataFrame]:
    """Vergelijkt instellingen voor het intentmodel met 5x5-voudige cross-validation, alleen op trainingsdata.

    Stap 1: houd de instellingen over waarvan de macro-F1 hoogstens een standaardfout onder de beste ligt.
    Zulke kleine verschillen zijn meetruis. Stap 2: kies daaruit de beste balans tussen goed antwoorden
    en onbekende onderwerpen weigeren.
    """
    combinaties = list(product(VECTORIZERS, [False, True], C_WAARDEN))
    grid = [{
        "tfidf__analyzer": [a], "tfidf__ngram_range": [n], "tfidf__sublinear_tf": [s], "logreg__alpha": [1 / c],
    } for (a, n), s, c in combinaties]
    cv = RepeatedStratifiedKFold(n_splits=5, n_repeats=5, random_state=RANDOM_STATE)
    kernen = max(1, (os.cpu_count() or 2) // 2)  # de helft, zodat de computer bruikbaar blijft
    r = GridSearchCV(maak_model(), grid, scoring=scores, refit=False, cv=cv, n_jobs=kernen).fit(
        X[y != BUITEN], y[y != BUITEN]).cv_results_
    log = pd.DataFrame([{
        "analyzer": a, "ngram_range": f"{n[0]}-{n[1]}", "sublinear_tf": s, "C": c,
        "cv_macro_f1": round(r["mean_test_f1"][i], 4),
        "cv_f1_standaardfout": round(r["std_test_f1"][i] / np.sqrt(cv.get_n_splits()), 4),
        "cv_accuracy": round(r["mean_test_accuracy"][i], 4),
        "cv_accuracy_spreiding": round(r["std_test_accuracy"][i], 4),
        "cv_recall_storing": round(r["mean_test_storing"][i], 4),
        "cv_log_loss": round(-r["mean_test_logloss"][i], 4),
    } for i, ((a, n), s, c) in enumerate(combinaties)])
    instellingen = [{"analyzer": a, "ngram": n, "sublinear": s, "c": c} for (a, n), s, c in combinaties]
    top = log.loc[log["cv_macro_f1"].idxmax()]
    log["gelijkwaardig"] = log["cv_macro_f1"] >= top["cv_macro_f1"] - top["cv_f1_standaardfout"]
    kandidaten = log.index[log["gelijkwaardig"]]
    paren = joblib.Parallel(n_jobs=kernen)(
        joblib.delayed(antwoord_en_weiger)(instellingen[i], X, y) for i in kandidaten)
    log.loc[kandidaten, ["cv_goed_beantwoord", "cv_onbekend_geweigerd"]] = np.round(paren, 4)
    log["balans"] = log[["cv_goed_beantwoord", "cv_onbekend_geweigerd"]].mean(axis=1, skipna=False).round(4)
    log = log.sort_values(["balans", "cv_macro_f1"], ascending=False, na_position="last", kind="stable")
    return instellingen[log.index[0]], log.reset_index(drop=True)


def drempel_analyse(instelling: dict, X, y) -> list[dict]:
    """Effect van de drempel, gemeten op cross-validation-voorspellingen van de trainingsdata.

    beantwoord: deel van de SWM-vragen dat een antwoord krijgt. correct_van_beantwoord: van alle gegeven
    antwoorden, dus een antwoord op een vraag buiten het onderwerp telt als fout.
    """
    voorspeld, kans, swm = cv_voorspelling(instelling, X, y)
    goed, echt_swm = voorspeld == y.to_numpy(), (y != BUITEN).to_numpy()
    punten = []
    for drempel in np.arange(0.2, 0.91, 0.05):
        zeker = (kans >= drempel) & swm
        punten.append({
            "drempel": round(float(drempel), 2),
            "beantwoord": round(float(zeker[echt_swm].mean()), 4),
            "correct_van_beantwoord": round(float(goed[zeker].mean()), 4) if zeker.any() else None,
        })
    return punten


def maak_verslag(df, train, kern, aantal_aanvulling: int, instelling: dict, model, log) -> dict:
    """Wat er is getraind en hoe het is gekozen. Komt in training.json en op het dashboard."""
    top, swm = log.iloc[0], train["intent"] != BUITEN
    return {
        "dataset_vingerafdruk": vingerafdruk(df),
        "sklearn_versie": sklearn.__version__,
        "random_state": RANDOM_STATE,
        "train_aantal": int(swm.sum()),
        "train_buiten_onderwerp": int((~swm).sum()),
        "test_aantal": len(kern),
        "test_aanvulling": aantal_aanvulling,
        "train_per_taal": train[swm]["taal"].value_counts().to_dict(),
        "test_per_taal": kern["taal"].value_counts().to_dict(),
        "beste_per_analyzer": log.groupby("analyzer")["cv_macro_f1"].max().to_dict(),
        "intents": INTENTS,
        "algoritme": "Logistic Regression",
        "C": instelling["c"],
        "tfidf": {
            "analyzer": instelling["analyzer"],
            "ngram_range": list(instelling["ngram"]),
            "sublinear_tf": instelling["sublinear"],
            "aantal_kenmerken": len(model["tfidf"].vocabulary_),
        },
        "cross_validation": {
            "methode": "5-voudig, 5 keer herhaald, alleen trainingsdata",
            "aantal_configuraties": len(log),
            "aantal_gelijkwaardig": int(log["gelijkwaardig"].sum()),
            "goed_beantwoord": float(top["cv_goed_beantwoord"]),
            "onbekend_geweigerd": float(top["cv_onbekend_geweigerd"]),
            "macro_f1": float(top["cv_macro_f1"]),
            "accuracy": float(top["cv_accuracy"]),
            "accuracy_spreiding": float(top["cv_accuracy_spreiding"]),
            "recall_storing": float(top["cv_recall_storing"]),
        },
        "drempel_analyse": drempel_analyse(instelling, train["vraag"], train["intent"]),
    }


def main():
    df, rapport = laad_alles()
    print("Dataset:", json.dumps(rapport, ensure_ascii=False))
    train, test = splits(df)
    kern = test[test["bron"].isin(KERN)]
    X_train, y_train = train["vraag"], train["intent"]
    beste, log = zoek_beste(X_train, y_train)
    print(log.head(12).drop(columns=["gelijkwaardig", "cv_accuracy_spreiding"]).to_string(index=False))

    swm = y_train != BUITEN
    model = maak_model(**beste).fit(X_train[swm], y_train[swm])
    MODEL_PAD.parent.mkdir(exist_ok=True)
    RESULTATEN_MAP.mkdir(exist_ok=True)
    joblib.dump(model, MODEL_PAD)
    joblib.dump(maak_onderwerpmodel(X_train, y_train), ONDERWERPMODEL_PAD)
    # Klein model voor de taal. Zelfde techniek, vaste instellingen, alleen trainingsdata.
    joblib.dump(maak_model("char_wb", (1, 4), True, 30).fit(X_train, train["taal"]), TAALMODEL_PAD)
    log.to_csv(RESULTATEN_MAP / "experimenten.csv", index=False)

    verslag = maak_verslag(df, train, kern, len(test) - len(kern), beste, model, log)
    TRAINING_PAD.write_text(json.dumps(verslag, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Gekozen: {beste}\nOpgeslagen: {MODEL_PAD.name}, {TRAINING_PAD.name}")


if __name__ == "__main__":
    main()
