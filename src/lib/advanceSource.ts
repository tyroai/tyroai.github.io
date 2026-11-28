/**
 * Onaylanan avansın ERP'deki yansıtma kopyası (ör. TTEC) Self Servis'te ikinci kayıt olmasın:
 * avansın asıl yeri HRMS. HRMS dışı bir şirketteki satır yalnız aynı numaralı bir HRMS satırı
 * varsa atılır; şirket alanı gelmeyen ya da tek kalan satır olduğu gibi kalır.
 */
type AdvanceRow = { number?: string | null; company?: string | null }

const HOME = "hrms"
const companyOf = (r: AdvanceRow) => String(r.company ?? "").toLowerCase()

export function dropMirrorAdvances<T extends AdvanceRow>(rows: T[]): T[] {
  const home = new Set(rows.filter((r) => companyOf(r) === HOME).map((r) => r.number))
  const seen = new Set<string>()
  return rows.filter((r) => {
    const company = companyOf(r)
    const no = r.number
    if (company && company !== HOME && home.has(no)) return false
    // Aynı şirkette aynı numara iki kez gelirse biri yeter.
    const key = `${no}|${company}`
    if (no && seen.has(key)) return false
    seen.add(key)
    return true
  })
}
