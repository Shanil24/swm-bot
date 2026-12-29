import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { kiesTaal, TALEN, useTaal } from '../i18n'

/** Taalkeuze [ NL | EN ]. Het vlak onder de gekozen taal schuift mee. */
export function TaalKnop({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const taal = useTaal()
  return (
    <div role="group" aria-label={t('taal.kies')} className={`relative flex h-9 shrink-0 rounded-full bg-white/12 p-1 ring-1 ring-white/30 ${className}`}>
      <motion.span
        aria-hidden
        initial={false}
        animate={{ x: taal === 'nl' ? '0%' : '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="absolute inset-y-1 left-1 w-9 rounded-full bg-white shadow-sm"
      />
      {TALEN.map((k) => (
        <button
          key={k}
          type="button"
          aria-pressed={taal === k}
          onClick={() => kiesTaal(k)}
          className={`relative w-9 rounded-full text-xs font-extrabold tracking-wide uppercase transition-colors duration-300 before:absolute before:-inset-y-2 before:inset-x-0 ${
            taal === k ? 'text-swm-700' : 'text-white/85 hover:text-white'
          }`}
        >
          {k}<span className="sr-only">, {t(`taal.${k}`)}</span>
        </button>
      ))}
    </div>
  )
}
