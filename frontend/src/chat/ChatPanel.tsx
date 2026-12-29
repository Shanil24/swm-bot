import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUp, ExternalLink, History, Plus, RefreshCw, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { tijdTekst } from '../i18n'
import { useChat } from './context'
import { Geschiedenis } from './Geschiedenis'
import type { Bericht } from './opslag'

const MAX_LENGTE = 500

function OpnieuwKnop() {
  const { t } = useTranslation()
  return (
    <button type="button" onClick={useChat().opnieuw} className="mt-3 flex min-h-10 items-center gap-2 rounded-full bg-kaart px-4 py-2 text-sm font-bold text-accent shadow-sm hover:bg-swm-600 hover:text-white">
      <RefreshCw size={14} aria-hidden /> {t('algemeen.opnieuw')}
    </button>
  )
}

function Ballon({ bericht, children }: { bericht: Omit<Bericht, 'id' | 'tijd'> & { tijd?: number }; children?: ReactNode }) {
  const { t } = useTranslation()
  const { fout, links, tekst, tijd } = bericht
  const eigen = bericht.van === 'gebruiker'
  return (
    <motion.li
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`flex max-w-[88%] flex-col ${eigen ? 'items-end self-end' : 'items-start self-start'}`}
    >
      <div
        className={`rounded-2xl px-4 py-3 text-[0.95rem] leading-relaxed whitespace-pre-line wrap-anywhere ${
          eigen ? 'rounded-br-md bg-swm-600 text-white' : fout ? 'rounded-bl-md bg-fout-vlak text-fout' : 'rounded-bl-md bg-bubbel text-inkt'
        }`}
      >
        <span className="sr-only">{eigen ? t('chat.u') : t('chat.titel')}: </span>
        <span lang={eigen || (fout && fout !== 'invoer') ? undefined : bericht.taal}>{fout && fout !== 'invoer' ? t(`chat.${fout}`) : tekst}</span>
        {links && (
          <span className="mt-3 flex flex-wrap gap-2">
            {links.filter((l) => l.url.startsWith('https://swm.sr/')).map((l) => (
              <a
                key={l.url}
                href={l.url}
                target="_blank"
                rel="noopener"
                className="flex w-fit items-center gap-2 rounded-full bg-kaart px-4 py-2 text-sm font-bold text-accent shadow-sm transition hover:bg-swm-600 hover:text-white"
              >
                {l.label} <ExternalLink size={14} aria-hidden />
                <span className="sr-only">{t('chat.nieuwTabblad')}</span>
              </a>
            ))}
          </span>
        )}
        {children}
      </div>
      {tijd && <p className="mt-1 px-1 text-xs text-inkt-zacht">{tijdTekst(tijd)}</p>}
    </motion.li>
  )
}

function Laden() {
  const { t } = useTranslation()
  return (
    <li className="flex items-center gap-1.5 self-start rounded-2xl rounded-bl-md bg-bubbel px-4 py-4">
      <span className="sr-only">{t('chat.bezig')}</span>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-2 rounded-full rounded-tl-none bg-aqua-500"
          style={{ rotate: 45 }}
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </li>
  )
}

export function ChatPanel({ invoerId, autoFocus, onSluit }: { invoerId: string; autoFocus?: boolean; onSluit?: () => void }) {
  const { t } = useTranslation()
  const { gesprek, bezig, bewaard, stuur, open } = useChat()
  const [tekst, zetTekst] = useState('')
  const [lijstOpen, zetLijstOpen] = useState(false)
  const lijst = useRef<HTMLDivElement>(null)
  const invoer = useRef<HTMLInputElement>(null)
  const lijstId = useId()
  const berichten = gesprek?.berichten
  const laatste = berichten?.at(-1)

  useEffect(() => {
    // Bij alleen het welkomstbericht blijft de lijst bovenaan staan.
    lijst.current?.scrollTo({ top: berichten ? lijst.current.scrollHeight : 0, behavior: 'smooth' })
  }, [berichten, bezig])
  useEffect(() => {
    if (autoFocus) invoer.current?.focus()
  }, [autoFocus])

  // Pas focussen als het gesprek niet meer inert is.
  const naarInvoer = () => requestAnimationFrame(() => invoer.current?.focus({ preventScroll: true }))
  const sluitLijst = () => { zetLijstOpen(false); naarInvoer() }

  function verstuur(e: FormEvent) {
    e.preventDefault()
    if (bezig || !tekst.trim()) return
    stuur(tekst)
    zetTekst('')
  }

  const knop = 'grid size-11 shrink-0 place-items-center rounded-full text-white/85 transition hover:bg-white/15 hover:text-white'
  const lijstNaam = t(lijstOpen ? 'geschiedenis.sluit' : 'geschiedenis.open')
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-kaart text-inkt shadow-water">
      <header className="donker flex items-center gap-0.5 bg-linear-to-r from-swm-800 to-swm-600 py-2.5 pr-2.5 pl-4 text-white">
        <img src="/images/swm-logo.png" alt="" className="mr-2 h-8 w-auto max-[23rem]:hidden sm:mr-2.5 sm:h-9" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate leading-tight font-bold">{t('chat.titel')}</h2>
          <p className="mt-0.5 truncate text-xs text-swm-100">{t('chat.ondertitel')}</p>
        </div>
        <button type="button" className={`${knop} ${lijstOpen ? 'bg-white/20 text-white' : ''}`} onClick={() => (lijstOpen ? sluitLijst() : zetLijstOpen(true))} aria-expanded={lijstOpen} aria-controls={lijstId} aria-label={lijstNaam} title={lijstNaam}>
          <History size={19} aria-hidden />
        </button>
        <button type="button" className={knop} onClick={() => { open(null); sluitLijst() }} aria-label={t('geschiedenis.nieuw')} title={t('geschiedenis.nieuw')}>
          <Plus size={21} aria-hidden />
        </button>
        {onSluit && (
          <button type="button" className={knop} onClick={onSluit} aria-label={t('chat.sluit')} title={t('chat.sluit')}>
            <X size={20} aria-hidden />
          </button>
        )}
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div inert={lijstOpen} className="flex min-h-0 flex-1 flex-col">
          <div ref={lijst} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 [scrollbar-width:thin]">
            <ul key={gesprek?.id ?? 'nieuw'} role="log" aria-label={t('chat.gesprek')} className="flex flex-col gap-4">
              <Ballon bericht={{ van: 'bot', tekst: t('chat.welkom'), taal: 'nl' }} />
              {berichten?.map((b) => (
                <Ballon key={b.id} bericht={b}>{b.fout && b === laatste && !bezig && <OpnieuwKnop />}</Ballon>
              ))}
              {bezig && <Laden />}
              {/* De pagina is gesloten voordat het antwoord kwam. */}
              {laatste?.van === 'gebruiker' && !bezig && (
                <li className="self-start rounded-2xl rounded-bl-md bg-zacht px-4 py-3 text-sm text-inkt-zacht">{t('chat.onbeantwoord')}<OpnieuwKnop /></li>
              )}
            </ul>
            {!gesprek && (
              <div className="mt-5">
                <p className="mb-2 text-xs font-semibold text-inkt-zacht">{t('chat.suggestiesKop')}</p>
                <div className="flex flex-wrap gap-2">
                  {t('chat.suggesties', { returnObjects: true }).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => stuur(s)}
                      className="rounded-2xl border border-lijn-sterk px-3.5 py-2 text-left text-sm font-semibold text-accent transition hover:border-aqua-500 hover:bg-bubbel"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <form onSubmit={verstuur} className="border-t border-lijn p-3">
            <div className="flex items-center gap-2 rounded-full bg-zacht p-1.5 pl-5 ring-aqua-500 transition focus-within:ring-2">
              <label htmlFor={invoerId} className="sr-only">{t('chat.label')}</label>
              <input
                ref={invoer}
                id={invoerId}
                value={tekst}
                onChange={(e) => zetTekst(e.target.value)}
                maxLength={MAX_LENGTE}
                autoComplete="off"
                placeholder={t('chat.invoer')}
                className="min-w-0 flex-1 bg-transparent py-2 text-base text-black caret-aqua-500 outline-none placeholder:text-inkt-zacht dark:text-inkt"
              />
              <button
                type="submit"
                disabled={bezig || !tekst.trim()}
                aria-label={t('chat.verstuur')}
                className="grid size-11 shrink-0 place-items-center rounded-full bg-swm-600 text-white transition hover:bg-swm-800 disabled:bg-swm-200 dark:disabled:bg-lijn dark:disabled:text-inkt-zacht"
              >
                <ArrowUp size={20} aria-hidden />
              </button>
            </div>
            <p className="mt-2 px-2 text-center text-xs text-inkt-zacht">
              {tekst.length >= MAX_LENGTE - 50
                ? t('chat.tekens', { aantal: tekst.length, max: MAX_LENGTE })
                : t(bewaard ? 'chat.privacy' : 'geschiedenis.nietBewaard')}
            </p>
          </form>
        </div>
        <AnimatePresence>{lijstOpen && <Geschiedenis id={lijstId} onSluit={sluitLijst} />}</AnimatePresence>
      </div>
    </div>
  )
}
