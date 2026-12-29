import { useSyncExternalStore } from 'react'
import {
  beperk, bewaarActief, bewaarGesprekken, laadActief, laadGesprekken, maakTitel, MAX_BERICHTEN, MAX_TITEL,
  volgAndereTabbladen, type Bericht, type Gesprek,
} from './opslag'

/** De enige plek waar gesprekken veranderen: elke wijziging werkt het scherm bij en gaat één keer naar LocalStorage. */
interface Staat {
  gesprekken: Gesprek[]
  /** null: een nieuw gesprek. Dat verschijnt pas in de lijst na de eerste vraag. */
  actief: string | null
  /** false als deze browser niet kan opslaan. */
  bewaard: boolean
}

function begin(): Staat {
  const gesprekken = laadGesprekken()
  const vorige = laadActief()
  const bestaat = gesprekken.some((g) => g.id === vorige)
  // Zonder bruikbare keuze opent het nieuwste gesprek. Een lege keuze betekent: nieuw gesprek.
  return { gesprekken, actief: bestaat ? vorige : vorige === '' ? null : (gesprekken[0]?.id ?? null), bewaard: true }
}

let staat = begin()
const luisteraars = new Set<() => void>()

function zet(nieuw: Staat) {
  staat = nieuw
  luisteraars.forEach((meld) => meld())
}

function wijzig(gesprekken: Gesprek[], actief = staat.actief) {
  if (actief !== staat.actief) bewaarActief(actief)
  zet({ actief, ...bewaarGesprekken(beperk(gesprekken)) })
}

volgAndereTabbladen((gesprekken) =>
  zet({ ...staat, gesprekken, actief: gesprekken.some((g) => g.id === staat.actief) ? staat.actief : null }))

const pasAan = (id: string, fn: (g: Gesprek) => Gesprek) => wijzig(staat.gesprekken.map((g) => (g.id === id ? fn(g) : g)))
const nieuwId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export const leesStaat = () => staat
export const zoek = (id: string | null) => staat.gesprekken.find((g) => g.id === id)

export function open(id: string | null) {
  if (id !== staat.actief) wijzig(staat.gesprekken, id)
}

/** Zet een vraag in het actieve gesprek, of begint een nieuw gesprek. Geeft het id van dat gesprek. */
export function voegVraagToe(vraag: Pick<Bericht, 'tekst' | 'taal'>): string {
  const bestaand = zoek(staat.actief)
  if (bestaand) {
    voegToe(bestaand.id, { ...vraag, van: 'gebruiker' })
    return bestaand.id
  }
  const nu = Date.now()
  const id = nieuwId()
  const bericht: Bericht = { ...vraag, van: 'gebruiker', id: nieuwId(), tijd: nu }
  wijzig([{ id, titel: maakTitel(vraag.tekst), gemaakt: nu, bijgewerkt: nu, berichten: [bericht] }, ...staat.gesprekken], id)
  return id
}

/** Doet niets als het gesprek intussen is verwijderd. */
export function voegToe(id: string, bericht: Omit<Bericht, 'id' | 'tijd'>) {
  const nu = Date.now()
  pasAan(id, (g) => ({ ...g, bijgewerkt: nu, berichten: [...g.berichten, { ...bericht, id: nieuwId(), tijd: nu }].slice(-MAX_BERICHTEN) }))
}

/** Haalt de foutmelding na de laatste vraag weg en geeft die vraag terug, voor een nieuwe poging. */
export function laatsteVraag(id: string): string | undefined {
  const berichten = zoek(id)?.berichten ?? []
  const laatste = berichten.at(-1)
  if (laatste?.van === 'gebruiker') return laatste.tekst
  if (!laatste?.fout) return undefined
  pasAan(id, (g) => ({ ...g, berichten: g.berichten.filter((b) => b.id !== laatste.id) }))
  return berichten.findLast((b) => b.van === 'gebruiker')?.tekst
}

export function hernoem(id: string, titel: string) {
  const naam = titel.replace(/\s+/g, ' ').trim().slice(0, MAX_TITEL)
  if (naam) pasAan(id, (g) => ({ ...g, titel: naam }))
}

export function verwijder(id: string) {
  wijzig(staat.gesprekken.filter((g) => g.id !== id), staat.actief === id ? null : staat.actief)
}

export const wisAlles = () => wijzig([], null)

function abonneer(meld: () => void) {
  luisteraars.add(meld)
  return () => { luisteraars.delete(meld) }
}

export const useGesprekken = () => useSyncExternalStore(abonneer, leesStaat)
