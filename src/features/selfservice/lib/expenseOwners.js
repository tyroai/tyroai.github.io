
const lower = (s) =>
  String(s ?? "")
    .trim()
    .toLowerCase()
const OPEN_END = "1901"

export function isActiveDelegation(row, now = new Date()) {
  const iso = now.toISOString()
  const from = row?.from
  const to = row?.to
  if (from && from > iso) return false
  return !to || to < OPEN_END || to >= iso
}

export function nameFromAlias(alias) {
  return String(alias ?? "")
    .split("@")[0]
    .split(/[._\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toLocaleUpperCase("tr") + w.slice(1).toLocaleLowerCase("tr"))
    .join(" ")
}

export function titleCaseName(raw) {
  return String(raw ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const l = w.toLocaleLowerCase("tr")
      return l.charAt(0).toLocaleUpperCase("tr") + l.slice(1)
    })
    .join(" ")
}

export function ownersFromDelegations(rows, { self = [], names = {}, now = new Date() } = {}) {
  const mine = new Set(self.map(lower))
  const seen = new Map()
  for (const r of rows ?? []) {
    const email = String(r?.delegator ?? "").trim()
    const key = lower(email)
    if (!key || mine.has(key) || seen.has(key) || !isActiveDelegation(r, now)) continue
    const name = names[key] || nameFromAlias(r.adUser || email)
    seen.set(key, { email: key, name })
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, "tr"))
}
