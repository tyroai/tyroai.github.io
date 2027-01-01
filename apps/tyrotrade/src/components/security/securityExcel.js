
const yesNo = (t, v) => t(v ? "security.excel.yes" : "security.excel.no")

function viaText(t, person, access) {
  if (access.via === "role") {
    const role = person.roles.find((r) => r.id === access.roleId)?.label ?? access.roleId
    return t("security.via.role").replace("{role}", role)
  }
  if (access.via === "admin") return t("security.via.admin")
  if (access.via === "centers") return t("security.via.centers").replace("{n}", person.centers.length)
  if (access.via === "open") return t("security.via.open")
  return t("security.via.none")
}

export function peopleSheet(audit, t) {
  const header = [
    t("security.excel.col.name"),
    t("security.excel.col.upn"),
    t("security.excel.col.aliases"),
    t("security.excel.col.admin"),
    t("security.excel.col.verified"),
    t("security.detail.roles"),
    t("security.excel.col.pages"),
    ...audit.routes.map((r) => t(r.labelKey)),
    t("security.detail.centers"),
  ]
  const rows = audit.people.map((p) => {
    const byRoute = new Map(p.routeAccess.map((a) => [a.routeId, a]))
    return [
      p.name,
      p.upn,
      p.aliases.join(", "),
      yesNo(t, p.isAdmin),
      yesNo(t, p.verified),
      p.roles.map((r) => r.label).join(", "),
      p.routeIds.length,
      ...audit.routes.map((r) => {
        const access = byRoute.get(r.id)
        return access ? viaText(t, p, access) : t("security.via.none")
      }),
      p.allCenters ? t("security.excel.all") : p.centers.join(", "),
    ]
  })
  return { name: t("security.view.people"), rows: [header, ...rows] }
}

export function centersSheet(audit, t) {
  const fullAccess = audit.people.filter((p) => p.allCenters).length
  const header = [
    t("security.excel.col.center"),
    t("security.excel.col.erpNames"),
    t("security.excel.col.owner"),
    t("security.excel.col.peopleCount"),
    t("security.view.people"),
    t("security.excel.col.upns"),
    t("security.excel.col.fullAccess"),
  ]
  const rows = audit.centers.map((c) => [
    c.label,
    c.rawNames.join(", "),
    (c.owners ?? []).join(", "),
    c.people.length,
    c.people.length ? c.people.map((p) => p.name).join(", ") : t("security.badge.nobody"),
    c.people.map((p) => p.upn).join(", "),
    fullAccess,
  ])
  return { name: t("security.view.centers"), rows: [header, ...rows] }
}

const sheetName = (name) => name.replace(/[[\]:*?/\\]/g, " ").trim().slice(0, 31) || "Sayfa"

export async function exportSecurityExcel(audit, t) {
  const XLSX = await import("xlsx")
  const wb = XLSX.utils.book_new()
  for (const sheet of [peopleSheet(audit, t), centersSheet(audit, t)]) {
    const ws = XLSX.utils.aoa_to_sheet(sheet.rows)
    const [header, ...data] = sheet.rows
    ws["!cols"] = header.map((h, i) => {
      let w = String(h).length
      for (const row of data.slice(0, 80)) w = Math.max(w, String(row[i] ?? "").length)
      return { wch: Math.min(Math.max(w + 2, 8), 48) }
    })
    ws["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: data.length, c: header.length - 1 } }) }
    XLSX.utils.book_append_sheet(wb, ws, sheetName(sheet.name))
  }
  const d = new Date()
  const pad = (n) => String(n).padStart(2, "0")
  const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
  XLSX.writeFile(wb, `tyro Trade-${t("security.excel.file")}-${day}.xlsx`, { compression: true })
}
