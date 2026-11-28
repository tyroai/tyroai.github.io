// costLines.js tip bildirimleri (repo deseni: .d.ts sidecar)

export type CostLineLike = {
  id: string
  itemId: string
  costGroup?: string
  costType?: string
  startDate?: string | null
  endDate?: string | null
  /** ERP'de satırın oluşturulma zamanı (ISO) — okunamıyorsa null/tanımsız */
  createdAt?: string | null
}

/** Kaydın kapsadığı aylar ('YYYY-MM'), artan sırada. Başlangıcı yoksa boş. */
export function monthsOfLine(line: Pick<CostLineLike, 'startDate' | 'endDate'>): string[]

/**
 * Aynı ürün + maliyet grubu + maliyet kalemi + ay için çakışan kayıtlardan
 * oluşturulma tarihi en yeni olanı bırakır (SOP Faz I madde 3). Kısmen kazanan
 * kayıtlar kazandığı aralığa kırpılır (`trimmedFrom` ERP'deki gerçek aralığı
 * taşır). Hiçbir satırda createdAt yoksa girdi aynen döner.
 */
export function resolveCostLineOverlaps<T extends CostLineLike>(lines: T[]): {
  lines: Array<T & { trimmedFrom?: { startDate: string | null; endDate: string | null } }>
  /** Tamamen elenen kayıt sayısı */
  dropped: number
  /** Aralığı daraltılan kayıt sayısı */
  trimmed: number
}
