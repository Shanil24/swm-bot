import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

/** Bevestigingsvenster. <dialog> regelt zelf de focus, de Escape-toets en het blokkeren van de pagina erachter. */
export function Bevestig({ titel, uitleg, knop, onJa, onSluit }: {
  titel: string; uitleg: string; knop: string; onJa: () => void; onSluit: () => void
}) {
  const { t } = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog
      ref={ref}
      aria-label={titel}
      aria-description={uitleg}
      onClose={onSluit}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-3xl bg-kaart p-0 text-inkt shadow-water ring-1 ring-lijn backdrop:bg-swm-950/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <h2 className="text-xl font-extrabold">{titel}</h2>
        <p className="mt-2 leading-relaxed wrap-anywhere text-inkt-zacht">{uitleg}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" autoFocus onClick={() => ref.current?.close()} className="knop px-5 ring-1 ring-lijn-sterk ring-inset hover:bg-zacht">{t('algemeen.annuleren')}</button>
          <button type="button" onClick={() => { onJa(); ref.current?.close() }} className="knop bg-red-700 px-5 text-white hover:bg-red-800">{knop}</button>
        </div>
      </div>
    </dialog>
  )
}
