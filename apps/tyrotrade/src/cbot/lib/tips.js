import { formatDate } from "@/freight/lib/format"

// Insight cümlesindeki vurgulu değerlerin tooltip içeriği (saf, React bilmez; tests/unit/cbotHeadline.test.js).
// Tooltip bir karşılaştırma tablosudur: aynı değerin geçen hafta, geçen yıl, ortalama ve önceki tahminle yanyana hâli.

/**
 * Tooltip nesnesi: başlık + satırlar (+ not). Değeri olmayan satır hiç yazılmaz ("—" ile doldurulmaz);
 * iki satırdan azı kalırsa tooltip çıkmaz (null): tek satırlık bir tablo bilgi vermez.
 */
export function makeTip(title, rows, note) {
  const kept = rows.filter((r) => r.value !== null && r.value !== undefined && r.value !== "")
  return kept.length >= 2 ? { title, rows: kept, ...(note ? { note } : {}) } : null
}

/** `{ "1.849 milyon bushel": tip, … }` → boş tooltip'ler atılmış sözlük (anahtar kalın parçanın tam metnidir). */
export function compactTips(map) {
  return Object.fromEntries(Object.entries(map).filter(([key, tip]) => key && tip))
}

/** Tarihli satır etiketi: tarih varsa `key` ("Bu hafta · 22.10.2026"), yoksa düz etiket ("Bu hafta"). */
export const datedLabel = (t, key, plainKey, iso) => (iso ? t(key, { date: formatDate(iso) }) : t(plainKey))
