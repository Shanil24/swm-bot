import i18n from 'i18next'
import { initReactI18next, useTranslation } from 'react-i18next'
import { leesOpslag, schrijfOpslag } from '../lib/opslag'
import { en } from './en'
import { nl } from './nl'

export type Taal = 'nl' | 'en'
export const TALEN = ['nl', 'en'] as const
const SLEUTEL = 'swm.taal'
const LOCALE: Record<Taal, string> = { nl: 'nl-NL', en: 'en-GB' }

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: typeof nl }
  }
}

/** Houdt de pagina zelf (lang, titel, omschrijving) gelijk met de gekozen taal. */
export function werkPaginaBij() {
  document.documentElement.lang = i18n.language
  document.title = i18n.t(location.pathname.startsWith('/model-insights') ? 'meta.insightsTitel' : 'meta.titel')
  document.querySelector('meta[name="description"]')?.setAttribute('content', i18n.t('meta.omschrijving'))
}

void i18n.use(initReactI18next).init({
  resources: { nl: { translation: nl }, en: { translation: en } },
  lng: leesOpslag(SLEUTEL) === 'en' ? 'en' : 'nl', // Nederlands bij een eerste bezoek
  fallbackLng: 'nl',
  initAsync: false,
  interpolation: { escapeValue: false }, // React zorgt al voor veilige tekst
})
werkPaginaBij()
i18n.on('languageChanged', werkPaginaBij)

export const huidigeTaal = () => i18n.language as Taal

export function kiesTaal(taal: Taal) {
  schrijfOpslag(SLEUTEL, taal)
  void i18n.changeLanguage(taal)
}

export function useTaal(): Taal {
  return useTranslation().i18n.language as Taal
}

export const procent = (n: number, cijfers = 0) =>
  n.toLocaleString(LOCALE[huidigeTaal()], { style: 'percent', maximumFractionDigits: cijfers })

export const getal = (n: number) => n.toLocaleString(LOCALE[huidigeTaal()])

export const tijdTekst = (ms: number) =>
  new Date(ms).toLocaleTimeString(LOCALE[huidigeTaal()], { hour: '2-digit', minute: '2-digit' })

export const datumTekst = (ms: number) =>
  new Date(ms).toLocaleString(LOCALE[huidigeTaal()], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
