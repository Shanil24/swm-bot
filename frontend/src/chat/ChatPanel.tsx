import { motion } from 'framer-motion'
import { ArrowUp, ExternalLink, RefreshCw, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useChat, type Bericht } from './context'
import { BERICHT, VENSTER as t } from './teksten'

const MAX_LENGTE = 500

const tijd = (d: Date) => d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })

function Ballon({ bericht }: { bericht: Bericht }) {
  const { opnieuw, bezig } = useChat()
  const b = BERICHT[bericht.taal]
  const { resultaat: r, mislukt } = bericht
  const eigen = bericht.van === 'gebruiker'
  return (
    <motion.li
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`flex max-w-[88%] flex-col ${eigen ? 'items-end self-end' : 'items-start self-start'}`}
    >
      <div
        lang={eigen ? undefined : bericht.taal}
        className={`rounded-2xl px-4 py-3 text-[0.95rem] leading-relaxed whitespace-pre-line wrap-anywhere ${
          eigen
            ? 'rounded-br-md bg-swm-600 text-white'
            : mislukt
              ? 'rounded-bl-md bg-red-50 text-red-900'
              : 'rounded-bl-md bg-swm-50 text-inkt'
        }`}
      >
        <span className="sr-only">{eigen ? 'U' : b.assistent}: </span>
        {bericht.tekst}
        {r && r.links.length > 0 && (
          <span className="mt-3 flex flex-wrap gap-2">
            {r.links.filter((l) => l.url.startsWith('https://swm.sr/')).map((l) => (
              <a
                key={l.url}
                href={l.url}
                target="_blank"
                rel="noopener"
                className="flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-swm-700 shadow-sm transition hover:bg-swm-600 hover:text-white"
              >
                {l.label} <ExternalLink size={14} aria-hidden />
                <span className="sr-only">{b.nieuwTabblad}</span>
              </a>
            ))}
          </span>
        )}
        {mislukt && (
          <button
            type="button"
            disabled={bezig}
            onClick={() => opnieuw(bericht)}
            className="mt-3 flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-red-800 shadow-sm hover:bg-red-100"
          >
            <RefreshCw size={14} aria-hidden /> {b.opnieuw}
          </button>
        )}
      </div>
      <p className="mt-1 px-1 text-xs text-inkt-zacht">{tijd(bericht.tijd)}</p>
    </motion.li>
  )
}

function Laden({ tekst }: { tekst: string }) {
  return (
    <li className="flex items-center gap-1.5 self-start rounded-2xl rounded-bl-md bg-swm-50 px-4 py-4">
      <span className="sr-only">{tekst}</span>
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
  const { berichten, bezig, stuur, herstart } = useChat()
  const [tekst, zetTekst] = useState('')
  const lijst = useRef<HTMLDivElement>(null)
  const invoer = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // Bij alleen het welkomstbericht blijft de lijst bovenaan staan.
    const top = berichten.length > 1 ? lijst.current?.scrollHeight : 0
    lijst.current?.scrollTo({ top, behavior: 'smooth' })
  }, [berichten, bezig])
  useEffect(() => {
    if (autoFocus) invoer.current?.focus()
  }, [autoFocus])

  function verstuur(e: FormEvent) {
    e.preventDefault()
    if (bezig || !tekst.trim()) return
    stuur(tekst)
    zetTekst('')
  }

  const knop = 'grid size-11 place-items-center rounded-full text-white/85 transition hover:bg-white/15 hover:text-white'
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-white text-inkt shadow-water">
      <header className="donker flex items-center gap-3 bg-linear-to-r from-swm-800 to-swm-600 py-2.5 pr-3 pl-5 text-white">
        <img src="/images/swm-logo.png" alt="" className="h-9 w-auto" />
        <div className="min-w-0 flex-1">
          <h2 className="leading-tight font-bold">{t.titel}</h2>
          <p className="mt-0.5 text-xs text-swm-100">{t.ondertitel}</p>
        </div>
        <button type="button" className={knop} onClick={() => { herstart(); invoer.current?.focus() }} aria-label={t.herstart} title={t.herstart}>
          <RotateCcw size={18} aria-hidden />
        </button>
        {onSluit && (
          <button type="button" className={knop} onClick={onSluit} aria-label={t.sluit} title={t.sluit}>
            <X size={20} aria-hidden />
          </button>
        )}
      </header>

      <div ref={lijst} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 [scrollbar-width:thin]">
        <ul role="log" aria-label={t.gesprek} className="flex flex-col gap-4">
          {berichten.map((b) => <Ballon key={b.id} bericht={b} />)}
          {bezig && <Laden tekst={t.bezig} />}
        </ul>
        {berichten.length === 1 && !bezig && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold text-inkt-zacht">{t.suggestiesKop}</p>
            <div className="flex flex-wrap gap-2">
              {t.suggesties.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => stuur(s)}
                  className="rounded-2xl border border-swm-200 px-3.5 py-2 text-left text-sm font-semibold text-swm-700 transition hover:border-swm-600 hover:bg-swm-50"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <form onSubmit={verstuur} className="border-t border-swm-100 p-3">
        <div className="flex items-center gap-2 rounded-full bg-swm-50 p-1.5 pl-5 ring-swm-600 transition focus-within:ring-2">
          <label htmlFor={invoerId} className="sr-only">{t.label}</label>
          <input
            ref={invoer}
            id={invoerId}
            value={tekst}
            onChange={(e) => zetTekst(e.target.value)}
            maxLength={MAX_LENGTE}
            autoComplete="off"
            placeholder={t.invoer}
            className="min-w-0 flex-1 bg-transparent py-2 text-base text-black caret-swm-600 outline-none placeholder:text-inkt-zacht"
          />
          <button
            type="submit"
            disabled={bezig || !tekst.trim()}
            aria-label={t.verstuur}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-swm-600 text-white transition hover:bg-swm-800 disabled:bg-swm-200"
          >
            <ArrowUp size={20} aria-hidden />
          </button>
        </div>
        <p className="mt-2 px-2 text-center text-xs text-inkt-zacht">
          {tekst.length >= MAX_LENGTE - 50
            ? t.tekens(tekst.length, MAX_LENGTE)
            : t.privacy}
        </p>
      </form>
    </div>
  )
}
