/**
 * Planlanan sekmesinin ETİKET sözlüğü.
 *
 * Bütçe ve Planlanan sekmeleri aynı bileşenleri paylaşıyor (`BudgetTab` +
 * `BudgetGroupTable`): veri şekli, ağaç, sıralama, sürükle-bırak, Excel
 * çıktısı bir kez yazıldı. Paylaşılmaması gereken tek şey KELİME: o
 * sekmedeki tutar bir bütçe DEĞİL, bir plandır. "Aylık Bütçe" başlığı
 * altında planlanan tutarı göstermek, bağlanmış bir bütçeymiş gibi
 * okutur — rapor okuyan kişi için bu iki farklı taahhüt.
 *
 * Bu yüzden ikinci bir bileşen ağacı değil, tek bir anahtar çevirisi var:
 * bileşen `fc.budget.*` ile yazılmaya devam eder, Planlanan sekmesinde
 * anahtar buradan `fc.planned.*` karşılığına çevrilir. Karşılığı OLMAYAN
 * anahtar (ör. "Maliyet Merkezi", "Ay") olduğu gibi kalır — ortak olan
 * ortak kalsın.
 *
 * Sözlük AÇIK yazıldı, `key.replace("budget", "planned")` gibi bir kural
 * değil: hangi cümlenin iki sekmede farklı olduğunu okuyan kişi burada
 * görebiliyor, ve bir anahtar eksik kaldığında sessizce yanlış kelime
 * değil, bilinen (bütçe) kelime çıkar.
 */
export type FcLabelVariant = "budget" | "planned";

export const PLANNED_LABEL_KEYS: Readonly<Record<string, string>> = {
  // Tutar kolonları — sekmenin can alıcı yeri.
  "fc.budget.col.monthly": "fc.planned.col.monthly",
  "fc.budget.col.period": "fc.planned.col.period",
  "fc.budget.col.annual": "fc.planned.col.annual",
  "fc.budget.col.annual.note": "fc.planned.col.annual.note",
  // KPI kartları.
  "fc.budget.stat.total": "fc.planned.stat.total",
  "fc.budget.stat.total.hint": "fc.planned.stat.total.hint",
  "fc.budget.stat.annual": "fc.planned.stat.annual",
  "fc.budget.stat.annual.label": "fc.planned.stat.annual.label",
  "fc.budget.stat.rows": "fc.planned.stat.rows",
  "fc.budget.stat.rows.hint": "fc.planned.stat.rows.hint",
  "fc.budget.stat.centers.hint": "fc.planned.stat.centers.hint",
  // Kolon başlığı balonundaki açıklama + KPI ölçeri. Anahtar adları
  // `fc.budget.*` desenine uymuyor (biri P&L sekmesiyle, biri KPI ile
  // paylaşılıyor) — sözlük anahtar ADINA değil, GÖSTERİLEN metne bakar.
  "fc.pnl.col.budgetPeriod.hint": "fc.planned.col.periodTotal.hint",
  "fc.col.budget.note": "fc.planned.col.note",
  "fc.kpi.meter.annualShare": "fc.planned.kpi.meter.annualShare",
  // Durum/uyarı metinleri.
  "fc.budget.empty": "fc.planned.empty",
  "fc.budget.snapped": "fc.planned.snapped",
  "fc.budget.mobileNote": "fc.planned.mobileNote",
};

/** Bu sekmede bu anahtar hangi metni basacak? */
export function variantKey(variant: FcLabelVariant, key: string): string {
  if (variant !== "planned") return key;
  return PLANNED_LABEL_KEYS[key] ?? key;
}
