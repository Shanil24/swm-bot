import { AnimatePresence, motion } from 'framer-motion'
import { MessageCircle } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { ChatPanel } from './ChatPanel'
import { useChat } from './context'

/** Zwevende chat. Verborgen zolang de chat in de hero in beeld is: het is hetzelfde gesprek. */
export function ChatDock() {
  const { t } = useTranslation()
  const { dockOpen, zetDockOpen, heroZichtbaar, contactZichtbaar } = useChat()

  useEffect(() => {
    if (!dockOpen) return
    const toets = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open]') && zetDockOpen(false)
    window.addEventListener('keydown', toets)
    return () => window.removeEventListener('keydown', toets)
  }, [dockOpen, zetDockOpen])

  return (
    <AnimatePresence mode="wait">
      {!heroZichtbaar && (dockOpen ? (
        <motion.div
          key="venster"
          role="dialog"
          aria-label={t('chat.venster')}
          initial={{ opacity: 0, y: 32, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.97 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="fixed inset-x-3 bottom-3 z-50 h-[min(40rem,calc(100dvh-1.5rem))] origin-bottom-right rounded-[1.75rem] ring-1 ring-swm-900/10 dark:ring-lijn-sterk sm:right-6 sm:bottom-6 sm:left-auto sm:w-[25rem]"
        >
          <ChatPanel invoerId="dock-chat-invoer" autoFocus onSluit={() => zetDockOpen(false)} />
        </motion.div>
      ) : !contactZichtbaar && (
        <motion.button
          key="knop"
          type="button"
          onClick={() => zetDockOpen(true)}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.7 }}
          whileHover={{ y: -3 }}
          className="fixed right-8 bottom-8 z-50 flex h-14 items-center gap-2.5 rounded-full bg-swm-600 px-6 font-bold text-white shadow-water ring-2 ring-white hover:bg-swm-800"
        >
          <MessageCircle size={22} aria-hidden /> {t('chat.open')}
        </motion.button>
      ))}
    </AnimatePresence>
  )
}
