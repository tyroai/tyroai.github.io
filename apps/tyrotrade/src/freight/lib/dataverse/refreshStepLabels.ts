/**
 * Yenileme adımlarının EKRAN adı (2026-09-28, sahada bildirildi: "sayfa
 * dili İngilizce ise de veri çekerken alttaki yazı Türkçe geliyor").
 *
 * Adım listeleri (`refreshAll.ts` · `DataManagementPage.tsx`) adları
 * Türkçe SABİT taşıyor ve o ad sonuçta da (`completed`, `failedStep`) bir
 * KİMLİK olarak kullanılıyor — orayı yeniden yazmak iki listeyi ve
 * tüketicilerini birden değiştirmekti. Çeviri yalnız GÖSTERİRKEN yapılır.
 *
 * ⚠️ Adım eklerken buraya da satır ekle; eşlemesi olmayan ad HAM basılır
 * (gizlemek yerine), yani eksik satır yalnız o adımı Türkçe bırakır.
 */
const STEP_KEY: Record<string, string> = {
  "Döviz Kurları": "freight.refreshStep.fx",
  Projeler: "freight.refreshStep.projects",
  "Proje Satırları": "freight.refreshStep.lines",
  "Alt Projeler": "freight.refreshStep.subProjects",
  "Alt Proje Satırları": "freight.refreshStep.subProjectLines",
  "Gemi Planı": "freight.refreshStep.shipPlan",
  "Gemi Bilgileri": "freight.refreshStep.vessels",
  "Tahmini Gider Toplamı": "freight.refreshStep.estExpense",
  "Gerçekleşen Satış": "freight.refreshStep.realSales",
  "Gerçekleşen Satınalma": "freight.refreshStep.realPurchase",
  "Satış Toplamları": "freight.refreshStep.salesTotals",
  "Satınalma Toplamları": "freight.refreshStep.purchaseTotals",
  "Bütçe Toplamları": "freight.refreshStep.budgetTotals",
};

export function refreshStepLabel(
  label: string | null | undefined,
  t: (key: string) => string
): string {
  if (!label) return "—";
  const key = STEP_KEY[label];
  if (!key) return label;
  // `t` bulamadığı anahtarı AYNEN döndürür — o durumda ham ada düş.
  const out = t(key);
  return out === key ? label : out;
}
