# Eisen, code en demonstratie

Per eis: waar die in de code zit en hoe je hem tijdens de presentatie laat zien. De opdracht zelf staat in
[backend/data/OPDRACHT.md](backend/data/OPDRACHT.md). Start vooraf beide servers (zie [README](README.md)).

## Eisen uit de schoolopdracht

| Eis | Waar in de code | Demonstratie |
| --- | --- | --- |
| De klant typt een vraag in één zin | `ChatPanel` in [ChatPanel.tsx](frontend/src/chat/ChatPanel.tsx), `predict` in [main.py](backend/app/main.py) | Typ "Er komt geen water uit mijn kraan" |
| De bot koppelt de vraag aan één intent | `voorspel` en `beantwoord` in [bot.py](backend/app/bot.py) | Stel een vraag en bekijk op Model Insights "Uw laatste vraag, doorgelicht". De klant ziet in de chat geen modeltermen |
| De vijf verplichte intents | `WATER_INTENTS` in [data.py](backend/ml/data.py) | Klik de vijf voorbeeldvragen aan |
| Vast antwoord per intent | `ANTWOORDEN` in [antwoorden.py](backend/app/antwoorden.py), uitgewerkt op basis van [antwoorden.csv](backend/data/antwoorden.csv) | Stel twee verschillende vragen over een storing: het antwoord is gelijk |
| Doorverwijzen onder de drempel van 0,5, of bij twijfel of de vraag over SWM gaat | `kies_uitkomst` in [bot.py](backend/app/bot.py), `lees_drempel` in [config.py](backend/app/config.py) | Vraag "Wie wordt de volgende president?" |
| Geen geheugen, elke vraag staat op zichzelf | `beantwoord` krijgt alleen de vraag; `test_geen_geheugen_tussen_vragen` in [test_api.py](backend/tests/test_api.py) | Vraag eerst iets over een aansluiting en daarna "Hoeveel kost dat?". Toon in de browser (F12, Netwerk) dat alleen de losse vraag wordt verstuurd |
| Minimaal 15 vragen per intent, met Sranan Tongo | [vragen.csv](backend/data/vragen.csv): 40 tot 43 per intent | `uv run python -m ml.data`; vraag daarna "watra no e kon" |
| 20% apart als testdata | `splits` in [data.py](backend/ml/data.py) | Model Insights, "Waar het model van leert" |
| `TfidfVectorizer` en `LogisticRegression` | `maak_model` in [train.py](backend/ml/train.py) | Model Insights, "Onder de motorkap" |
| `predict_proba` | `voorspel` in [bot.py](backend/app/bot.py) | Stel een vraag op de pagina Model Insights en bekijk "Uw laatste vraag, doorgelicht" |
| Accuracy minimaal 80% | `toets_eisen` in [evaluate.py](backend/ml/evaluate.py) | Model Insights, "Voldoet het model aan de eisen?" |
| Recall storing minimaal 90% | `toets_eisen` in [evaluate.py](backend/ml/evaluate.py) | Model Insights, "Voldoet het model aan de eisen?" |
| Minimaal 4 van 5 onbekende vragen: de bot zegt dat hij het niet weet | `toets_eisen` in [evaluate.py](backend/ml/evaluate.py), met [buiten_scope.csv](backend/data/buiten_scope.csv) | Model Insights, "Vragen die niet over water gaan". Bij 5 van 5 geeft de bot geen SWM-antwoord; bij 1 van 5 met de letterlijke zin, bij 4 van 5 met de off-topicmelding. Overleg met de docent of dat voldoet |
| Confusion matrix bekijken, let op meterstand en rekening | `Matrix` in [Insights.tsx](frontend/src/pages/Insights.tsx) | Wijs de vakken meterstand/rekening aan |
| Geen echte klantgegevens | Oefendata; `test_vraag_wordt_niet_gelogd_of_opgeslagen` in [test_api.py](backend/tests/test_api.py) | De backendterminal toont alleen `POST /predict`, nooit de vraag. Gesprekken staan alleen in de browser van de bezoeker (F12, Application, Local Storage) |

## Onderzoeksvragen

| Vraag | Antwoord en bewijs |
| --- | --- |
| Welke vragen stellen klanten het vaakst? | Niet te bepalen met deze data: de dataset bevat oefenvragen die bewust gelijk over de intents zijn verdeeld. Daarvoor zijn echte klantvragen nodig |
| Welke intents worden verward en waarom? | Verhuizing en nieuwe aansluiting: beide gaan over een adres en een aansluiting. Zie de confusion matrix |
| Welke drempel geeft de beste balans? | Zie "Wanneer antwoordt de assistent?" op Model Insights. Een hogere drempel geeft minder antwoorden, maar een groter deel is goed |

## Aanvullende eisen van het project

| Eis | Waar in de code | Demonstratie |
| --- | --- | --- |
| Begroeting als zesde intent, via het model | [begroetingen.csv](backend/data/begroetingen.csv), `INTENTS` in [data.py](backend/ml/data.py), wisselende teksten in `BEGROETINGEN` in [antwoorden.py](backend/app/antwoorden.py) | Typ "Hallo" en daarna "Hallo, er komt geen water uit mijn kraan" |
| Nederlands en Engels met één model | [engels.csv](backend/data/engels.csv), `laad_alles` in [data.py](backend/ml/data.py) | Typ "No water is coming out of my tap." en "How do I pay mijn waterrekening?" |
| Antwoord in de gekozen taal | `taal` in [schemas.py](backend/app/schemas.py), `beantwoord` in [bot.py](backend/app/bot.py); zonder keuze `kies_taal` in [taal.py](backend/app/taal.py) | Stel dezelfde vraag met NL en met EN aan |
| Hele website in het Nederlands en Engels | [nl.ts](frontend/src/i18n/nl.ts), [en.ts](frontend/src/i18n/en.ts), [TaalKnop.tsx](frontend/src/components/TaalKnop.tsx) | Klik op EN op de startpagina en op Model Insights |
| Gespreksgeschiedenis in LocalStorage | [gesprekken.ts](frontend/src/chat/gesprekken.ts), [opslag.ts](frontend/src/chat/opslag.ts), [Geschiedenis.tsx](frontend/src/chat/Geschiedenis.tsx) | Stel een vraag, sluit de browser, open de site en klik op de klok in de chat |
| Licht en donker thema | [thema.ts](frontend/src/lib/thema.ts), [styles.css](frontend/src/styles.css), [ThemaKnop.tsx](frontend/src/components/ThemaKnop.tsx) | Klik op de zon bovenaan en ververs de pagina |
| Nederlands en Engels apart gemeten | `evalueer` in [evaluate.py](backend/ml/evaluate.py) | Model Insights, de knoppen boven de confusion matrix |
| Praktijktest: SWM, begroeting of off-topic | `meet_categorieen` in [evaluate.py](backend/ml/evaluate.py), [praktijktest.csv](backend/data/praktijktest.csv) | Model Insights, "Krijgt elke vraag de juiste reactie?" |
| Waterintents en begroeting apart gemeten | `meet` en `meet_begroetingen` in [evaluate.py](backend/ml/evaluate.py) | Model Insights, "Een vriendelijk begin" |
| Vragen buiten het onderwerp herkennen en uitleggen waarmee de bot wel kan helpen | `maak_onderwerpmodel` in [train.py](backend/ml/train.py), `kies_uitkomst` in [bot.py](backend/app/bot.py), [buiten_onderwerp_training.csv](backend/data/buiten_onderwerp_training.csv) | Vraag "Tell me a joke." op Model Insights en bekijk "Uw laatste vraag, doorgelicht" |
| Nette melding bij kapotte JSON | `_ongeldig` en `_http_fout` in [main.py](backend/app/main.py) | Verstuur `{x` via http://localhost:8000/docs |
| Vijf API-endpoints met validatie | [main.py](backend/app/main.py), [schemas.py](backend/app/schemas.py) | Open http://localhost:8000/docs en verstuur een lege vraag |
| Drempel instelbaar | `lees_drempel` in [config.py](backend/app/config.py) | Start de backend met `$env:SWM_THRESHOLD = "0.95"` en stel een vraag |
| Dashboard met cijfers uit de backend | `haalMetrics` in [api.ts](frontend/src/lib/api.ts), `useMetrics` in [Insights.tsx](frontend/src/pages/Insights.tsx) | Leg het dashboard naast http://localhost:8000/model/metrics |
| Landingspagina met alle onderdelen | [Home.tsx](frontend/src/pages/Home.tsx), [Navigatie.tsx](frontend/src/components/Navigatie.tsx), [Footer.tsx](frontend/src/components/Footer.tsx) | Scroll door de pagina en verklein het venster voor het mobiele menu |
| Laden, fouten en opnieuw starten | [ChatProvider.tsx](frontend/src/chat/ChatProvider.tsx) | Stop de backend, stel een vraag, start hem weer en klik "Opnieuw proberen" |
| Reproduceerbaar | [pyproject.toml](backend/pyproject.toml), [uv.lock](backend/uv.lock), `RANDOM_STATE` in [data.py](backend/ml/data.py) | `uv run python -m ml.train` kiest opnieuw hetzelfde model |

## Voorstel voor de demo

1. Typ "Hallo".
2. Stel "Er komt geen water uit mijn kraan", "watra no e kon" en "No water is coming out of my tap.".
3. Vraag "Wie wordt de volgende president?" en leg de drempel uit. Vraag daarna "Vertel me een grap." en leg het verschil uit.
4. Open Model Insights via de link onderaan de pagina: eisen, confusion matrix en de drempelgrafiek.
5. Vertel ook wat niet perfect gaat: de testset is klein, de Engelse vragen zijn zelf geschreven, en "Wat is het weer
   morgen?" wordt ten onrechte beantwoord.
6. Sluit af met `uv run pytest` in de map `backend`.
