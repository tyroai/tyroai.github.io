// ════════════════════════════════════════════════════════════════════════════
// Yeni sürüm kontrolü — "Yeni sürüm hazır" bildiriminin beyni
// ────────────────────────────────────────────────────────────────────────────
// Neden gerekli: uygulama tek sayfa ve sayfalar arası geçiş tam yükleme
// yapmıyor. main'e yapılan her push yeni bir yayın çıkarıyor ama açık kalan
// sekme günlerce eski paketle çalışmaya devam ediyor. Daha kötüsü, yayın eski
// hash'li parçaları sildiği için eski sekmede ilk kez açılan bir sayfa
// (lazy import) 404 alıp çöküyor.
//
// Nasıl: derleme dist/version.json'u yazıyor ve aynı kimliği __APP_VERSION__
// olarak pakete gömüyor (vite.config.ts). Burada sunucudakini okuyup gömülü
// olanla karşılaştırıyoruz; farklıysa yeni yayın var demektir (sıralama yok —
// geri alınan bir yayın da "farklı" sayılır, doğrusu da bu).
//
// Ne zaman kontrol edilir: açılış, sekmeye dönüş, 5 dakikada bir (sekme
// görünürken) ve sayfa geçişi (60 sn sınırıyla). Yeni sürüm BULUNDUĞU ANDA
// bildirim açılır (tyroAI ile aynı: toast + Yenile). Bildirim kendiliğinden
// kapanmadığı ve ekranı kapatmadığı için beklemeye gerek yok.
//   • vite:preloadError → eski parça sunucudan kalkmış; ertelenemez bildirim.
//
// "Sonra" → aynı sürüm için 30 dk sessiz; daha yeni bir yayın gelirse
// beklemeden yeniden sorulur.
//
// Geliştirmede (vite dev) kapalı: version.json yalnızca derlemede üretiliyor.
//
// Durum React dışında, abonelik deseninde tutuluyor; bileşen
// (components/UpdatePrompt.tsx) useSyncExternalStore ile okuyup Sonner
// bildirimini açıyor.
// ════════════════════════════════════════════════════════════════════════════

/** Ağ kontrolleri arasında en az bu kadar süre — gezinme sıklığı istek sayısını belirlemesin */
const CHECK_THROTTLE_MS = 60_000
/** Arka plan kontrol aralığı (yalnızca sekme görünürken) */
const BACKGROUND_INTERVAL_MS = 5 * 60_000
/** "Sonra" sonrası aynı sürüm için sessiz kalma süresi */
const SNOOZE_MS = 30 * 60_000

const ENABLED = !import.meta.env.DEV
const CURRENT_VERSION = __APP_VERSION__

export type UpdatePromptReason =
  /** version.json farklı bir sürüm bildirdi */
  | 'version'
  /** Eski yayına ait bir parça yüklenemedi — yenilemeden devam edilemez */
  | 'chunk'

export type UpdatePromptState = {
  open: boolean
  reason: UpdatePromptReason
  /** Sunucudaki sürüm kimliği (biliniyorsa) */
  version: string | null
  /** Sunucudaki yayının derlenme anı, ISO (biliniyorsa) */
  builtAt: string | null
}

type RemoteVersion = { version: string; builtAt: string | null }

// Anlık görüntü DEĞİŞMEDİKÇE aynı referans kalmalı (useSyncExternalStore
// her render'da okuyor; her seferinde yeni nesne sonsuz döngü demek).
let snapshot: UpdatePromptState = { open: false, reason: 'version', version: null, builtAt: null }
const listeners = new Set<() => void>()

/** Sunucuda bulunan ve bizden FARKLI olan son sürüm; null → güncel ya da bilinmiyor */
let latest: RemoteVersion | null = null
let lastCheckAt = 0
let inflight: Promise<void> | null = null
let snooze: { version: string; until: number } | null = null
/** Son bildirilen sayfa — ilk bildirim açılıştır, gezinme sayılmaz */
let lastPage: string | null = null

function commit(next: UpdatePromptState) {
  snapshot = next
  for (const fn of listeners) fn()
}

export function subscribeUpdatePrompt(fn: () => void): () => void {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

export function getUpdatePrompt(): UpdatePromptState {
  return snapshot
}

// ── Ağ ──────────────────────────────────────────────────────────────────────

async function fetchRemoteVersion(): Promise<RemoteVersion | null> {
  try {
    // ?t= + no-store: GitHub Pages HTML/JSON'u 10 dk önbellekliyor; CDN ya da
    // tarayıcı önbelleğinden eski version.json gelirse yeni yayını kaçırırdık.
    const res = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, {
      cache: 'no-store',
    })
    if (!res.ok) return null
    const data: unknown = await res.json()
    if (!data || typeof data !== 'object') return null
    const { version, builtAt } = data as { version?: unknown; builtAt?: unknown }
    if (typeof version !== 'string' || !version) return null
    return { version, builtAt: typeof builtAt === 'string' ? builtAt : null }
  } catch {
    // Çevrimdışı, 404 (version.json'dan önceki bir yayın), bozuk JSON → sessiz.
    // Bir sonraki tetikleyicide yeniden denenir.
    return null
  }
}

/**
 * Sunucudaki sürümü kontrol eder ve sonucu `latest`'e yazar; istemi AÇMAZ.
 * 60 sn içinde ikinci kez ağa çıkmaz; süren bir istek varsa onu paylaşır.
 */
function checkForUpdate(): Promise<void> {
  if (inflight) return inflight
  const now = Date.now()
  if (now - lastCheckAt < CHECK_THROTTLE_MS) return Promise.resolve()
  // Zaman damgası istekten ÖNCE: başarısız denemeler de sınıra tabi —
  // çevrimdışıyken her gezinmede istek atılmasın.
  lastCheckAt = now
  inflight = fetchRemoteVersion()
    .then((remote) => {
      if (!remote) return // bilinmiyor → eldeki bilgiyi koru
      latest = remote.version !== CURRENT_VERSION ? remote : null
    })
    .finally(() => { inflight = null })
  return inflight
}

// ── İstem ───────────────────────────────────────────────────────────────────

function isSnoozed(version: string): boolean {
  return snooze !== null && snooze.version === version && Date.now() < snooze.until
}

/** Bilinen yeni sürüm varsa ve ertelenmemişse istemi açar */
function showIfDue(): void {
  if (snapshot.open || !latest || isSnoozed(latest.version)) return
  commit({ open: true, reason: 'version', version: latest.version, builtAt: latest.builtAt })
}

/**
 * App.tsx her aktif sayfa değişiminde çağırır. İlk çağrı açılıştır (gezinme
 * değil); sonrakilerde önce arka planda bulunmuş sürüm varsa hemen sorulur,
 * ardından (sınır izin veriyorsa) taze bir kontrol yapılır ve o da yeni sürüm
 * bulursa yine hemen sorulur.
 */
export function notifyPageNavigation(page: string): void {
  if (!ENABLED) return
  const previous = lastPage
  lastPage = page
  if (previous === null || previous === page) return
  showIfDue()
  void checkForUpdate().then(showIfDue)
}

/** "Sonra" — bu sürüm için 30 dk sessiz kal */
export function dismissUpdatePrompt(): void {
  if (!snapshot.open) return
  const version = snapshot.version ?? latest?.version ?? null
  if (version) {
    snooze = { version, until: Date.now() + SNOOZE_MS }
    // Süre dolunca (sekme görünürse) yeniden sor
    window.setTimeout(() => { if (document.visibilityState === 'visible') showIfDue() }, SNOOZE_MS + 1000)
  }
  // İçerik korunuyor, yalnızca open kapanıyor: çıkış animasyonu sürerken
  // başlık/metin boşalıp kutu bir an boş görünmesin.
  commit({ ...snapshot, open: false })
}

/** "Yenile" — App aktif sayfayı sessionStorage'da tuttuğu için aynı sayfada açılır */
export function reloadForUpdate(): void {
  window.location.reload()
}

/**
 * Eski yayına ait bir parça yüklenemedi (Vite'ın vite:preloadError olayı).
 * Erteleme dikkate alınmaz: bu noktadan sonra açılan sayfalar çalışmayacak.
 */
function onPreloadError(): void {
  if (snapshot.open && snapshot.reason === 'chunk') return
  commit({
    open: true,
    reason: 'chunk',
    version: latest?.version ?? null,
    builtAt: latest?.builtAt ?? null,
  })
}

/**
 * Arka plan tetikleyicilerini kurar: sekmeye dönüş, 5 dakikalık aralık ve
 * vite:preloadError. Açılışta da bir kez kontrol eder (önbellekten eski
 * index.html gelmiş olabilir). Yeni sürüm bulunursa bildirim hemen açılır.
 * Temizleme fonksiyonu döner.
 */
export function startUpdateWatcher(): () => void {
  if (!ENABLED) return () => {}

  const checkIfVisible = () => {
    // Bulunursa hemen bildir (ertelenmediyse) — bildirim kendiliğinden kapanmaz
    // ve ekranı kapatmaz, sayfa geçişini beklemeye gerek yok.
    if (document.visibilityState === 'visible') void checkForUpdate().then(showIfDue)
  }

  document.addEventListener('visibilitychange', checkIfVisible)
  // preventDefault ÇAĞRILMIYOR: Vite hatayı yine fırlatsın ki lazy import
  // reddedilsin ve sayfa ErrorBoundary'nin "yeni sürüm" kartına düşsün.
  // Engellersek import undefined ile çözülür ve anlamsız bir TypeError alırdık.
  window.addEventListener('vite:preloadError', onPreloadError)
  const timer = window.setInterval(checkIfVisible, BACKGROUND_INTERVAL_MS)
  checkIfVisible()

  return () => {
    document.removeEventListener('visibilitychange', checkIfVisible)
    window.removeEventListener('vite:preloadError', onPreloadError)
    window.clearInterval(timer)
  }
}
