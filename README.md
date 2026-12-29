# SWM Waterassistent

Een chatbot voor klantvragen over water, gemaakt als schoolproject (UNASAT, onderwerp 5: SWM). De klant typt een
vraag, een machinelearningmodel bepaalt het onderwerp (de *intent*) en de bot geeft het vaste antwoord dat daarbij
hoort. Is het model niet zeker genoeg, dan zegt de bot: "Dat weet ik niet. Een medewerker helpt u verder." Gaat de vraag duidelijk niet
over SWM, dan legt de bot uit waarmee hij wel kan helpen.
De bot kent de vijf verplichte waterintents en herkent daarnaast begroetingen. Hij begrijpt Nederlands, Engels en veel
vragen in het Sranan Tongo, en antwoordt in het Nederlands of Engels.

- [EISEN.md](EISEN.md): per eis waar die in de code zit en hoe je hem demonstreert.

**Dit is geen officiële website van SWM.** De antwoorden zijn illustratief. De bot heeft geen toegang tot
klantgegevens en gebruikt geen eerdere vragen. De server slaat niets op; gesprekken staan alleen in de browser van de
bezoeker.

Online: [swmconnect.vercel.app](https://swmconnect.vercel.app) (website, Vercel) en
[swm-waterassistent-api.onrender.com/docs](https://swm-waterassistent-api.onrender.com/docs) (API, Render). Na 15 minuten zonder
bezoek slaapt de gratis server. Het eerste antwoord kan dan ongeveer een minuut duren.

| Onderdeel | Technologie |
| --- | --- |
| Frontend | React, TypeScript, TanStack Router, Tailwind CSS, Framer Motion, react-i18next, Lucide, Recharts, Vite |
| Backend | Python, FastAPI |
| Machine learning | scikit-learn (TF-IDF en Logistic Regression), pandas, NumPy, Joblib |

De frontend (poort 3000) stuurt elke vraag los naar de REST API van de backend (poort 8000).

## Installeren en starten

Nodig: [uv](https://docs.astral.sh/uv/), Node.js 22 of nieuwer en [pnpm](https://pnpm.io/). Gebruik twee terminals.

**Terminal 1, backend:**

```
cd backend
uv sync
uv run uvicorn app.main:app --port 8000
```

**Terminal 2, frontend:**

```
cd frontend
pnpm install
pnpm dev
```

Open daarna http://localhost:3000. De API-documentatie staat op http://localhost:8000/docs.

## Trainen, evalueren en testen

Voer deze opdrachten uit in de map `backend`:

```
uv run python -m ml.data        # dataset controleren
uv run python -m ml.train       # instellingen vergelijken en model trainen (1 tot 2 minuten)
uv run python -m ml.evaluate    # meten op de testset, grafieken en metrics.json maken
uv run pytest                   # alle tests
uv run python -m app.bot        # chatten in de terminal
```

Herstart de backend na het trainen en na wijzigingen in de Python-code. In de map `frontend` controleren `pnpm typecheck`, `pnpm lint` en `pnpm build`
de website.

### Instellingen

| Omgevingsvariabele | Standaard | Betekenis |
| --- | --- | --- |
| `SWM_THRESHOLD` | `0.5` | Drempel: onder deze kans verwijst de bot door |
| `SWM_CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Websites die de API mogen gebruiken |
| `VITE_API_URL` (frontend) | `http://127.0.0.1:8000` | Adres van de backend |

Experimenteren met de drempel in PowerShell: `$env:SWM_THRESHOLD = "0.6"` en daarna de backend starten.

## Website: geschiedenis, talen en thema

**Gespreksgeschiedenis (LocalStorage).** `src/chat/gesprekken.ts` beheert alle gesprekken. Elke wijziging werkt het scherm bij en wordt
één keer opgeslagen. `src/chat/opslag.ts` leest en schrijft: kapotte data wordt overgeslagen, er blijven maximaal 30 gesprekken van
100 berichten bewaard, en bij een volle opslag verdwijnt het oudste gesprek. E-mailadressen, lange nummers en tekst na "wachtwoord is" worden
voor het opslaan vervangen door •••. Dat is een vangnet en herkent niet alles. Naar de server gaan alleen de losse vraag en de taal.

**Talen.** Alle schermteksten staan in `src/i18n/nl.ts` en `en.ts`. Een ontbrekende vertaling geeft een fout bij `pnpm typecheck`.
De keuze staat in LocalStorage; een eerste bezoek is Nederlands.

**Thema.** Alle kleuren hebben een naam in `src/styles.css` (`vlak`, `kaart`, `inkt`, `accent`). De class `dark` op `<html>` geeft die
namen andere waarden. Een klein script in `index.html` zet het thema vóór het tekenen. Zonder eigen keuze volgt de website het
besturingssysteem.

## Projectstructuur

```
backend/
  app/          API (main.py), bot (bot.py), antwoordteksten (antwoorden.py), taalherkenning (taal.py),
                instellingen en JSON-vormen
  ml/           data.py (laden en splitsen), train.py, evaluate.py
  data/         vragen.csv, antwoorden.csv, buiten_scope.csv, OPDRACHT.md (officieel)
                begroetingen.csv, engels.csv, aanvulling.csv, buiten_onderwerp_training.csv
                (eigen aanvulling, voor training en test)
                buiten_scope_engels.csv, gemengd.csv, praktijktest.csv (eigen aanvulling, alleen voor de test)
  data/eigen/   eerder verzamelde vragen van de groep, alleen voor een extra test
  models/       model.joblib (intents), onderwerp.joblib (gaat het over SWM?), taal.joblib (taal)
                en training.json (gekozen instellingen)
  resultaten/   metrics.json, experimenten.csv, grafieken en vergelijking_oud_nieuw.txt
                vorige_versie/ bevat het vorige model met zijn cijfers
  tests/
frontend/
  src/chat/     chatbot, gespreksgeschiedenis en opslag
  src/i18n/     vertalingen Nederlands en Engels
  src/lib/      API-client, thema en veilige toegang tot LocalStorage
  src/pages/    landingspagina en Model Insights
  public/images/CREDITS.md   bronnen en licenties van de beelden
```

## API

| Endpoint | Doel |
| --- | --- |
| `GET /health` | Is de backend actief en is het model geladen? |
| `POST /predict` | Vraag classificeren en antwoord geven |
| `GET /model/metrics` | Alle evaluatiecijfers |
| `GET /model/confusion-matrix` | Confusion matrix |
| `GET /model/intents` | De zes intents met hun antwoorden per taal |

Voorbeeld van `POST /predict` met `{"vraag": "Er komt geen water uit mijn kraan.", "taal": "nl"}` (tekst en kansen afgekort). `taal` is
optioneel: `nl` of `en`. Zonder `taal` antwoordt de bot in de taal van de vraag.

```json
{
  "antwoord": "Wat vervelend dat er een probleem is met uw water! ...",
  "taal": "nl",
  "intent": "storing",
  "confidence": 0.98,
  "kansen": {"storing": 0.98, "nieuwe_aansluiting": 0.01},
  "drempel": 0.5,
  "doorverwezen": false,
  "buiten_onderwerp": false,
  "kans_off_topic": 0.0,
  "links": [{"url": "https://swm.sr/e-diensten/storing-doorgeven/", "label": "Storing doorgeven"}]
}
```

Ongeldige invoer geeft status 422 (onleesbare tekens: 400) en een ontbrekend model status 503, met de uitleg in het veld
`fout`. Bij `"code": "invoer"` is die tekst voor de klant. Bij `formaat` is het bericht zelf ongeldig, bijvoorbeeld door
kapotte JSON; de website toont dan een algemene melding.

## Hoe werkt het model?

### 1. Data

`vragen.csv` heeft 207 unieke vragen: rekening 43, meterstand 42, storing 41, nieuwe aansluiting 41 en verhuizing 40.
In de kolommen `Unnamed: 2` en `Unnamed: 3` staat een aparte tabel met de vaste antwoorden uit de opdracht. Die lezen we
apart uit. Er is geen enkele vraag verwijderd.

De klant ziet niet die korte voorbeeldantwoorden, maar de uitgebreidere teksten uit `app/antwoorden.py`. De procedures en
links daarin zijn op 29 december 2026 gecontroleerd op swm.sr. De doorverwijszin is letterlijk die uit de opdracht.

Wij hebben zelf vier bestanden toegevoegd. Ze staan apart, zodat de officiële dataset ongewijzigd blijft:

| Bron | Vragen | Training | Test |
| --- | --- | --- | --- |
| Officieel (Nederlands en Sranan Tongo) | 207 | 165 | 42 |
| Begroetingen (`begroetingen.csv`) | 50 | 40 | 10 |
| Engels (`engels.csv`): 50 per waterintent en 25 begroetingen | 275 | 220 | 55 |
| **Oorspronkelijke set** | **532** | **425** | **107** |
| Aanvulling (`aanvulling.csv`): watermeter kapot of aflezen, aansluiten op het net | 120 | 96 | 24 |
| Buiten het onderwerp (`buiten_onderwerp_training.csv`) | 260 | 208 | 52 |

De laatste twee bronnen kwamen later. Hun testdeel meten we apart, zodat de testset van 107 vragen gelijk blijft en oude en
nieuwe resultaten vergelijkbaar zijn.

We splitsen elke bron apart in 80% training en 20% test. Daardoor blijven de 42 officiële testvragen precies dezelfde.
*Stratified* betekent dat elke intent in beide delen even sterk vertegenwoordigd is. Met `random_state=42` is de verdeling
altijd hetzelfde.

### 2. TF-IDF: van tekst naar getallen

Een model rekent met getallen. TF-IDF knipt de tekst in stukjes en geeft elk stukje een gewicht. **TF** (term
frequency) is hoger als het stukje vaak in de vraag staat. **IDF** (inverse document frequency) is hoger als het in
weinig andere vragen staat. "mete" zegt dus veel, "ik" bijna niets.

Wij gebruiken stukjes van 2 tot 4 tekens in plaats van hele woorden. "meterstnd" lijkt dan nog steeds op "meterstand".
Dat helpt bij spelfouten, bij Sranan Tongo en bij twee talen in een zin. We hebben beide vergeleken met cross-validation op
de trainingsdata: de beste macro-F1 is 92,5% met stukjes van woorden en 85,6% met hele woorden.

### 3. Logistic Regression: kiezen

Het model leert per intent welk gewicht elk stukje tekst krijgt. Voor een nieuwe vraag telt het de gewichten op tot
een score per intent. De instelling `C` bepaalt hoe sterk het model de trainingsdata volgt: een lage `C` geeft een
voorzichtiger model. (In scikit-learn 1.10 heet dit `alpha`, met `alpha = 1 / C`.)

### 4. predict_proba en de drempel

`predict_proba` zet de scores om in kansen die samen 1 zijn. Is de hoogste kans lager dan 0,5, dan verwijst de bot
door. Zo raadt hij niet.

**Vragen die niet over SWM gaan.** Alleen de drempel was niet genoeg: het intentmodel kent zes intents en moet altijd kiezen.
Een tweede, klein model (ook TF-IDF en Logistic Regression) leert daarom het verschil tussen SWM-vragen en andere vragen.
De drempel van 0,5 is niet veranderd. De regel staat in `kies_uitkomst` in `app/bot.py`:

| Situatie | Reactie |
| --- | --- |
| Kans op off-topic 0,6 of hoger | Uitleg waarmee de bot wel kan helpen |
| Anders: intentkans lager dan 0,5, of kans op off-topic 0,5 tot 0,6 | "Dat weet ik niet. Een medewerker helpt u verder." |
| Anders | Het antwoord van de intent |

De grens van 0,6 is gekozen met cross-validation op de trainingsdata. Bij 0,5 werd 3,4% van de SWM-vragen ten onrechte als off-topic
gezien, bij 0,6 was dat 2,2%. Daar staat tegenover dat het model dan 78% in plaats van 84% van de off-topicvragen herkent; de meeste andere
worden doorverwezen.

Een begroeting krijgt willekeurig een van vier korte teksten.

We hebben ook geprobeerd om `buiten_onderwerp` als zevende intent toe te voegen. Bij cross-validation daalde de recall van
storing toen van 92,6% naar 90,1%. Daarom is het een apart model geworden.

### 5. Twee talen

Er wordt niets vertaald en er zijn geen regels per zoekwoord. Hetzelfde model traint op Nederlandse en Engelse vragen
door elkaar. Het leert dus dat "watermeter aflezen" en "meter reading" allebei bij de intent `meterstand` horen. Daarom werken ook
gemengde zinnen, zoals "How do I pay mijn waterrekening?".

De website stuurt de gekozen taal (NL of EN) mee en krijgt het antwoord altijd in die taal. Die keuze verandert de intent niet.

Zonder keuze, zoals in de terminal of bij rechtstreeks gebruik van de API, bepaalt een klein model (ook TF-IDF en Logistic
Regression) de taal van het antwoord. Sranan Tongo telt mee als Nederlands. De regel:

| Situatie | Taal van het antwoord |
| --- | --- |
| Herkenning minstens 70% zeker | De herkende taal |
| Herkenning minder zeker | Nederlands |

De bot gebruikt geen taalmodel met een prompt; deze regel staat in `app/taal.py`.

### 6. Confusion matrix en metrics

Elke rij is de werkelijke intent, elke kolom de voorspelde. Op de diagonaal staan de goede voorspellingen.

- **Accuracy:** welk deel van alle vragen is goed?
- **Precision:** als het model "storing" zegt, hoe vaak klopt dat? Een onterechte "storing" is een *false positive*.
- **Recall:** welk deel van de echte storingen vindt het model? Een gemiste storing is een *false negative*.
- **F1-score:** het harmonisch gemiddelde van precision en recall.

## Resultaten

Deze cijfers komen uit `backend/resultaten/metrics.json`. Het dashboard Model Insights berekent ze live.

| Eis | Nederlands (officiële testvragen) | Engels (eigen uitbreiding) |
| --- | --- | --- |
| Accuracy minimaal 80% (vijf waterintents) | 92,9% (39 van 42), behaald | 90,0% (45 van 50), behaald |
| Recall storing minimaal 90% | 100% (8 van 8), behaald | 90% (9 van 10), precies behaald |
| Minimaal 4 van 5 vragen buiten het onderwerp niet beantwoord | 5 van 5 (21 van alle 22), behaald | 4 van 5 (20 van alle 22), behaald |

De schoolopdracht gaat over de Nederlandse dataset. Voor Engels leggen we dezelfde lat.

**Let op bij de derde eis.** We tellen hier elke vraag waarop de bot geen SWM-antwoord geeft. De opdracht vraagt dat de bot zegt dat hij het
niet weet. Bij een duidelijke off-topicvraag geeft onze bot een andere tekst. Tellen we alleen de letterlijke zin "Dat weet ik niet. Een medewerker
helpt u verder.", dan is het 1 van 5 (Nederlands) en 2 van 5 (Engels).

**Per intent** (recall op de testset):

| Intent | Nederlands | Engels |
| --- | --- | --- |
| Meterstand | 9 van 9 | 10 van 10 |
| Rekening | 9 van 9 | 10 van 10 |
| Storing | 8 van 8 | 9 van 10 |
| Verhuizing | 6 van 8 | 7 van 10 |
| Nieuwe aansluiting | 7 van 8 | 9 van 10 |
| Begroeting | 10 van 10 | 5 van 5 |

`meterstand` en `rekening` worden niet met elkaar verward. De meeste fouten zijn vragen over een verhuizing die het model
als nieuwe aansluiting of storing ziet.

**Met de drempel van 0,5** beantwoordt de bot 91 van de 107 testvragen. Daarvan zijn er 88 goed.

**Taalherkenning (zonder gekozen taal):** 106 van de 107 testvragen krijgen antwoord in de juiste taal.

**Gemengde zinnen:** bij alle 18 vragen in `gemengd.csv` kiest het model de juiste intent.

**Extra test:** op 153 eigen Nederlandse watervragen van de groep, die niet in de training zitten, is de accuracy 93,5%.
Van de 40 storingsvragen worden er 37 herkend.

**Begroeting met een watervraag erachter:** zetten we "Hallo, " of "Hello, " voor de 92 watervragen, dan kiest het model bij
83 de juiste intent. Bij 1 vraag groet de bot alleen terug.

**Praktijktest met alle soorten vragen** (`praktijktest.csv`, 80 zelfgeschreven vragen die niet in de training zitten). Rijen zijn de soort vraag,
kolommen de reactie van de bot:

| Soort vraag | SWM-antwoord | Begroeting | Off-topicmelding | Doorverwezen | Precision | Recall | F1 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SWM-vraag (20) | 20 | 0 | 0 | 0 | 95,2% | 100% | 97,6% |
| Begroeting (10) | 0 | 9 | 0 | 1 | 100% | 90% | 94,7% |
| Off-topic (40) | 1 | 0 | 34 | 5 | 100% | 85% | 91,9% |

Dat is 90% goed over 70 vragen, met 1 onterechte doorverwijzing en 1 off-topicvraag die als SWM-vraag is beantwoord. De andere 10 vragen zijn
bewust onduidelijk en tellen niet mee: 5 zijn doorverwezen, 4 als off-topic gezien en 1 is beantwoord.

### Vergeleken met de vorige versie

Een audit liet zien dat vragen over een kapotte watermeter en over aansluiten op het waterleidingnet fout gingen, en dat
onbekende vragen te vaak een antwoord kregen. Daarom hebben we vragen toegevoegd en het tweede model gemaakt. Beide versies
zijn gemeten op dezelfde vragen; alle uitkomsten staan in `backend/resultaten/vergelijking_oud_nieuw.txt`.

| Meting | Oud | Nieuw |
| --- | --- | --- |
| Nederlandse accuracy | 95,2% | 92,9% |
| Nederlandse recall storing | 100% | 100% |
| Nederlands buiten het onderwerp | 4 van 5 (21 van 22) | 5 van 5 (21 van 22) |
| Engelse accuracy | 92,0% | 90,0% |
| Engelse recall storing | 100% | 90% |
| Engels buiten het onderwerp | 3 van 5 (18 van 22) | 4 van 5 (20 van 22) |
| Eigen vragen van de groep (153) | 96,7%, 1 fout beantwoord | 93,5%, 6 fout beantwoord |
| Praktijktest uit de audit (50) | 43 goed, 4 fout beantwoord | 47 goed, 0 fout beantwoord |
| Nieuwe praktijkvragen, Nederlands (93) | 76 goed, 6 fout beantwoord | 79 goed, 1 fout beantwoord |
| Nieuwe praktijkvragen, Engels (50) | 44 goed, 4 fout beantwoord | 49 goed, 0 fout beantwoord |

De nieuwe versie is dus beter op de onderwerpen uit de audit en bij nieuwe praktijkvragen, maar iets minder goed op de
oorspronkelijke testset. De praktijktest uit de audit was de aanleiding voor de verbetering en is dus niet meer onafhankelijk.

### Hoe is het model gekozen?

De testset is niet gebruikt om instellingen te kiezen. `ml/train.py` vergelijkt 40 combinaties met cross-validation op
de trainingsdata:

1. Alle combinaties waarvan de macro-F1 hoogstens één standaardfout onder de beste ligt, gelden als gelijkwaardig.
2. Daaruit kiezen we de beste balans tussen goed antwoorden en onbekende onderwerpen weigeren. Dat weigeren meten we
   door steeds één intent uit de training weg te laten en die vragen als onbekend aan te bieden.

Eerlijk is eerlijk: onze eerste regel keek alleen naar macro-F1 en koos `C=30`. Dat gaf, nog zonder begroetingen, een accuracy van 97,6%, maar
slechts 3 van 5 vragen buiten het onderwerp werden doorverwezen. Daarom hebben we stap 2 toegevoegd. Het resultaat op
de vragen buiten het onderwerp was dus aanleiding om de methode aan te passen, ook al zijn die vragen zelf niet gebruikt
om het model te kiezen. Bij het toevoegen van de begroetingen en het Engels hebben we de methode
niet meer veranderd.

Bij de laatste verbetering hebben we de testset vier keer bekeken: eerst met een zevende intent, daarna met een apart model en
daarna met een gewogen apart model en extra vragen over meterstanden. Na het uitbreiden van de off-topicvragen hebben we opnieuw gemeten. De keuzes zelf zijn met cross-validation op de
trainingsdata gemaakt, maar de tegenvallende testresultaten waren de aanleiding om verder te zoeken.

### Beperkingen

- De testset is klein: één fout scheelt bij de Nederlandse watervragen 2,4 procentpunt accuracy, en bij storing 12,5
  procentpunt recall. Bij cross-validation is de accuracy gemiddeld 91,9%.
- De Engelse vragen, ook die in de testset, hebben we zelf geschreven. Ze lijken op elkaar en komen niet van echte klanten. Het
  Engelse resultaat is dus waarschijnlijk te gunstig. Hetzelfde geldt voor de begroetingen en de gemengde zinnen.
- Verbeteringen kostten iets op de oorspronkelijke testset: van de 42 officiële testvragen waren er eerst 41 goed, na het Engels
  40 en nu 39.
- Bij Engels worden twee eisen precies gehaald. Eén fout meer en ze zijn niet gehaald.
- Van de 44 vragen buiten het onderwerp worden er drie ten onrechte beantwoord: "Wat is het weer morgen?", "How do I create an Instagram
  account?" en "Can I renew my driving licence online?".
- Algemene vragen zonder onderwerp, zoals "Kunt u mij helpen?" en "Hoeveel kost dat?", worden als off-topic gezien.
- Korte meldingen gaan nog fout: "meter stuk" en "report a faulty meter" worden als meterstand gezien, en "Mijn waterleiding doet
  het niet" als nieuwe aansluiting.
- De pagina's van swm.sr waar de antwoorden naar verwijzen, zijn Nederlandstalig.
- Gesprekken staan onversleuteld in de browser. Op een gedeelde computer kan een ander ze lezen, tenzij de bezoeker ze wist.
- De dataset bevat oefenvragen, geen echte klantvragen.
- Een vraag over twee onderwerpen krijgt maar één antwoord.
- Het SWM-logo is eigendom van SWM. Vraag toestemming voordat de website openbaar wordt gemaakt.
