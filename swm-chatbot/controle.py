"""Rol 3: datacontrole en visualisatie."""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd

DATA = Path(__file__).parent / "data"
OUT = Path(__file__).parent / "resultaten"


def main():
    OUT.mkdir(exist_ok=True)
    df = pd.read_csv(DATA / "vragen.csv", encoding="utf-8")
    print(f"Aantal vragen: {len(df)}")

    dubbel = df.duplicated(subset="vraag", keep="first").sum()
    print(f"Dubbele vragen: {dubbel}")
    df = df.drop_duplicates(subset="vraag")
    df.to_csv(DATA / "vragen.csv", index=False, encoding="utf-8")

    tellingen = df["intent"].value_counts()
    print(tellingen)

    ax = tellingen.plot(kind="bar", color="#2a7ab0", figsize=(7, 4))
    ax.set_title("Aantal vragen per intent")
    ax.set_xlabel("Intent")
    ax.set_ylabel("Aantal vragen")
    plt.xticks(rotation=30, ha="right")
    plt.tight_layout()
    plt.savefig(OUT / "vragen_per_intent.png", dpi=150)
    print("Grafiek opgeslagen in resultaten/vragen_per_intent.png")


if __name__ == "__main__":
    main()
