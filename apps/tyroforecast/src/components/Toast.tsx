// ════════════════════════════════════════════════════════════════════════════
// Toaster — kısa süreli işlem geri bildirimi (Sonner üzerinde)
// ────────────────────────────────────────────────────────────────────────────
// Sonner (Emil Kowalski) konumlandırma, yığınlama, kaydırarak kapatma, üzerine
// gelince süreyi durdurma ve klavyeyle odaklanmayı (Alt+T) sağlıyor; kartın
// görünümü bizim (headless: toast.custom). Sayfalar yine lib/toastStore.ts'teki
// pushToast()'u çağırıyor — API değişmedi.
//
// Sağ altta: kullanıcı listenin neresinde olursa olsun sonucu scroll etmeden
// görüyor. "Yeni sürüm" bildirimi alt ortada, ayrı (UpdatePrompt).
// ════════════════════════════════════════════════════════════════════════════

import { Toaster as SonnerToaster } from 'sonner'
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react'
import type { ToastTone } from '../lib/toastStore'

// Ton yalnız ikonda: macOS bildirimi gibi kart nötr, renk ikonun çipinde.
const TONE: Record<ToastTone, { Icon: typeof CheckCircle2; chip: string; label: string }> = {
  success: { Icon: CheckCircle2, chip: 'bg-emerald-500 text-white', label: 'Başarılı' },
  error: { Icon: AlertTriangle, chip: 'bg-rose-500 text-white', label: 'Hata' },
  info: { Icon: Info, chip: 'bg-[#0a5bd8] text-white', label: 'Bilgi' },
}

/** Uygulamada TEK kez, kökte — Sonner ikinci bir Toaster'da her bildirimi çiftler. */
export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      visibleToasts={3}
      gap={10}
      offset={20}
      mobileOffset={{ bottom: 'calc(12px + env(safe-area-inset-bottom))', left: 12, right: 12 }}
      containerAriaLabel="Bildirimler"
      toastOptions={{ unstyled: true }}
    />
  )
}

/**
 * Bir bildirimin kartı — macOS bildirim merkezi dili: buzlu cam yüzey, renkli
 * yuvarlak ikon, kalın kısa başlık, en fazla iki satır açıklama, tek satır
 * künye. Uzun metin kartı büyütmez; tamamı fareyle üzerine gelince (title).
 */
export function ToastCard({ tone, title, detail, meta, onClose }: {
  tone: ToastTone
  title: string
  detail?: string
  meta?: string
  onClose: () => void
}) {
  const { Icon, chip, label } = TONE[tone]
  return (
    <div className="group relative flex w-[min(23rem,calc(100vw-1.5rem))] items-start gap-3 rounded-[18px] bg-white/90 p-3 pr-10 shadow-[0_0_0_1px_rgba(15,23,42,0.07),0_12px_32px_-12px_rgba(15,23,42,0.28),0_2px_6px_-2px_rgba(15,23,42,0.08)] backdrop-blur-xl backdrop-saturate-150">
      <span aria-hidden="true" className={`grid h-8 w-8 shrink-0 place-items-center rounded-full shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] ${chip}`}>
        <Icon className="h-[17px] w-[17px]" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1 pt-px">
        <p className="text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-foreground">
          <span className="sr-only">{label}: </span>{title}
        </p>
        {detail && (
          <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-foreground/65" title={detail}>{detail}</p>
        )}
        {meta && (
          <p className="mt-1 truncate text-[11.5px] text-subtle-foreground" title={meta}>{meta}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Bildirimi kapat"
        className="hit absolute right-2.5 top-2.5 grid h-6 w-6 place-items-center rounded-full bg-black/[0.05] text-foreground/55 transition-colors hover:bg-black/[0.09] hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" strokeWidth={2.4} />
      </button>
    </div>
  )
}
