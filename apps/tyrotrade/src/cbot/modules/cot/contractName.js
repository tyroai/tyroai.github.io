// CFTC sözleşme adı büyük harfli ve tirelidir ("WHEAT-HRSpring - MIAX FUTURES EXCHANGE"); ekranda okunur biçime çevrilir.
const KEEP = new Set(["ICE", "MIAX", "U.S.", "NO."])
const SMALL = new Set(["OF", "AND", "THE"])

const word = (w, i) => {
  if (KEEP.has(w) || /\d/.test(w)) return w
  if (i > 0 && SMALL.has(w)) return w.toLowerCase()
  return w.charAt(0) + w.slice(1).toLowerCase()
}

/** "CHICAGO BOARD OF TRADE" → "Chicago Board of Trade". */
export const titleCase = (text) => text.split(/\s+/).filter(Boolean).map(word).join(" ")

/**
 * Ad parçaları: `variant` buğday türü gibi üründen ayıran ek ("WHEAT-SRW" → "SRW", yoksa boş),
 * `exchange` borsa adı. Ürün adı ayrıca yazıldığı için emtia kısmı tekrarlanmaz.
 */
export function contractParts(name) {
  const [market = "", ...rest] = String(name ?? "").split(" - ")
  const dash = market.indexOf("-")
  return { variant: dash >= 0 ? market.slice(dash + 1).trim() : "", exchange: titleCase(rest.join(" - ")) }
}
