/**
 * Güvenlik raporunun Excel çıktısı — tek dosya, iki sayfa: Kişiler ve Merkezler. Satırlar ekranın
 * okuduğu AYNI denetimden (`buildAuditFromRows`) üretilir: ikinci bir türetme, Excel ile ekranın
 * ayrışması demekti. Satır üreticileri saftır (sınanır); SheetJS yalnız basınca iner (~400 KB).
 */

const yesNo = (t, v) => t(v ? "security.excel.yes" : "security.excel.no")

/** Bir sayfaya erişimin kaynağı, ekrandaki cümleyle ("Sefer Takibi — görüntüleme ile", "kapalı"). */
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

/** Kişiler: kişi başına bir satır; her sayfa ayrı sütun ve hücre erişimin kaynağını yazar. */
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

/**
 * Merkezler: merkez başına bir satır — ERP adları, sorumlu, atanmış kişiler. Son sütun tüm
 * merkezleri görenlerin sayısı: "0 kişi" tek başına "bu merkezi kimse görmüyor" diye okunurdu,
 * oysa yöneticiler ve tam yetkililer her merkezi görüyor (ekrandaki merkez kartının ikinci rakamı).
 */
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

/** Excel sayfa adında []:*?/\ yasak ve en çok 31 karakter. */
const sheetName = (name) => name.replace(/[[\]:*?/\\]/g, " ").trim().slice(0, 31) || "Sayfa"

/** İki sayfalı Excel'i indirir: Kişiler + Merkezler (hangi sekmede basıldığından bağımsız). */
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
  XLSX.writeFile(wb, `tyroTrade-${t("security.excel.file")}-${day}.xlsx`, { compression: true })
}
