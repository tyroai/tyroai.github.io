// Özet kartının "yorum" cümlesi için varyant seçimi (saf, React bilmez; tests/unit/cbotHeadline.test.js).
// Yorum fiyat tahmini değil, verinin ne anlama geldiğinin kısa dilde okunuşudur: arz, talep, tempo, pozisyon.

/**
 * COT: Managed Money'nin yönü ve bir önceki haftaya göre değişimi.
 * `buy`/`sell`: net alıcı ya da satıcı; `Up`/`Down`: o yöndeki pozisyonun büyümesi ya da küçülmesi.
 * Net alıcıda değişim artıysa alım büyür; net satıcıda değişim eksiyse satış büyür. Değişim yoksa yalnız yön.
 */
export function cotReadKey(net, change) {
  if (typeof net !== "number" || !Number.isFinite(net)) return null
  const side = net < 0 ? "sell" : "buy"
  if (typeof change !== "number" || !Number.isFinite(change) || change === 0) return side
  const grows = side === "buy" ? change > 0 : change < 0
  return `${side}${grows ? "Up" : "Down"}`
}

/** Takvim: pencerede olan eyaletlerin oranı → `none` (hiç yok) · `some` (azınlık) · `most` (yarısı ve fazlası). */
export function calendarReadKey(inside, total) {
  if (!total || !Number.isFinite(inside) || !Number.isFinite(total)) return null
  if (inside <= 0) return "none"
  return inside / total >= 0.5 ? "most" : "some"
}

/**
 * Yorum için yön: fark eşiğin altındaysa "flat" (küçük oynama "arttı/azaldı" diye okunmasın). `threshold` farkla aynı
 * birimdedir (yüzde puan ya da yüzde). Sayı yoksa undefined.
 */
export function readDir(delta, threshold) {
  if (typeof delta !== "number" || !Number.isFinite(delta)) return undefined
  return Math.abs(delta) < threshold ? "flat" : delta > 0 ? "up" : "down"
}
