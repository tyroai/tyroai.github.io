import { isCbotPath } from "@/cbot/routes"
import { isNonAgroPath } from "@/nonagro/routes"

/**
 * Hangi uygulamanın tercihleri geçerli: "trade", "cbot" ya da "nonagro". Mod, tema (palet) ve dil
 * her uygulamada AYRI tutulur; birinde değiştirmek ötekini oynatmaz.
 *
 * Adres kaynaktır (`/cbot/*` → cbot, `/nonagro/*` → nonagro). Profil · Yenilikler · Yardım ortak
 * yüzey (`cbot/useActiveApp`): orada son bulunulan uygulamanın tercihleri geçerli kalır, yoksa Trade.
 * Bu bilgi modül belleğinde durur: üç sağlayıcı (Theme, Palette, Locale) render sırasında aynı
 * cevabı almalı, her biri ayrı bir "son uygulama" tutsaydı ortak yüzeyde ayrışırlardı.
 */
export const SHARED_PATHS = new Set(["/profile", "/whats-new", "/help"])

let last = null

/** Adresin ait olduğu uygulama; ortak yüzeyi bilmez (bkz. `appScopeFor`). */
export function appOf(pathname) {
  if (isCbotPath(pathname)) return "cbot"
  if (isNonAgroPath(pathname)) return "nonagro"
  return "trade"
}

export function appScopeFor(pathname) {
  if (SHARED_PATHS.has(pathname)) return last ?? "trade"
  last = appOf(pathname)
  return last
}

/** Router'dan ÖNCE (ilk boyama, sözlük ön yüklemesi) bulunulan adresin uygulaması. */
export function initialScope() {
  if (typeof window === "undefined") return "trade"
  const base = (import.meta.env?.BASE_URL ?? "/").replace(/\/$/, "")
  const path = window.location.pathname
  return appScopeFor(base && path.startsWith(base) ? path.slice(base.length) || "/" : path)
}

/**
 * Depolama anahtarı. Trade'inki eski adıyla durur (`tyrotrade-theme` …); ötekiler
 * `tyrotrade-<uygulama>-…`. Hepsi `data/appMeta.js` envanterinde.
 */
export function prefKey(name, scope) {
  return scope === "trade" ? `tyrotrade-${name}` : `tyrotrade-${scope}-${name}`
}

/** Trade dışındaki uygulamalar: her birinin kendi seçimi var, seçmediyse Trade'inkini (ya da kendi varsayılanını) giyer. */
export const OTHER_SCOPES = ["cbot", "nonagro"]

/** Ham kayıt ya da `null` (kayıt yok / depo kapalı); geçerlilik çağıranın işi. */
export function readPref(name, scope) {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage.getItem(prefKey(name, scope))
  } catch {
    return null
  }
}

/** Seçimi yazar; depo kapalıysa seçim bu oturumda kalır. */
export function savePref(name, scope, value) {
  try {
    window.localStorage.setItem(prefKey(name, scope), value)
  } catch {
    // Depo kapalı.
  }
}
