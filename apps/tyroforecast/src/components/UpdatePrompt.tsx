// ════════════════════════════════════════════════════════════════════════════
// UpdatePrompt — "Yeni sürüm hazır" bildirimi (toast + Yenile düğmesi)
// ────────────────────────────────────────────────────────────────────────────
// Ne zaman açılacağına lib/updateCheck.ts karar veriyor (açılış, sekmeye dönüş,
// 5 dk'lık kontrol, sayfa geçişi, vite:preloadError); burası yalnızca Sonner
// bildirimini açıp kapatıyor ve tetikleyicileri bir kez kuruyor.
//
// Neden diyalog değil toast (tyroAI ile aynı): güncelleme acil değil, kullanıcı
// bir işin ortasında olabilir. Ekranı kapatmadan alt ortada durur, kendiliğinden
// kapanmaz; "Yenile" ya da "Sonra" ile karar kullanıcının. Sabit id: ikinci bir
// yayın aynı bildirimi yerinde tazeler. Sağ alttaki iş bildirimlerinden ayrı.
//
// Yenile → aynı sayfada açılır (App aktif sayfayı sessionStorage'da tutuyor).
// ════════════════════════════════════════════════════════════════════════════

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { motion, useReducedMotion } from 'framer-motion'
import { HugeiconsIcon } from '@hugeicons/react'
import { Loading03Icon, RefreshIcon } from '@hugeicons/core-free-icons'
import {
  subscribeUpdatePrompt, getUpdatePrompt, dismissUpdatePrompt, reloadForUpdate,
  startUpdateWatcher, type UpdatePromptState,
} from '../lib/updateCheck'

const TOAST_ID = 'tyro-update-ready'

function builtLabel(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
}

function UpdateToastCard({ state }: { state: UpdatePromptState }) {
  const reduce = useReducedMotion()
  const [applying, setApplying] = useState(false)
  const chunk = state.reason === 'chunk'
  const when = builtLabel(state.builtAt)
  return (
    <motion.div
      // Duyuru hissi: aşağıdan, hafif yaylı (bounce 0.15). Azaltılmış harekette yalnızca belirir.
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      transition={reduce ? { duration: 0.15 } : { type: 'spring', duration: 0.45, bounce: 0.15 }}
      role="alertdialog"
      aria-labelledby="update-toast-title"
      aria-describedby="update-toast-body"
      // Koyu yüzey: açık temalı sayfada beyaz kart kayboluyordu. Mürekkep zemin +
      // iç kenar ışığı (inset) + derin gölge → ekranın en üst katmanı olduğu belli.
      className="on-dark relative w-[min(27rem,calc(100vw-1.5rem))] overflow-hidden rounded-[20px] bg-[#0b1324] text-white shadow-[0_24px_64px_-16px_rgba(2,6,23,0.55),0_0_0_1px_rgba(255,255,255,0.06),inset_0_1px_0_rgba(255,255,255,0.08)]"
    >
      {/* Marka ışıltısı: köşeden yayılan çok hafif lacivert→turuncu hale */}
      <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-44 w-44 rounded-full bg-[#6366f1]/25 blur-3xl" />
      <span aria-hidden="true" className="pointer-events-none absolute -left-10 -bottom-24 h-44 w-44 rounded-full bg-[#3b82f6]/20 blur-3xl" />

      <div className="relative flex items-center gap-3.5 p-3.5 pl-4">
        <span aria-hidden="true" className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/[0.08] ring-1 ring-white/10">
          <HugeiconsIcon icon={RefreshIcon} size={18} strokeWidth={2} className="text-[#93c5fd]" />
          <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-[#60a5fa] ring-2 ring-[#0b1324]" />
        </span>
        <div className="min-w-0 flex-1">
          <p id="update-toast-title" className="text-[14px] font-semibold leading-snug tracking-[-0.01em]">
            {chunk ? 'Yeni sürüm yayınlandı' : 'Yeni sürüm hazır'}
          </p>
          <p id="update-toast-body" className="mt-0.5 text-[12.5px] leading-snug text-white/60">
            {chunk ? 'Devam etmek için yenile' : 'Verilerin yerinde kalır'}
          </p>
          {when && !chunk && <span className="sr-only">Yayın: {when}</span>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {!chunk && (
            <button
              type="button"
              onClick={dismissUpdatePrompt}
              disabled={applying}
              className="inline-flex h-9 items-center rounded-full px-3 text-[13px] font-medium text-white/65 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-50 pointer-coarse:h-11"
            >
              Sonra
            </button>
          )}
          <button
            type="button"
            autoFocus={chunk}
            onClick={() => { setApplying(true); reloadForUpdate() }}
            disabled={applying}
            aria-live="polite"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-semibold text-[#0b1324] shadow-[0_1px_2px_rgba(0,0,0,0.2)] transition-[background-color,transform] duration-150 ease-out hover:bg-white/90 active:scale-[0.97] disabled:cursor-default pointer-coarse:h-11"
          >
            <HugeiconsIcon
              icon={applying ? Loading03Icon : RefreshIcon}
              size={14}
              strokeWidth={2.2}
              className={applying ? 'animate-spin motion-reduce:animate-none' : ''}
              aria-hidden="true"
            />
            {applying ? 'Yenileniyor…' : 'Yenile'}
          </button>
        </div>
      </div>
    </motion.div>
  )
}

export function UpdatePrompt() {
  const state = useSyncExternalStore(subscribeUpdatePrompt, getUpdatePrompt, getUpdatePrompt)

  // Tetikleyiciler bir kez (açılış kontrolü, sekmeye dönüş, 5 dk, preloadError)
  useEffect(() => startUpdateWatcher(), [])

  // Yalnız AÇIK → KAPALI geçişinde kapat. Açılışta "kapalı" için dismiss
  // çağırmak tehlikeli: Sonner kapatmayı bir sonraki kareye erteliyor; o arada
  // sürüm bildirimi açılırsa ertelenen kapatma yeni bildirimi kapatıyor ve
  // onDismiss "Sonra" gibi 30 dk susturuyordu (gizli sekmede kesin yarış).
  const shownRef = useRef(false)
  useEffect(() => {
    if (!state.open) {
      if (shownRef.current) toast.dismiss(TOAST_ID)
      shownRef.current = false
      return
    }
    shownRef.current = true
    toast.custom(() => <UpdateToastCard state={state} />, {
      id: TOAST_ID,
      duration: Infinity,
      position: 'bottom-center',
      // Eski parça yüklenemediyse kaydırarak kapatılamaz: yenilemeden devam edilemiyor.
      dismissible: state.reason !== 'chunk',
      onDismiss: () => { if (state.reason !== 'chunk') dismissUpdatePrompt() },
    })
  }, [state])

  return null
}
