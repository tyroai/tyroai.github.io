// Tur açılmadan önceki bekleme. Sayfanın parçaları (kartlar, sohbet çubuğu) tembel iner: tur
// görünen adımları açılışta sayar, geç gelen parçanın adımı sayaçtan düşüyordu ("1 / 7" — yavaş
// makinede). Bu yüzden ilk adımın ve `await` işaretli adımların (sayfada hep bulunan parça)
// hedefi görünene, sonra görünen adım sayısı iki bakışta aynı kalana dek beklenir.
export const POLL_MS = 800
export const SETTLE_MS = 400

/**
 * Kaç ms daha beklenmeli (0 = şimdi aç). `steps`: hedefi görünen adımlar, `all`: turun adımları,
 * `last`: bir önceki bakıştaki görünen adım sayısı (ilk bakışta -1).
 */
export function waitBeforeStart(steps, all, last) {
  const shown = new Set(steps.map((s) => s.id))
  const needed = all.filter((s, i) => i === 0 || s.await)
  if (!needed.every((s) => shown.has(s.id))) return POLL_MS
  return steps.length === last ? 0 : SETTLE_MS
}
