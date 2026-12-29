/** Eén golflijn. Twee keer zo breed als het vlak, zodat de beweging naadloos doorloopt. */
export function Golf({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 2880 120" preserveAspectRatio="none" className={className}>
      <path d="M0 60C240 10 480 10 720 60S1200 110 1440 60 1920 10 2160 60 2640 110 2880 60V120H0Z" />
    </svg>
  )
}

/** Twee doorlopende golflagen onderaan een donker vlak. De kleur is die van het volgende vlak. */
export function Golven({ className = 'text-white', hoogte = 'h-14 sm:h-24' }: { className?: string; hoogte?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-x-0 -bottom-px overflow-hidden ${hoogte} ${className}`}>
      <Golf className="absolute h-full w-[200%] animate-golf-traag fill-current opacity-35" />
      <Golf className="absolute top-1/4 h-3/4 w-[200%] animate-golf fill-current" />
    </div>
  )
}
