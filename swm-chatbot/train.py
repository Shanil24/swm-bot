"""Rol 4 en 6: model trainen, vergelijken en opslaan."""
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

BASIS = Path(__file__).parent
DATA = BASIS / "data" / "vragen.csv"
MODEL = BASIS / "model.joblib"
RANDOM_STATE = 42

# Gekozen op basis van cross-validation (zie experimenten.csv):
# tekens-n-grammen vangen spelfouten en Sranan Tongo-woorden beter op dan hele woorden.
BESTE_ANALYZER = "char_wb"
BESTE_NGRAM = (3, 5)
BESTE_C = 10  # zoals in Bouwopdracht 3


def maak_model(soort="logreg", ngram=BESTE_NGRAM, c=BESTE_C, analyzer=BESTE_ANALYZER):
    vec = TfidfVectorizer(lowercase=True, analyzer=analyzer, ngram_range=ngram)
    if soort == "logreg":
        return make_pipeline(vec, LogisticRegression(C=c, max_iter=2000))
    return make_pipeline(vec, MultinomialNB())


def laad_split():
    df = pd.read_csv(DATA, encoding="utf-8")
    return train_test_split(
        df["vraag"], df["intent"], test_size=0.2, stratify=df["intent"], random_state=RANDOM_STATE
    )


def main():
    X_train, X_test, y_train, y_test = laad_split()
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)

    experimenten = []
    for analyzer, ngrammen in [("word", [(1, 1), (1, 2)]), ("char_wb", [(2, 4), (3, 5)])]:
        for ngram in ngrammen:
            for soort, cs in [("logreg", [1, 10, 100]), ("nb", [None])]:
                for c in cs:
                    model = maak_model(soort, ngram, c or 1, analyzer)
                    scores = cross_val_score(model, X_train, y_train, cv=cv)
                    model.fit(X_train, y_train)
                    experimenten.append({
                        "model": soort, "analyzer": analyzer, "ngram_range": str(ngram), "C": c,
                        "cv_gemiddelde": round(scores.mean(), 3),
                        "cv_spreiding": round(scores.std(), 3),
                        "test_accuracy": round(model.score(X_test, y_test), 3),
                    })
    log = pd.DataFrame(experimenten)
    print(log.to_string(index=False))
    log.to_csv(BASIS / "experimenten.csv", index=False)

    # Eindmodel: getraind op alle data.
    df = pd.read_csv(DATA, encoding="utf-8")
    eind = maak_model()
    eind.fit(df["vraag"], df["intent"])
    joblib.dump(eind, MODEL)
    print(f"Model opgeslagen als {MODEL.name}")


if __name__ == "__main__":
    main()
