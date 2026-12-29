import { createContext, useContext } from 'react'
import type { Antwoord } from '../lib/api'
import type { Gesprek } from './opslag'

export type Chat = {
  gesprekken: Gesprek[]
  /** Het geopende gesprek, of undefined bij een nieuw gesprek. */
  gesprek: Gesprek | undefined
  /** Wacht het geopende gesprek op een antwoord? */
  bezig: boolean
  bewaard: boolean
  /** Laatste voorspelling, voor Model Insights. Blijft alleen in het geheugen. */
  laatste: Antwoord | null
  stuur: (vraag: string) => void
  opnieuw: () => void
  open: (id: string | null) => void
  hernoem: (id: string, titel: string) => void
  verwijder: (id: string) => void
  wisAlles: () => void
  dockOpen: boolean
  zetDockOpen: (open: boolean) => void
  heroZichtbaar: boolean
  zetHeroZichtbaar: (zichtbaar: boolean) => void
  /** De contactkaart heeft een eigen chatknop; de zwevende knop is dan niet nodig. */
  contactZichtbaar: boolean
  zetContactZichtbaar: (zichtbaar: boolean) => void
}

export const ChatContext = createContext<Chat | null>(null)

export function useChat() {
  const chat = useContext(ChatContext)
  if (!chat) throw new Error('useChat hoort binnen ChatProvider')
  return chat
}

export const HERO_INVOER = 'hero-chat-invoer'

/** Naar de chat in de hero, of het zwevende venster als die er op deze pagina niet is. */
export function gaNaarChat(zetDockOpen: Chat['zetDockOpen']) {
  const invoer = document.getElementById(HERO_INVOER)
  if (!invoer) return zetDockOpen(true)
  document.getElementById('chat')?.scrollIntoView({ block: 'center' })
  invoer.focus({ preventScroll: true })
}
