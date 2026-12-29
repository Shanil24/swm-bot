import { useEffect, useRef } from 'react'

/** Glazen druppel die met het scrollen meevalt. Vormgeving en beweging staan in styles.css.
 *  Browsers met scroll-driven animations doen alles in CSS; voor de rest zet dit onderdeel de voortgang (0 tot 1). */
export function Glasdruppel() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    const kaart = el?.parentElement
    if (!el || !kaart || CSS.supports('animation-timeline: view()')) return
    let frame = 0
    const werkBij = () => {
      frame = 0
      const r = kaart.getBoundingClientRect()
      const cover = (innerHeight - r.top) / (innerHeight + r.height)
      // Zelfde bereik als animation-range in styles.css: cover 5% tot 60%.
      el.style.setProperty('--val', String(Math.min(1, Math.max(0, (cover - 0.05) / 0.55))))
    }
    const plan = () => { frame ||= requestAnimationFrame(werkBij) }
    // Alleen luisteren zolang de kaart in de buurt van het scherm is.
    const zicht = new IntersectionObserver(([e]) => {
      removeEventListener('scroll', plan)
      if (e?.isIntersecting) addEventListener('scroll', plan, { passive: true })
      plan()
    }, { rootMargin: '100px' })
    zicht.observe(kaart)
    return () => {
      zicht.disconnect()
      removeEventListener('scroll', plan)
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <div ref={ref} aria-hidden className="glasdruppel">
      <span className="val"><span className="vorm" /></span>
      <span className="spat" />
    </div>
  )
}
