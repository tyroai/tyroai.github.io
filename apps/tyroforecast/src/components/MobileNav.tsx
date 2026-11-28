// ════════════════════════════════════════════════════════════════════════════
// MobileNav — telefon ve tablette (lg altı) soldan açılan menü çekmecesi
// ────────────────────────────────────────────────────────────────────────────
// Telefonda her zaman görünen 60px'lik ikon şeridi içeriği ekranın ~%70'ine
// sıkıştırıyor, etiketler yalnız hover'da göründüğü için dokunmatikte hiç
// görünmüyordu. Alt sekme çubuğu da uymuyor: 7 hedef + profil 5 sekme sınırını
// aşıyor ve ağır tablolar her dikey pikseli istiyor. Çekmece mevcut Sidebar'ı
// olduğu gibi (sabitlenmiş görünümde) taşıyor — tek bilgi mimarisi.
//
// Hareket: giriş 280ms çekmece eğrisi, çıkış 200ms (çıkış girişten hızlı);
// azaltılmış harekette yalnız solma. Esc, karartmaya dokunma ve sayfa seçimi
// kapatır; odak içeride döner, kapanınca hamburger düğmesine geri gelir.
// ════════════════════════════════════════════════════════════════════════════

import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { useDialogA11y } from '../lib/useDialogA11y'

const EASE_DRAWER = [0.32, 0.72, 0, 1] as const
const EASE_OUT = [0.23, 1, 0.32, 1] as const

export function MobileNav({ open, onClose, activePage, onPageChange }: {
  open: boolean
  onClose: () => void
  activePage: string
  onPageChange: (key: string) => void
}) {
  return createPortal(
    <AnimatePresence>
      {open && <Drawer onClose={onClose} activePage={activePage} onPageChange={onPageChange} />}
    </AnimatePresence>,
    document.body,
  )
}

function Drawer({ onClose, activePage, onPageChange }: {
  onClose: () => void
  activePage: string
  onPageChange: (key: string) => void
}) {
  const reduce = useReducedMotion()
  const panelRef = useRef<HTMLDivElement>(null)
  useDialogA11y(panelRef, onClose)

  return (
    <div className="fixed inset-0 z-[9990] lg:hidden">
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-slate-900/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.2, ease: EASE_OUT } }}
        exit={{ opacity: 0, transition: { duration: 0.15, ease: EASE_OUT } }}
        onClick={onClose}
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menü"
        className="absolute inset-y-0 left-0 flex w-[min(300px,86vw)] flex-col bg-sidebar px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))] shadow-modal"
        initial={reduce ? { opacity: 0 } : { x: '-100%' }}
        animate={reduce ? { opacity: 1 } : { x: 0, transition: { duration: 0.28, ease: EASE_DRAWER } }}
        exit={reduce ? { opacity: 0 } : { x: '-100%', transition: { duration: 0.2, ease: EASE_OUT } }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Menüyü kapat"
          className="absolute right-2 top-[max(8px,env(safe-area-inset-top))] grid h-11 w-11 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground active:bg-muted"
        >
          <X className="h-5 w-5" strokeWidth={2} />
        </button>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <Sidebar
            activePage={activePage}
            onPageChange={(k) => { onPageChange(k); onClose() }}
            variant="drawer"
          />
        </div>
      </motion.div>
    </div>
  )
}
