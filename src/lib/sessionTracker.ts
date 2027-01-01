import { browserOf } from "@/lib/clientErrorsSend"
import { gorevliIdToken } from "@/lib/gorevliId"
import { msalInstance } from "@/lib/msal"
import {
  advance,
  expired,
  joinTab,
  leaveTab,
  newSession,
  payloadOf,
  restore,
  show,
  signatureOf,
  touch,
  type EndReason,
  type LoginKind,
  type Presence,
  type SessionState,
} from "@/lib/sessionClock"

/**
 * Oturum kaydının tarayıcı yarısı (tembel; giriş `lib/appSession`). Aynı tarayıcıdaki sekmeler tek
 * oturumu paylaşır: durum localStorage'da, her olayda okunup yazılır (`sessionClock`). Görevliye
 * (`api/tyro/session`) yalnız şu anlarda gönderilir: oturum açılınca · yeni sekme açılınca · sekme
 * arkaya geçince (sekmeler arası en sık 5 dk'da bir) · sekme kapanırken · çıkışta. Oturum ancak son
 * sekme kapanınca "kapatıldı" olur. Hiç fırlatmaz. Belge: docs/features/oturum-kaydi.md.
 */

const APP = "tyroAI"
const STORE = "tyro-app-session-v2"
// Sekme başına tutulan eski kayıt; ortak kayda geçince silinir.
const OLD_STORE = "tyro-app-session"
export const FRESH_LOGIN = "tyro-fresh-login"
const HIDDEN_SEND_GAP_MS = 5 * 60_000
// Hareket olayları en sık saniyede bir işlenir: kaydırma her karede depoya yazmasın.
const ACTIVITY_GAP_MS = 1000

const tab = crypto.randomUUID()
let myPage = "/"
let presence: Presence = { visible: true, focused: true }
let token: string | null = null
let lastSig = ""
let lastMove = 0
let started = false
// Depo yazılamıyorsa (dolu, kapalı) durum bellekte tutulur. Yoksa her hareket "oturum yok" görüp
// yeni oturum açar ve istek gönderirdi.
let memory: SessionState | null = null
let storageBroken = false

function area(kind: "local" | "session"): Storage | null {
  try {
    return kind === "local" ? localStorage : sessionStorage
  } catch {
    return null
  }
}
const read = (kind: "local" | "session", k: string) => {
  try {
    return area(kind)?.getItem(k) ?? null
  } catch {
    return null
  }
}
const write = (kind: "local" | "session", k: string, v: string | null): boolean => {
  try {
    const store = area(kind)
    if (!store) return false
    if (v === null) store.removeItem(k)
    else store.setItem(k, v)
    return true
  } catch {
    return false
  }
}

const owner = () =>
  (msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0])?.localAccountId ?? ""

/** Ortak durum: yoksa, bozuksa ya da başka hesabınsa `null`. */
function load(): SessionState | null {
  const s = storageBroken ? memory : restore(read("local", STORE))
  return s && s.owner === owner() ? s : null
}
function save(s: SessionState | null) {
  memory = s
  if (!storageBroken && !write("local", STORE, s ? JSON.stringify(s) : null)) storageBroken = true
}

/** Kayıt hiçbir koşulda uygulamayı bozmaz: hata yutulur (hata kaydına da istek gitmez). */
function safe<A extends unknown[]>(fn: (...args: A) => void) {
  return (...args: A) => {
    try {
      fn(...args)
    } catch {
      // oturum kaydı düşer, uygulama sürer
    }
  }
}

function presenceNow(): Presence {
  return { visible: document.visibilityState === "visible", focused: document.hasFocus() }
}

/** Yeni giriş işareti (sekmenin kendi deposunda) bir kez okunur. */
function freshLogin(): boolean {
  const fresh = read("session", FRESH_LOGIN) === "1"
  write("session", FRESH_LOGIN, null)
  return fresh
}

function meta() {
  const ua = navigator.userAgent
  const coarse = globalThis.matchMedia?.("(pointer: coarse)").matches ?? false
  return {
    build:
      document.querySelector<HTMLMetaElement>('meta[name="tyro-build"]')?.content?.slice(0, 7) ??
      "",
    // Cihaz sınıfı ayrı alanda (çevrilmiş etiketle gösterilir): metinde yalnız tarayıcı · işletim sistemi.
    browser: browserOf(ua, coarse).split(" · ").slice(0, 2).join(" · "),
    device: /iPad|Tablet/.test(ua) ? "tablet" : coarse ? "mobile" : "desktop",
    pwa: globalThis.matchMedia?.("(display-mode: standalone)").matches ?? false,
    lang: (document.documentElement.lang || "").slice(0, 2),
  }
}

async function refreshToken() {
  token = (await gorevliIdToken(false)) ?? token
}

/** Değişen bir şey varsa gönderir; gönderim sayısı ve anı ortak duruma yazılır. */
function send(s: SessionState, end?: EndReason, force = false): SessionState {
  const body = { ...payloadOf(s, APP, end), ...meta() }
  const sig = signatureOf(body)
  if (!force && sig === lastSig) return s
  lastSig = sig
  const go = (id: string | null) => {
    if (!id) return
    fetch("/api/tyro/session", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Tyro-Id": id },
      body: JSON.stringify(body),
      cache: "no-store",
      keepalive: true,
    }).catch(() => {})
  }
  if (token) go(token)
  else void refreshToken().then(() => go(token))
  return { ...s, pings: s.pings + 1, sentAt: Date.now() }
}

/** Yeni oturum; süresi dolmuş eski oturum varsa önce son hâli gönderilir. */
function begin(now: number, login: LoginKind, old: SessionState | null): SessionState {
  if (old) send(advance(old, now, presence))
  lastSig = ""
  const s = newSession(crypto.randomUUID(), now, myPage, login, owner(), tab)
  return send(s, undefined, true)
}

function onActivity() {
  if (!started) return
  const now = Date.now()
  if (now - lastMove < ACTIVITY_GAP_MS) return
  lastMove = now
  const s = load()
  if (!s || expired(s, now)) {
    save(begin(now, "cached", s))
    return
  }
  // Kullanıcı bu sekmeyle uğraşıyor: ortak sayfa bu sekmenin sayfasıdır. Tarayıcı sekme değişiminde
  // her zaman görünürlük/odak olayı vermiyor; aralık önce eski sayfaya yazılır (`touch`).
  const next = touch(s, now, presence)
  save(joinTab(next.page === myPage ? next : { ...next, page: myPage }, tab))
}

function onPresence() {
  if (!started) return
  const now = Date.now()
  const was = presence
  presence = presenceNow()
  const s = load()
  if (!s || expired(s, now)) {
    // Oturum bitmiş (ya da başka sekmede çıkış yapılmış): bu sekme öne gelince yenisi açılır.
    if (presence.visible) save(begin(now, "cached", s))
    return
  }
  // Arkadan arkaya geçiş: bu sekmenin saate söyleyecek bir şeyi yok.
  if (!was.visible && !presence.visible) return
  const cameForward = presence.visible && (!was.visible || (presence.focused && !was.focused))
  let next = cameForward ? show(s, now, myPage, was) : advance(s, now, was)
  next = joinTab(next, tab)
  if (!presence.visible) {
    if (now - next.sentAt >= HIDDEN_SEND_GAP_MS) next = send(next)
    void refreshToken()
  }
  save(next)
}

function onPageHide() {
  if (!started) return
  const s = load()
  if (!s) return
  const now = Date.now()
  // Arkadaki sekme kapanırken öndeki sekmenin süresini yutmasın: saat yalnız öndeyse ilerler.
  const next = leaveTab(presence.visible ? advance(s, now, presence) : s, tab)
  const last = next.tabs.length === 0
  save(send(next, last ? "closed" : undefined, last))
}

function onPageShow(e: PageTransitionEvent) {
  if (!started || !e.persisted) return
  presence = presenceNow()
  const s = load()
  if (s && !expired(s, Date.now())) save(joinTab(s, tab))
}

const ACTIVITY = ["pointerdown", "keydown", "wheel", "touchstart", "mousemove"] as const

/** Bir kez: ortak oturuma katılır (yoksa ya da yeni girişse açar) ve olayları dinler. */
function start(page: string) {
  if (started || !owner()) return
  started = true
  myPage = page
  write("session", OLD_STORE, null)
  const now = Date.now()
  presence = presenceNow()
  void refreshToken()
  const fresh = freshLogin()
  const s = load()
  if (fresh || !s || expired(s, now)) {
    save(begin(now, fresh ? "new" : "cached", s && !fresh ? s : null))
  } else {
    // Yeni sekme oturuma katılır. Önde açıldıysa bir sayfa görüntüleme; arkada açılan (yeni sürümle
    // kendiliğinden yenilenen) sekme ne sayfayı ne sayıyı değiştirir.
    const joined = joinTab(s, tab)
    const next = presence.visible
      ? { ...show(joined, now, page), pageviews: joined.pageviews + 1, lastActivity: now }
      : joined
    save(send(next, undefined, true))
  }
  const activity = safe(onActivity)
  const presenceChange = safe(onPresence)
  for (const type of ACTIVITY) addEventListener(type, activity, { passive: true, capture: true })
  addEventListener("scroll", activity, { passive: true, capture: true })
  document.addEventListener("visibilitychange", presenceChange)
  addEventListener("focus", presenceChange)
  addEventListener("blur", presenceChange)
  addEventListener("pagehide", safe(onPageHide))
  addEventListener("pageshow", safe(onPageShow))
}

/** Bu sekmede sayfa değişti. Ortak sayfa ve görüntüleme sayısı yalnız öndeki sekmede değişir. */
function pageChanged(page: string) {
  if (!started) return
  const moved = page !== myPage
  myPage = page
  const now = Date.now()
  const s = load()
  if (!s || expired(s, now)) {
    save(begin(now, "cached", s))
    return
  }
  if (!presence.visible || !moved) {
    save(joinTab(s, tab))
    return
  }
  // Aralık eski sayfaya yazılır (ortak sayfa başka sekmeninki olabilir), sonra bu sekmenin sayfası.
  const next = { ...touch(s, now, presence), page }
  save(joinTab({ ...next, pageviews: next.pageviews + 1 }, tab))
}

/** Çıkış: ortak oturum "çıkış yaptı" olarak kapanır ve silinir (öteki sekmeler de bırakır). */
function end(reason: EndReason) {
  if (!started) return
  const s = load()
  if (!s) return
  const now = Date.now()
  send(presence.visible ? advance(s, now, presence) : s, reason, true)
  save(null)
}

export const startTracking = safe(start)
export const trackPage = safe(pageChanged)
export const endTracking = safe(end)
