# SWM-chatbot (onderwerp 5)

Digitale baliemedewerker voor de Surinaamse Waterleiding Maatschappij (SWM).
De bot bepaalt de intent van een vraag (storing, rekening, meterstand, verhuizing,
nieuwe aansluiting) en geeft het vaste antwoord. Is de kans lager dan 0,5, dan zegt hij:
"Dat weet ik niet. Een medewerker helpt u verder."

**Let op:** dit is een onderwijsproject. De antwoorden en de situatie zijn verzonnen.
Er staan geen echte klantgegevens in de data.

## Starten

```
uv sync
uv run python train.py      # model trainen (maakt model.joblib)
uv run python bot.py        # met de bot praten
uv run pytest               # alle tests
```

Zonder uv: `pip install pandas scikit-learn matplotlib joblib pytest` en dan `python ...`.

## Bestanden

| Bestand | Wat |
| --- | --- |
| `data/vragen.csv` | alle voorbeeldvragen (kolommen `vraag`, `intent`, UTF-8) |
| `data/testset_storing.csv` | tweede testset, alleen storing-vragen, niet gebruikt voor trainen |
| `data/buiten_onderwerp.csv` | vragen die niets met water te maken hebben |
| `controle.py` | duplicaten verwijderen, tellen, grafiek (rol 3) |
| `train.py` | modellen vergelijken, logboek in `experimenten.csv`, model opslaan (rol 4) |
| `evaluatie.py` | accuracy, recall storing, confusion matrix, kansen (rol 5) |
| `bot.py` | `antwoord_op(vraag)` en de chat in de terminal (rol 6) |
| `tests/test_bot.py` | pytest: succescriteria en invoercontrole |

## Succescriteria

1. Accuracy van minimaal 80% op de testset.
2. Recall van storing van minimaal 90%.
3. Bij 5 vragen buiten water zegt de bot minstens 4 keer "dat weet ik niet".

## Let op: voorlopige data

De vragen in `data/vragen.csv` zijn voorlopig en deels met AI gemaakt (zie het verslag).
Vervang ze door de echte vragen van alle groepsleden en draai daarna opnieuw
`python controle.py`, `python train.py` en `python evaluatie.py`.
