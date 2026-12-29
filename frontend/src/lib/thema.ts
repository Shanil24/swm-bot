import { useSyncExternalStore } from 'react'
import { leesOpslag, schrijfOpslag } from './opslag'

/** Het thema staat op één plek: de class "dark" op <html>. styles.css koppelt daar alle kleuren aan.
 *  Het script in index.html zet die class al vóór het tekenen, zodat het verkeerde thema niet opflitst. */
const SLEUTEL = 'swm.thema' // staat ook in index.html
const html = document.documentElement
const systeem = window.matchMedia('(prefers-color-scheme: dark)')
const luisteraars = new Set<() => void>()
let klaar = 0

const isDonker = () => html.classList.contains('dark')

function pasToe(donker: boolean) {
  if (donker === isDonker()) return
  html.classList.add('thema-wissel') // vloeiende kleuren, alleen tijdens het wisselen
  html.classList.toggle('dark', donker)
  window.clearTimeout(klaar)
  klaar = window.setTimeout(() => html.classList.remove('thema-wissel'), 500)
  luisteraars.forEach((meld) => meld())
}

// Zonder eigen keuze volgt de website het besturingssysteem.
systeem.addEventListener('change', (e) => !leesOpslag(SLEUTEL) && pasToe(e.matches))

function abonneer(meld: () => void) {
  luisteraars.add(meld)
  return () => { luisteraars.delete(meld) }
}

export function wisselThema() {
  const donker = !isDonker()
  schrijfOpslag(SLEUTEL, donker ? 'donker' : 'licht')
  pasToe(donker)
}

export const useDonker = () => useSyncExternalStore(abonneer, isDonker)
