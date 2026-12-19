"""Rol 5: evaluatie en kwaliteit."""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from sklearn.metrics import ConfusionMatrixDisplay, classification_report
from sklearn.model_selection import StratifiedKFold, cross_val_score

from train import BASIS, DATA, RANDOM_STATE, laad_split, maak_model

OUT = BASIS / "resultaten"


def main():
    OUT.mkdir(exist_ok=True)
    X_train, X_test, y_train, y_test = laad_split()
    model = maak_model().fit(X_train, y_train)

    acc = model.score(X_test, y_test)
    rapport = classification_report(y_test, model.predict(X_test), output_dict=True, zero_division=0)
    print(f"Accuracy (testset): {acc:.2f}  (eis: >= 0.80)")
    print(f"Recall storing (testset): {rapport['storing']['recall']:.2f}  (eis: >= 0.90)")
    print(classification_report(y_test, model.predict(X_test), zero_division=0))

    # Tweede, onafhankelijke testset met alleen storing-vragen.
    tweede = pd.read_csv(BASIS / "data" / "testset_storing.csv", encoding="utf-8")
    recall2 = (model.predict(tweede["vraag"]) == "storing").mean()
    print(f"Recall storing (tweede testset, {len(tweede)} vragen): {recall2:.2f}")
    storing_alle = list(X_test[y_test == "storing"]) + list(tweede["vraag"])
    recall_samen = (model.predict(storing_alle) == "storing").mean()
    print(f"Recall storing (beide testsets samen, {len(storing_alle)} vragen): {recall_samen:.2f}  (eis: >= 0.90)")

    # Cross-validation voor gemiddelde en spreiding.
    df = pd.read_csv(DATA, encoding="utf-8")
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    scores = cross_val_score(maak_model(), df["vraag"], df["intent"], cv=cv)
    print(f"Cross-validation accuracy: {scores.mean():.2f} +/- {scores.std():.2f}")

    # Confusion matrix.
    ConfusionMatrixDisplay.from_estimator(model, X_test, y_test, xticks_rotation=30, cmap="Blues")
    plt.tight_layout()
    plt.savefig(OUT / "confusion_matrix.png", dpi=150)

    # Kansen voor bekende en onbekende vragen: basis voor de threshold van 0,5.
    buiten = pd.read_csv(BASIS / "data" / "buiten_onderwerp.csv", encoding="utf-8")
    print("\nHoogste kans per vraag (bekend = testset, onbekend = buiten onderwerp):")
    bekend = model.predict_proba(X_test).max(axis=1)
    onbekend = model.predict_proba(buiten["vraag"]).max(axis=1)
    print(f"  bekend:   min {bekend.min():.2f}, gemiddeld {bekend.mean():.2f}")
    print(f"  onbekend: max {onbekend.max():.2f}, gemiddeld {onbekend.mean():.2f}")
    for v, k in zip(buiten["vraag"], onbekend):
        print(f"  {k:.2f}  {v}")


if __name__ == "__main__":
    main()
