import { createSessionCache } from "@/lib/sessionCache"

/**
 * "Kimin adına" listesinin önbelleği — İK'nın vekâlet tablosu nadiren değişir; masraf formu her
 * açılışta yeniden sormasın. Yalnız bellekte, hesap başına, 1 saat taze; çıkışta silinir
 * (`lib/sessionCache`). Self Servis'in "Yenile"si de siler (`refreshAll`): yeni verilen yetki
 * bir saat beklemeden görünsün. Okunamayan cevap yazılmaz.
 */
export const ownersCache = createSessionCache({
  ttlMs: 60 * 60 * 1000,
  maxEntries: 1,
  name: "expenseOwners",
})

export function clearExpenseOwnersCache() {
  ownersCache.clear()
}
