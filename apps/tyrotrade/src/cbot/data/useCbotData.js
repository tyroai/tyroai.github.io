import { useEffect, useState, useSyncExternalStore } from "react"

/**
 * CBOT verisi: yayın hattının (GitHub Actions) yazdığı statik JSON dosyaları.
 *
 * Tarayıcı USDA/CFTC'ye HİÇ gitmez, yalnız kendi sitesindeki `cbot-data/*.json`'u okur; veriyi
 * günde bir kez gece işi tazeler ve siteyi yeniden yayınlar. `no-cache` ETag ile sorar: değişmediyse
 * 304 (gövde inmez), değiştiyse yenisi gelir. Açık duran sekme gece yayınından habersiz kalır;
 * başlıktaki "Verileri yenile" `refreshCbotData` ile bellekteki dosyaları yeniden okutur.
 */
const BASE = `${import.meta.env.BASE_URL}cbot-data/`
const inflight = new Map()
// Okunmak istenen her dosya (hata verenler dahil): yenileme bunları yeniden dener.
const known = new Set()
const listeners = new Set()
let epoch = 0
let refreshing = null

function fetchFile(file) {
  return fetch(`${BASE}${file}.json`, { cache: "no-cache" }).then((res) => {
    if (!res.ok) throw new Error(`cbot-data ${file}: ${res.status}`)
    return res.json()
  })
}

export function loadCbotFile(file) {
  known.add(file)
  if (!inflight.has(file)) {
    const request = fetchFile(file).catch((err) => {
      if (inflight.get(file) === request) inflight.delete(file)
      throw err
    })
    inflight.set(file, request)
  }
  return inflight.get(file)
}

/** Yenileme bitince çağrılır; açık sayfalar kancalarıyla yeniden okur. */
export function subscribeCbotRefresh(notify) {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

/**
 * Bilinen tüm dosyaları (ve manifesti) ağdan yeniden okur. Yalnız başarılı olanlar değişir: okunamayan
 * dosyanın eski verisi ekranda kalır (boş ekran yerine eski veri; hata `failed`ta döner). Aynı anda gelen
 * çağrılar tek istekte birleşir.
 */
export function refreshCbotData() {
  if (!refreshing) {
    const files = [...new Set(["manifest", ...known])]
    refreshing = Promise.allSettled(files.map((file) => fetchFile(file)))
      .then((results) => {
        const failed = []
        results.forEach((result, i) => {
          if (result.status === "fulfilled") {
            known.add(files[i])
            inflight.set(files[i], Promise.resolve(result.value))
          } else {
            failed.push(files[i])
          }
        })
        epoch += 1
        listeners.forEach((notify) => notify())
        return { failed }
      })
      .finally(() => {
        refreshing = null
      })
  }
  return refreshing
}

const getEpoch = () => epoch

/** `{ status: "loading" | "ready" | "error", data }` — hata ile boş sonuç ayrı durumlardır. */
export function useCbotData(file) {
  const [state, setState] = useState({ file, status: "loading", data: null })
  // Yenileme bitince sayı artar: dosyalar yeniden istenir, ekrandaki veri "yükleniyor"a düşmeden değişir.
  const refreshed = useSyncExternalStore(subscribeCbotRefresh, getEpoch)
  useEffect(() => {
    let alive = true
    loadCbotFile(file)
      .then((data) => alive && setState({ file, status: "ready", data }))
      .catch(() => alive && setState({ file, status: "error", data: null }))
    return () => {
      alive = false
    }
  }, [file, refreshed])
  // Dosya değişince eski dosyanın verisi yeni başlıkla görünmesin.
  return state.file === file ? state : { file, status: "loading", data: null }
}
