import { motion, useReducedMotion } from 'framer-motion'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useDonker, wisselThema } from '../lib/thema'

const STERREN = [[10, 9, 1.1], [18, 20, 0.8], [25, 8, 0.7], [31, 17, 1], [13, 27, 0.7]] as const
const STRALEN = [0, 45, 90, 135, 180, 225, 270, 315]

/** Schakelaar tussen licht en donker. Eén tekening: de zon wordt een maan doordat een masker over de cirkel schuift. */
export function ThemaKnop() {
  const { t } = useTranslation()
  const donker = useDonker()
  const rustig = useReducedMotion()
  const masker = useId()
  const beweging = rustig ? { duration: 0 } : { type: 'spring' as const, stiffness: 260, damping: 24 }
  const vloei = { duration: rustig ? 0 : 0.45 }
  return (
    <button
      type="button"
      role="switch"
      aria-checked={donker}
      aria-label={t('thema.knop')}
      title={t(donker ? 'thema.naarLicht' : 'thema.naarDonker')}
      onClick={wisselThema}
      className="themaknop group relative h-9 w-17 shrink-0 rounded-full ring-1 ring-white/30 transition-shadow before:absolute before:-inset-1.5 hover:ring-white/60"
    >
      <span aria-hidden className="absolute inset-0 overflow-hidden rounded-full bg-linear-to-r from-[#ffd48a] to-[#fff0cf]">
        <motion.span initial={false} animate={{ opacity: donker ? 1 : 0 }} transition={vloei} className="absolute inset-0 bg-linear-to-r from-[#0a2442] to-[#1a4a78]">
          <svg viewBox="0 0 68 36" className="size-full fill-white">
            {STERREN.map(([x, y, r], i) => <circle key={x} cx={x} cy={y} r={r} className="ster" style={{ animationDelay: `${i * -0.9}s` }} />)}
          </svg>
        </motion.span>
      </span>
      <motion.span
        aria-hidden
        initial={false}
        animate={{
          x: donker ? 32 : 0,
          rotate: donker ? 0 : -90,
          backgroundColor: donker ? '#0d2f52' : '#ffffff',
          boxShadow: donker ? '0 0 12px 1px rgb(116 224 226 / 0.45)' : '0 0 14px 2px rgb(255 176 32 / 0.6)',
        }}
        transition={beweging}
        className="absolute top-1 left-1 grid size-7 place-items-center rounded-full"
      >
        <svg viewBox="0 0 24 24" className="size-5 transition-transform duration-300 group-hover:scale-110">
          <mask id={masker}>
            <rect width="24" height="24" fill="#fff" />
            <motion.circle r="7" fill="#000" initial={false} animate={{ cx: donker ? 16.5 : 32, cy: donker ? 8 : -6 }} transition={beweging} />
          </mask>
          <motion.circle cx="12" cy="12" mask={`url(#${masker})`} initial={false} animate={{ r: donker ? 8.5 : 5, fill: donker ? '#ffe9b0' : '#f59e0b' }} transition={beweging} />
          <motion.g
            initial={false}
            animate={{ opacity: donker ? 0 : 1, scale: donker ? 0.4 : 1 }}
            transition={beweging}
            style={{ transformOrigin: '12px 12px' }}
            stroke="#f59e0b"
            strokeWidth="2"
            strokeLinecap="round"
          >
            {STRALEN.map((hoek) => <path key={hoek} d="M12 2.2v1.9" transform={`rotate(${hoek} 12 12)`} />)}
          </motion.g>
        </svg>
      </motion.span>
    </button>
  )
}
