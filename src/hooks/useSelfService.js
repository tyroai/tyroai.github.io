import { useCallback, useEffect, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { fetchSelfService } from "@/lib/selfServiceApi"
import { fetchSelfServiceRecord, replaceRecord } from "@/lib/selfServiceRecord"
import { createSessionCache, onSessionClear } from "@/lib/sessionCache"
import { readSelfService, saveSelfService } from "@/lib/selfServiceStore"
import { worstSelfService } from "@/dev/worstCase/selfService"

/**
 * Self Servis verisi: `status` — "loading" · "ready" · "notFound" (ERP'de çalışan kaydı yok)
 * · "denied" (izin/onay yok) · "error" · "signedOut". Hazırken `data` = `{ worker, balance,
 * leaves, expenses, advances, failed, truncated }` (bölüm düşerse `null`); `updatedAt` son
 * başarılı okumanın zamanı (ms) — dönem çubuğundaki "Güncellendi 14:32".
 *
 * ⚠️ Önbellek bellekte ve SEKME DEPOSUNDA (`lib/selfServiceStore`: sekme kapanınca gider), hesap
 * başına, çıkışta silinir (`lib/sessionCache`): izin ve masraf kayıtları kişisel veri. Çıkıştan
 * sonra dönen cevap yazılmaz. 1 saat taze (ürün sahibinin kararı): sayfaya dönüşte ve sayfa
 * yenilenince beklemeden çizilir, taze değilse arkada bir kez okunur; "Yenile" her an zorlar.
 *
 * `poll()`: arka plan yoklaması (yeni kayıt gözcüsü). Düşerse yüklü sayfa kalır, yalnız
 * `pollFailed` işaretlenir — kullanıcının bir şey yapmadığı istek sayfayı hata ekranına çevirmez.
 */
const TTL_MS = 60 * 60 * 1000
const cache = createSessionCache({ ttlMs: TTL_MS, maxEntries: 1, name: "selfService" })

// Sekme deposu sayfa yüklemesi başına, hesap başına bir kez okunur (sık çağrılan `peek` her
// seferinde büyük kaydı ayrıştırmasın); çıkışta sıfırlanır.
const hydrated = new Set()
onSessionClear(() => hydrated.clear(), "selfServiceHydrate")

/** Bellekte yoksa sekme deposundaki son okumayı (okunduğu anla) belleğe al. */
function hydrate(key) {
  if (!key || hydrated.has(key)) return
  hydrated.add(key)
  if (cache.get(key, { stale: true })) return
  const hit = readSelfService(key)
  if (hit?.value?.status === "ready") cache.set(key, hit.value, hit.at)
}

/**
 * Tam verinin tazesi (aynı hesap, 5 dk içinde) — başka kancalar ağa çıkmadan okusun. `stale`:
 * süresi geçmiş son okuma da (çentik göstergesi; çıkışta yine silinir).
 */
export function peekSelfService(account, { stale = false } = {}) {
  const key = account?.homeAccountId
  hydrate(key)
  return key ? (cache.get(key, { stale }) ?? null) : null
}

/** Uçuştaki tam okuma (aynı hesap) ya da null — hafif okuma onu beklesin, ikinci istek gitmesin. */
export function pendingSelfService(account) {
  const key = account?.homeAccountId
  return key ? (cache.pending(key) ?? null) : null
}

/**
 * Kayıtları şimdiden iste — kullanıcı bir talep açmak üzere basınca (karşılama çekmecesinde "Yeni
 * izin"): sayfa açılınca aynı uçuşu bekler (`dedupe`), ikinci istek gitmez; taze önbellek varsa
 * hiç istek gitmez. Kendiliğinden (açılışta, aralıkla) çağrılmaz.
 */
export function prefetchSelfService(account) {
  if (isMsalConfigured && account) load(account)
}

export function clearSelfServiceCache() {
  cache.clear()
}

function load(account, { force = false, interactive = false } = {}) {
  const key = account.homeAccountId
  hydrate(key)
  if (!force && cache.has(key)) return Promise.resolve(cache.get(key))
  // Görevli az önce hata verdiyse (yoğunluk dışı) her açılış yeniden çağırmaz; Yenile geçer.
  const failed = force ? undefined : cache.failure(key)
  if (failed) return Promise.resolve(failed.value)
  return cache.dedupe(
    key,
    (commit) =>
      fetchSelfService(account, { interactive })
        .then((data) => {
          const updatedAt = Date.now()
          const value = data.worker
            ? { status: "ready", data, updatedAt }
            : { status: "notFound", data: null, updatedAt }
          if (commit(value) && value.status === "ready") saveSelfService(key, value, updatedAt)
          return value
        })
        .catch((err) => {
          const value = {
            status: err?.kind === "denied" ? "denied" : "error",
            data: null,
            detail: err?.message,
            // Yoğunluk (429): ekran eldeki kayıtları tutar ve bir kez kendiliğinden yeniden dener.
            busy: err?.kind === "busy",
            retryAfterMs: err?.retryAfterMs ?? null,
          }
          if (!value.busy) cache.fail(key, value)
          return value
        }),
    { share: !interactive },
  )
}

export function useSelfService() {
  const { accounts } = useMsal()
  const account = accounts[0] ?? null
  const signedIn = isMsalConfigured && Boolean(account)
  const key = signedIn ? account.homeAccountId : null
  // { key, value, pollFailed } — yalnız aynı hesabın durumu gösterilir.
  const [state, setState] = useState(() => {
    hydrate(key)
    const last = key ? cache.get(key, { stale: true }) : undefined
    return last ? { key, value: last } : null
  })
  const [busy, setBusy] = useState(false)
  // Yoğunlukta tek kendiliğinden yeniden deneme: başarı gelene kadar ikinci kez kurulmaz.
  const retry = useRef({ timer: null, used: false })
  const runRef = useRef(null)
  useEffect(() => {
    const r = retry.current
    return () => clearTimeout(r.timer)
  }, [])

  const run = useCallback(
    (opts = {}) => {
      if (!signedIn) return
      const owner = account.homeAccountId
      setBusy(true)
      // Söz, okumanın başarısını döndürür: Yenile düğmesi düşen denemede ✓ göstermez.
      return load(account, opts).then((value) => {
        setState((prev) => {
          // Sessiz yoklama, yoğunluk ya da elle Yenile düşerse yüklü sayfa kalır: kişi elindeki
          // kayıtları yavaş ERP yüzünden kaybetmez. Yetki reddi listeyi kaldırır.
          const keep =
            (opts.quiet || value.busy || value.status === "error") &&
            value.status !== "ready" &&
            prev?.key === owner &&
            prev.value.status === "ready"
          // Neden kodu (`detail`) da tutulur: yoklama satırı nedenini yazsın.
          return keep
            ? { ...prev, pollFailed: true, pollDetail: value.detail }
            : { key: owner, value }
        })
        setBusy(false)
        // Yoğunluk: bütün okuma (görevlinin 429'u) ya da bir bölüm (Dataverse'ün 429'u) düştüyse.
        const throttled =
          value.busy ||
          Object.values(value.data?.errors ?? {}).some((m) => /HTTP 429/.test(String(m)))
        if (!throttled) retry.current.used = false
        else if (!retry.current.used) {
          retry.current.used = true
          clearTimeout(retry.current.timer)
          retry.current.timer = setTimeout(
            () => runRef.current?.({ force: true, quiet: true }),
            Math.min(value.retryAfterMs ?? 5_000, 60_000),
          )
        }
        return !value.busy && value.status !== "error" && value.status !== "denied"
      })
    },
    [account, signedIn],
  )
  useEffect(() => {
    runRef.current = run
  }, [run])

  // Açılan kaydın güncel hâli: yalnız o kayıt okunur, listedeki yerine konur (ayrıntı penceresi de
  // listeden okuduğu için ikisi birlikte güncellenir). Düşerse sessiz: eldeki kayıt kalır.
  const refreshRecord = useCallback(
    async (kind, id) => {
      if (!signedIn) return
      const owner = account.homeAccountId
      let fresh
      try {
        fresh = await fetchSelfServiceRecord(kind, id)
      } catch {
        return
      }
      const latest = cache.get(owner, { stale: true })
      const data = latest?.status === "ready" ? replaceRecord(latest.data, kind, fresh) : null
      if (!data) return
      const value = { ...latest, data }
      cache.set(owner, value, latest.updatedAt)
      saveSelfService(owner, value, latest.updatedAt)
      setState((prev) =>
        prev?.key === owner && prev.value.status === "ready" ? { ...prev, value } : prev,
      )
    },
    [account, signedIn],
  )

  // Açılışta ve hesap değişince okunur (`busy` işareti eşzamanlı kalkar).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    run()
  }, [run])

  // DEV: `?data=worst` en kötü veri (src/dev/worstCase); üretimde ölü kod.
  const worst = import.meta.env.DEV ? worstSelfService() : null
  const current =
    worst ??
    (key && state?.key === key
      ? state.value
      : { status: signedIn ? "loading" : "signedOut", data: null })
  return {
    ...current,
    pollFailed: Boolean(key && state?.key === key && state.pollFailed),
    pollDetail: key && state?.key === key && state.pollFailed ? (state.pollDetail ?? null) : null,
    busy,
    refresh: () => run({ force: true }),
    poll: () => run({ force: true, quiet: true }),
    connect: () => run({ force: true, interactive: true }),
    refreshRecord,
  }
}
