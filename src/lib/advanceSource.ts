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
    const key = `${no}|${company}`
    if (no && seen.has(key)) return false
    seen.add(key)
    return true
  })
}
