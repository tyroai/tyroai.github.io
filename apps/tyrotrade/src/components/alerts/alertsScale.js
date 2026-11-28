/**
 * Uyarı çubuklarının ortak ölçeği: özetteki kayıtların en büyük gerçekleşeni ya da bütçesi. Panel ve
 * giriş penceresi aynı paydayı kullanır; aynı merkezin çubuğu iki yüzeyde aynı uzunlukta durur.
 */
export function alertsScale(items) {
  return Math.max(0, ...items.map((a) => Math.max(a.actualUsd || 0, a.budgetUsd || 0)))
}
