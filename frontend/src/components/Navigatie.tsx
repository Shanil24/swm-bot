import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, MessageCircle, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { gaNaarChat, useChat } from '../chat/context'
import { SECTIES } from './secties'

export function Navigatie() {
  const [open, zetOpen] = useState(false)
  const [gescrold, zetGescrold] = useState(false)
  const { zetDockOpen } = useChat()
  const doel = useRef<string | null>(null)

  useEffect(() => {
    const meet = () => zetGescrold(window.scrollY > 24)
    meet()
    window.addEventListener('scroll', meet, { passive: true })
    return () => window.removeEventListener('scroll', meet)
  }, [])

  // Het menu vult het scherm: de pagina erachter mag dan niet meescrollen.
  useEffect(() => {
    if (!open) return
    const breed = window.matchMedia('(min-width: 64rem)')
    const sluit = () => zetOpen(false)
    const toets = (e: KeyboardEvent) => e.key === 'Escape' && sluit()
    document.body.style.overflow = 'hidden'
    breed.addEventListener('change', sluit)
    window.addEventListener('keydown', toets)
    return () => {
      document.body.style.overflow = ''
      breed.removeEventListener('change', sluit)
      window.removeEventListener('keydown', toets)
    }
  }, [open])

  const chat = () => {
    zetOpen(false)
    gaNaarChat(zetDockOpen)
  }
  const link = 'rounded-full px-3.5 py-2.5 text-[0.95rem] font-semibold text-white/85 transition hover:bg-white/12 hover:text-white'

  return (
    <header
      className={`donker fixed inset-x-0 top-0 text-white transition duration-300 ${
        open ? 'z-60 bg-swm-950' : gescrold ? 'z-40 bg-swm-950/88 shadow-lg shadow-swm-950/20 backdrop-blur-xl' : 'z-40'
      }`}
    >
      <nav aria-label="Hoofdnavigatie" className="kader flex h-18 items-center justify-between gap-4">
        <Link to="/" hash="home" className="flex items-center rounded-lg" onClick={() => zetOpen(false)}>
          <img src="/images/swm-logo.png" alt="SWM, naar de startpagina" width={206} height={131} className="h-12 w-auto" />
        </Link>
        <div className="hidden items-center lg:flex">
          {SECTIES.map((s) => <Link key={s.hash} to="/" hash={s.hash} className={link}>{s.naam}</Link>)}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={chat} className="knop hidden bg-white text-swm-700 hover:bg-aqua-300 hover:text-swm-950 sm:inline-flex">
            <MessageCircle size={18} aria-hidden /> Chat met ons
          </button>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full hover:bg-white/12 lg:hidden"
            aria-expanded={open}
            aria-controls="mobiel-menu"
            aria-label={open ? 'Menu sluiten' : 'Menu openen'}
            onClick={() => zetOpen(!open)}
          >
            {open ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
      </nav>
      {/* Pas scrollen als het menu dicht is: het sluiten onderbreekt anders de scroll. */}
      <AnimatePresence
        onExitComplete={() => {
          if (doel.current) document.getElementById(doel.current)?.scrollIntoView()
          doel.current = null
        }}
      >
        {open && (
          <motion.div
            id="mobiel-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="flex h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain lg:hidden"
          >
            <div className="kader m-auto flex flex-col items-center gap-2 pt-4 pb-22 text-center">
              {SECTIES.map((s) => (
                <Link key={s.hash} to="/" hash={s.hash} className={`${link} px-6 py-3 text-2xl`} onClick={() => { doel.current = s.hash; zetOpen(false) }}>{s.naam}</Link>
              ))}
              <button type="button" onClick={chat} className="knop mt-5 bg-white text-swm-700 sm:hidden">
                <MessageCircle size={18} aria-hidden /> Chat met ons
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
