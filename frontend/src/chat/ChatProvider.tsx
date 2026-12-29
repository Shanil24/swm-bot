import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { huidigeTaal } from '../i18n'
import { ApiFout, voorspel, type Antwoord } from '../lib/api'
import { ChatContext } from './context'
import * as opslag from './gesprekken'

/** Verbindt de opgeslagen gesprekken met de API. Elke vraag gaat los naar de server; eerdere berichten blijven in de browser. */
export function ChatProvider({ children }: { children: ReactNode }) {
  const { gesprekken, actief, bewaard } = opslag.useGesprekken()
  const [wachtend, zetWachtend] = useState<string[]>([])
  const [laatste, zetLaatste] = useState<Antwoord | null>(null)
  const [dockOpen, zetDockOpen] = useState(false)
  const [heroZichtbaar, zetHeroZichtbaar] = useState(false)
  const [contactZichtbaar, zetContactZichtbaar] = useState(false)
  /** Lopende vragen per gesprek. Zo kan de bezoeker wisselen terwijl een antwoord onderweg is. */
  const lopend = useRef(new Map<string, AbortController>())

  const stop = useCallback((id: string) => {
    lopend.current.get(id)?.abort()
    lopend.current.delete(id)
    zetWachtend((w) => w.filter((x) => x !== id))
  }, [])

  const verwerk = useCallback(async (id: string, vraag: string) => {
    const controller = new AbortController()
    const taal = huidigeTaal()
    lopend.current.set(id, controller)
    zetWachtend((w) => [...w, id])
    try {
      const r = await voorspel(vraag, taal, controller.signal)
      if (controller.signal.aborted) return
      zetLaatste(r)
      opslag.voegToe(id, { van: 'bot', tekst: r.antwoord, taal: r.taal, ...(r.links.length > 0 && { links: r.links }) })
    } catch (e) {
      if (controller.signal.aborted) return
      const fout = e instanceof ApiFout ? e : new ApiFout('mislukt')
      opslag.voegToe(id, { van: 'bot', tekst: fout.message, taal, fout: fout.code })
    }
    stop(id)
  }, [stop])

  const stuur = useCallback((ruw: string) => {
    const vraag = ruw.trim()
    const { actief: nu } = opslag.leesStaat()
    if (!vraag || (nu && lopend.current.has(nu))) return
    void verwerk(opslag.voegVraagToe({ tekst: vraag, taal: huidigeTaal() }), vraag)
  }, [verwerk])

  const opnieuw = useCallback(() => {
    const { actief: nu } = opslag.leesStaat()
    if (!nu || lopend.current.has(nu)) return
    const vraag = opslag.laatsteVraag(nu)
    if (vraag) void verwerk(nu, vraag)
  }, [verwerk])

  const verwijder = useCallback((id: string) => { stop(id); opslag.verwijder(id) }, [stop])
  const wisAlles = useCallback(() => {
    [...lopend.current.keys()].forEach(stop)
    opslag.wisAlles()
  }, [stop])

  const waarde = useMemo(
    () => ({
      gesprekken, bewaard, laatste, gesprek: gesprekken.find((g) => g.id === actief), bezig: actief !== null && wachtend.includes(actief),
      stuur, opnieuw, open: opslag.open, hernoem: opslag.hernoem, verwijder, wisAlles,
      dockOpen, zetDockOpen, heroZichtbaar, zetHeroZichtbaar, contactZichtbaar, zetContactZichtbaar,
    }),
    [gesprekken, actief, bewaard, wachtend, laatste, stuur, opnieuw, verwijder, wisAlles, dockOpen, heroZichtbaar, contactZichtbaar],
  )
  return <ChatContext.Provider value={waarde}>{children}</ChatContext.Provider>
}
