import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { ApiFout, voorspel, type Antwoord } from '../lib/api'
import { ChatContext, type Bericht } from './context'
import { BERICHT, VENSTER, type Taal } from './teksten'

let volgendId = 0
const maak = (b: Omit<Bericht, 'id' | 'tijd'>): Bericht => ({ ...b, id: volgendId++, tijd: new Date() })
const welkom = () => maak({ van: 'bot', tekst: VENSTER.welkom, taal: 'nl' })

/** Berichten staan alleen in het geheugen van deze pagina. Elke vraag gaat los naar de API. */
export function ChatProvider({ children }: { children: ReactNode }) {
  const [berichten, zetBerichten] = useState<Bericht[]>(() => [welkom()])
  const [bezig, zetBezig] = useState(false)
  const [laatste, zetLaatste] = useState<Antwoord | null>(null)
  const [dockOpen, zetDockOpen] = useState(false)
  const [heroZichtbaar, zetHeroZichtbaar] = useState(false)
  const [contactZichtbaar, zetContactZichtbaar] = useState(false)
  // De backend herkent de taal per vraag. Dit is de taal van het laatste antwoord, alleen voor foutmeldingen.
  const taal = useRef<Taal>('nl')
  const lopend = useRef<AbortController | null>(null)

  const verwerk = useCallback(async (vraag: string) => {
    const controller = new AbortController()
    lopend.current = controller
    zetBezig(true)
    try {
      const resultaat = await voorspel(vraag, controller.signal)
      if (controller.signal.aborted) return
      zetLaatste(resultaat)
      taal.current = resultaat.taal
      zetBerichten((b) => [...b, maak({ van: 'bot', tekst: resultaat.antwoord, taal: resultaat.taal, resultaat })])
    } catch (e) {
      if (controller.signal.aborted) return
      const t = BERICHT[taal.current]
      const tekst = e instanceof ApiFout ? (e.code ? t[e.code] : e.message) : t.mislukt
      zetBerichten((b) => [...b, maak({ van: 'bot', tekst, taal: taal.current, mislukt: vraag })])
    }
    lopend.current = null
    zetBezig(false)
  }, [])

  const stuur = useCallback(
    (ruw: string) => {
      const vraag = ruw.trim()
      if (!vraag || lopend.current) return
      zetBerichten((b) => [...b, maak({ van: 'gebruiker', tekst: vraag, taal: taal.current })])
      void verwerk(vraag)
    },
    [verwerk],
  )

  const opnieuw = useCallback(
    (bericht: Bericht) => {
      if (!bericht.mislukt || lopend.current) return
      zetBerichten((b) => b.filter((x) => x.id !== bericht.id))
      void verwerk(bericht.mislukt)
    },
    [verwerk],
  )

  const herstart = useCallback(() => {
    lopend.current?.abort()
    lopend.current = null
    zetBezig(false)
    zetLaatste(null)
    taal.current = 'nl'
    zetBerichten([welkom()])
  }, [])

  const waarde = useMemo(
    () => ({
      berichten, bezig, laatste, stuur, opnieuw, herstart, dockOpen, zetDockOpen, heroZichtbaar, zetHeroZichtbaar,
      contactZichtbaar, zetContactZichtbaar,
    }),
    [berichten, bezig, laatste, stuur, opnieuw, herstart, dockOpen, heroZichtbaar, contactZichtbaar],
  )
  return <ChatContext.Provider value={waarde}>{children}</ChatContext.Provider>
}
