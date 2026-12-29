import { motion } from 'framer-motion'
import { Check, MessagesSquare, Pencil, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Bevestig } from '../components/Bevestig'
import { datumTekst, tijdTekst } from '../i18n'
import { useChat } from './context'
import { MAX_TITEL, type Gesprek } from './opslag'

const dag = (ms: number) => new Date(ms).toDateString()

function useMoment() {
  const { t } = useTranslation()
  return (ms: number) => {
    const gisteren = new Date()
    gisteren.setDate(gisteren.getDate() - 1)
    if (dag(ms) === new Date().toDateString()) return t('geschiedenis.vandaag', { tijd: tijdTekst(ms) })
    if (dag(ms) === gisteren.toDateString()) return t('geschiedenis.gisteren', { tijd: tijdTekst(ms) })
    return datumTekst(ms)
  }
}

const KNOP = 'grid size-10 shrink-0 place-items-center rounded-full text-inkt-zacht transition hover:bg-kaart hover:text-accent'

function Regel({ gesprek, onKies, onVerwijder }: { gesprek: Gesprek; onKies: () => void; onVerwijder: () => void }) {
  const { t } = useTranslation()
  const { gesprek: geopend, hernoem } = useChat()
  const moment = useMoment()
  const [naam, zetNaam] = useState<string | null>(null)
  const potlood = useRef<HTMLButtonElement>(null)
  const actief = geopend?.id === gesprek.id
  const { titel } = gesprek

  const klaar = () => {
    zetNaam(null)
    requestAnimationFrame(() => potlood.current?.focus())
  }
  const bewaar = (e: FormEvent) => {
    e.preventDefault()
    hernoem(gesprek.id, naam ?? '')
    klaar()
  }

  return (
    <li className={`flex items-center gap-0.5 rounded-2xl border-l-4 pr-1 transition ${actief ? 'border-aqua-500 bg-bubbel' : 'border-transparent hover:bg-zacht'}`}>
      {naam !== null ? (
        <form onSubmit={bewaar} className="flex min-w-0 flex-1 items-center gap-1 py-2 pl-3">
          <input
            autoFocus
            value={naam}
            maxLength={MAX_TITEL}
            aria-label={t('geschiedenis.naam')}
            onFocus={(e) => e.target.select()}
            onChange={(e) => zetNaam(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); klaar() } }}
            className="h-10 min-w-0 flex-1 rounded-xl bg-kaart px-3 text-base ring-1 ring-lijn-sterk outline-none focus:ring-2 focus:ring-aqua-500"
          />
          <button type="submit" className={KNOP} aria-label={t('geschiedenis.bewaar')} title={t('geschiedenis.bewaar')}><Check size={18} aria-hidden /></button>
        </form>
      ) : (
        <>
          <button type="button" onClick={onKies} aria-current={actief || undefined} className="min-w-0 flex-1 rounded-xl py-3 pl-3 text-left">
            <span className="block truncate text-[0.95rem] font-bold" title={titel}>{titel}</span>
            <span className="mt-0.5 block text-xs text-inkt-zacht">
              {actief && <strong className="text-accent">{t('geschiedenis.actief')} · </strong>}{moment(gesprek.bijgewerkt)}
            </span>
          </button>
          <button ref={potlood} type="button" onClick={() => zetNaam(titel)} className={KNOP} aria-label={t('geschiedenis.hernoem', { titel })} title={t('geschiedenis.hernoem', { titel })}><Pencil size={16} aria-hidden /></button>
          <button type="button" onClick={onVerwijder} className={`${KNOP} hover:text-fout`} aria-label={t('geschiedenis.verwijder', { titel })} title={t('geschiedenis.verwijder', { titel })}><Trash2 size={16} aria-hidden /></button>
        </>
      )}
    </li>
  )
}

/** Lijst met eerdere gesprekken. Ligt als laag over het gesprek, zodat de chat zelf rustig blijft. */
export function Geschiedenis({ id, onSluit }: { id: string; onSluit: () => void }) {
  const { t } = useTranslation()
  const { gesprekken, bewaard, open, verwijder, wisAlles } = useChat()
  /** Waarvoor bevestiging nodig is: één gesprek, of alles. */
  const [weg, zetWeg] = useState<Gesprek | 'alles' | null>(null)
  const kies = (gesprek: string | null) => { open(gesprek); onSluit() }

  return (
    <motion.section
      id={id}
      aria-label={t('geschiedenis.titel')}
      initial={{ opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      onKeyDown={(e) => { if (e.key === 'Escape' && !weg) { e.stopPropagation(); onSluit() } }}
      className="absolute inset-0 z-10 flex flex-col bg-kaart"
    >
      <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
        <h3 className="text-lg font-extrabold">{t('geschiedenis.titel')}</h3>
        <button type="button" autoFocus onClick={() => kies(null)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-swm-600 px-4 text-sm font-bold text-white transition hover:bg-swm-800">
          <Plus size={16} aria-hidden /> {t('geschiedenis.nieuw')}
        </button>
      </div>
      {gesprekken.length ? (
        <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain px-2.5 pb-3 [scrollbar-width:thin]">
          {gesprekken.map((g) => <Regel key={g.id} gesprek={g} onKies={() => kies(g.id)} onVerwijder={() => zetWeg(g)} />)}
        </ul>
      ) : (
        <div className="grid flex-1 place-content-center justify-items-center gap-2 px-8 text-center">
          <MessagesSquare size={34} strokeWidth={1.6} className="text-aqua-500" aria-hidden />
          <p className="font-bold">{t('geschiedenis.leeg')}</p>
          <p className="text-sm text-inkt-zacht">{t('geschiedenis.leegUitleg')}</p>
        </div>
      )}
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 border-t border-lijn px-4 py-2 text-xs text-inkt-zacht">
        <span>{t(bewaard ? 'geschiedenis.lokaal' : 'geschiedenis.nietBewaard')}</span>
        {gesprekken.length > 0 && (
          <button type="button" onClick={() => zetWeg('alles')} className="min-h-10 rounded-full px-2 font-bold text-fout underline-offset-4 hover:underline">{t('geschiedenis.wis')}</button>
        )}
      </div>
      {weg && (
        <Bevestig
          titel={t(weg === 'alles' ? 'geschiedenis.wisVraag' : 'geschiedenis.verwijderVraag')}
          uitleg={weg === 'alles' ? t('geschiedenis.wisUitleg', { count: gesprekken.length }) : t('geschiedenis.verwijderUitleg', { titel: weg.titel })}
          knop={t(weg === 'alles' ? 'geschiedenis.wisKnop' : 'geschiedenis.verwijderKnop')}
          onJa={() => (weg === 'alles' ? wisAlles() : verwijder(weg.id))}
          onSluit={() => zetWeg(null)}
        />
      )}
    </motion.section>
  )
}
