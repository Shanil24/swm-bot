import { motion } from 'framer-motion'
import { Check, MessageCircle, RefreshCw, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useChat } from '../chat/context'
import { Golf, Golven } from '../components/Golven'
import { Verschijn } from '../components/Verschijn'
import { getal, procent, TALEN, type Taal } from '../i18n'
import { ApiFout, haalMetrics, type Antwoord, type Intent, type Meting, type Metrics, type Uitkomst } from '../lib/api'

/** Naam van een intent in de gekozen taal; klein geschreven voor midden in een zin. */
function useIntentNaam() {
  const { t } = useTranslation()
  return { naam: (i: Intent) => t(`intent.${i}`), klein: (i: Intent) => t(`intent.${i}`).toLowerCase() }
}

function useMetrics() {
  const [poging, zetPoging] = useState(0)
  const [staat, zetStaat] = useState<{ data?: Metrics; fout?: 'onbereikbaar' | 'mislukt' }>({})
  useEffect(() => {
    const c = new AbortController()
    haalMetrics(c.signal).then(
      (data) => zetStaat({ data }),
      (e: unknown) => !c.signal.aborted && zetStaat({ fout: e instanceof ApiFout && e.code === 'onbereikbaar' ? 'onbereikbaar' : 'mislukt' }),
    )
    return () => c.abort()
  }, [poging])
  return { ...staat, opnieuw: () => { zetStaat({}); zetPoging((p) => p + 1) } }
}

/** De cirkel uit het logo als peilglas: het water staat zo hoog als de accuracy. */
function Peilglas({ waarde, naam }: { waarde: number; naam: string }) {
  return (
    <div className="relative size-40 overflow-hidden rounded-full bg-swm-950/60 ring-4 ring-white sm:size-60 sm:ring-6">
      <motion.div
        aria-hidden
        className="absolute inset-x-0 bottom-0 bg-linear-to-t from-swm-600 to-aqua-500"
        initial={{ height: '0%' }}
        animate={{ height: `${waarde * 100}%` }}
        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
      >
        <Golf className="absolute -top-3 h-4 w-[200%] animate-golf fill-aqua-500" />
      </motion.div>
      <div className="absolute inset-0 grid place-content-center text-center">
        <p className="text-4xl font-extrabold tracking-tight sm:text-6xl">{procent(waarde, 1)}</p>
        <p className="mt-1 font-semibold sm:text-lg">{naam}</p>
      </div>
    </div>
  )
}

function Blok({ titel, uitleg, children, className = '' }: { titel: string; uitleg?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Verschijn className={`min-w-0 ${className}`}>
      <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{titel}</h2>
      {uitleg && <p className="mt-3 max-w-2xl leading-relaxed text-inkt-zacht">{uitleg}</p>}
      <div className="mt-7">{children}</div>
    </Verschijn>
  )
}

function Staven({ rijen, max, toon }: { rijen: { naam: string; waarde: number }[]; max: number; toon: (n: number) => string }) {
  return (
    <dl className="grid gap-3.5">
      {rijen.map((r) => (
        <div key={r.naam} className="grid grid-cols-[8.75rem_1fr] items-center gap-3">
          <dt className="text-sm font-semibold">{r.naam}</dt>
          <dd className="flex items-center gap-3">
            <motion.span
              aria-hidden
              className="block h-4 rounded-r-[4px] bg-grafiek-1"
              initial={{ width: 0 }}
              whileInView={{ width: `${(r.waarde / max) * 78}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
            <span className="text-sm font-bold tabular-nums">{toon(r.waarde)}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Criteria({ m, taal }: { m: Metrics; taal: Taal }) {
  const { t } = useTranslation()
  return (
    <ul className="grid gap-x-12 lg:grid-cols-3">
      {m.succescriteria.filter((c) => c.taal === taal).map((c) => (
        <li key={c.sleutel} className="flex gap-4 border-b border-lijn py-5">
          <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full ${c.behaald ? 'bg-goed-vlak text-goed' : 'bg-fout-vlak text-fout'}`}>
            {c.behaald ? <Check size={18} aria-hidden /> : <X size={18} aria-hidden />}
          </span>
          <div>
            <p className="font-bold">{t(`insights.eisen.${c.sleutel}.naam`)}</p>
            <p className="mt-0.5">
              <strong>{procent(c.waarde, 1)}</strong>, {t(c.behaald ? 'insights.eisen.behaald' : 'insights.eisen.nietBehaald', { eis: procent(c.eis) })}
            </p>
            <p className="mt-0.5 text-sm text-inkt-zacht">{t(`insights.eisen.${c.sleutel}.uitleg`, { goed: c.goed, aantal: c.aantal, goedAlle: c.goed_alle, aantalAlle: c.aantal_alle })}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

type Keuze = Taal | 'alle'

function TaalFilter({ keuze, kies }: { keuze: Keuze; kies: (k: Keuze) => void }) {
  const { t } = useTranslation()
  return (
    <div role="group" aria-label={t('insights.filter')} className="flex w-fit gap-1 rounded-full bg-zacht p-1.5">
      {(['alle', ...TALEN] as const).map((k) => (
        <button
          key={k}
          type="button"
          aria-pressed={keuze === k}
          onClick={() => kies(k)}
          className={`min-h-10 rounded-full px-3 text-sm sm:px-5 font-bold transition ${keuze === k ? 'bg-kaart text-accent shadow-sm' : 'text-inkt-zacht hover:text-accent'}`}
        >
          {k === 'alle' ? t('insights.beideTalen') : t(`taal.${k}`)}
        </button>
      ))}
    </div>
  )
}

const UITKOMST = { buiten_onderwerp: 'insights.buiten.herkend', onbekend: 'insights.doorverwezen' } as const

/** Onbekende vragen: geen SWM-antwoord geven is hier goed. */
function Buiten({ m, taal }: { m: Metrics; taal: Taal }) {
  const { t } = useTranslation()
  return (
    <ul>
      {m.buiten_onderwerp.filter((b) => b.taal === taal).map((b) => (
        <li key={b.vraag} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-b border-lijn py-3 sm:flex-nowrap">
          <span lang={taal}>{b.vraag}</span>
          <span className={`flex shrink-0 items-center gap-1.5 text-sm font-bold ${b.beantwoord ? 'text-fout' : 'text-goed'}`}>
            {!b.beantwoord ? <Check size={16} aria-hidden /> : <X size={16} aria-hidden />}
            {b.uitkomst === 'buiten_onderwerp' || b.uitkomst === 'onbekend' ? t(UITKOMST[b.uitkomst]) : t('insights.buiten.toch', { kans: procent(b.confidence) })}
          </span>
        </li>
      ))}
    </ul>
  )
}

function Reacties({ m }: { m: Metrics }) {
  const { t } = useTranslation()
  const { klein } = useIntentNaam()
  const { praktijk: p, onduidelijk, praktijkvragen } = m.categorieen
  const fout = praktijkvragen.filter((v) => v.verwacht !== 'onduidelijk' && v.verwacht !== v.uitkomst)
  const reactie = (u: Uitkomst) => (u === 'buiten_onderwerp' || u === 'onbekend' ? t(UITKOMST[u]) : t('insights.reacties.antwoordOver', { intent: klein(u) }))
  const van = (deel: number) => t('insights.van', { deel, totaal: onduidelijk.aantal })
  return (
    <div className="grid gap-14 lg:grid-cols-[1.45fr_1fr]">
      <div className="min-w-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left">
            <caption className="mb-3 text-left text-sm text-inkt-zacht">{t('insights.reacties.tabel')}</caption>
            <thead className="text-sm text-inkt-zacht">
              <tr className="border-b border-lijn-sterk">
                <th scope="col" className="py-3 font-semibold">{t('insights.reacties.soort')}</th>
                {[...p.matrix.kolommen.map((k) => t(`insights.reacties.${k}`)), 'Precision', 'Recall', 'F1-score'].map((k) => (
                  <th key={k} scope="col" className="py-3 pl-4 text-right font-semibold">{k}</th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {p.per_categorie.map((c, i) => (
                <tr key={c.categorie} className="border-b border-lijn">
                  <th scope="row" className="py-3.5 font-bold">{t(`insights.reacties.${c.categorie}`)}</th>
                  {p.matrix.waarden[i]!.map((x, j) => <td key={j} className={`text-right ${i === j ? 'font-bold' : ''}`}>{x}</td>)}
                  {[c.precision, c.recall, c.f1].map((x, j) => <td key={j} className="text-right">{procent(x, 1)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details className="mt-4">
          <summary className="w-fit cursor-pointer py-2 font-bold text-accent">{t('insights.reacties.toon', { count: fout.length })}</summary>
          <ul className="mt-2">
            {fout.map((v) => (
              <li key={v.vraag} className="flex flex-wrap justify-between gap-x-6 border-b border-lijn py-3">
                <span lang={v.taal}>{v.vraag}</span>
                <span className="text-sm font-bold">{reactie(v.uitkomst)}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>
      <Rijen rijen={[
        [t('insights.reacties.juist'), procent(p.accuracy, 1)],
        [t('insights.reacties.onterecht'), p.onterecht_doorverwezen],
        [t('insights.reacties.offAlsSwm'), p.off_topic_als_swm],
        [t('insights.reacties.swmAlsOff'), p.swm_als_off_topic],
        [t('insights.reacties.onduidelijkDoor'), van(onduidelijk.doorverwezen)],
        [t('insights.reacties.onduidelijkOff'), van(onduidelijk.off_topic)],
      ]} />
    </div>
  )
}

function Rijen({ rijen, className = '' }: { rijen: [string, ReactNode][]; className?: string }) {
  return (
    <dl className={className}>
      {rijen.map(([naam, waarde]) => (
        <div key={naam} className="flex justify-between gap-6 border-b border-lijn py-3">
          <dt className="text-inkt-zacht">{naam}</dt>
          <dd className={`text-right font-bold ${String(waarde).length < 16 ? 'shrink-0' : ''}`}>{waarde}</dd>
        </div>
      ))}
    </dl>
  )
}

function Matrix({ m }: { m: Pick<Meting, 'confusion_matrix'> }) {
  const { t } = useTranslation()
  const { naam, klein } = useIntentNaam()
  const { labels, matrix } = m.confusion_matrix
  const [actief, zetActief] = useState<[number, number] | null>(null)
  const max = Math.max(...matrix.flat(), 1)
  const [r, k] = actief ?? [-1, -1]
  const n = matrix[r]?.[k]
  const fouten = matrix.flatMap((rij, i) => rij.flatMap((x, j) => (i !== j && x ? [{ i: labels[i]!, j: labels[j]!, x }] : [])))
  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <table className="w-full min-w-[38rem] table-fixed border-separate border-spacing-[2px] text-center">
          <caption className="sr-only">{t('insights.matrix.omschrijving')}</caption>
          <thead>
            <tr>
              <td className="w-36" />
              <th colSpan={labels.length} scope="colgroup" className="pb-2 text-sm font-semibold text-inkt-zacht">{t('insights.matrix.voorspeld')}</th>
            </tr>
            <tr>
              <th className="pr-3 text-right text-sm font-semibold text-inkt-zacht">{t('insights.matrix.werkelijk')}</th>
              {labels.map((l) => <th key={l} scope="col" className="px-1 pb-2 align-bottom text-xs font-bold">{naam(l)}</th>)}
            </tr>
          </thead>
          <tbody>
            {matrix.map((rij, i) => (
              <tr key={labels[i]}>
                <th scope="row" className="pr-3 text-right text-sm font-bold">{naam(labels[i]!)}</th>
                {rij.map((x, j) => (
                  <td
                    key={j}
                    tabIndex={0}
                    onMouseEnter={() => zetActief([i, j])}
                    onMouseLeave={() => zetActief(null)}
                    onFocus={() => zetActief([i, j])}
                    onBlur={() => zetActief(null)}
                    className="h-14 rounded-md text-lg font-bold transition hover:brightness-95"
                    style={{
                      background: `color-mix(in oklab, var(--color-matrix) ${x ? 18 + (x / max) * 82 : 0}%, var(--color-zacht))`,
                      color: x / max > 0.45 ? '#fff' : x ? 'var(--color-inkt)' : 'var(--color-inkt-zacht)',
                    }}
                  >
                    {x}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 min-h-12 leading-relaxed text-inkt-zacht" aria-live="polite">
        {n !== undefined
          ? n === 0
            ? t('insights.matrix.geen', { werkelijk: klein(labels[r]!), voorspeld: klein(labels[k]!) })
            : t(r === k ? 'insights.matrix.goed' : 'insights.matrix.fout', { count: n, werkelijk: klein(labels[r]!), voorspeld: klein(labels[k]!) })
          : fouten.length
            ? t('insights.matrix.fouten', { lijst: fouten.map((f) => t('insights.matrix.foutItem', { aantal: f.x, werkelijk: klein(f.i), voorspeld: klein(f.j) })).join(', ') })
            : t('insights.matrix.geenFouten')}
      </p>
    </div>
  )
}

function PerIntent({ m }: { m: Pick<Meting, 'per_intent'> }) {
  const { t } = useTranslation()
  const { naam } = useIntentNaam()
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] text-left">
        <thead className="text-sm text-inkt-zacht">
          <tr className="border-b border-lijn-sterk">
            {['Intent', 'Precision', 'Recall', 'F1-score', 'False positives', 'False negatives', t('insights.testvragen')].map((k, i) => (
              <th key={k} scope="col" className={`py-3 font-semibold ${i ? 'pl-5 text-right' : ''}`}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {m.per_intent.map((p) => (
            <tr key={p.intent} className="border-b border-lijn">
              <th scope="row" className="py-3.5 font-bold">{naam(p.intent)}</th>
              {[procent(p.precision, 1), procent(p.recall, 1), procent(p.f1, 1), p.false_positives, p.false_negatives, p.aantal].map((x, i) => (
                <td key={i} className="text-right">{x}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Laatste({ laatste }: { laatste: Antwoord | null }) {
  const { t } = useTranslation()
  const { naam, klein } = useIntentNaam()
  const { zetDockOpen } = useChat()
  if (!laatste)
    return (
      <div className="rounded-3xl bg-zacht p-8">
        <p className="text-lg font-bold">{t('insights.laatste.leeg')}</p>
        <p className="mt-2 max-w-md text-inkt-zacht">{t('insights.laatste.leegUitleg')}</p>
        <button type="button" onClick={() => zetDockOpen(true)} className="knop mt-6 bg-swm-600 text-white hover:bg-swm-800">
          <MessageCircle size={18} aria-hidden /> {t('insights.laatste.vraag')}
        </button>
      </div>
    )
  return (
    <div className="rounded-3xl bg-zacht p-8" aria-live="polite">
      <p className="text-5xl font-extrabold tracking-tight">{procent(laatste.confidence, 1)}</p>
      <p className="mt-2 mb-7 text-inkt-zacht">
        {t('insights.laatste.zeker', { intent: klein(laatste.intent) })}{' '}
        {laatste.buiten_onderwerp
          ? t('insights.laatste.buiten', { kans: procent(laatste.kans_off_topic) })
          : !laatste.doorverwezen
            ? t('insights.laatste.beantwoord', { drempel: procent(laatste.drempel) })
            : laatste.confidence < laatste.drempel
              ? t('insights.laatste.onderDrempel', { drempel: procent(laatste.drempel) })
              : t('insights.laatste.twijfel', { kans: procent(laatste.kans_off_topic) })}{' '}
        {t('insights.laatste.taal', { taal: t(`taal.${laatste.taal}`) })}
      </p>
      <Staven
        key={JSON.stringify(laatste.kansen)}
        max={1}
        toon={(n) => procent(n, 1)}
        rijen={Object.entries(laatste.kansen).map(([i, waarde]) => ({ naam: naam(i as Intent), waarde }))}
      />
    </div>
  )
}

function DrempelGrafiek({ m }: { m: Metrics }) {
  const { t } = useTranslation()
  const as = { fontSize: 13, fill: 'var(--color-inkt-zacht)' }
  return (
    <>
      <div className="h-80" role="img" aria-label={t('insights.drempel.grafiek')}>
        <ResponsiveContainer>
          <LineChart data={m.training.drempel_analyse} margin={{ top: 28, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="var(--color-lijn)" vertical={false} />
            <XAxis dataKey="drempel" type="number" domain={[0.2, 0.9]} ticks={[0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]} tickFormatter={(n: number) => procent(n)} tick={as} stroke="var(--color-lijn-sterk)" />
            <YAxis domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={(n: number) => procent(n)} tick={as} axisLine={false} tickLine={false} width={52} />
            <Tooltip formatter={(n) => procent(Number(n), 1)} labelFormatter={(n) => t('insights.drempel.punt', { waarde: procent(Number(n)) })} contentStyle={{ borderRadius: 14, border: '1px solid var(--color-lijn)', background: 'var(--color-kaart)', color: 'var(--color-inkt)' }} itemStyle={{ color: 'var(--color-inkt)' }} />
            <Legend verticalAlign="bottom" formatter={(naam) => <span className="text-sm text-inkt">{naam}</span>} />
            <ReferenceLine x={m.drempel.waarde} stroke="var(--color-inkt-zacht)" strokeWidth={1.5} strokeDasharray="6 4" label={{ value: t('insights.drempel.nu', { waarde: procent(m.drempel.waarde) }), position: 'top', ...as }} />
            <Line name={t('insights.drempel.beantwoord')} dataKey="beantwoord" stroke="var(--color-grafiek-1)" strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: 'var(--color-vlak)', strokeWidth: 2 }} />
            <Line name={t('insights.drempel.correct')} dataKey="correct_van_beantwoord" stroke="var(--color-grafiek-2)" strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: 'var(--color-vlak)', strokeWidth: 2 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-4">
        <summary className="w-fit cursor-pointer py-2 font-bold text-accent">{t('insights.drempel.tabel')}</summary>
        <table className="mt-2 w-full max-w-lg text-right text-sm tabular-nums">
          <thead className="text-inkt-zacht"><tr><th className="py-2 text-left">{t('insights.drempel.naam')}</th><th>{t('insights.drempel.beantwoord')}</th><th>{t('insights.drempel.correct')}</th></tr></thead>
          <tbody>
            {m.training.drempel_analyse.map((d) => (
              <tr key={d.drempel} className="border-t border-lijn">
                <td className="py-2 text-left">{procent(d.drempel)}</td>
                <td>{procent(d.beantwoord, 1)}</td>
                <td>{d.correct_van_beantwoord === null ? t('insights.drempel.geen') : procent(d.correct_van_beantwoord, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  )
}

function Inhoud({ m }: { m: Metrics }) {
  const { t } = useTranslation()
  const { naam } = useIntentNaam()
  const { laatste } = useChat()
  const [keuze, kies] = useState<Keuze>('alle')
  const { training, dataset: d, begroeting: b, eigen_vragen: eigen, taalherkenning: herkenning } = m
  const { tfidf, cross_validation: cv } = training
  const meting = keuze === 'alle' ? m : m.per_taal[keuze]
  const van = (deel: number | string, totaal: number) => t('insights.van', { deel, totaal })
  return (
    <div className="kader grid grid-cols-[minmax(0,1fr)] gap-20 py-16 sm:gap-28 sm:py-24">
      <Blok titel={t('insights.eisen.kop')} uitleg={t('insights.eisen.uitleg')}>
        <h3 className="text-lg font-bold text-accent">{t('insights.eisen.nl')}</h3>
        <Criteria m={m} taal="nl" />
        <h3 className="mt-10 text-lg font-bold text-accent">{t('insights.eisen.en')}</h3>
        <Criteria m={m} taal="en" />
        <p className="mt-8 max-w-3xl leading-relaxed text-inkt-zacht">
          <Trans
            i18nKey="insights.eisen.extra"
            values={{
              aantal: eigen.water.aantal, accuracy: procent(eigen.water.accuracy, 1),
              nlGoed: m.aanvulling.nl.goed, nlAantal: m.aanvulling.nl.aantal, enGoed: m.aanvulling.en.goed, enAantal: m.aanvulling.en.aantal,
            }}
            components={{ 1: <strong className="text-inkt" /> }}
          />
        </p>
      </Blok>

      <div>
        <TaalFilter keuze={keuze} kies={kies} />
        <div className="mt-10 grid gap-14 lg:grid-cols-[1.45fr_1fr]">
          <Blok titel="Confusion matrix" uitleg={t('insights.matrix.uitleg')}>
            <Matrix key={keuze} m={meting} />
          </Blok>
          <Blok titel={t('insights.fouten.kop')} uitleg={t('insights.fouten.uitleg')}>
            <dl className="grid gap-7">
              <div className="border-l-4 border-swm-600 pl-5">
                <dt className="text-lg font-bold">False positive</dt>
                <dd className="mt-1 leading-relaxed text-inkt-zacht">{t('insights.fouten.fp')}</dd>
              </div>
              <div className="border-l-4 border-aqua-500 pl-5">
                <dt className="text-lg font-bold">False negative</dt>
                <dd className="mt-1 leading-relaxed text-inkt-zacht">{t('insights.fouten.fn')}</dd>
              </div>
            </dl>
          </Blok>
        </div>
        <Blok className="mt-16" titel={t('insights.perIntent.kop')} uitleg={t('insights.perIntent.uitleg')}>
          <PerIntent m={meting} />
        </Blok>
      </div>

      <div className="grid gap-14 lg:grid-cols-2">
        <Blok titel={t('insights.laatste.kop')} uitleg={t('insights.laatste.uitleg')}><Laatste laatste={laatste} /></Blok>
        <Blok
          titel={t('insights.dataset.kop')}
          uitleg={t('insights.dataset.uitleg', {
            totaal: d.totaal, officieel: d.per_bron.officieel, engels: d.per_bron.engels, begroeting: d.per_bron.begroeting,
            aanvulling: d.per_bron.aanvulling, buiten: d.per_bron.buiten_onderwerp,
          })}
        >
          <Staven
            max={Math.max(...Object.values(d.verdeling))}
            toon={String}
            rijen={Object.entries(d.verdeling).map(([i, waarde]) => ({ naam: naam(i as Intent), waarde }))}
          />
        </Blok>
      </div>

      <Blok titel={t('insights.talen.kop')} uitleg={t('insights.talen.uitleg')}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left">
            <thead className="text-sm text-inkt-zacht">
              <tr className="border-b border-lijn-sterk">
                {([
                  'insights.taal', 'insights.talen.training', 'insights.testvragen', 'insights.talen.accuracy', 'insights.talen.herkend', 'insights.talen.juist',
                ] as const).map((k, i) => (
                  <th key={k} scope="col" className={`py-3 font-semibold ${i ? 'pl-5 text-right' : ''}`}>{t(k)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {TALEN.map((k) => (
                <tr key={k} className="border-b border-lijn">
                  <th scope="row" className="py-3.5 font-bold">{t(`taal.${k}`)}</th>
                  <td className="text-right">{training.train_per_taal[k]}</td>
                  <td className="text-right">{training.test_per_taal[k]}</td>
                  <td className="text-right">{procent(m.per_taal[k].water.accuracy, 1)}</td>
                  <td className="text-right">{van(herkenning[k].herkend, herkenning[k].aantal)}</td>
                  <td className="text-right">{van(herkenning[k].antwoord_in_juiste_taal, herkenning[k].aantal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details className="mt-6">
          <summary className="w-fit cursor-pointer py-2 font-bold text-accent">
            {t('insights.talen.gemengd', { goed: m.gemengd.filter((g) => g.voorspeld === g.intent).length, aantal: m.gemengd.length })}
          </summary>
          <ul className="mt-2">
            {m.gemengd.map((g) => (
              <li key={g.vraag} className="flex flex-wrap justify-between gap-x-6 border-b border-lijn py-3">
                <span>{g.vraag}</span>
                <span className="text-sm font-bold">
                  {t('insights.talen.gemengdRegel', { intent: naam(g.voorspeld), kans: procent(g.confidence), taal: t(`taal.${g.antwoordtaal}`) })}
                </span>
              </li>
            ))}
          </ul>
        </details>
      </Blok>

      <Blok titel={t('insights.drempel.kop')} uitleg={t('insights.drempel.uitleg')}>
        <DrempelGrafiek m={m} />
        <p className="mt-5 text-inkt-zacht">
          {t('insights.drempel.samenvatting', {
            drempel: procent(m.drempel.waarde), beantwoord: m.drempel.test_beantwoord, aantal: training.test_aantal,
            correct: m.drempel.test_correct_van_beantwoord, doorverwezen: m.drempel.test_doorverwezen, offTopic: m.drempel.test_off_topic,
          })}
        </p>
      </Blok>

      <Blok titel={t('insights.buiten.kop')} uitleg={t('insights.buiten.uitleg')}>
        <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
          {TALEN.map((k) => (
            <div key={k}>
              <h3 className="mb-2 text-lg font-bold text-accent">{t(`taal.${k}`)}</h3>
              <Buiten m={m} taal={k} />
            </div>
          ))}
        </div>
      </Blok>

      <Blok titel={t('insights.reacties.kop')} uitleg={t('insights.reacties.uitleg', { aantal: m.categorieen.praktijk.aantal })}>
        <Reacties m={m} />
      </Blok>

      <div className="grid gap-14 lg:grid-cols-2">
        <Blok titel={t('insights.begroetingen.kop')} uitleg={t('insights.begroetingen.uitleg')}>
          <Rijen rijen={[
            [t('insights.begroetingen.herkend'), van(procent(b.recall, 1), b.aantal)],
            [t('insights.begroetingen.zeker'), van(b.beantwoord, b.aantal)],
            [t('insights.begroetingen.alsWater'), b.gezien_als_water],
            [t('insights.begroetingen.metWater'), van(b.met_watervraag.goed, b.met_watervraag.aantal)],
            [t('insights.begroetingen.alleenGroet'), b.met_watervraag.beantwoord_als_begroeting],
            [t('insights.begroetingen.alles'), procent(m.accuracy, 1)],
          ]} />
        </Blok>
        <Blok titel={t('insights.model.kop')} uitleg={t('insights.model.uitleg', { aantal: cv.aantal_configuraties, gelijk: cv.aantal_gelijkwaardig })}>
          <Rijen rijen={[
            [t('insights.model.algoritme'), `${training.algoritme} (C = ${training.C})`],
            [t('insights.model.tekst'), 'TF-IDF'],
            [t('insights.model.eenheid'), t(tfidf.analyzer === 'word' ? 'insights.model.woorden' : 'insights.model.stukjes', { van: tfidf.ngram_range[0], tot: tfidf.ngram_range[1], analyzer: tfidf.analyzer })],
            [t('insights.model.f1Woorden'), procent(training.beste_per_analyzer.word, 1)],
            [t('insights.model.f1Stukjes'), procent(training.beste_per_analyzer.char_wb, 1)],
            [t('insights.model.kenmerken'), getal(tfidf.aantal_kenmerken)],
            [t('insights.drempel.naam'), procent(m.drempel.waarde)],
            ['Random state', training.random_state],
            ['Cross-validation', `${procent(cv.accuracy, 1)} accuracy (± ${procent(cv.accuracy_spreiding, 1)})`],
          ]} />
        </Blok>
      </div>
    </div>
  )
}

export function Insights() {
  const { t } = useTranslation()
  const { data: m, fout, opnieuw } = useMetrics()
  return (
    <>
      <section className="donker relative overflow-hidden bg-linear-to-br from-swm-950 via-swm-900 to-swm-700 pt-32 pb-32 text-white sm:pb-40">
        <div className="kader grid items-center gap-14 lg:grid-cols-2">
          <div>
            <h1 className="text-5xl font-extrabold tracking-[-0.03em] sm:text-7xl">Model Insights</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-swm-100">
              {t('insights.intro')}
            </p>
            {m && (
              <dl className="mt-10 flex flex-wrap gap-x-12 gap-y-6">
                {([['Precision', m.precision], ['Recall', m.recall], ['F1-score', m.f1]] as const).map(([naam, n]) => (
                  <div key={naam} className="flex flex-col-reverse">
                    <dt className="text-swm-100">{naam}</dt>
                    <dd className="text-4xl font-bold">{procent(n, 1)}</dd>
                  </div>
                ))}
              </dl>
            )}
            {m && <p className="mt-4 text-sm text-swm-100">{t('insights.gemiddeld')}</p>}
          </div>
          {m && (
            <div className="text-center">
              <div className="flex justify-center gap-5">
                {TALEN.map((k) => <Peilglas key={k} naam={t(`taal.${k}`)} waarde={m.per_taal[k].water.accuracy} />)}
              </div>
              <p className="mt-6 text-swm-100">{t('insights.accuracyWater')}</p>
            </div>
          )}
        </div>
        <Golven />
      </section>
      {m ? <Inhoud m={m} /> : fout ? (
        <div role="alert" className="kader py-24 text-center">
          <p className="text-2xl font-bold">{t('insights.nietBeschikbaar')}</p>
          <p className="mx-auto mt-3 max-w-md text-inkt-zacht">{t(`insights.${fout}`)}</p>
          <button type="button" onClick={opnieuw} className="knop mt-8 bg-swm-600 text-white hover:bg-swm-800"><RefreshCw size={18} aria-hidden /> {t('algemeen.opnieuw')}</button>
        </div>
      ) : (
        <div role="status" className="kader grid gap-5 py-24">
          <span className="sr-only">{t('insights.laden')}</span>
          {[60, 100, 85].map((w) => <div key={w} className="h-10 animate-pulse rounded-2xl bg-lijn" style={{ width: `${w}%` }} />)}
        </div>
      )}
    </>
  )
}
