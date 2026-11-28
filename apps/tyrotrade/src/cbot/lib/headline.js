// Dashboard özet kancalarının ortak saf yardımcıları: yön, hikâye anahtarı, kalın işaretli metin.
// React bilmez (tests/unit/cbotHeadline.test.js).
import { formatNumber } from "@/freight/lib/format"

const isNum = (v) => typeof v === "number" && Number.isFinite(v)

/** Sayının işaretinden yön (dile bağlı değil). Görünen basamağa yuvarlanınca 0 ise "flat"; sayı yoksa undefined. */
export function dirOf(n, digits = 0) {
  if (!isNum(n)) return undefined
  const k = 10 ** digits
  const r = Math.round(n * k) / k
  return r > 0 ? "up" : r < 0 ? "down" : "flat"
}

/** Hikâye cümlesi anahtarı: karşılaştırma yönüne göre `taban.up | .down | .flat | .none`. */
export const storyKey = (base, n, digits = 0) => `${base}.${dirOf(n, digits) ?? "none"}`

/** Mutlak değer, dile göre biçimli. Sayı yoksa null (cümlede kullanılmaz, "none" varyantı seçilir). */
export const absText = (n, digits = 0) => (isNum(n) ? formatNumber(Math.abs(n), digits) : null)

/** Mini grafik için: boşlar atılmış son `n` değer. */
export const lastValues = (values, n) => (values ?? []).filter(isNum).slice(-n)

/** "**kalın**" işaretli metni parçalara ayırır: [{ text, bold }]. Eşleşmeyen işaret kalanı kalın yapar. */
export function splitRich(text) {
  return String(text ?? "")
    .split("**")
    .map((part, i) => ({ text: part, bold: i % 2 === 1 }))
    .filter((p) => p.text !== "")
}

/**
 * Cümleyi kelimelere böler (açılış animasyonu için): `**kalın**` parçalar korunur, her kelime sıra numarası
 * (`i`) alır, boşluklar numarasız kalır. Kelime sırası animasyon gecikmesini belirler.
 */
export function splitWords(text) {
  let i = 0
  return splitRich(text).map((part) => ({
    bold: part.bold,
    tokens: part.text
      .split(/(\s+)/)
      .filter((piece) => piece !== "")
      .map((piece) => (/^\s+$/.test(piece) ? { text: piece } : { text: piece, i: i++ })),
  }))
}
