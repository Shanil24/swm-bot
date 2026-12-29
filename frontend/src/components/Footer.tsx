import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { SECTIES } from './secties'

const CC = 'underline decoration-white/40 underline-offset-2 hover:text-white'

export function Footer() {
  const { t } = useTranslation()
  const link = 'inline-block py-1.5 text-swm-100 transition hover:text-white'
  return (
    <footer className="donker bg-swm-950 pt-16 pb-28 text-white">
      <div className="kader grid gap-12 md:grid-cols-[1.4fr_1fr_1.2fr]">
        <div>
          <img src="/images/swm-logo.png" alt="SWM" width={206} height={131} loading="lazy" className="h-20 w-auto" />
          <p className="mt-5 max-w-sm leading-relaxed text-swm-100">
            {t('footer.uitleg')}{' '}
            <a href="https://swm.sr/" target="_blank" rel="noopener" className={CC}>swm.sr</a>.
          </p>
        </div>
        <nav aria-label={t('footer.navigatie')}>
          <h2 className="mb-3 font-bold">{t('footer.opDezeSite')}</h2>
          <ul>
            {SECTIES.map((s) => <li key={s}><Link to="/" hash={s} className={link}>{t(`nav.${s}`)}</Link></li>)}
            <li><Link to="/model-insights" className={link}>Model Insights</Link></li>
          </ul>
        </nav>
        <div>
          <h2 className="mb-3 font-bold">{t('footer.contact')}</h2>
          <address className="flex flex-col items-start text-swm-100 not-italic">
            <span className="py-1.5">Henck Arronstraat 9-11, Paramaribo</span>
            <a href="tel:129" className={link}>{t('footer.bel')}</a>
            <a href="mailto:klantenservice@swm.sr" className={link}>klantenservice@swm.sr</a>
          </address>
        </div>
      </div>
      <p className="kader mt-12 text-sm leading-relaxed text-swm-200">
        {t('footer.fotos')}{' '}
        <a className={CC} href="https://commons.wikimedia.org/wiki/File:Gota4.JPG" target="_blank" rel="noopener">Luis nunes alberto</a> ({t('footer.bewerkt')},{' '}
        <a className={CC} href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>) {t('footer.en')}{' '}
        <a className={CC} href="https://commons.wikimedia.org/wiki/File:Paramaribo_from_the_air.jpg" target="_blank" rel="noopener">Ian Mackenzie</a> ({t('footer.bijgesneden')},{' '}
        <a className={CC} href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener">CC BY 2.0</a>). {t('footer.logo')}
      </p>
    </footer>
  )
}
