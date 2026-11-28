// ════════════════════════════════════════════════════════════════════════════
// ConfirmDialog — geri alınamaz işlemler için onay penceresi
// ────────────────────────────────────────────────────────────────────────────
// Tarayıcının window.confirm()'i yerine: o kutu pencerenin ÜST ortasında,
// uygulamanın dışında, biçimsiz bir "Tamam / İptal" olarak çıkıyor; ne silindiği
// tek satır düz metinle anlatılabiliyor ve hangi sekmeden geldiği belirsiz.
// Burada silinecek kaydın dökümünü gösterip yıkıcı eylemi kırmızı, vazgeçmeyi
// varsayılan yapıyoruz.
//
// Klavye: Esc vazgeçer, açılışta odak VAZGEÇ düğmesinde — Enter'a refleks
// basan kullanıcı yanlışlıkla silmesin.
// ════════════════════════════════════════════════════════════════════════════

import { useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useDialogA11y } from '../lib/useDialogA11y'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, HelpCircle, Loader2 } from 'lucide-react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'

/**
 * danger  → kırmızı, yıkıcı ve geri alınamaz işlemler (silme)
 * default → marka rengi; onay gerektiren ama yıkıcı olmayan işlemler
 *           (oturumdan çıkma, tercihleri sıfırlama). Her şeyi kırmızı yapmak
 *           kırmızının uyarı değerini tüketiyor.
 */
export type ConfirmTone = 'danger' | 'default'

export type ConfirmDialogProps = {
  open: boolean
  tone?: ConfirmTone
  title: string
  /** Kısa açıklama — sonucun ne olacağı */
  message: string
  /** Silinecek/etkilenecek kaydın dökümü: [etiket, değer] çiftleri */
  rows?: Array<[string, string]>
  confirmLabel?: string
  cancelLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

const TONE: Record<ConfirmTone, {
  bar: string
  iconWrap: string
  confirmBtn: string
}> = {
  danger: {
    bar: 'linear-gradient(90deg, #be123c, #fb7185)',
    iconWrap: 'bg-rose-50 text-rose-600 ring-1 ring-rose-100',
    confirmBtn: 'bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-300',
  },
  default: {
    bar: 'linear-gradient(90deg, #1e467a, #3b82f6)',
    iconWrap: 'bg-primary/10 text-primary ring-1 ring-primary/15',
    confirmBtn: 'bg-cta hover:bg-cta-hover focus-visible:ring-cta/35',
  },
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  if (typeof document === 'undefined') return null
  return createPortal(
    <AnimatePresence>
      {props.open && <ConfirmPanel {...props} />}
    </AnimatePresence>,
    document.body,
  )
}

// Emil hareket token'ları: giriş 180ms, çıkış 120ms (çıkış girişten hızlı)
const EASE_OUT = [0.23, 1, 0.32, 1] as const

function ConfirmPanel({
  tone = 'danger', title, message, rows, confirmLabel = 'Sil', cancelLabel = 'Vazgeç',
  busy = false, onConfirm, onCancel,
}: ConfirmDialogProps) {
  const reduce = useReducedMotion()
  const t = TONE[tone]
  const cancelRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const id = useId()
  // Esc · odak tuzağı · odak dönüşü · kaydırma kilidi (lib/useDialogA11y).
  // İlk odak Vazgeç'te: yıkıcı eylem refleks Enter ile tetiklenmesin.
  useDialogA11y(panelRef, () => { if (!busy) onCancel() }, { initialFocus: cancelRef })

  return (
    // Telefonda alttan panel (başparmak erişimi), sm ve üstünde ortada
    <div className="fixed inset-0 z-[10000] grid items-end sm:place-items-center sm:p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.18, ease: EASE_OUT } }}
        exit={{ opacity: 0, transition: { duration: 0.12, ease: EASE_OUT } }}
        onClick={() => { if (!busy) onCancel() }}
        className="absolute inset-0 bg-slate-900/45"
      />
      <motion.div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        aria-describedby={`${id}-d`}
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, transition: { duration: 0.18, ease: EASE_OUT } }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98, transition: { duration: 0.12, ease: EASE_OUT } }}
        className="relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-modal sm:w-[min(26rem,100%)] sm:rounded-2xl sm:pb-0"
      >
        <div aria-hidden="true" className="h-[3px] shrink-0" style={{ background: t.bar }} />

        <div className="flex shrink-0 items-start gap-3 px-5 pb-1 pt-4">
          <span aria-hidden="true" className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${t.iconWrap}`}>
            {tone === 'danger'
              ? <AlertTriangle className="h-4.5 w-4.5" strokeWidth={2.2} />
              : <HelpCircle className="h-4.5 w-4.5" strokeWidth={2.2} />}
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={`${id}-t`} className="text-[15px] font-bold leading-tight text-foreground">{title}</h2>
            <p id={`${id}-d`} className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{message}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label={cancelLabel}
            className="hit -mr-1 -mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground disabled:opacity-40"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2.2} />
          </button>
        </div>

        {rows && rows.length > 0 && (
          // Ne silindiğinin dökümü — uzun listede yalnız bu bölüm kayar,
          // düğmeler her zaman görünür kalır
          <dl className="mx-5 mt-3 min-h-0 divide-y divide-border/60 overflow-y-auto overscroll-contain rounded-xl border border-border/60 bg-muted/20">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-baseline gap-3 px-3 py-2">
                <dt className="w-[38%] shrink-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{k}</dt>
                <dd className="min-w-0 flex-1 break-words text-[13px] font-semibold text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-4 flex shrink-0 items-center justify-end gap-2 border-t border-border/60 bg-muted/10 px-5 py-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="min-h-10 flex-1 rounded-lg border border-border bg-card px-3.5 py-2 text-[13px] font-semibold text-foreground/85 transition-colors hover:bg-muted/40 active:scale-[0.97] disabled:opacity-50 sm:flex-none pointer-coarse:min-h-11"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            aria-busy={busy}
            className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-bold text-white shadow-sm transition-[background-color,transform] active:scale-[0.97] disabled:opacity-60 sm:flex-none pointer-coarse:min-h-11 ${t.confirmBtn}`}
          >
            {busy && <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" strokeWidth={2.4} />}
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  )
}
