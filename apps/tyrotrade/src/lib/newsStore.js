import { useSyncExternalStore } from "react"
import { dvApi } from "@/lib/dataverse"
import { NEWS_APP_TRADE, NEWS_COLUMNS, newsRowToEntry, publishedEntries } from "@/data/changelog"

/**
 * Yenilikler kayıtları — Dataverse (tyro) `tyro_News`, yalnız bu uygulamanın satırları, giriş yapmış
 * kullanıcının belirteciyle. Sayfa oturumu boyunca bir kez okunur ve bellekte tutulur; sayfa,
 * pencere, sol menü kartı ve sayaç aynı sonucu paylaşır.
 *
 * "Okunamadı" bir durumdur, "yenilik yok" değil: sayfa ikisini ayrı söyler; pencere, kart ve sayaç
 * okunamayınca sessiz kalır (istenmeyen bir konuda uyarı olurdu).
 */

export const NEWS_SET = "tyro_newses"
const API_PATH = "/api/data/v9.2"

async function fetchNews() {
  const rows = []
  let path = `/${NEWS_SET}?$select=${NEWS_COLUMNS.join(",")}&$filter=tyro_app eq ${NEWS_APP_TRADE}`
  while (path) {
    const page = await dvApi(path, { headers: { Prefer: "odata.maxpagesize=5000" } })
    rows.push(...(page?.value ?? []))
    const next = page?.["@odata.nextLink"]
    path = next ? next.slice(next.indexOf(API_PATH) + API_PATH.length) : null
  }
  return publishedEntries(rows.map(newsRowToEntry))
}

let state = { status: "loading", entries: [], error: null }
let inflight = null
const listeners = new Set()

function set(next) {
  state = next
  listeners.forEach((l) => l())
}

/** Kayıtlar (yeniden eskiye). Okunmuşsa aynı dizi döner; okunamadıysa yeniden dener. */
export function loadNews() {
  if (state.status === "ready") return Promise.resolve(state.entries)
  inflight ??= fetchNews()
    .then((entries) => {
      set({ status: "ready", entries, error: null })
      return entries
    })
    .catch((e) => {
      set({ status: "error", entries: [], error: e instanceof Error ? e.message : String(e) })
      throw e
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}

function subscribe(cb) {
  listeners.add(cb)
  if (state.status !== "ready" && !inflight) loadNews().catch(() => {})
  return () => listeners.delete(cb)
}

/** `{ status: "loading" | "ready" | "error", entries, error }` — ilk çağıran okumayı başlatır. */
export function useNews() {
  return useSyncExternalStore(subscribe, () => state, () => state)
}
