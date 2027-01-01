
export const V2 = {
  voyage: "mserp_tryaivoyageentities",
  projectLine: "mserp_tryaiprojlineentities",
  subProject: "mserp_tryaiprojsubprojectentities",
  subProjectDetail: "mserp_tryaiprojsubprojectdetailentities",
  estimate: "mserp_tryaiprojestexpenseentities",
  invoiceLine: "mserp_tryaiprojinvoicelineentities",
  realizedExpense: "mserp_tryaiprojrealizedexpenseentities",
  fixedCostLine: "mserp_tryaifixedcostlineentities",
} as const

export function started<T>(p: Promise<T>): Promise<T> {
  p.catch(() => undefined)
  return p
}


const failed = new Set<string>()

export function withLegacyFallback<T>(
  label: string,
  v2: () => Promise<T>,
  legacy: () => Promise<T>,
  hedgeMs?: number,
): Promise<T> {
  if (failed.has(label)) return legacy()
  return new Promise<T>((resolve, reject) => {
    let settled = false
    let v2Failed = false
    let legacyError: unknown = undefined
    let legacyRun: Promise<T> | null = null
    const finish = (fn: () => void) => {
      if (settled) return
      settled = true
      fn()
    }
    const runLegacy = () => {
      if (!legacyRun) {
        legacyRun = legacy()
        legacyRun.then((v) => finish(() => resolve(v)), (e) => (v2Failed ? finish(() => reject(e)) : (legacyError = e)))
      }
    }
    const timer =
      hedgeMs === undefined
        ? undefined
        : setTimeout(() => {
            if (settled) return
            console.info(`[freight-v2] ${label}: ${hedgeMs} ms içinde cevap yok, eski yol da başlatıldı`)
            runLegacy()
          }, hedgeMs)
    v2().then(
      (v) => {
        clearTimeout(timer)
        finish(() => resolve(v))
      },
      (err) => {
        clearTimeout(timer)
        failed.add(label)
        v2Failed = true
        console.warn(`[freight-v2] ${label}: yeni entity okunamadı, eski yola dönülüyor`, err)
        if (legacyError !== undefined) finish(() => reject(legacyError))
        else runLegacy()
      },
    )
  })
}
