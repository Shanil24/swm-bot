export type Taal = 'nl' | 'en'

/** Teksten van het chatvenster zelf. Het venster is Nederlands; de assistent antwoordt in de taal van de vraag. */
export const VENSTER = {
  titel: 'Waterassistent',
  ondertitel: 'Schoolproject',
  welkom: 'Hallo! Ik ben de digitale waterassistent van SWM. Waarmee kan ik u helpen?',
  suggestiesKop: 'Veel gevraagd',
  suggesties: [
    'Hoe geef ik mijn meterstand door?',
    'Waar kan ik mijn waterrekening bekijken?',
    'Er komt geen water uit mijn kraan.',
    'Ik ga verhuizen. Wat moet ik doen?',
    'Hoe vraag ik een nieuwe aansluiting aan?',
  ],
  invoer: 'Typ uw vraag',
  label: 'Uw vraag',
  verstuur: 'Vraag versturen',
  privacy: 'Deel geen persoonlijke gegevens. Uw vraag wordt niet opgeslagen.',
  tekens: (n: number, max: number) => `${n} van ${max} tekens`,
  herstart: 'Gesprek opnieuw starten',
  sluit: 'Chat sluiten',
  gesprek: 'Gesprek',
  bezig: 'De assistent verwerkt uw vraag',
}

/** Teksten die bij een bericht horen en dus de taal van dat bericht volgen. De antwoorden komen uit de backend. */
export const BERICHT = {
  nl: {
    assistent: 'Waterassistent',
    opnieuw: 'Opnieuw proberen',
    nieuwTabblad: '(opent swm.sr in een nieuw tabblad)',
    onbereikbaar: 'Ik kan de server nu niet bereiken. Probeer het over een moment opnieuw.',
    mislukt: 'Er ging iets mis. Probeer het later opnieuw.',
  },
  en: {
    assistent: 'Water assistant',
    opnieuw: 'Try again',
    nieuwTabblad: '(opens swm.sr in a new tab, in Dutch)',
    onbereikbaar: 'I cannot reach the server right now. Please try again in a moment.',
    mislukt: 'Something went wrong. Please try again later.',
  },
}
