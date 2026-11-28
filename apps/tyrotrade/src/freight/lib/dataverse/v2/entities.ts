/**
 * Yeni entity'lerin adları ve eski yola dönüş — bağımlılığı olmayan küçük
 * çekirdek. Sabit Giderler gibi freight aynasını hiç kullanmayan sayfalar
 * buradan okur; `core.ts`in yenileme yardımcılarını paketlerine çekmezler.
 */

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

/** Paralel başlatılan bir isteğin reddi, beklenmeden önce de "işlenmiş"
 *  sayılsın (yoksa tarayıcı yakalanmamış hata yazar); `await` yine fırlatır. */
export function started<T>(p: Promise<T>): Promise<T> {
  p.catch(() => undefined)
  return p
}

/* ── Eski yola dönüş ── */

const failed = new Set<string>()

/**
 * Yeni entity'yi dener; düşerse aynı işi eski yoldan yapar ve oturum boyunca o
 * iş için yeni yolu bir daha denemez (her açılışta düşen bir isteği beklememek
 * için). Sessiz değil: konsola hangi işin neden eski yola döndüğü yazılır.
 *
 * `hedgeMs` verilirse yavaşlığa karşı da korur: yeni entity o süre içinde
 * cevap vermezse eski yol da başlar ve önce biten kazanır. F&O sanal
 * entity'lerinin cevap süresi aynı sorguda 4 sn ile 60 sn arasında oynayabiliyor
 * (ölçüldü). YALNIZ iki yolun AYNI sonucu verdiği işlerde kullanılır;
 * gerçekleşen gider gibi kuralı bilerek değişen işlerde kazananın sıraya
 * bağlı olması aynı ekranda iki farklı rakam demekti.
 */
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
