/**
 * SESSİZ UYKU — uygulama kimse bakmıyorken kendiliğinden istek atmaz. Sekme gizliyse ya da
 * 15 dakika dokunulmadıysa "uykuda"dır: zamanlayıcıyla soran her şey (`isAsleep()`) sormaz.
 * İlk dokunuşta (tıklama, fare, klavye, kaydırma), sayfa değişince ya da sekmeye dönünce uyanır ve `onWake` aboneleri süresi geçen veriyi BİR KEZ
 * okur. Ekrandaki veri yenisi gelene dek kalır, popup yok (Slack, Teams, Outlook Web'in yolu).
 *
 * Uykuda sürenler bilinçli: toplantı uyarısı (bellekteki takvimden; takvim 30 dk'da bir yine okunur),
 * çalan radyo, gelen sohbet cevabı, sesli not, odak sayacı. Süs animasyonları ayrı: `lib/restMode`.
 * Kural: `docs/tazelik.md` › Sessiz uyku.
 */

export const SLEEP_IDLE_MS = 15 * 60_000
const CHECK_MS = 30_000
const INPUT = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const

let started = false
let asleep = false
let asleepSince = 0
let lastInput = 0
const wakers = new Set<(awayMs: number) => void>()

const hidden = () => typeof document !== "undefined" && document.visibilityState === "hidden"

function evaluate(now = Date.now()): void {
  const should = hidden() || now - lastInput >= SLEEP_IDLE_MS
  if (should === asleep) return
  asleep = should
  if (asleep) {
    asleepSince = now
    return
  }
  const away = now - asleepSince
  for (const fn of [...wakers]) {
    try {
      fn(away)
    } catch {
      // Bir abonenin hatası ötekini susturmasın.
    }
  }
}

function start(): void {
  if (started || typeof window === "undefined") return
  started = true
  lastInput = Date.now()
  asleep = hidden()
  asleepSince = asleep ? lastInput : 0
  const onInput = () => {
    lastInput = Date.now()
    // Uyanıkken her harekette iş yok; yalnız uykudan çıkış hesaplanır.
    if (asleep) evaluate(lastInput)
  }
  for (const type of INPUT) window.addEventListener(type, onInput, { capture: true, passive: true })
  // Sayfanın içinde dokunuş olmadan dönüş: tarayıcının geri/ileri düğmesi, bildirimden pencereye.
  window.addEventListener("popstate", onInput)
  window.addEventListener("focus", onInput)
  document.addEventListener("visibilitychange", () => evaluate())
  // Boşta kalmayı fark etmek için seyrek bakış; ağ ya da çizim yok.
  window.setInterval(() => evaluate(), CHECK_MS)
}

/** Uygulama uykuda mı: zamanlayıcıyla istek atan her şey önce buna bakar. */
export function isAsleep(): boolean {
  start()
  return asleep
}

/**
 * Uyanınca (sekmeye dönüş ya da 15 dk sonra ilk dokunuş) çağrılır; `awayMs` ne kadar uyunduğu.
 * Çağıran yalnız süresi geçmiş veriyi okur. Dönen işlev aboneliği kaldırır.
 */
export function onWake(fn: (awayMs: number) => void): () => void {
  start()
  wakers.add(fn)
  return () => {
    wakers.delete(fn)
  }
}

/** Test için: başlangıç hâli ve elle saat. */
export function __sleepTesting(): {
  evaluate: (now?: number) => void
  input: (now?: number) => void
} {
  start()
  return {
    evaluate,
    input: (now = Date.now()) => {
      lastInput = now
      if (asleep) evaluate(now)
    },
  }
}
