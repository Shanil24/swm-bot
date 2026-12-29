import {
  createRootRoute, createRoute, createRouter, lazyRouteComponent, Link, Outlet, RouterProvider,
} from '@tanstack/react-router'
import { MotionConfig } from 'framer-motion'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { useTranslation } from 'react-i18next'
import { ChatDock } from './chat/ChatDock'
import { ChatProvider } from './chat/ChatProvider'
import { Footer } from './components/Footer'
import { Navigatie } from './components/Navigatie'
import { werkPaginaBij } from './i18n'
import { maakWakker } from './lib/api'
import { Home } from './pages/Home'
import './styles.css'

function Kader() {
  const { t } = useTranslation()
  return (
    <MotionConfig reducedMotion="user">
      <ChatProvider>
        <a href="#inhoud" className="fixed top-3 left-3 z-60 -translate-y-24 rounded-full bg-white px-5 py-3 font-bold text-swm-700 focus:translate-y-0">
          {t('algemeen.naarInhoud')}
        </a>
        <Navigatie />
        <main id="inhoud"><Outlet /></main>
        <Footer />
        <ChatDock />
      </ChatProvider>
    </MotionConfig>
  )
}

function NietGevonden() {
  const { t } = useTranslation()
  return (
    <section className="donker grid min-h-[80vh] place-items-center bg-swm-900 px-6 text-center text-white">
      <div>
        <h1 className="text-4xl font-bold">{t('algemeen.nietGevonden')}</h1>
        <Link to="/" className="knop mt-8 bg-white text-swm-700">{t('algemeen.naarStart')}</Link>
      </div>
    </section>
  )
}

const root = createRootRoute({ component: Kader, notFoundComponent: NietGevonden })
const routes = root.addChildren([
  createRoute({ getParentRoute: () => root, path: '/', component: Home }),
  createRoute({
    getParentRoute: () => root,
    path: '/model-insights',
    component: lazyRouteComponent(() => import('./pages/Insights'), 'Insights'),
  }),
])
const router = createRouter({ routeTree: routes, scrollRestoration: true, defaultPreload: 'intent' })

declare module '@tanstack/react-router' {
  interface Register { router: typeof router }
}

router.subscribe('onResolved', werkPaginaBij) // elke pagina heeft een eigen titel
maakWakker()
createRoot(document.getElementById('root')!).render(<StrictMode><RouterProvider router={router} /></StrictMode>)
