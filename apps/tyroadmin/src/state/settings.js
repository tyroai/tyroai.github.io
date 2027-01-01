// Ayarlar: panelin kendi ayarları ve uygulamaların ayarları. Uygulamaların okuduğu iki yer vardır: tema ve veri seti kitte, kapılar ve TYRO önerileri defterde.
import { app, APPS } from "@/data/apps.js"
import { store } from "./store.js"

/** [anahtar, bölüm, ad, açıklama, seçenekler (yoksa aç/kapa), varsayılan] */
export const SETTINGS = [
  ["dil", "varsayilan", "Dil", "Yeni gelen bu dille başlar", [["tr", "Türkçe"], ["en", "English"]], "tr"],
  ["acilis", "varsayilan", "Açılış uygulaması", "Girişten sonra ilk açılan", APPS.map((a) => [a.id, a.short]), "tyro"],
  ["sure", "guvenlik", "Oturum süresi", "Sonra yeniden giriş istenir", [[4, "4 saat"], [8, "8 saat"], [12, "12 saat"], [24, "1 gün"]], 8],
  ["iki", "guvenlik", "İki adımlı giriş", "Telefona gelen kodla doğrulama", [["kapali", "Kapalı"], ["yonetici", "Yöneticiler"], ["herkes", "Herkes"]], "yonetici"],
  ["uyari", "guvenlik", "Şüpheli giriş bildirimi", "Alışılmadık saat ya da şehirde haber ver", null, true],
  ["posta", "tyro", "Postayı okuyabilir", "Yanıt taslağı ve özet için", null, true],
  ["takvim", "tyro", "Takvimi okuyabilir", "Toplantı hazırlığı için", null, true],
  ["belge", "tyro", "Belgeleri okuyabilir", "Sorulara kaynak göstermek için", null, true],
  ["kayitOturum", "saklama", "Oturum kaydı", "Sonra kendiliğinden silinir", [[30, "30 gün"], [90, "90 gün"], [180, "180 gün"], [365, "1 yıl"]], 180],
  ["kayitHata", "saklama", "Hata kaydı", "Çözülen hatalar da dahil", [[30, "30 gün"], [90, "90 gün"], [180, "180 gün"]], 90],
].map(([id, part, name, note, options, first]) => ({ id, part, name, note, options: options?.map(([v, label]) => ({ id: v, label })), first }))
export const DOMAINS = ["tyrotech.example", "tyro.example"]
const byId = new Map(SETTINGS.map((x) => [x.id, x]))
export const setting = (id, s = store.get()) => s.set[id] ?? byId.get(id)?.first
export const domains = (s = store.get()) => s.set.alan ?? DOMAINS
/** Değerin ekranda yazan hali */
const word = (o, v) => (o.options ? o.options.find((x) => x.id === v)?.label ?? String(v) : v ? "Açık" : "Kapalı")
export const settingText = (id, v) => word(byId.get(id), v)
export const settingName = (id) => byId.get(id)?.name ?? id

/** Uygulamanın ayarları: [{ id, name, note, options, value, first, changed }] */
export const paramsOf = (id, s = store.get()) => app(id).set.map(([k, name, note, options, first]) => { const value = s.params[id]?.[k] ?? first; return { id: k, name, note, options: options?.map(([v, label]) => ({ id: v, label })), value, first, changed: value !== first } })
export const paramText = (p, v) => word(p, v)
export const closedOf = (id, s = store.get()) => s.led.closed[id] ?? null
export const tips = (s = store.get()) => s.led.tyro?.oneri !== false

// ── Demo verisi: uygulamanın bu tarayıcıdaki kayıtları ──
/** Uygulamalar arası ortak olanlar silinmez: tema, dil, veri seti, palet, defter */
const SHARED = /^(demo-|tyro-(theme|palette|locale|locale-v2|word-color|ipucu|rail)\b)/
const mineOf = (id) => (id === "tyro" ? (k) => /^tyro[-.]/.test(k) && !SHARED.test(k) && !k.startsWith("tyro-ticket") : (k) => (k.startsWith(`tyro${id}.`) || k.startsWith(`tyro${id}-`) || k.startsWith(`tyro-${id}-`)) && !SHARED.test(k) && !/-(palette|theme|locale)$/.test(k))
/** { keys, size } */
export function stored(id) { const keys = typeof localStorage === "undefined" ? [] : Object.keys(localStorage).filter(mineOf(id)); return { keys, size: keys.reduce((n, k) => n + k.length + (localStorage.getItem(k)?.length ?? 0), 0) } }
