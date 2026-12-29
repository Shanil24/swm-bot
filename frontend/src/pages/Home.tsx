import { motion } from 'framer-motion'
import {
  ArrowRight, Clock, Droplets, ExternalLink, Gauge, HousePlus, Mail, MapPin, MessageCircle, Phone, Plus,
  ReceiptText, Truck, TriangleAlert, UserRoundCheck, Zap,
} from 'lucide-react'
import { useEffect, useRef, type RefObject } from 'react'
import { ChatPanel } from '../chat/ChatPanel'
import { gaNaarChat, HERO_INVOER, useChat } from '../chat/context'
import { Glasdruppel } from '../components/Glasdruppel'
import { Golf, Golven } from '../components/Golven'
import { Verschijn } from '../components/Verschijn'

/** Meldt of een element in beeld is, zodat de zwevende chatknop dan plaats kan maken. */
function useInBeeld(ref: RefObject<HTMLElement | null>, meld: (zichtbaar: boolean) => void, threshold: number) {
  useEffect(() => {
    if (!ref.current) return
    const kijk = new IntersectionObserver(([e]) => meld(e?.isIntersecting ?? false), { threshold })
    kijk.observe(ref.current)
    return () => {
      kijk.disconnect()
      meld(false)
    }
  }, [ref, meld, threshold])
}

function Hero() {
  const { zetDockOpen, zetHeroZichtbaar } = useChat()
  const chat = useRef<HTMLDivElement>(null)
  useInBeeld(chat, zetHeroZichtbaar, 0.25)

  return (
    <section id="home" className="donker relative isolate overflow-hidden bg-swm-950 text-white">
      <img src="/images/hero-druppel.webp" alt="" fetchPriority="high" className="absolute inset-0 -z-20 size-full object-cover object-[45%_50%]" />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-swm-950/90 via-swm-950/55 to-swm-900/20" />
      <div aria-hidden className="absolute top-[58%] left-[46%] -z-10 hidden -translate-1/2 lg:block">
        {[0, 1.7, 3.4].map((s) => (
          <span key={s} className="absolute -top-28 -left-80 h-56 w-[40rem] animate-kring rounded-[50%] border-2 border-aqua-300/35" style={{ animationDelay: `${s}s` }} />
        ))}
      </div>
      <div className="kader grid items-center gap-12 pt-28 pb-28 lg:min-h-[54rem] lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pt-28 lg:pb-36">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
          <h1 className="text-[clamp(2.7rem,5.2vw,4.75rem)] leading-[1.02] font-extrabold tracking-[-0.035em]">
            Altijd antwoord. <span className="block text-aqua-300">Altijd dichtbij.</span>
          </h1>
          <p className="mt-7 max-w-lg text-lg leading-relaxed text-swm-50">
            Welkom bij de digitale waterassistent van SWM. Heeft u een vraag over uw waterrekening, meterstand of
            wateraansluiting? Onze AI-assistent helpt u direct verder.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <button type="button" onClick={() => gaNaarChat(zetDockOpen)} className="knop bg-white text-swm-700 hover:bg-aqua-300 hover:text-swm-950">
              Stel uw vraag <ArrowRight size={18} aria-hidden />
            </button>
            <a href="#diensten" className="knop bg-white/10 ring-1 ring-white/35 backdrop-blur-md ring-inset hover:bg-white/20">
              Ontdek onze diensten
            </a>
          </div>
        </motion.div>
        <motion.div
          ref={chat}
          id="chat"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="h-[37rem] max-h-[calc(100dvh-6rem)] min-h-[26rem] rounded-[2.25rem] bg-white/15 p-2 ring-1 ring-white/25 backdrop-blur-xl"
        >
          <ChatPanel invoerId={HERO_INVOER} />
        </motion.div>
      </div>
      <Golven />
    </section>
  )
}

const DIENSTEN = [
  { icoon: Gauge, titel: 'Meterstanden doorgeven', tekst: 'Lees uw watermeter af en geef de stand online door.', vraag: 'Hoe geef ik mijn meterstand door?', url: 'https://swm.sr/e-diensten/meterstanden-doorgeven/' },
  { icoon: ReceiptText, titel: 'Waterrekening en betalingen', tekst: 'Bekijk uw rekening en ontdek hoe u kunt betalen.', vraag: 'Hoe kan ik mijn waterrekening betalen?', url: 'https://swm.sr/betalen/' },
  { icoon: TriangleAlert, titel: 'Storingen melden', tekst: 'Geen water, lage druk of bruin water? Meld het direct.', vraag: 'Er komt geen water uit mijn kraan.', url: 'https://swm.sr/e-diensten/storing-doorgeven/' },
  { icoon: Truck, titel: 'Verhuizingen', tekst: 'Regel de overschrijving of opzegging van uw aansluiting.', vraag: 'Ik ga verhuizen. Wat moet ik doen?', url: 'https://swm.sr/e-diensten/overschrijving-doorgeven/' },
  { icoon: HousePlus, titel: 'Nieuwe wateraansluiting', tekst: 'Vraag water aan voor uw nieuwe woning of bedrijf.', vraag: 'Hoe vraag ik een nieuwe aansluiting aan?', url: 'https://swm.sr/e-diensten/aansluiting-aanvragen/' },
]

function Diensten() {
  const { stuur, bezig, zetDockOpen } = useChat()
  return (
    <section id="diensten" className="kader py-20 sm:py-28">
      <Verschijn className="max-w-2xl">
        <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Waar kunnen we u mee helpen?</h2>
        <p className="mt-5 text-lg text-inkt-zacht">Vraag het de assistent, of ga direct naar de juiste pagina van SWM.</p>
      </Verschijn>
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
        {DIENSTEN.map(({ icoon: Icoon, titel, tekst, vraag, url }, i) => (
          <Verschijn key={titel} wacht={i * 0.07} className={i < 2 ? 'lg:col-span-3' : 'lg:col-span-2'}>
            <article className="group relative isolate flex h-full flex-col overflow-hidden rounded-3xl bg-swm-50 p-7 transition duration-500 hover:-translate-y-1.5 hover:text-white hover:shadow-water">
              {/* Bij hover stijgt het water in de kaart. */}
              <div aria-hidden className="absolute inset-x-0 -bottom-8 -z-10 h-[calc(100%+4rem)] translate-y-full bg-linear-to-t from-swm-800 to-swm-600 transition duration-700 ease-out group-hover:translate-y-0">
                <Golf className="absolute -top-6 h-7 w-[200%] animate-golf fill-swm-600" />
              </div>
              <span className="grid size-14 place-items-center rounded-full bg-white text-swm-600 shadow-sm"><Icoon size={26} strokeWidth={1.9} aria-hidden /></span>
              <h3 className="mt-6 text-xl font-bold">{titel}</h3>
              <p className="mt-2 mb-6 leading-relaxed text-inkt-zacht transition group-hover:text-swm-50">{tekst}</p>
              <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2">
                <button
                  type="button"
                  disabled={bezig}
                  onClick={() => { zetDockOpen(true); stuur(vraag) }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-swm-600 px-5 text-sm font-bold text-white transition group-hover:bg-white group-hover:text-swm-700"
                >
                  <MessageCircle size={16} aria-hidden /> Vraag de assistent<span className="sr-only"> over {titel}</span>
                </button>
                <a href={url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-swm-700 underline-offset-4 transition group-hover:text-white hover:underline">
                  Naar swm.sr <ExternalLink size={14} aria-hidden /><span className="sr-only"> voor {titel}</span>
                </a>
              </div>
            </article>
          </Verschijn>
        ))}
      </div>
    </section>
  )
}

const STAPPEN = [
  { titel: 'Stel uw vraag', tekst: 'Typ uw vraag in uw eigen woorden. Een spelfout is geen probleem.' },
  { titel: 'Onze AI analyseert uw vraag', tekst: 'Het model berekent bij welk onderwerp uw vraag het beste past.' },
  { titel: 'U ontvangt direct een antwoord', tekst: 'Is het model niet zeker genoeg? Dan verwijst de assistent u door naar een medewerker.' },
]

function HoeWerktHet() {
  return (
    // Onder: 4rem plus de hoogte van de golf, zodat de ruimte boven en onder gelijk oogt.
    <section className="donker relative overflow-hidden bg-linear-to-b from-swm-900 to-swm-800 pt-16 pb-[7.5rem] text-white sm:pb-40">
      <div className="kader">
        <Verschijn><h2 className="text-center text-4xl font-extrabold tracking-tight sm:text-5xl">Zo stroomt uw vraag door</h2></Verschijn>
        <div className="relative mt-12">
          {/* Van het midden van de eerste tot het midden van de laatste cirkel (kolombreedte = (100% - 2 x gap) / 3). */}
          <div aria-hidden data-lijn className="absolute inset-x-[calc((100%-5rem)/6)] top-8 hidden h-0.5 -translate-y-1/2 bg-white/20 md:block" />
          <ol className="relative z-10 grid justify-items-center gap-10 text-center md:grid-cols-3">
            {STAPPEN.map((s, i) => (
              <li key={s.titel}>
                <Verschijn wacht={i * 0.15} className="flex flex-col items-center">
                  <span className="grid size-16 place-items-center rounded-full bg-aqua-300 text-2xl font-extrabold text-swm-950">{i + 1}</span>
                  <h3 className="mt-6 text-xl font-bold lg:text-2xl">{s.titel}</h3>
                  <p className="mt-3 max-w-xs leading-relaxed text-swm-100">{s.tekst}</p>
                </Verschijn>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <Golven />
    </section>
  )
}

const VOORDELEN = [
  { icoon: Clock, titel: '24/7 beschikbaar', tekst: 'Ook buiten kantoortijd een antwoord.' },
  { icoon: Zap, titel: 'Snelle antwoorden', tekst: 'Het model reageert meteen.' },
  { icoon: Droplets, titel: 'Eenvoudig in gebruik', tekst: 'Geen account en geen keuzemenu.' },
  { icoon: MessageCircle, titel: 'Geen wachtrij', tekst: 'U bent altijd direct aan de beurt.' },
  { icoon: UserRoundCheck, titel: 'Directe doorverwijzing bij onzekerheid', tekst: 'De assistent raadt niet, maar verwijst u door.' },
]

function Voordelen() {
  return (
    <section className="kader grid gap-12 py-16 sm:py-24 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
      <Verschijn className="self-start lg:sticky lg:top-28">
        <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Waarom onze chatbot?</h2>
        <p className="mt-5 text-lg text-inkt-zacht">Voor vragen die elke dag terugkomen, hoeft u niet te wachten.</p>
      </Verschijn>
      <ul>
        {VOORDELEN.map(({ icoon: Icoon, titel, tekst }, i) => (
          <li key={titel}>
            <Verschijn wacht={i * 0.05} className="flex items-center gap-6 border-b border-swm-100 py-6">
              <Icoon size={30} strokeWidth={1.7} className="shrink-0 text-aqua-500" aria-hidden />
              <div>
                <h3 className="text-xl font-bold">{titel}</h3>
                <p className="mt-1 text-inkt-zacht">{tekst}</p>
              </div>
            </Verschijn>
          </li>
        ))}
      </ul>
    </section>
  )
}

function OverSwm() {
  return (
    <section id="over-swm" className="overflow-hidden bg-swm-50 py-20 sm:py-28">
      <div className="kader grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
        <Verschijn className="waterring relative mx-auto w-[84%] max-w-md sm:w-full">
          <img src="/images/paramaribo.webp" alt="Paramaribo aan de Surinamerivier, gezien vanuit de lucht" loading="lazy" className="aspect-square w-full rounded-full object-cover object-[70%_50%] shadow-water-diep" />
          {/* Binnenrand en binnenschaduw, zodat de foto niet plat oogt. */}
          <span aria-hidden className="absolute inset-0 rounded-full border border-white/50 inset-shadow-foto" />
          {/* Water: een druppel raakt de bovenrand en daarna lopen er rimpels naar buiten. Zie .waterring in styles.css. */}
          <span aria-hidden className="rimpel" />
          <span aria-hidden className="rimpel" />
          <span aria-hidden className="rimpel" />
          <svg aria-hidden viewBox="0 0 400 400" className="waterrand absolute -inset-4 size-[calc(100%+2rem)] fill-none">
            <defs>
              <linearGradient id="rand-verloop" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="var(--color-swm-600)" />
                <stop offset="0.55" stopColor="var(--color-swm-700)" />
                <stop offset="1" stopColor="var(--color-aqua-500)" />
              </linearGradient>
              <linearGradient id="rand-licht" x1="0.2" y1="0" x2="0.8" y2="1">
                <stop offset="0" stopColor="var(--color-aqua-300)" />
                <stop offset="0.5" stopColor="var(--color-aqua-300)" stopOpacity="0.15" />
                <stop offset="1" stopColor="var(--color-aqua-300)" stopOpacity="0.8" />
              </linearGradient>
            </defs>
            <circle cx="200" cy="200" r="194" stroke="url(#rand-verloop)" strokeWidth="5" />
            <circle cx="200" cy="200" r="194" stroke="url(#rand-licht)" strokeWidth="5" className="waterlicht" />
          </svg>
          <span aria-hidden className="inslag" />
          <svg aria-hidden viewBox="0 0 20 28" className="druppel">
            <path d="M10 0C10 0 1 12 1 18.5a9 9 0 0 0 18 0C19 12 10 0 10 0Z" fill="var(--color-aqua-500)" />
            <path d="M5.5 18.5a4.5 4.5 0 0 0 3.5 4.6" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
          </svg>
        </Verschijn>
        <Verschijn wacht={0.1}>
          <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Water voor Suriname</h2>
          <blockquote className="mt-7 text-2xl leading-snug font-semibold text-swm-700">“Gezond drinkwater voor een ieder”</blockquote>
          <p className="mt-2 text-sm text-inkt-zacht">Uit de visie van SWM</p>
          <p className="mt-6 text-lg leading-relaxed text-inkt-zacht">
            De Surinaamsche Waterleiding Maatschappij verzorgt de drinkwatervoorziening in haar leveringsgebieden, met
            het hoofdkantoor in Paramaribo. In dit schoolproject onderzoeken studenten van UNASAT hoe machine learning de
            klantenservice van zo’n bedrijf kan ondersteunen.
          </p>
          <a href="https://swm.sr/over-swm/" target="_blank" rel="noopener" className="knop mt-8 bg-swm-600 text-white hover:bg-swm-800">
            Lees meer op swm.sr <ExternalLink size={16} aria-hidden />
          </a>
        </Verschijn>
      </div>
    </section>
  )
}

const VRAGEN = [
  { v: 'Welke vragen kan de assistent beantwoorden?', a: 'Vragen over vijf onderwerpen: meterstanden, rekeningen en betalingen, storingen, verhuizingen en nieuwe aansluitingen. Bij een ander onderwerp legt de assistent uit waarmee die wel kan helpen. Bij twijfel verwijst de assistent u door naar een medewerker.' },
  { v: 'In welke talen kan ik een vraag stellen?', a: 'In het Nederlands en het Engels. De assistent herkent de taal van uw vraag en antwoordt in dezelfde taal. Vragen in het Sranan Tongo begrijpt de assistent vaak ook; u krijgt dan antwoord in het Nederlands.' },
  { v: 'Kan de assistent mijn rekening of klantgegevens inzien?', a: 'Nee. De assistent heeft geen toegang tot klantgegevens of systemen van SWM. U krijgt een vast antwoord met een link naar de juiste pagina.' },
  { v: 'Worden mijn vragen opgeslagen?', a: 'Nee. Uw vraag wordt alleen gebruikt om het antwoord te bepalen. Het gesprek verdwijnt als u de pagina ververst. Deel toch liever geen persoonlijke gegevens.' },
  { v: 'Waarom begrijpt de assistent mijn vervolgvraag niet?', a: 'Elke vraag staat op zichzelf. De assistent onthoudt niet wat u eerder vroeg. Stel daarom steeds een volledige vraag.' },
  { v: 'Kan de assistent zich vergissen?', a: 'Ja. Het is een machinelearningmodel dat met een kleine set voorbeeldvragen is getraind. Op de pagina Model Insights ziet u hoe goed het presteert en waar het fouten maakt.' },
]

function Vragen() {
  return (
    <section id="veelgestelde-vragen" className="kader max-w-4xl py-20 sm:py-28">
      <Verschijn><h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Veelgestelde vragen</h2></Verschijn>
      <div className="mt-10">
        {VRAGEN.map(({ v, a }) => (
          <details key={v} name="faq" className="group border-b border-swm-100">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-lg font-bold transition hover:text-swm-600 [&::-webkit-details-marker]:hidden">
              {v}
              <Plus className="shrink-0 text-aqua-500 transition duration-300 group-open:rotate-45" aria-hidden />
            </summary>
            <p className="max-w-2xl pb-7 leading-relaxed text-inkt-zacht">{a}</p>
          </details>
        ))}
      </div>
      <a href="https://swm.sr/klantenservice/" target="_blank" rel="noopener" className="mt-8 inline-flex min-h-11 items-center gap-2 font-bold text-swm-700 underline-offset-4 hover:underline">
        Veelgestelde vragen op swm.sr <ExternalLink size={16} aria-hidden />
      </a>
    </section>
  )
}

const CONTACT = [
  { icoon: MapPin, naam: 'Hoofdkantoor', waarde: 'Henck Arronstraat 9-11, Paramaribo', href: 'https://swm.sr/contact' },
  { icoon: MessageCircle, naam: 'WhatsApp of sms', waarde: '+597 889 3434', href: 'https://wa.me/5978893434' },
  { icoon: Mail, naam: 'E-mail', waarde: 'klantenservice@swm.sr', href: 'mailto:klantenservice@swm.sr' },
  { icoon: Phone, naam: 'Bel', waarde: '129', href: 'tel:129' },
]

function Contact() {
  const { zetDockOpen, zetContactZichtbaar } = useChat()
  const kaart = useRef<HTMLDivElement>(null)
  useInBeeld(kaart, zetContactZichtbaar, 0)
  return (
    <section id="contact" className="kader pb-20 sm:pb-24">
      <div ref={kaart} className="ctakaart donker relative mx-auto max-w-[900px] overflow-hidden rounded-[2rem] bg-linear-to-br from-swm-800 to-swm-900 px-6 py-8 text-white sm:px-10">
        {/* De golf ligt achter de inhoud; de golf (28px) blijft binnen de padding onderin (32px). */}
        <Golven className="text-white/10" hoogte="h-7" />
        <Glasdruppel />
        <div className="relative z-10 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Liever een medewerker?</h2>
          <p className="mt-2 text-swm-100">Dit zijn de contactgegevens zoals ze op swm.sr staan.</p>
          <button type="button" onClick={() => zetDockOpen(true)} className="knop mt-4 mb-6 bg-white text-swm-700 hover:bg-aqua-300 hover:text-swm-950">
            <MessageCircle size={18} aria-hidden /> Stel uw vraag
          </button>
        </div>
        <ul className="relative z-10 grid gap-6 text-left sm:grid-cols-2 lg:grid-cols-4">
          {CONTACT.map(({ icoon: Icoon, naam, waarde, href }) => (
            <li key={naam}>
              <a href={href} {...(href.startsWith('http') && { target: '_blank', rel: 'noopener' })} className="group block rounded-lg">
                <span className="flex items-center gap-2 text-xs text-swm-100">
                  <Icoon size={20} className="shrink-0 text-aqua-300" aria-hidden /> {naam}
                </span>
                <span className="mt-1.5 block text-[0.95rem] leading-snug font-extrabold wrap-anywhere underline-offset-4 group-hover:underline">{waarde}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function Home() {
  return (
    <>
      <Hero />
      <Diensten />
      <HoeWerktHet />
      <Voordelen />
      <OverSwm />
      <Vragen />
      <Contact />
    </>
  )
}
