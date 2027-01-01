
const text = (v) => String(v ?? "").trim()
const lower = (v) => text(v).toLowerCase()

export function toCompany(row) {
  const code = text(row?.companyCode).toUpperCase()
  if (!code) return null
  return {
    personnel: text(row.personnel),
    mail: lower(row.mail),
    code,
    name: text(row.companyName),
  }
}

export function pickCompany(list, { personnel, addresses } = {}) {
  const rows = (list ?? []).filter(Boolean)
  const number = text(personnel)
  const exact = number && rows.find((r) => r.personnel === number)
  if (exact) return { code: exact.code, name: exact.name }
  const mails = new Set((addresses ?? []).map(lower).filter(Boolean))
  const byMail = rows.filter((r) => r.mail && mails.has(r.mail))
  const codes = [...new Set(byMail.map((r) => r.code))]
  return codes.length === 1 ? { code: byMail[0].code, name: byMail[0].name } : null
}
