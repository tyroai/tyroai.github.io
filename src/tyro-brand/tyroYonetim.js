// Yönetimin ortak defteri: tyro admin yazar, bütün uygulamalar okur. Kim hangi uygulamayı açar, hangisi bakımda, TYRO öneriyor mu;
// bir de bu tarayıcının GERÇEK oturum ve hata kaydı. Hepsi tarayıcıda durur, hiçbir yere gitmez. Çerçevesiz: satır içi betik de kullanır.
// Anahtarlar `demo-` ile başlar: veri seti değişince silinmez (`demo/datasets/secim.js › KEEP`).
const KEY = "demo-yonetim.v1", LOG = "demo-kayit.v1", SEAT = "tyro-oturum"
/** Demo kullanıcısının kadrodaki kimliği (roster.js) */
export const MY_ID = "k1"
/** Düzeyler, azdan çoğa */
export const LEVELS = ["yok", "gorur", "duzenler", "yonetir"]
const EMPTY = { access: {}, closed: {}, tyro: { oneri: true }, requests: [] }

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) ?? "null") ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* özel pencere */ } }

/** { access: { kişi: { uygulama: düzey } } yalnız değişenler · closed: { uygulama: { note, until } } bakımda · tyro: { oneri } · requests: [{ id, who, app, at, why }] } */
export const yonetim = () => ({ ...EMPTY, ...read(KEY, {}) })
/** Değiştir: setYonetim((y) => ({ ...y, … })). Öteki sekmeler ve aynı sayfa "tyro:yonetim" olayıyla duyar */
export function setYonetim(f) {
  const next = f(yonetim())
  write(KEY, next)
  dispatchEvent(new CustomEvent("tyro:yonetim"))
  return next
}
export function onYonetim(f) {
  const s = (e) => e.key === KEY && f()
  addEventListener("tyro:yonetim", f)
  addEventListener("storage", s)
  return () => { removeEventListener("tyro:yonetim", f); removeEventListener("storage", s) }
}

/** Demo kullanıcısı bu uygulamayı açabilir mi: null (açık) | "yetki" | "bakim". Ana uygulama ve yönetim hep açık: kendini dışarıda bırakamaz */
export function gateOf(app) {
  if (app === "tyro" || app === "admin") return null
  const y = yonetim()
  if (y.access[MY_ID]?.[app] === "yok") return "yetki"
  return y.closed[app] ? "bakim" : null
}
/** Kapıdan erişim iste: panelde bekleyen talep olur. Aynı istek ikinci kez yazılmaz */
export const askAccess = (app, why = "") => setYonetim((y) => (y.requests.some((r) => r.who === MY_ID && r.app === app) ? y : { ...y, requests: [...y.requests, { id: `t${Date.now().toString(36)}`, who: MY_ID, app, at: Date.now(), why }] }))

/** Bu tarayıcının kaydı: { sessions: [{ id, app, start, last, w }], errors: [{ id, app, at, text, where, page }] } yeniden eskiye */
export const kayit = () => ({ sessions: [], errors: [], ...read(LOG, {}) })
export const clearKayit = () => write(LOG, { sessions: [], errors: [] })

/** Sayfa açılınca çağrılır (demo/apps/kayitPlugin.mjs): oturumu ve hataları yazar */
export function keepRecord(app) {
  const now = Date.now(), put = (f) => write(LOG, f(kayit())), tag = `${SEAT}-${app}`
  let id = null
  try { id = sessionStorage.getItem(tag); if (!id) { id = `o${now.toString(36)}`; sessionStorage.setItem(tag, id) } } catch { id = `o${now.toString(36)}` }
  const beat = () => put((k) => { const old = k.sessions.find((s) => s.id === id), s = { ...(old ?? { id, app, start: now }), last: Date.now(), w: innerWidth }; return { ...k, sessions: [s, ...k.sessions.filter((x) => x.id !== id)].slice(0, 60) } })
  beat()
  const t = setInterval(() => document.visibilityState === "visible" && beat(), 20000)
  addEventListener("pagehide", beat)
  const fail = (text, where = "") => text && put((k) => ({ ...k, errors: [{ id: `h${Date.now().toString(36)}`, app, at: Date.now(), text: String(text).slice(0, 180), where: String(where).split("/").pop().split("?")[0].slice(0, 60), page: location.hash || location.pathname }, ...k.errors].slice(0, 60) }))
  addEventListener("error", (e) => e.message && fail(e.message, e.filename ? `${e.filename}:${e.lineno}` : ""))
  addEventListener("unhandledrejection", (e) => fail(e.reason?.message ?? e.reason))
  return () => clearInterval(t)
}
