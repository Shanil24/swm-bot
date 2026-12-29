5. SWM
Onderwerp: Chatbot voor klantvragen over water · Niveau: Middel

Organisatie: Surinaamse Waterleiding Maatschappij (SWM), het bedrijf dat drinkwater levert.

Caution

Dit is een vereenvoudigde, deels aangenomen situatie voor onderwijs. Het zijn geen uitspraken over hoe SWM werkelijk werkt of welke systemen SWM gebruikt. Neem alleen contact op met de organisatie na overleg met de docent. Gebruik geen echte persoonsgegevens.

Situatie nu
Een klant van SWM heeft een vraag, bijvoorbeeld over zijn rekening. Hij belt of gaat langs bij een kantoor. Een medewerker beantwoordt de vraag. Veel vragen komen steeds terug.

Probleem
Medewerkers beantwoorden elke dag dezelfde vragen opnieuw.
Klanten moeten wachten tot een medewerker beschikbaar is.
Buiten kantooruren kan de klant niemand bereiken.
Een klant weet niet welke vraag bij welke afdeling hoort.
Wat doet de bot
De klant typt een vraag in één zin, bijvoorbeeld “Er komt geen water uit mijn kraan”.
De bot koppelt de vraag aan één intent uit de lijst hieronder.
De bot geeft het vaste antwoord dat bij die intent hoort.
Is de bot niet zeker (hoogste kans lager dan de threshold van 0,5), dan zegt de bot: “Dat weet ik niet. Een medewerker helpt u verder.” Dit is de doorverwijsregel.
De bot onthoudt geen eerdere vragen. Elke vraag staat op zichzelf.
Intent	Voorbeeld van een vraag
meterstand	Hoe geef ik mijn meterstand door?
rekening	Waar zie ik mijn rekening?
storing	Er komt geen water uit mijn kraan
verhuizing	Ik verhuis. Wat moet ik doen met mijn aansluiting?
nieuwe_aansluiting	Ik wil een nieuwe wateraansluiting
Minimaal 5 intents. Je mag er meer toevoegen.

Voorbeeld

Voorbeeld van invoer en uitvoer (de antwoorden zijn verzonnen voor het onderwijs):

Vraag van de klant	Voorspelde intent	Antwoord van de bot
Hoe geef ik mijn meterstand door?	meterstand	”U geeft uw meterstand door via het formulier op de website.”
Mijn kraan geeft geen water	storing	”Meld de storing met uw adres. Een medewerker neemt contact op.”
Wie wordt de volgende president?	onzeker (kans 0,2)	“Dat weet ik niet. Een medewerker helpt u verder.”
Data
Je hebt vraagzinnen met een label nodig.

Kolom	Inhoud
vraag	Een zin zoals een klant die zou typen
intent	De juiste intent uit de lijst
Schrijf zelf minimaal 15 vragen per intent. Dat is minimaal 75 vragen bij 5 intents.
Gebruik verschillende woorden en schrijfwijzen voor dezelfde vraag, ook een enkel Sranan Tongo-woord.
Gebruik geen echte klantgegevens, meternummers of adressen.
Houd 20% van de vragen apart als test data.
Aanpak met ML
Maak de dataset en splits in train en test, zie Supervised learning.
Zet tekst om in getallen met TfidfVectorizer.
Train een classifier, bijvoorbeeld LogisticRegression.
Voeg de doorverwijsregel toe met predict_proba.
Meet de bot op de test data, zie Evaluatie.
Zie ook Bouwopdracht 3: FAQ-bot. Die lijkt hierop.

Succescriteria
Accuracy op de test data van minimaal 80%.
Recall van de intent storing van minimaal 90%. Een gemiste storing is erger dan een extra doorverwijzing. Zie Model evaluatie.
Bij 5 vragen die niets met water te maken hebben zegt de bot minimaal 4 keer dat hij het niet weet.
Buiten scope
Echte koppeling met rekeningen of meterstanden.
Gesprekken over meerdere vragen achter elkaar.
Spraak of WhatsApp.
Betalen via de bot.
Aannames
De bot geeft vaste antwoorden. Jullie schrijven die zelf.
Elke vraag hoort bij precies één intent.
Let op
Weinig voorbeelden per intent geven een wisselvallig resultaat.
Intents die op elkaar lijken (meterstand en rekening) worden vaak verward. Kijk naar de confusion matrix.
Onderzoeksvragen
Welke vragen stellen klanten van een waterbedrijf het vaakst?
Welke intents worden door het model verward en waarom?
Welke threshold geeft de beste balans tussen doorverwijzen en fout antwoorden?





# Dataset 5: SWM chatbot (vragen over water)

Plaatsnamen (Paramaribo, Wanica, Lelydorp, Nickerie, Commewijne, Para) zijn echte districten of plaatsen in Suriname.

## Bestanden

| Bestand | Inhoud |
| ------- | ------ |
| `vragen.csv` | 207 vragen met label (de trainingsdata) |
| `antwoorden.csv` | 1 vast antwoord per intent, plus een rij `onbekend` met de doorverwijstekst |
| `buiten_scope.csv` | 22 vragen die niets met water te maken hebben (voor de test "weet ik niet") |

## Kolommen

`vragen.csv`

| Kolom | Betekenis |
| ----- | --------- |
| `vraag` | Tekst zoals een klant die zou typen (kort of lang, soms met typfouten, soms met Sranan Tongo) |
| `intent` | Juiste intent: `meterstand`, `rekening`, `storing`, `verhuizing`, `nieuwe_aansluiting` |

`antwoorden.csv`

| Kolom | Betekenis |
| ----- | --------- |
| `intent` | Een van de 5 intents, of `onbekend` |
| `antwoord` | Vaste tekst die de bot teruggeeft |

`buiten_scope.csv`

| Kolom | Betekenis |
| ----- | --------- |
| `vraag` | Vraag over een ander onderwerp (voetbal, recepten, weer, enzovoort) |

Er zijn geen eenheden of getallen in deze data.

## Aantallen

`vragen.csv`: 207 rijen.

| Intent | Aantal |
| ------ | ------ |
| `rekening` | 43 |
| `meterstand` | 42 |
| `storing` | 41 |
| `nieuwe_aansluiting` | 41 |
| `verhuizing` | 40 |

`antwoorden.csv`: 6 rijen (5 intents + `onbekend`). `buiten_scope.csv`: 22 rijen.

## Hoe is de data gemaakt

- Er zit variatie in: korte trefwoorden ("meterstand doorgeven"), lange zinnen, informeel taalgebruik, typfouten ("meterstan doorgeve", "rekeing betalen") en een enkel Sranan Tongo-woord of -zin ("watra no e kon", "fa mi kan pai ...", "mi wani ...").
- Er zijn bewust lastige gevallen (dit is een oefening, zie ook de confusion matrix). `meterstand` en `rekening` lijken op elkaar (bijvoorbeeld een rekening die schat in plaats van de echte meterstand). `verhuizing` en `nieuwe_aansluiting` lopen soms over in elkaar (heraansluiting, overschrijving). De labels zijn gekozen volgens de hoofdvraag van de klant.
- Elke vraag hoort bij precies een intent. De vragen zijn uniek.
- De antwoorden verwijzen alleen globaal naar onderdelen van de website. Ze bevatten bewust geen telefoonnummers, adressen of prijzen. De onderwerpen volgen de menu-items die op swm.sr staan (E-Diensten: meterstanden doorgeven, opzegging, overschrijving, aansluiting aanvragen, storing doorgeven; Betalen).

## Laden met pandas

```python
import pandas as pd

vragen = pd.read_csv("vragen.csv")
antwoorden = pd.read_csv("antwoorden.csv").set_index("intent")["antwoord"]
buiten = pd.read_csv("buiten_scope.csv")

print(vragen["intent"].value_counts())
print(antwoorden["onbekend"])
```

## Hint

De standaardinstellingen van `TfidfVectorizer` en `LogisticRegression` zijn hier misschien niet de beste. Onderzoek andere instellingen, bijvoorbeeld hoe je tekst in woorden of in letters opdeelt, en een andere waarde voor `C`. Meet steeds drie dingen: accuracy, recall van `storing` en hoeveel buiten-scope vragen "weet ik niet" krijgen. Meet ook hoeveel vragen over water door de threshold van 0,5 komen: een bot die alles doorverwijst scoort goed op buiten-scope vragen en is nutteloos.
