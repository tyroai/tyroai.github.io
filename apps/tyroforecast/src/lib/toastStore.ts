// ════════════════════════════════════════════════════════════════════════════
// Toast API — sayfaların çağırdığı tek giriş (pushToast / dismissToast)
// ────────────────────────────────────────────────────────────────────────────
// Altında Sonner var (components/Toast.tsx → <Toaster />). Kart görünümü
// bizim: toast.custom ile headless çiziliyor. Bu dosya .ts (JSX yok) —
// createElement kullanılıyor; bileşen ile yardımcıyı aynı dosyada dışa
// aktarmak Fast Refresh'i bozuyordu (react-refresh/only-export-components).
// ════════════════════════════════════════════════════════════════════════════

import { createElement } from 'react'
import { toast } from 'sonner'
import { ToastCard } from '../components/Toast'

export type ToastTone = 'success' | 'error' | 'info'

const DEFAULT_DURATION: Record<ToastTone, number> = {
  success: 4500,
  info: 6000,
  // Hata metni sayfa başındaki kalıcı bantta da duruyor; toast yalnızca dikkat
  // çekmek için → biraz daha uzun kalıp kendiliğinden kapanıyor.
  error: 12000,
}

/**
 * Bildirim gösterir; kimliğini döner. duration: ms, 0 → elle kapatılana kadar.
 * id verilirse aynı bildirim yerinde güncellenir (çiftlenmez).
 */
export function pushToast(input: {
  tone: ToastTone
  title: string
  detail?: string
  meta?: string
  duration?: number
  id?: string | number
}): string | number {
  const ms = input.duration ?? DEFAULT_DURATION[input.tone]
  // Kimlik HER ZAMAN açıkça veriliyor: Sonner toast.custom seçenekleri kimliğin
  // üzerine yayıyor — `id: undefined` gidince bildirimin kimliği "tanımsız"
  // oluyor, kartın Kapat düğmesi başka bir numarayı kapatmaya çalışıyor ve
  // hiçbir şey olmuyordu.
  const id = input.id ?? `t${Date.now().toString(36)}${(seq++).toString(36)}`
  toast.custom(
    () => createElement(ToastCard, {
      tone: input.tone,
      title: input.title,
      detail: input.detail,
      meta: input.meta,
      onClose: () => toast.dismiss(id),
    }),
    { id, duration: ms === 0 ? Infinity : ms },
  )
  return id
}
let seq = 0

export function dismissToast(id: string | number) {
  toast.dismiss(id)
}
