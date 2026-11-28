// ════════════════════════════════════════════════════════════════════════════
// useDialogA11y — pencere, çekmece ve alttan panelin ortak erişilebilirliği
// ────────────────────────────────────────────────────────────────────────────
// WCAG 2.1.2 / 2.4.3 ve Apple HIG "Agency": her pencere
//   • Esc ile kapanır — iç içe açıklarda yalnız EN ÜSTTEKİ (bir cari seçici
//     açıkken Esc tüm "Manuel Kayıt" penceresini kapatıp girilenleri
//     kaybettiriyordu),
//   • Tab/Shift+Tab pencerenin içinde döner (arkadaki sayfaya kaçmaz),
//   • açılınca ilk anlamlı alana odaklanır, kapanınca odak tetikleyiciye döner,
//   • açıkken arkadaki sayfa kaymaz.
// Tek hook: elle yazılmış ~8 pencere kopyası aynı davranışı paylaşsın.
// ════════════════════════════════════════════════════════════════════════════

import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])', 'textarea:not([disabled])', '[tabindex]:not([tabindex="-1"])',
].join(',')

/** Açık pencerelerin yığını — Esc yalnız en üsttekine gider */
const stack: Array<RefObject<HTMLElement | null>> = []
let lockCount = 0
let savedOverflow = ''

function lockScroll() {
  if (lockCount++ === 0) {
    savedOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
}
function unlockScroll() {
  if (--lockCount === 0) document.body.style.overflow = savedOverflow
}

export function useDialogA11y(
  ref: RefObject<HTMLElement | null>,
  onClose: () => void,
  opts: {
    open?: boolean
    initialFocus?: RefObject<HTMLElement | null>
    lockScroll?: boolean
    /**
     * false: açılır liste (combobox/popover) — odak tuzağı yok, Tab listeyi
     * kapatır ve odak doğal sırayla ilerler; ilk odak ve odak dönüşü yapılmaz.
     */
    trap?: boolean
  } = {},
) {
  const trap = opts.trap ?? true
  const open = opts.open ?? true
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    stack.push(ref)
    if (opts.lockScroll !== false) lockScroll()

    // İlk odak: verilen alan → [autofocus] → ilk odaklanabilir → kabın kendisi
    const t = window.setTimeout(() => {
      const el = ref.current
      if (!trap && !opts.initialFocus) return
      if (!el || el.contains(document.activeElement)) return
      const target = opts.initialFocus?.current
        || el.querySelector<HTMLElement>('[autofocus],[data-autofocus]')
        || el.querySelector<HTMLElement>(FOCUSABLE)
        || el
      if (target === el && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
      target.focus({ preventScroll: true })
    }, 0)

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== ref) return
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeRef.current()
        return
      }
      if (e.key !== 'Tab') return
      if (!trap) { closeRef.current(); return }
      const el = ref.current
      if (!el) return
      const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null || n === document.activeElement)
      if (items.length === 0) { e.preventDefault(); return }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement as HTMLElement | null
      if (e.shiftKey && (active === first || !el.contains(active))) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && (active === last || !el.contains(active))) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey, true)
    // Odak içeride mi — kapanışta (ref artık boş olabilir) odak dönüşüne karar için
    let focusInside = false
    const onFocusIn = (e: FocusEvent) => { focusInside = !!ref.current?.contains(e.target as Node) }
    document.addEventListener('focusin', onFocusIn)

    return () => {
      window.clearTimeout(t)
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('focusin', onFocusIn)
      const i = stack.lastIndexOf(ref)
      if (i >= 0) stack.splice(i, 1)
      if (opts.lockScroll !== false) unlockScroll()
      // Odak tetikleyiciye döner (hâlâ sayfadaysa). Açılır listede yalnız odak
      // listenin içindeyse (Tab ile ilerleyen kullanıcıyı geri çekme).
      // Odak bu arada BAŞKA bir yere taşındıysa (ör. çekmeceden sayfa seçildi ve
      // odak yeni sayfanın başlığına gitti) geri çekilmez.
      const active = document.activeElement
      if ((focusInside || !active || active === document.body) && prev && document.contains(prev)) {
        prev.focus({ preventScroll: true })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
}
