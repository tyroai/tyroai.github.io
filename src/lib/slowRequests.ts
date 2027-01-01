/**
 * ERP YAVAŞLIĞI — Self Servis görevlisine giden bir istek 10 saniyeyi geçince kabuk "ERP yavaş
 * yanıt veriyor" şeridini gösterir (`layout/ErpSlowBanner`). İstek kesilmez: kesme süreleri
 * görevlide (okuma 20, yazma 40 sn) ve tarayıcıda (45 sn) aynı kalır; şerit yalnız beklemenin
 * nedenini söyler. İstek bitince (başarılı ya da değil) şerit kendiliğinden kalkar.
 */

const SLOW_MS = 10_000

let late = 0
const listeners = new Set<() => void>()

function bump(by: number) {
  late = Math.max(0, late + by)
  for (const fn of listeners) fn()
}

/** Şu an 10 saniyeyi geçmiş ve sürmekte olan istek sayısı. */
export function slowCount(): number {
  return late
}

export function subscribeSlow(fn: () => void): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** `work` sürerken süreyi tutar; eşiği geçerse bitene dek "yavaş" sayılır. Sonucu değiştirmez. */
export async function watchSlow<T>(work: Promise<T>, ms = SLOW_MS): Promise<T> {
  let counted = false
  const timer = setTimeout(() => {
    counted = true
    bump(1)
  }, ms)
  try {
    return await work
  } finally {
    clearTimeout(timer)
    if (counted) bump(-1)
  }
}
