// ════════════════════════════════════════════════════════════════════════════
// SessionExpiredBanner — "Oturumunun süresi doldu" şeridi (tyroAI ile aynı)
// ────────────────────────────────────────────────────────────────────────────
// Her sayfada üst çubuğun hemen altında TEK uyarı: verinin neden gelmediği ve
// tek düğmeyle yeniden giriş. Düğme tam sayfa yönlendirme yapar; Entra oturumu
// yaşıyorsa kullanıcı şifre yazmadan aynı sayfaya döner. Sayfaların kendi hata
// kartları yerinde kalır; bu şerit ne yapılacağını söyler.
// Ne zaman çıkacağına lib/sessionHealth.ts karar veriyor.
// ════════════════════════════════════════════════════════════════════════════

import { useState, useSyncExternalStore } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, LogIn, Loader2 } from 'lucide-react'
import { isSessionExpired, subscribeSession } from '../lib/sessionHealth'
import { reconnectSession } from '../lib/forecast/dataverseService.js'

export function SessionExpiredBanner() {
  const expired = useSyncExternalStore(subscribeSession, isSessionExpired, () => false)
  const reduce = useReducedMotion()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)

  const reconnect = async () => {
    setBusy(true)
    setFailed(null)
    try {
      await reconnectSession()   // sayfa yönlenir; dönmezse hata
    } catch (e) {
      setBusy(false)
      setFailed(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <AnimatePresence initial={false}>
      {expired && (
        <motion.div
          role="alert"
          initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
          animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-amber-950">
            <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 self-start text-amber-600 sm:self-center" strokeWidth={2} />
            <p className="min-w-0 flex-1 basis-[calc(100%-2.5rem)] text-[13px] leading-snug sm:basis-auto">
              <span className="font-semibold">Oturumunun süresi doldu.</span>{' '}
              <span className="text-amber-900/85">
                Tahminler, fiyatlar ve bütçe bu yüzden yüklenmiyor; yeniden girince hepsi gelir ve kaldığın sayfaya dönersin.
              </span>
              {failed && <span className="mt-1 block text-[12px] text-rose-700">Yönlendirme başlatılamadı: {failed}</span>}
            </p>
            <button
              type="button"
              onClick={reconnect}
              disabled={busy}
              aria-busy={busy}
              className="inline-flex h-9 w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-foreground px-3.5 text-[13px] font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60 focus-visible:ring-offset-2 disabled:opacity-70 sm:w-auto pointer-coarse:h-11"
            >
              {busy
                ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                : <LogIn aria-hidden="true" className="h-4 w-4" strokeWidth={2.2} />}
              {busy ? 'Yönlendiriliyor…' : 'Yeniden giriş yap'}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
