/**
 * Kodu `EXCLUDED_EXPENSE_IDS`te olduğu hâlde gerçekleşen gidere SAYILAN fişler.
 *
 * Hariç kodlar (KDV, damga vergisi, hazine fiyat farkı, borsa komisyonu) bütün
 * projelerde düşer. Buradaki fişler o kuralın operasyonun istediği istisnası:
 * kod tüm portföyde açılmadı, çünkü aynı kod eski projelerde de geçiyor ve
 * onların rakamı değişirdi (ölçüm: docs/features/em-bakis.md → "Hariç koddaki
 * ama SAYILAN fişler"). Fişin geri kalan kuralları (hesap tipi işareti, iade,
 * taslak, döviz) aynen uygulanır.
 *
 * Üç okuma yolu sayar: v2 `enrichRealized`, eski toplam zinciri
 * (`actualExpenseRollup`) ve eski proje zinciri (`useProjectExpenseLines`).
 *
 * ⚠️ İKİ REPO BİRLİKTE: `tyro-project-mcp` → `_EXCLUDED_ID_EXEMPT_NUMS`.
 */
export const EXCLUDED_ID_EXEMPT_NUMS: ReadonlySet<string> = new Set([
  "DMESMSN003038", // PRJ000002694 VALENTINA 1 — İTHALAT - HAZİNE FİYAT FARKI (790051)
])

/**
 * İade işaretli gider satırının hesap tipinden BAĞIMSIZ eksi sayıldığı projeler.
 *
 * Genel kural iadede işareti ÇEVİRİR: iade edilen tedarikçi gideri eksi, iade
 * edilen müşteri yansıtması artı (gider). Power BI ise iade işaretli her satırı
 * eksi sayıyor. Buradaki projelerde BI'ın kuralı uygulanır — operasyon BI'ın
 * rakamının doğru olduğunu söyledi. Genele açılmadı: aynı değişiklik portföyde
 * yüzlerce projenin rakamını oynatıyor (docs/features/em-bakis.md → "Paper Trade").
 *
 * ⚠️ İKİ REPO BİRLİKTE: `tyro-project-mcp` → `_RETURNED_ALWAYS_NEGATIVE_PROJECTS`.
 */
export const RETURNED_ALWAYS_NEGATIVE_PROJECTS: ReadonlySet<string> = new Set([
  "PRJ000002557", // PAPERTRADE — müşteri + iade satırları (String / Circle / komisyon) gelir
])

/** Satırın işareti: `base` hesap tipinden (müşteri −1, gider tarafı +1), iade
 *  çevirir; istisna projede iade her zaman eksi. */
export function returnedSign(base: number, returned: boolean, projectNo: string): number {
  if (!returned) return base
  return RETURNED_ALWAYS_NEGATIVE_PROJECTS.has(projectNo) ? -1 : -base
}
