/**
 * Hata kaydı — tarayıcı tarafı. Kullanıcının gördüğü hata görevliye gider (`api/tyro` ›
 * client-error), `tyro_clienterrors`'a yazılır; yönetici Güvenlik › Hata kaydı'nda görür.
 *
 * Kurallar: hiç fırlatmaz, kullanıcıya hiçbir şey göstermez (yazılamazsa sessizce vazgeçer);
 * aynı hata 10 dakikada bir kez, oturumda en çok 20 kayıt; çevrimdışıyken ve geliştirmede
 * gönderilmez. Ad ve posta görevlide kimlik belgesinden okunur — buradan gitmez. İlk pakette
 * yalnız bu giriş; süzgeç ve gönderim `clientErrorsSend` (ilk hatada iner).
 * Belge: docs/features/hata-kaydi.md.
 */

export interface ClientErrorInput {
  /** Bölüm: "selfservice" · "tyro" · "graph" · "app" · "widget" … */
  area: string
  /** Tür: "crash" · "denied" · "busy" · "rejected" · "server" · "timeout" · "network" … */
  kind: string
  /** İşlem: görevli işlemi, Graph yolu (kimliksiz) ya da widget kimliği. */
  op?: string | null
  status?: number | null
  message?: string | null
  detail?: string | null
  /** Atılan şey: ileti ve yığın tembel parçada çıkarılır (`message`/`detail` boşsa). */
  error?: unknown
  /** `detail`in altına eklenir (ör. bileşen yığını). */
  extra?: string | null
}

type Sender = typeof import("@/lib/clientErrorsSend")
type Run = (m: Sender, page: string, pathname: string) => void

// Sayfa hata anında okunur: tembel parça indiğinde adres değişmiş olabilir.
function later(run: Run): void {
  try {
    if (import.meta.env.DEV && !import.meta.env.VITEST) return
    if (navigator.onLine === false) return
    const { pathname, search } = location
    import("@/lib/clientErrorsSend").then(
      (m) => run(m, `${pathname}${search}`, pathname),
      () => {},
    )
  } catch {
    // Kayıt hiçbir koşulda kullanıcının işini bozmaz.
  }
}

/** Hata kaydına bir satır gönder. Senkron döner; gönderim arkada, sonucu beklenmez. */
export function reportClientError(input: ClientErrorInput): void {
  later((m, page, path) => m.record(input, page, path))
}

/** Graph'ın son hatası: hangilerinin yazılacağı `clientErrorsSend.graphInput`ta. */
export function reportGraphFailure(method: string, url: string, status: number, code?: string) {
  if (status < 403 || status === 404) return
  later((m, page, path) => {
    const input = m.graphInput(method, url, status, code)
    if (input) m.record(input, page, path)
  })
}

/**
 * Yakalanmamış hata ve reddedilmiş söz: bir kez, uygulama açılışında. Gürültü süzgeci ve ileti
 * tembel parçada (`clientErrorsSend.uncaught`).
 */
export function watchUncaughtErrors(): void {
  window.addEventListener("error", (e) => {
    const value = e.error ?? e.message
    later((m, page, path) => m.uncaught("window.error", value, e.filename ?? "", page, path))
  })
  window.addEventListener("unhandledrejection", (e) => {
    later((m, page, path) => m.uncaught("promise", e.reason, "", page, path))
  })
}
