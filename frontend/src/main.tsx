import {
  createRootRoute, createRoute, createRouter, lazyRouteComponent, Link, Outlet, RouterProvider,
} from '@tanstack/react-router'
import { MotionConfig } from 'framer-motion'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ChatDock } from './chat/ChatDock'
import { ChatProvider } from './chat/ChatProvider'
import { Footer } from './components/Footer'
import { Navigatie } from './components/Navigatie'
import { maakWakker } from './lib/api'
import { Home } from './pages/Home'
import './styles.css'

const root = createRootRoute({
  component: () => (
    <MotionConfig reducedMotion="user">
      <ChatProvider>
        <a href="#inhoud" className="fixed top-3 left-3 z-60 -translate-y-24 rounded-full bg-white px-5 py-3 font-bold text-swm-700 focus:translate-y-0">
          Naar de inhoud
        </a>
        <Navigatie />
        <main id="inhoud"><Outlet /></main>
        <Footer />
        <ChatDock />
      </ChatProvider>
    </MotionConfig>
  ),
  notFoundComponent: () => (
    <section className="donker grid min-h-[80vh] place-items-center bg-swm-900 px-6 text-center text-white">
      <div>
        <h1 className="text-4xl font-bold">Deze pagina bestaat niet</h1>
        <Link to="/" className="knop mt-8 bg-white text-swm-700">Naar de startpagina</Link>
      </div>
    </section>
  ),
})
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

maakWakker()
createRoot(document.getElementById('root')!).render(<StrictMode><RouterProvider router={router} /></StrictMode>)
