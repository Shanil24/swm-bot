import type { Taal } from '../i18n'
import { leesOpslag, schrijfOpslag } from '../lib/opslag'

export interface Link { url: string; label: string }
export type FoutCode = 'onbereikbaar' | 'mislukt' | 'invoer'

export interface Bericht {
  id: string
  van: 'bot' | 'gebruiker'
  tekst: string
  taal: Taal
  tijd: number
  links?: Link[]
  /** Bij een mislukte vraag. De tekst van de melding volgt de taal van de website. */
  fout?: FoutCode
}

export interface Gesprek {
  id: string
  titel: string
  gemaakt: number
  bijgewerkt: number
  berichten: Bericht[]
}

const GESPREKKEN = 'swm.chat.gesprekken'
const ACTIEF = 'swm.chat.actief'
const VERSIE = 1
const MAX_GESPREKKEN = 30
export const MAX_BERICHTEN = 100
export const MAX_TITEL = 60

/** Haalt herkenbare persoonsgegevens en geheimen weg voordat iets wordt opgeslagen. Dit is een vangnet, geen garantie. */
export const verberg = (tekst: string) =>
  tekst
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '•••')
    .replace(/((?:wachtwoord|password|pincode|pin|api[ -]?key|token)\s*(?:is|:|=)\s*)\S+/gi, '$1•••')
    .replace(/\+?\d(?:[ .-]?\d){5,}/g, '•••') // telefoon-, klant-, kaart- en ID-nummers

export function maakTitel(vraag: string) {
  const tekst = verberg(vraag).replace(/\s+/g, ' ').trim()
  return tekst.length <= 44 ? tekst : `${tekst.slice(0, 44).replace(/\s+\S*$/, '')}…`
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null

function leesBericht(x: unknown): Bericht | null {
  if (!isObject(x) || typeof x.id !== 'string' || typeof x.tekst !== 'string' || typeof x.tijd !== 'number') return null
  if (x.van !== 'bot' && x.van !== 'gebruiker') return null
  const links = Array.isArray(x.links)
    ? x.links.filter((l): l is Link => isObject(l) && typeof l.url === 'string' && typeof l.label === 'string')
    : []
  const fout = x.fout === 'onbereikbaar' || x.fout === 'mislukt' || x.fout === 'invoer' ? x.fout : undefined
  return {
    id: x.id, van: x.van, tekst: x.tekst, taal: x.taal === 'en' ? 'en' : 'nl', tijd: x.tijd,
    ...(links.length > 0 && { links }), ...(fout && { fout }),
  }
}

const uniek = <T extends { id: string }>(lijst: T[]) => [...new Map(lijst.map((x) => [x.id, x])).values()]

/** Leest opgeslagen tekst. Alles wat niet klopt wordt overgeslagen, zodat kapotte data de chat nooit breekt. */
export function ontleed(ruw: string | null): Gesprek[] {
  let data: unknown
  try {
    data = JSON.parse(ruw ?? 'null')
  } catch {
    return []
  }
  if (!isObject(data) || data.versie !== VERSIE || !Array.isArray(data.gesprekken)) return []
  const gesprekken = data.gesprekken.flatMap((g: unknown): Gesprek[] => {
    if (!isObject(g) || typeof g.id !== 'string' || typeof g.titel !== 'string' || !Array.isArray(g.berichten)) return []
    const berichten = uniek(g.berichten.map(leesBericht).filter((b) => b !== null))
    if (!berichten.length) return []
    const tijd = (x: unknown, anders: number) => (typeof x === 'number' && Number.isFinite(x) ? x : anders)
    return [{
      id: g.id, titel: g.titel, berichten,
      gemaakt: tijd(g.gemaakt, berichten[0]!.tijd), bijgewerkt: tijd(g.bijgewerkt, berichten.at(-1)!.tijd),
    }]
  })
  return beperk(uniek(gesprekken))
}

/** Nieuwste eerst, met een maximum. */
export const beperk = (gesprekken: Gesprek[]) =>
  [...gesprekken].sort((a, b) => b.bijgewerkt - a.bijgewerkt).slice(0, MAX_GESPREKKEN)

const naarTekst = (gesprekken: Gesprek[]) =>
  JSON.stringify({
    versie: VERSIE,
    gesprekken: gesprekken.map((g) => ({
      ...g, titel: verberg(g.titel), berichten: g.berichten.map((b) => (b.van === 'gebruiker' ? { ...b, tekst: verberg(b.tekst) } : b)),
    })),
  })

let laatsteTekst: string | null = null

export function laadGesprekken() {
  laatsteTekst = leesOpslag(GESPREKKEN)
  return ontleed(laatsteTekst)
}

/** Schrijft alleen als er iets veranderd is. Is de opslag vol, dan verdwijnen de oudste gesprekken. */
export function bewaarGesprekken(gesprekken: Gesprek[]): { gesprekken: Gesprek[]; bewaard: boolean } {
  for (let over = gesprekken; ; over = over.slice(0, -1)) {
    const tekst = naarTekst(over)
    if (tekst === laatsteTekst || schrijfOpslag(GESPREKKEN, tekst)) {
      laatsteTekst = tekst
      return { gesprekken: over, bewaard: true }
    }
    if (over.length <= 1) return { gesprekken, bewaard: false }
  }
}

/** Welk gesprek openstond. Leeg: de bezoeker was een nieuw gesprek begonnen. */
export const laadActief = () => leesOpslag(ACTIEF)
export const bewaarActief = (id: string | null) => void schrijfOpslag(ACTIEF, id ?? '')

/** Meldt wijzigingen uit een ander tabblad. */
export function volgAndereTabbladen(meld: (gesprekken: Gesprek[]) => void) {
  window.addEventListener('storage', (e) => {
    if (e.key !== null && e.key !== GESPREKKEN) return
    laatsteTekst = e.newValue
    meld(ontleed(e.newValue))
  })
}
