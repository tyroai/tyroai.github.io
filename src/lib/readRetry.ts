/**
 * Okuma isteğinde bağlantı koptuğunda TEK sessiz yeniden deneme (görevli istemcileri:
 * `tyroService`, `leaveService`). Anlık kopma (Wi-Fi değişimi, VPN, uykudan uyanma) aynı anda
 * bütün istekleri düşürüyor; ikinci deneme genelde geçer, kişi hata kartı görmez, hata kaydı
 * gürültüyle dolmaz. Yazma (POST) asla tekrarlanmaz: aynı izin iki kez gitmesin.
 *
 * Zaman aşımı yalnız istek sürerken bağlantı değiştiyse (`online` ya da sekme görünür oldu)
 * tekrarlanır: gerçekten yavaş bir ERP'de kişiyi iki kez bekletmeyiz.
 */

export const READ_RETRY_DELAY_MS = 1500

let lastChange = 0

if (typeof window !== "undefined") {
  const mark = () => {
    lastChange = Date.now()
  }
  window.addEventListener("online", mark)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") mark()
  })
}

/** Yöntemi yok, GET ya da HEAD olan istek okumadır. */
export function isRead(init: RequestInit | undefined): boolean {
  const method = (init?.method ?? "GET").toUpperCase()
  return method === "GET" || method === "HEAD"
}

/** Okuma isteği bu hatayla düştüyse bir kez daha denensin mi. */
export function shouldRetryRead(
  init: RequestInit | undefined,
  err: unknown,
  startedAt: number,
  changedAt: number = lastChange,
  online: boolean = typeof navigator === "undefined" ? true : navigator.onLine !== false,
): boolean {
  if (!isRead(init) || !online) return false
  const timeout = (err as Error | null)?.name === "TimeoutError"
  return !timeout || changedAt >= startedAt
}

export const waitBeforeRetry = (ms: number = READ_RETRY_DELAY_MS) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Testler için: son bağlantı değişimini elle işaretle. */
export function __markConnectionChange(at: number = Date.now()): void {
  lastChange = at
}
