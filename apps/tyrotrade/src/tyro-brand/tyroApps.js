import { gateOf } from "./tyroYonetim.js"

// tyro ekosistemi: ana çalışma alanı ve aynı sitedeki demo uygulamaları (uygulama menüsü ve geçiş ekranı).
// `inside`: ana uygulamanın içindeki sayfa; oradan yönlendiriciyle, başka uygulamadan sayfa değiştirerek açılır.
export const TYRO_APPS = [
  { id: "tyro", word: null, path: "/", hint: "Kurumsal AI çalışma alanı", en: "Your AI workspace" },
  { id: "forecast", word: "forecast", path: "/tyroforecast/", hint: "Satışın ufku ve senaryolar", en: "Sales horizon and scenarios" },
  { id: "stock", word: "stock", path: "/tyrostock/", hint: "Stok yaşı ve depo riski", en: "Stock age and depot risk" },
  { id: "project", word: "project", path: "/tyroproject/", hint: "Ekip, proje ve zaman tek tezgâhta", en: "People, projects and time on one loom" },
  { id: "franchise", word: "franchise", path: "/tyrofranchise/", hint: "Bayi ağı, yenileme, hakediş", en: "Dealers, renewals, payouts" },
  { id: "ticket", word: "ticket", path: "/tyro-ticket", inside: true, hint: "BT destek talepleri raporu", en: "IT ticket report" },
  { id: "sign", word: "sign", path: "/tyrosign/", hint: "İmza, kartvizit, sosyal görsel", en: "Signatures, cards, social images" },
  { id: "trade", word: "trade", path: "/tyrotrade/", hint: "Seferler ve kâr zarar", en: "Voyages and margin" },
]

/** Yönetim paneli: uygulama menüsünde değil, kişi menüsünde durur (kit `Shell`, ana uygulama, Stock ve Trade) */
export const adminLabel = () => (pageEn() ? "Admin panel" : "Yönetim paneli")
export const TYRO_ADMIN = { id: "admin", word: "admin", path: "/tyroadmin/", hint: "Kullanıcı, yetki, kayıt ve ayarlar", en: "People, access, logs and settings" }
export const tyroApp = (id) => (id === TYRO_ADMIN.id ? TYRO_ADMIN : TYRO_APPS.find((a) => a.id === id) ?? null)
/** Demo kullanıcısının açabildikleri (yönetim panelinden kapatılan menüde görünmez); bulunulan uygulama hep listede */
export const canOpen = (a) => Boolean(a) && !gateOf(a.id)
export const openApps = (current) => TYRO_APPS.filter((a) => a.id === current || !gateOf(a.id))

/** Sayfa İngilizce mi: dil seçimi olan uygulamalar (ana uygulama, Trade) seçimi `<html lang>`e yazar. */
export const pageEn = () => typeof document !== "undefined" && /^en/i.test(document.documentElement.lang)
/** Uygulamanın tek satırı, sayfanın dilinde */
export const appHint = (a) => (pageEn() ? a.en : a.hint)
