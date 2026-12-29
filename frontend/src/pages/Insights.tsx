import { motion } from 'framer-motion'
import { Check, MessageCircle, RefreshCw, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useChat } from '../chat/context'
import { Golf, Golven } from '../components/Golven'
import { Verschijn } from '../components/Verschijn'
import type { Taal } from '../chat/teksten'
import { ApiFout, haalMetrics, INTENT_NAAM, procent, type Antwoord, type Intent, type Meting, type Metrics, type Uitkomst } from '../lib/api'

const BLAUW = '#0066b0'
const AQUA = '#12a5a0'
const TAAL_NAAM: Record<Taal, string> = { nl: 'Nederlands', en: 'Engels' }
const TALEN = ['nl', 'en'] as const

function useMetrics() {
  const [poging, zetPoging] = useState(0)
  const [staat, zetStaat] = useState<{ data?: Metrics; fout?: string }>({})
  useEffect(() => {
    const c = new AbortController()
    haalMetrics(c.signal).then(
      (data) => zetStaat({ data }),
      (e: unknown) => !c.signal.aborted && zetStaat({ fout: e instanceof ApiFout ? e.message : 'Er ging iets mis.' }),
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
              className="block h-4 rounded-r-[4px] bg-swm-600"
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
  return (
    <ul className="grid gap-x-12 lg:grid-cols-3">
      {m.succescriteria.filter((c) => c.taal === taal).map((c) => (
        <li key={c.naam} className="flex gap-4 border-b border-swm-100 py-5">
          <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full ${c.behaald ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
            {c.behaald ? <Check size={18} aria-hidden /> : <X size={18} aria-hidden />}
          </span>
          <div>
            <p className="font-bold">{c.naam}</p>
            <p className="mt-0.5">
              <strong>{procent(c.waarde, 1)}</strong>, eis minimaal {procent(c.eis)}: {c.behaald ? 'behaald' : 'niet behaald'}
            </p>
            <p className="mt-0.5 text-sm text-inkt-zacht">{c.toelichting}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}

type Keuze = Taal | 'alle'

function TaalFilter({ keuze, kies }: { keuze: Keuze; kies: (k: Keuze) => void }) {
  return (
    <div role="group" aria-label="Taal van de testvragen" className="flex w-fit gap-1 rounded-full bg-swm-50 p-1.5">
      {(['alle', ...TALEN] as const).map((k) => (
        <button
          key={k}
          type="button"
          aria-pressed={keuze === k}
          onClick={() => kies(k)}
          className={`min-h-10 rounded-full px-3 text-sm sm:px-5 font-bold transition ${keuze === k ? 'bg-white text-swm-700 shadow-sm' : 'text-inkt-zacht hover:text-swm-700'}`}
        >
          {k === 'alle' ? 'Beide talen' : TAAL_NAAM[k]}
        </button>
      ))}
    </div>
  )
}

const UITKOMST = { buiten_onderwerp: 'Herkend als off-topic', onbekend: 'Doorverwezen' }

/** Onbekende vragen: geen SWM-antwoord geven is hier goed. */
function Buiten({ m, taal }: { m: Metrics; taal: Taal }) {
  return (
    <ul>
      {m.buiten_onderwerp.filter((b) => b.taal === taal).map((b) => (
        <li key={b.vraag} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-b border-swm-100 py-3 sm:flex-nowrap">
          <span lang={taal}>{b.vraag}</span>
          <span className={`flex shrink-0 items-center gap-1.5 text-sm font-bold ${b.beantwoord ? 'text-red-800' : 'text-emerald-800'}`}>
            {!b.beantwoord ? <Check size={16} aria-hidden /> : <X size={16} aria-hidden />}
            {b.uitkomst === 'buiten_onderwerp' || b.uitkomst === 'onbekend' ? UITKOMST[b.uitkomst] : `Toch beantwoord (${procent(b.confidence)})`}
          </span>
        </li>
      ))}
    </ul>
  )
}

const CATEGORIE = { swm: 'SWM-vraag', begroeting: 'Begroeting', off_topic: 'Off-topic', doorverwezen: 'Doorverwezen' }

function Reacties({ m }: { m: Metrics }) {
  const { praktijk: p, onduidelijk, praktijkvragen } = m.categorieen
  const fout = praktijkvragen.filter((v) => v.verwacht !== 'onduidelijk' && v.verwacht !== v.uitkomst)
  const reactie = (u: Uitkomst) => (u in UITKOMST ? UITKOMST[u as keyof typeof UITKOMST] : `Antwoord over ${INTENT_NAAM[u as Intent].toLowerCase()}`)
  return (
    <div className="grid gap-14 lg:grid-cols-[1.45fr_1fr]">
      <div className="min-w-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left">
            <caption className="mb-3 text-left text-sm text-inkt-zacht">Rijen: de soort vraag. Kolommen: de reactie van de assistent.</caption>
            <thead className="text-sm text-inkt-zacht">
              <tr className="border-b border-swm-200">
                <th scope="col" className="py-3 font-semibold">Soort vraag</th>
                {[...p.matrix.kolommen.map((k) => CATEGORIE[k]), 'Precision', 'Recall', 'F1-score'].map((k) => (
                  <th key={k} scope="col" className="py-3 pl-4 text-right font-semibold">{k}</th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {p.per_categorie.map((c, i) => (
                <tr key={c.categorie} className="border-b border-swm-100">
                  <th scope="row" className="py-3.5 font-bold">{CATEGORIE[c.categorie]}</th>
                  {p.matrix.waarden[i]!.map((x, j) => <td key={j} className={`text-right ${i === j ? 'font-bold' : ''}`}>{x}</td>)}
                  {[c.precision, c.recall, c.f1].map((x, j) => <td key={j} className="text-right">{procent(x, 1)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details className="mt-4">
          <summary className="w-fit cursor-pointer py-2 font-bold text-swm-700">Toon de {fout.length} vragen met een andere reactie</summary>
          <ul className="mt-2">
            {fout.map((v) => (
              <li key={v.vraag} className="flex flex-wrap justify-between gap-x-6 border-b border-swm-100 py-3">
                <span lang={v.taal}>{v.vraag}</span>
                <span className="text-sm font-bold">{reactie(v.uitkomst)}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>
      <Rijen rijen={[
        ['Juiste soort reactie', procent(p.accuracy, 1)],
        ['Onterecht doorverwezen', p.onterecht_doorverwezen],
        ['Off-topic toch als SWM-vraag beantwoord', p.off_topic_als_swm],
        ['SWM-vraag gezien als off-topic', p.swm_als_off_topic],
        ['Onduidelijke vragen doorverwezen', `${onduidelijk.doorverwezen} van ${onduidelijk.aantal}`],
        ['Onduidelijke vragen gezien als off-topic', `${onduidelijk.off_topic} van ${onduidelijk.aantal}`],
      ]} />
    </div>
  )
}

function Rijen({ rijen, className = '' }: { rijen: [string, ReactNode][]; className?: string }) {
  return (
    <dl className={className}>
      {rijen.map(([naam, waarde]) => (
        <div key={naam} className="flex justify-between gap-6 border-b border-swm-100 py-3">
          <dt className="text-inkt-zacht">{naam}</dt>
          <dd className={`text-right font-bold ${String(waarde).length < 16 ? 'shrink-0' : ''}`}>{waarde}</dd>
        </div>
      ))}
    </dl>
  )
}

function Matrix({ m }: { m: Pick<Meting, 'confusion_matrix'> }) {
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
          <caption className="sr-only">Confusion matrix: rijen zijn de werkelijke intent, kolommen de voorspelde intent</caption>
          <thead>
            <tr>
              <td className="w-36" />
              <th colSpan={labels.length} scope="colgroup" className="pb-2 text-sm font-semibold text-inkt-zacht">Voorspeld door het model</th>
            </tr>
            <tr>
              <th className="pr-3 text-right text-sm font-semibold text-inkt-zacht">Werkelijk</th>
              {labels.map((l) => <th key={l} scope="col" className="px-1 pb-2 align-bottom text-xs font-bold">{INTENT_NAAM[l]}</th>)}
            </tr>
          </thead>
          <tbody>
            {matrix.map((rij, i) => (
              <tr key={labels[i]}>
                <th scope="row" className="pr-3 text-right text-sm font-bold">{INTENT_NAAM[labels[i]!]}</th>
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
                      background: `color-mix(in oklab, ${BLAUW} ${x ? 18 + (x / max) * 82 : 0}%, #eff8fe)`,
                      color: x / max > 0.45 ? '#fff' : x ? '#0c2740' : '#5b748a',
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
          ? `${n} ${n === 1 ? 'vraag' : 'vragen'} over ${INTENT_NAAM[labels[r]!].toLowerCase()} voorspeld als ${INTENT_NAAM[labels[k]!].toLowerCase()}${r === k ? ': goed' : n ? ': fout' : ''}.`
          : fouten.length
            ? `Fouten op de testset: ${fouten.map((f) => `${f.x}× ${INTENT_NAAM[f.i].toLowerCase()} gezien als ${INTENT_NAAM[f.j].toLowerCase()}`).join(', ')}.`
            : 'Geen fouten op de testset.'}
      </p>
    </div>
  )
}

function PerIntent({ m }: { m: Pick<Meting, 'per_intent'> }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] text-left">
        <thead className="text-sm text-inkt-zacht">
          <tr className="border-b border-swm-200">
            {['Intent', 'Precision', 'Recall', 'F1-score', 'False positives', 'False negatives', 'Testvragen'].map((k, i) => (
              <th key={k} scope="col" className={`py-3 font-semibold ${i ? 'pl-5 text-right' : ''}`}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {m.per_intent.map((p) => (
            <tr key={p.intent} className="border-b border-swm-100">
              <th scope="row" className="py-3.5 font-bold">{INTENT_NAAM[p.intent]}</th>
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
  const { zetDockOpen } = useChat()
  if (!laatste)
    return (
      <div className="rounded-3xl bg-swm-50 p-8">
        <p className="text-lg font-bold">Nog geen voorspelling</p>
        <p className="mt-2 max-w-md text-inkt-zacht">Stel een vraag aan de assistent. U ziet hier dan hoe zeker het model is van elk onderwerp.</p>
        <button type="button" onClick={() => zetDockOpen(true)} className="knop mt-6 bg-swm-600 text-white hover:bg-swm-800">
          <MessageCircle size={18} aria-hidden /> Stel een vraag
        </button>
      </div>
    )
  return (
    <div className="rounded-3xl bg-swm-50 p-8" aria-live="polite">
      <p className="text-5xl font-extrabold tracking-tight">{procent(laatste.confidence, 1)}</p>
      <p className="mt-2 mb-7 text-inkt-zacht">
        zeker van {INTENT_NAAM[laatste.intent].toLowerCase()}. {laatste.buiten_onderwerp
          ? `Een tweede model is ${procent(laatste.kans_off_topic)} zeker dat de vraag niet over SWM gaat, dus de assistent legt uit waarmee die wel kan helpen.`
          : laatste.doorverwezen
          ? laatste.confidence < laatste.drempel
            ? `Dat is lager dan de drempel van ${procent(laatste.drempel)}, dus de vraag is doorverwezen.`
            : `Een tweede model twijfelt of de vraag over SWM gaat (${procent(laatste.kans_off_topic)} van niet), dus de vraag is doorverwezen.`
          : `Dat haalt de drempel van ${procent(laatste.drempel)}, dus de assistent gaf antwoord.`}{' '}
        Taal van het antwoord: {TAAL_NAAM[laatste.taal]}.
      </p>
      <Staven
        key={JSON.stringify(laatste.kansen)}
        max={1}
        toon={(n) => procent(n, 1)}
        rijen={Object.entries(laatste.kansen).map(([i, waarde]) => ({ naam: INTENT_NAAM[i as Intent], waarde }))}
      />
    </div>
  )
}

function DrempelGrafiek({ m }: { m: Metrics }) {
  const as = { fontSize: 13, fill: '#48627a' }
  return (
    <>
      <div className="h-80" role="img" aria-label="Lijngrafiek: een hogere drempel geeft minder antwoorden, maar een groter deel daarvan is goed. De cijfers staan in de tabel hieronder.">
        <ResponsiveContainer>
          <LineChart data={m.training.drempel_analyse} margin={{ top: 28, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="#dfeaf3" vertical={false} />
            <XAxis dataKey="drempel" type="number" domain={[0.2, 0.9]} ticks={[0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]} tickFormatter={(n: number) => procent(n)} tick={as} stroke="#b9cddd" />
            <YAxis domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={(n: number) => procent(n)} tick={as} axisLine={false} tickLine={false} width={52} />
            <Tooltip formatter={(n) => procent(Number(n), 1)} labelFormatter={(n) => `Drempel ${procent(Number(n))}`} contentStyle={{ borderRadius: 14, border: '1px solid #d8ecfb', color: '#0c2740' }} itemStyle={{ color: '#0c2740' }} />
            <Legend verticalAlign="bottom" formatter={(t) => <span className="text-sm text-inkt">{t}</span>} />
            <ReferenceLine x={m.drempel.waarde} stroke="#48627a" strokeWidth={1.5} strokeDasharray="6 4" label={{ value: `Drempel nu: ${procent(m.drempel.waarde)}`, position: 'top', ...as }} />
            <Line name="Beantwoord" dataKey="beantwoord" stroke={BLAUW} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
            <Line name="Correct van de antwoorden" dataKey="correct_van_beantwoord" stroke={AQUA} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-4">
        <summary className="w-fit cursor-pointer py-2 font-bold text-swm-700">Toon als tabel</summary>
        <table className="mt-2 w-full max-w-lg text-right text-sm tabular-nums">
          <thead className="text-inkt-zacht"><tr><th className="py-2 text-left">Drempel</th><th>Beantwoord</th><th>Correct van de antwoorden</th></tr></thead>
          <tbody>
            {m.training.drempel_analyse.map((d) => (
              <tr key={d.drempel} className="border-t border-swm-100">
                <td className="py-2 text-left">{procent(d.drempel)}</td>
                <td>{procent(d.beantwoord, 1)}</td>
                <td>{d.correct_van_beantwoord === null ? 'geen antwoorden' : procent(d.correct_van_beantwoord, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  )
}

function Inhoud({ m }: { m: Metrics }) {
  const { laatste } = useChat()
  const [keuze, kies] = useState<Keuze>('alle')
  const { training: t, dataset: d, begroeting: b, eigen_vragen: eigen, taalherkenning: herkenning } = m
  const meting = keuze === 'alle' ? m : m.per_taal[keuze]
  const cv = t.cross_validation
  const goedGemengd = m.gemengd.filter((g) => g.voorspeld === g.intent).length
  return (
    <div className="kader grid grid-cols-[minmax(0,1fr)] gap-20 py-16 sm:gap-28 sm:py-24">
      <Blok titel="Halen we de eisen?" uitleg="Gemeten op vragen die het model tijdens het trainen niet heeft gezien. De testset is niet gebruikt om instellingen te kiezen.">
        <h3 className="text-lg font-bold text-swm-700">Nederlands: de officiële testvragen van de opdracht</h3>
        <Criteria m={m} taal="nl" />
        <h3 className="mt-10 text-lg font-bold text-swm-700">Engels: onze uitbreiding, langs dezelfde lat</h3>
        <Criteria m={m} taal="en" />
        <p className="mt-8 max-w-3xl leading-relaxed text-inkt-zacht">
          Extra controle: op {eigen.water.aantal} eigen Nederlandse vragen van de projectgroep, die niet meedoen in de training, is de
          accuracy <strong className="text-inkt">{procent(eigen.water.accuracy, 1)}</strong>. Van de later toegevoegde vragen is ook 20% apart
          gehouden: {TALEN.map((k) => `${TAAL_NAAM[k]} ${m.aanvulling[k].goed} van ${m.aanvulling[k].aantal} goed`).join(', ')}. Die tellen niet mee in de cijfers hierboven.
        </p>
      </Blok>

      <div>
        <TaalFilter keuze={keuze} kies={kies} />
        <div className="mt-10 grid gap-14 lg:grid-cols-[1.45fr_1fr]">
          <Blok titel="Confusion matrix" uitleg="Op de diagonaal staan de goede voorspellingen. Alles daarbuiten is een fout.">
            <Matrix key={keuze} m={meting} />
          </Blok>
          <Blok titel="Twee soorten fouten" uitleg="Voorbeeld voor de intent storing.">
            <dl className="grid gap-7">
              <div className="border-l-4 border-swm-600 pl-5">
                <dt className="text-lg font-bold">False positive</dt>
                <dd className="mt-1 leading-relaxed text-inkt-zacht">Het model zegt storing, maar de vraag gaat over iets anders. De klant krijgt een verkeerd antwoord. Veel hiervan verlaagt de precision.</dd>
              </div>
              <div className="border-l-4 border-aqua-500 pl-5">
                <dt className="text-lg font-bold">False negative</dt>
                <dd className="mt-1 leading-relaxed text-inkt-zacht">De klant meldt een storing, maar het model herkent die niet. De melding wordt gemist. Veel hiervan verlaagt de recall. Daarom is de eis voor recall bij storing het strengst.</dd>
              </div>
            </dl>
          </Blok>
        </div>
        <Blok className="mt-16" titel="Resultaat per intent" uitleg="De eerste vijf intents zijn verplicht in de opdracht. Begroeting is onze aanvulling.">
          <PerIntent m={meting} />
        </Blok>
      </div>

      <div className="grid gap-14 lg:grid-cols-2">
        <Blok titel="Laatste voorspelling" uitleg="De kansen van uw laatste vraag, rechtstreeks uit predict_proba."><Laatste laatste={laatste} /></Blok>
        <Blok titel="De dataset" uitleg={`${d.totaal} vragen: ${d.per_bron.officieel} officiële, ${d.per_bron.engels} eigen Engelse, ${d.per_bron.begroeting} eigen begroetingen, ${d.per_bron.aanvulling} eigen aanvullingen en ${d.per_bron.buiten_onderwerp} vragen die niet over SWM gaan. Dat is weinig, dus één fout telt zwaar mee in de percentages. Het zijn oefenvragen, geen echte klantvragen.`}>
          <Staven
            max={Math.max(...Object.values(d.verdeling))}
            toon={String}
            rijen={Object.entries(d.verdeling).map(([i, waarde]) => ({ naam: INTENT_NAAM[i as Intent], waarde }))}
          />
        </Blok>
      </div>

      <Blok titel="Twee talen, één model" uitleg="Hetzelfde model leert Nederlandse en Engelse vragen; er wordt niets vertaald. Een tweede, klein model herkent de taal voor het antwoord. Sranan Tongo telt mee als Nederlands.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left">
            <thead className="text-sm text-inkt-zacht">
              <tr className="border-b border-swm-200">
                {['Taal', 'Trainingsvragen', 'Testvragen', 'Accuracy, vijf waterintents', 'Taal herkend', 'Antwoord in juiste taal'].map((k, i) => (
                  <th key={k} scope="col" className={`py-3 font-semibold ${i ? 'pl-5 text-right' : ''}`}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {TALEN.map((k) => (
                <tr key={k} className="border-b border-swm-100">
                  <th scope="row" className="py-3.5 font-bold">{TAAL_NAAM[k]}</th>
                  <td className="text-right">{t.train_per_taal[k]}</td>
                  <td className="text-right">{t.test_per_taal[k]}</td>
                  <td className="text-right">{procent(m.per_taal[k].water.accuracy, 1)}</td>
                  <td className="text-right">{herkenning[k].herkend} van {herkenning[k].aantal}</td>
                  <td className="text-right">{herkenning[k].antwoord_in_juiste_taal} van {herkenning[k].aantal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details className="mt-6">
          <summary className="w-fit cursor-pointer py-2 font-bold text-swm-700">
            Vragen met beide talen door elkaar: {goedGemengd} van {m.gemengd.length} goed
          </summary>
          <ul className="mt-2">
            {m.gemengd.map((g) => (
              <li key={g.vraag} className="flex flex-wrap justify-between gap-x-6 border-b border-swm-100 py-3">
                <span>{g.vraag}</span>
                <span className="text-sm font-bold">{INTENT_NAAM[g.voorspeld]} ({procent(g.confidence)}), antwoord in het {TAAL_NAAM[g.antwoordtaal]}</span>
              </li>
            ))}
          </ul>
        </details>
      </Blok>

      <Blok titel="Wat doet de drempel?" uitleg="Bij een hogere drempel verwijst de assistent vaker door, maar zijn de gegeven antwoorden vaker goed. Gemeten met cross-validation op de trainingsdata.">
        <DrempelGrafiek m={m} />
        <p className="mt-5 text-inkt-zacht">
          Op de testset geeft de assistent bij {procent(m.drempel.waarde)} antwoord op {m.drempel.test_beantwoord} van de {t.test_aantal} vragen;
          daarvan zijn er {m.drempel.test_correct_van_beantwoord} goed. Van de andere worden er {m.drempel.test_doorverwezen} doorverwezen en {m.drempel.test_off_topic} als off-topic gezien.
        </p>
      </Blok>

      <Blok titel="Vragen buiten het onderwerp" uitleg="Deze vragen gaan niet over water en zijn niet gebruikt om te trainen. Herkent een tweede model dat de vraag niet over SWM gaat, dan legt de assistent uit waarmee die wel kan helpen. Bij twijfel verwijst de assistent door.">
        <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
          {TALEN.map((k) => (
            <div key={k}>
              <h3 className="mb-2 text-lg font-bold text-swm-700">{TAAL_NAAM[k]}</h3>
              <Buiten m={m} taal={k} />
            </div>
          ))}
        </div>
      </Blok>

      <Blok titel="Krijgt elke vraag de juiste soort reactie?" uitleg={`Een aparte praktijktest met ${m.categorieen.praktijk.aantal} zelfgeschreven vragen in het Nederlands en Engels, die niet zijn gebruikt om te trainen.`}>
        <Reacties m={m} />
      </Blok>

      <div className="grid gap-14 lg:grid-cols-2">
        <Blok titel="Begroetingen" uitleg="Het model leert begroetingen op dezelfde manier als de andere intents. Ze tellen niet mee voor de eisen.">
          <Rijen rijen={[
            ['Begroetingen herkend in de testset', `${procent(b.recall, 1)} van ${b.aantal}`],
            ['Zeker genoeg om te antwoorden', `${b.beantwoord} van ${b.aantal}`],
            ['Begroetingen gezien als watervraag', b.gezien_als_water],
            ['Watervraag met “Hallo” of “Hello” ervoor: goede intent', `${b.met_watervraag.goed} van ${b.met_watervraag.aantal}`],
            ['Watervraag met groet: alleen teruggegroet', b.met_watervraag.beantwoord_als_begroeting],
            ['Accuracy over alle zes intents en beide talen', procent(m.accuracy, 1)],
          ]} />
        </Blok>
        <Blok titel="Zo is het model ingesteld" uitleg={`Van ${cv.aantal_configuraties} combinaties scoorden er ${cv.aantal_gelijkwaardig} vrijwel gelijk bij cross-validation. Daaruit is de beste balans gekozen tussen goed antwoorden en onbekende onderwerpen weigeren.`}>
          <Rijen rijen={[
            ['Algoritme', `${t.algoritme} (C = ${t.C})`],
            ['Tekst naar getallen', 'TF-IDF'],
            ['Eenheid', `${t.tfidf.analyzer === 'word' ? 'Woorden' : 'Stukjes van woorden'}, ${t.tfidf.ngram_range.join(' tot ')} ${t.tfidf.analyzer === 'word' ? 'woorden' : 'tekens'} (${t.tfidf.analyzer})`],
            ['Beste F1 met hele woorden', procent(t.beste_per_analyzer.word, 1)],
            ['Beste F1 met stukjes van woorden', procent(t.beste_per_analyzer.char_wb, 1)],
            ['Aantal kenmerken', t.tfidf.aantal_kenmerken.toLocaleString('nl-NL')],
            ['Drempel', procent(m.drempel.waarde)],
            ['Random state', t.random_state],
            ['Cross-validation', `${procent(cv.accuracy, 1)} accuracy (± ${procent(cv.accuracy_spreiding, 1)})`],
          ]} />
        </Blok>
      </div>
    </div>
  )
}

export function Insights() {
  const { data: m, fout, opnieuw } = useMetrics()
  return (
    <>
      <section className="donker relative overflow-hidden bg-linear-to-br from-swm-950 via-swm-900 to-swm-700 pt-32 pb-32 text-white sm:pb-40">
        <div className="kader grid items-center gap-14 lg:grid-cols-2">
          <div>
            <h1 className="text-5xl font-extrabold tracking-[-0.03em] sm:text-7xl">Model Insights</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-swm-100">
              Hoe goed begrijpt de waterassistent uw vraag? Deze cijfers komen rechtstreeks uit de Python-backend en gaan over het model dat nu antwoordt.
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
            {m && <p className="mt-4 text-sm text-swm-100">Gemiddeld over alle zes intents en beide talen</p>}
          </div>
          {m && (
            <div className="text-center">
              <div className="flex justify-center gap-5">
                {TALEN.map((k) => <Peilglas key={k} naam={TAAL_NAAM[k]} waarde={m.per_taal[k].water.accuracy} />)}
              </div>
              <p className="mt-6 text-swm-100">Accuracy op de vijf waterintents</p>
            </div>
          )}
        </div>
        <Golven />
      </section>
      {m ? <Inhoud m={m} /> : fout ? (
        <div role="alert" className="kader py-24 text-center">
          <p className="text-2xl font-bold">De cijfers zijn niet beschikbaar</p>
          <p className="mx-auto mt-3 max-w-md text-inkt-zacht">{fout}</p>
          <button type="button" onClick={opnieuw} className="knop mt-8 bg-swm-600 text-white hover:bg-swm-800"><RefreshCw size={18} aria-hidden /> Opnieuw proberen</button>
        </div>
      ) : (
        <div role="status" className="kader grid gap-5 py-24">
          <span className="sr-only">Cijfers laden</span>
          {[60, 100, 85].map((w) => <div key={w} className="h-10 animate-pulse rounded-2xl bg-swm-100" style={{ width: `${w}%` }} />)}
        </div>
      )}
    </>
  )
}
