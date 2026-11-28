import { clearExpenseOwnersCache } from "./expenseOwnersCache"

/**
 * Self Servis'in tek "Yenile"si: ERP verisi (izin, masraf, avans, bakiye — özet kartı ve üç
 * kayıt sekmesi) ve masraf formunun "Kimin adına" listesi (bir sonraki açılışta taze sorulur).
 * Düğme ERP'nin `busy`sini izler (ERP yenilemesi söz döndürmez).
 */
export function refreshAll(refreshErp) {
  clearExpenseOwnersCache()
  return refreshErp()
}
