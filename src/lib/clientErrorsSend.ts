import type { ClientErrorInput } from "@/lib/clientErrors"

/**
 * Hata kaydının tembel yarısı: tekrar süzgeci, tarayıcı bilgisi ve gönderim. İlk pakette yalnız
 * `lib/clientErrors` durur; bu parça ilk hata anında iner. Kurallar orada.
 */

const SAME_MS = 10 * 60_000
const SESSION_MAX = 20
const seen = new Map<string, number>()
let sent = 0

/** Testler için: sayaçları sıfırla. */
export function resetClientErrors(): void {
  seen.clear()
  sent = 0
}

const buildOf = () =>
  document.querySelector<HTMLMetaElement>('meta[name="tyro-build"]')?.content?.slice(0, 7) ?? ""

const BROWSERS: [RegExp, string][] = [
  [/Edg\/(\d+)/, "Edge"],
  [/(?:Chrome|CriOS)\/(\d+)/, "Chrome"],
  [/Firefox\/(\d+)/, "Firefox"],
  [/Version\/(\d+).*Safari/, "Safari"],
]

/** "Chrome 131 · macOS · masaüstü": sürüm ayrıntısı yok, cihaz sınıfı var. */
export function browserOf(ua: string, coarse: boolean): string {
  let name = "Tarayıcı"
  for (const [re, label] of BROWSERS) {
    const m = re.exec(ua)
    if (m) {
      name = `${label} ${m[1]}`
      break
    }
  }
  const os = /iPhone|iPad|iPod/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : "Diğer"
  const device = /iPad|Tablet/.test(ua) ? "tablet" : coarse ? "telefon" : "masaüstü"
  return `${name} · ${os} · ${device}`
}

/** Graph yolundan kişisel kısım çıkar: posta, kimlik, sorgu. "/users/•/photo/$value" */
export function graphOp(method: string, url: string): string {
  const path = url.replace(/^https?:\/\/[^/]+\/(?:v1\.0|beta)/i, "").split("?")[0]
  const safe = path
    .split("/")
    .map((s) => (/@|^[0-9a-f-]{20,}$|^[A-Za-z0-9_=-]{30,}$/i.test(decodeURIComponent(s)) ? "•" : s))
    .join("/")
  return `${method} ${safe}`.slice(0, 150)
}

/**
 * Graph'ın son cevabı (yeniden denemelerden sonra) hata ise: kişinin kendi verisinde yetki yok
 * (`/me…` 403), kısıtlama (429) ve sunucu hatası (5xx) yazılır. Başkasının takvimine 403 ve
 * 404 olağan, yazılmaz.
 */
export function graphInput(
  method: string,
  url: string,
  status: number,
  code?: string,
): ClientErrorInput | null {
  const op = graphOp(method, url)
  const own = / \/me(\/|$)/.test(op)
  const kind =
    status === 403 && own ? "denied" : status === 429 ? "busy" : status >= 500 ? "server" : null
  return kind ? { area: "graph", kind, op, status, message: code ?? null } : null
}

/** Sayfa hata anında okunur (`page`, `pathname`): tembel parça indiğinde adres değişmiş olabilir. */
export function record(given: ClientErrorInput, page: string, pathname: string): void {
  const { error, extra, ...rest } = given
  const input = "error" in given ? { ...describeError(error), ...rest } : rest
  if (extra) input.detail = [input.detail, extra].filter(Boolean).join("\n—\n")
  const key = [input.area, input.kind, input.op ?? "", input.status ?? "", pathname].join("|")
  const now = Date.now()
  const last = seen.get(key)
  if (last && now - last < SAME_MS) return
  if (sent >= SESSION_MAX) return
  seen.set(key, now)
  sent += 1
  const coarse = globalThis.matchMedia?.("(pointer: coarse)").matches ?? false
  void send({ ...input, page, build: buildOf(), browser: browserOf(navigator.userAgent, coarse) })
}

async function send(body: Record<string, unknown>): Promise<void> {
  try {
    // Oturum yoksa kayıt da yok (giriş sayfası, çıkış sonrası).
    const { gorevliIdToken } = await import("@/lib/gorevliId")
    const token = await gorevliIdToken(false)
    if (!token) return
    await fetch("/api/tyro/client-error", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Tyro-Id": token },
      body: JSON.stringify(body),
      cache: "no-store",
      // Sayfa hemen ardından yenilense de (bayat parça) istek gitsin.
      keepalive: true,
    })
  } catch {
    // sessiz
  }
}

/** Atılan şeyin kısa iletisi ve yığının ilk satırları (Error olmayabilir). */
export function describeError(error: unknown): { message: string; detail: string | null } {
  try {
    if (error instanceof Error) {
      const stack = error.stack?.split("\n").slice(0, 8).join("\n") ?? null
      return { message: `${error.name}: ${error.message}`, detail: stack }
    }
    return { message: String(error), detail: null }
  } catch {
    return { message: "Unknown error", detail: null }
  }
}

// Sayfanın kendisinden olmayan ya da zararsız gürültü.
const NOISE =
  /ResizeObserver loop|^Script error\.?$|AbortError|The user aborted|Load failed|NetworkError when attempting|Failed to fetch|chrome-extension:|moz-extension:|safari-extension:/i

/** `watchUncaughtErrors`ın yakaladığı: gürültü değilse çöküş olarak yazılır. */
export function uncaught(
  op: string,
  value: unknown,
  file: string,
  page: string,
  pathname: string,
): void {
  const { message, detail } = describeError(value)
  if (NOISE.test(message) || NOISE.test(file)) return
  record({ area: "app", kind: "crash", op, message, detail }, page, pathname)
}
