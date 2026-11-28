/**
 * Terim işareti: çeviri metninde `[görünen metin](terimKimliği)` yazılır, `TermText` bunu `Term`
 * ipucuna çevirir. Hangi sözcüğün açıklanacağını çevirmen seçer; sözcük sırası dile göre değişebilir.
 * Açıklama metni `cbot.term.<kimlik>` anahtarındadır. React bilmez (tests/unit/cbotWasde.test.js).
 */
const MARK = /\[([^\]]+)\]\((\w+)\)/g

/** Terimi varsa etiketi işaretler, yoksa olduğu gibi bırakır. */
export const termed = (label, id) => (id ? `[${label}](${id})` : label)

/** İşaretli metni parçalar: düz metin string, terim `{ text, id }`. */
export function splitTerms(text) {
  const src = String(text ?? "")
  const parts = []
  let last = 0
  for (const m of src.matchAll(MARK)) {
    if (m.index > last) parts.push(src.slice(last, m.index))
    parts.push({ text: m[1], id: m[2] })
    last = m.index + m[0].length
  }
  if (last < src.length) parts.push(src.slice(last))
  return parts
}

/** İşaretsiz düz metin: PNG başlığı ve erişilebilir ad terim ipucu taşımaz. */
export const plainText = (text) => String(text ?? "").replace(MARK, "$1")
