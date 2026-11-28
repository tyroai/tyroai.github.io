// ════════════════════════════════════════════════════════════════════════════
// Oturum sağlığı — "oturumun süresi doldu" şeridinin beyni (tyroAI ile aynı)
// ────────────────────────────────────────────────────────────────────────────
// Sekme günlerce açık kalınca Entra'nın yenileme anahtarı (SPA'da 24 saat)
// biter; token sessizce alınamaz ve Dataverse istekleri tek tek düşer.
// Eskiden bu anda araya bir pop-up açılıyordu: tarayıcılar çoğunlukla
// engelliyor, kullanıcı yalnızca "veri yüklenemedi" görüyordu.
//
// Şimdi: token alınamadı (InteractionRequired) ya da Dataverse 401 döndü →
// durum "doldu" olur, her sayfada üst çubuğun altında TEK şerit çıkar
// (SessionExpiredBanner) ve tek düğmeyle yeniden giriş yapılır.
//
// Uzun aradan dönüşte (sekme 30 dk'dan uzun gizli kaldı ya da bilgisayar uyudu)
// kullanıcı bir şeye tıklamadan önce sessiz token denemesiyle yoklanır; şerit
// hatayı beklemeden çıkar. Zamanlayıcı yok, yalnız olay.
// ════════════════════════════════════════════════════════════════════════════

const IDLE_MS = 30 * 60_000
const PROBE_COOLDOWN_MS = 60_000

let expired = false
const listeners = new Set<() => void>()

export const isSessionExpired = (): boolean => expired

export function subscribeSession(fn: () => void): () => void {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

function set(next: boolean) {
  if (expired === next) return
  expired = next
  for (const fn of listeners) fn()
}

/** Token alınamadı ya da istek 401 döndü — oturum dolmuş sayılır. */
export function markSessionExpired(): void {
  set(true)
}

/** Yeniden girildi — şerit kalkar. */
export function sessionRestored(): void {
  set(false)
}

/** Kullanıcıya gösterilecek hata — sayfaların kendi hata kartı da bunu söyler. */
export const SESSION_EXPIRED_MESSAGE =
  'Oturumunun süresi doldu — üstteki şeritten "Yeniden giriş yap" ile devam edebilirsin.'

/**
 * Uzun aradan dönüşte yoklar. probe: oturum yaşıyor mu (true) / doldu mu
 * (false) / bilinmiyor mu (null — ağ yok vb., karar verilmez). Kaldırıcı döner.
 */
export function watchSession(probe: () => Promise<boolean | null>): () => void {
  let lastSeen = Date.now()
  let lastProbe = 0
  let busy = false

  const check = async () => {
    const now = Date.now()
    if (busy || expired || now - lastProbe < PROBE_COOLDOWN_MS) return
    busy = true
    lastProbe = now
    try {
      const alive = await probe()
      if (alive === false) set(true)
    } finally {
      busy = false
    }
  }
  const seen = () => {
    const now = Date.now()
    if (now - lastSeen >= IDLE_MS) void check()
    lastSeen = now
  }
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') lastSeen = Date.now()
    else seen()
  }
  const opts = { passive: true, capture: true } as const
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pointerdown', seen, opts)
  window.addEventListener('keydown', seen, opts)
  return () => {
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pointerdown', seen, opts)
    window.removeEventListener('keydown', seen, opts)
  }
}
