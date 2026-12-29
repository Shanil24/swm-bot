import type { Taal } from '../chat/teksten'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://127.0.0.1:8000'
/** Ruim, omdat een gratis server na stilte ongeveer een minuut nodig heeft om te starten. */
const MAX_WACHTTIJD = 90_000

export type Intent = 'meterstand' | 'rekening' | 'storing' | 'verhuizing' | 'nieuwe_aansluiting' | 'begroeting'

export const INTENT_NAAM: Record<Intent, string> = {
  meterstand: 'Meterstand',
  rekening: 'Rekening',
  storing: 'Storing',
  verhuizing: 'Verhuizing',
  nieuwe_aansluiting: 'Nieuwe aansluiting',
  begroeting: 'Begroeting',
}

export type Antwoord = {
  antwoord: string
  taal: Taal
  intent: Intent
  confidence: number
  kansen: Record<Intent, number>
  drempel: number
  /** Te onzeker: de verplichte doorverwijszin. */
  doorverwezen: boolean
  /** Duidelijk geen SWM-vraag: uitleg wat de assistent wel kan. */
  buiten_onderwerp: boolean
  kans_off_topic: number
  links: { url: string; label: string }[]
}

export type Meting = {
  aantal: number
  accuracy: number
  precision: number
  recall: number
  f1: number
  beantwoord: number
  correct_van_beantwoord: number
  water: {
    aantal: number
    goed: number
    accuracy: number
    precision: number
    recall: number
    f1: number
    beantwoord: number
    correct_van_beantwoord: number
    gezien_als_begroeting: number
  }
  per_intent: {
    intent: Intent
    precision: number
    recall: number
    f1: number
    aantal: number
    goed: number
    false_positives: number
    false_negatives: number
  }[]
  confusion_matrix: { labels: Intent[]; matrix: number[][] }
}

/** Wat de assistent met een vraag doet: een intent beantwoorden, de off-topicmelding geven of doorverwijzen. */
export type Uitkomst = Intent | 'buiten_onderwerp' | 'onbekend'

type Categorie = 'swm' | 'begroeting' | 'off_topic'

export type Categorieen = {
  aantal: number
  accuracy: number
  per_categorie: { categorie: Categorie; precision: number; recall: number; f1: number; aantal: number }[]
  matrix: { rijen: Categorie[]; kolommen: (Categorie | 'doorverwezen')[]; waarden: number[][] }
  onterecht_doorverwezen: number
  swm_als_off_topic: number
  off_topic_als_swm: number
}

export type Metrics = Pick<Meting, 'accuracy' | 'precision' | 'recall' | 'f1' | 'per_intent' | 'confusion_matrix'> & {
  per_taal: Record<Taal, Meting>
  begroeting: {
    precision: number
    recall: number
    f1: number
    aantal: number
    beantwoord: number
    gezien_als_water: number
    met_watervraag: { aantal: number; goed: number; beantwoord: number; beantwoord_als_begroeting: number }
  }
  taalherkenning: Record<Taal, {
    aantal: number
    herkend: number
    antwoord_in_juiste_taal: number
    buiten_onderwerp_aantal: number
    buiten_onderwerp_juiste_taal: number
  }>
  dataset: {
    totaal: number
    per_bron: { officieel: number; begroeting: number; engels: number; aanvulling: number; buiten_onderwerp: number }
    verdeling: Record<Intent, number>
  }
  training: {
    random_state: number
    train_aantal: number
    train_buiten_onderwerp: number
    test_aantal: number
    train_per_taal: Record<Taal, number>
    test_per_taal: Record<Taal, number>
    beste_per_analyzer: { word: number; char_wb: number }
    algoritme: string
    C: number
    tfidf: { analyzer: string; ngram_range: [number, number]; sublinear_tf: boolean; aantal_kenmerken: number }
    cross_validation: {
      aantal_configuraties: number
      aantal_gelijkwaardig: number
      accuracy: number
      accuracy_spreiding: number
    }
    drempel_analyse: { drempel: number; beantwoord: number; correct_van_beantwoord: number | null }[]
  }
  drempel: { waarde: number; test_beantwoord: number; test_doorverwezen: number; test_off_topic: number; test_correct_van_beantwoord: number }
  eigen_vragen: Meting
  /** Testdeel van de later toegevoegde vragen, telt niet mee in de testset hierboven. */
  aanvulling: Record<Taal, { aantal: number; goed: number; buiten_aantal: number; buiten_geweigerd: number }>
  gemengd: { vraag: string; intent: Intent; voorspeld: Intent; confidence: number; beantwoord: boolean; antwoordtaal: Taal }[]
  buiten_onderwerp: { vraag: string; taal: Taal; uitkomst: Uitkomst; confidence: number; beantwoord: boolean }[]
  categorieen: {
    praktijk: Categorieen
    onduidelijk: { aantal: number; doorverwezen: number; off_topic: number }
    praktijkvragen: { vraag: string; taal: Taal; verwacht: Intent | 'buiten_onderwerp' | 'onduidelijk'; uitkomst: Uitkomst }[]
  }
  succescriteria: { naam: string; taal: Taal; waarde: number; eis: number; behaald: boolean; toelichting: string }[]
}

/** Een fout die we aan de bezoeker kunnen laten zien. Zonder code komt de tekst uit de backend. */
export class ApiFout extends Error {
  readonly code: 'onbereikbaar' | 'mislukt' | undefined
  constructor(tekst: string, code?: 'onbereikbaar' | 'mislukt') {
    super(tekst)
    this.code = code
  }
}

async function haal<T>(pad: string, init: RequestInit & { signal: AbortSignal }): Promise<T> {
  let r: Response
  try {
    r = await fetch(API_URL + pad, { ...init, signal: AbortSignal.any([init.signal, AbortSignal.timeout(MAX_WACHTTIJD)]) })
  } catch (e) {
    if (init.signal.aborted) throw e
    throw new ApiFout('Ik kan de server nu niet bereiken. Controleer of de backend draait en probeer het opnieuw.', 'onbereikbaar')
  }
  const data: unknown = await r.json().catch(() => null)
  if (!r.ok || data === null) {
    const { fout, code } = (data ?? {}) as { fout?: unknown; code?: unknown }
    // Alleen een fout in de vraag zelf is voor de klant bedoeld. Technische fouten krijgen een algemene tekst.
    if (typeof fout === 'string' && code === 'invoer') throw new ApiFout(fout)
    throw new ApiFout(typeof fout === 'string' ? fout : 'Er ging iets mis. Probeer het later opnieuw.', 'mislukt')
  }
  return data as T
}

/** Laat een slapende server alvast starten terwijl de bezoeker de pagina bekijkt. Mislukt dit, dan is dat geen probleem. */
export const maakWakker = () => void fetch(API_URL + '/health').catch(() => undefined)

export const voorspel = (vraag: string, signal: AbortSignal) =>
  haal<Antwoord>('/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ vraag }),
    signal,
  })

export const haalMetrics = (signal: AbortSignal) => haal<Metrics>('/model/metrics', { signal })

export const procent = (n: number, cijfers = 0) =>
  n.toLocaleString('nl-NL', { style: 'percent', maximumFractionDigits: cijfers })
