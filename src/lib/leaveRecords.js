import { peekSelfService, pendingSelfService } from "@/hooks/useSelfService"
import { createSessionCache } from "@/lib/sessionCache"
import { fetchLeaveSummary } from "@/lib/selfServiceApi"

// İzin özeti kişisel veri: yalnız bellekte, hesap başına, 6 saat; çıkışta silinir.
const cache = createSessionCache({ ttlMs: 6 * 3600_000, maxEntries: 1, name: "leaveRecords" })

/**
 * Görevlinin hafif izin okuması (`fetchLeaveSummary`: çalışan + bakiye + izinler) — TEK bellek ve tek
 * uçuş. Çan, otomatik yanıt, Kadran ve İzin bakiyem kartı ayrı belleklerle aynı isteği ayrı ayrı
 * atıyordu (açılış başına görevliye bir fazla çağrı). Hata 90 sn hatırlanır; `force` (Yenile) geçer.
 * Hata fırlatır (çağıran kendi durumuna çevirir).
 */
export function loadLeaveSummaryData(account, { force = false } = {}) {
  const key = account?.homeAccountId
  if (!key) return Promise.reject(new Error("no account"))
  if (!force && cache.has(key)) return Promise.resolve(cache.get(key))
  const failed = force ? undefined : cache.failure(key)
  if (failed) return Promise.reject(failed.value)
  return cache.dedupe(
    key,
    (commit) =>
      fetchLeaveSummary(account).then(
        (data) => {
          // Kısmi cevap (bir parça okunamadı) belleğe girmez: 6 saat "bilinmiyor" kalmasın.
          if (!data?.failed?.length) commit(data)
          return data
        },
        (err) => {
          cache.fail(key, err)
          throw err
        },
      ),
    { share: !force },
  )
}

/**
 * Kişinin bugün süren ve gelecek izin kayıtları (ham satırlar: kimlik, tarih, durum) — otomatik
 * yanıtın ve izin formu hatırlatmasının okuması. Self Servis'in tam verisi tazeyse ya da o an
 * okunuyorsa ondan (ek istek yok), yoksa hafif okuma. Okunamazsa `null`: "izin yok" değil "bilinmiyor".
 */
export function loadLeaveRecords(account) {
  if (!account?.homeAccountId) return Promise.resolve(null)
  const leavesOf = (full) =>
    full?.status === "ready" && Array.isArray(full.data?.leaves) ? full.data.leaves : null
  const fresh = leavesOf(peekSelfService(account))
  if (fresh) return Promise.resolve(fresh)
  // Bir mikro görev sonra: aynı karede açılan Self Servis'in okuması başlamış olsun.
  return Promise.resolve()
    .then(() => pendingSelfService(account))
    .catch(() => null)
    .then((full) => leavesOf(full) ?? loadLeaveSummaryData(account).then((d) => d?.leaves))
    .then((leaves) => (Array.isArray(leaves) ? leaves : null))
    .catch(() => null)
}
