import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

export function Verschijn({ children, wacht = 0, className }: { children: ReactNode; wacht?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay: wacht, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}
