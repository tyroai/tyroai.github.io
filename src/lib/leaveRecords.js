import { peekSelfService } from "@/hooks/useSelfService"
import { createSessionCache } from "@/lib/sessionCache"
import { fetchLeaveSummary } from "@/lib/selfServiceApi"

// İzin kayıtları kişisel veri: yalnız bellekte, hesap başına, 6 saat; çıkışta silinir.
const cache = createSessionCache({ ttlMs: 6 * 3600_000, maxEntries: 1, name: "leaveRecords" })

/**
 * Kişinin bugün süren ve gelecek izin kayıtları (ham satırlar: kimlik, tarih, durum) — otomatik
 * yanıtın ve izin formu hatırlatmasının ortak okuması (tek istek). Self Servis'in tam verisi tazeyse
 * ondan (ek istek yok), yoksa hafif okuma (`fetchLeaveSummary`). Okunamazsa `null` (önbelleğe
 * girmez): "izin yok" değil "bilinmiyor".
 */
export function loadLeaveRecords(account) {
  const key = account?.homeAccountId
  if (!key) return Promise.resolve(null)
  if (cache.has(key)) return Promise.resolve(cache.get(key))
  const full = peekSelfService(account)
  const fromFull = full?.status === "ready" ? full.data?.leaves : null
  if (Array.isArray(fromFull)) {
    cache.set(key, fromFull)
    return Promise.resolve(fromFull)
  }
  return cache.dedupe(key, (commit) =>
    fetchLeaveSummary(account)
      .then((data) => {
        const leaves = Array.isArray(data?.leaves) ? data.leaves : null
        if (leaves) commit(leaves)
        return leaves
      })
      .catch(() => null),
  )
}
