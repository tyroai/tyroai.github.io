/**
 * Kadran selamlamasının alt satırı (saf, testli): sıradaki güneş olayı ve tek hava uyarısı.
 */

/**
 * Sıradaki güneş olayı — güneş doğmadan önce bugünün doğuşu, gündüz batışı, battıktan sonra
 * yarının doğuşu (geçmiş bir saati söylemez). `sunTimes` dışarıdan (`lib/sun`). Hesaplanamazsa null.
 */
export function nextSun(coords, now, sunTimes) {
  if (!coords) return null
  const today = sunTimes(coords.lat, coords.lon, now)
  if (!today) return null
  if (today.rise && now < today.rise) return { kind: "rise", at: today.rise }
  if (today.set && now < today.set) return { kind: "set", at: today.set }
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const next = sunTimes(coords.lat, coords.lon, tomorrow)
  return next?.rise ? { kind: "rise", at: next.rise } : null
}

// Yalnız yapılacak bir şey söyleyen uyarılar (şemsiye, giyim, yol); "güzel bir gün" gibi süs yok.
const ACTIONABLE = new Set(["thunder", "rain", "snow", "wind", "freeze", "cold", "heat", "fog"])

/** Karşılamanın hava uyarısından (`weatherTip`) satıra girecek olan; yoksa null. */
export const greetTip = (tip) => (tip && ACTIONABLE.has(tip) ? tip : null)
