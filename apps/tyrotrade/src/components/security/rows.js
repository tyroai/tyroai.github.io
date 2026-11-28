/** Merceğe göre usta listesinin satırları ve küçük yardımcıları. */
import Building03Icon from "@hugeicons/core-free-icons/Building03Icon"
import File01Icon from "@hugeicons/core-free-icons/File01Icon"
import ShieldKeyIcon from "@hugeicons/core-free-icons/ShieldKeyIcon"

export function countFor(audit, view) {
  if (view === "people") return audit.people.length
  if (view === "routes") return audit.routes.length
  if (view === "centers") return audit.centers.length
  return audit.roles.length
}

/** Satır sonundaki rakamın NEYİ saydığı; liste başlığı bunu yazar (aynı sütun mercekten mercekte değişir). */
export function unitKeyFor(view) {
  if (view === "people") return "security.unit.pages"
  if (view === "roles") return "security.unit.members"
  return "security.unit.people"
}

/** Liste başlığının iki sütunu (tyro'nun "Kullanıcı · Uygulamalar" satırı): ad ve çip sütunu. */
export const COLUMN_KEYS = {
  people: ["security.col.people", "security.view.routes"],
  routes: ["security.col.routes", "security.view.roles"],
  centers: ["security.col.centers", "security.view.people"],
  roles: ["security.col.roles", "security.view.routes"],
}

/** Kişi dışındaki merceklerin satır ikonu (kişide baş harf dairesi var). */
export const VIEW_ICON = { routes: File01Icon, centers: Building03Icon, roles: ShieldKeyIcon }

/** Ad → baş harfler; ikiden fazla kelime alınmaz (dairede üç harf sığmaz). */
export function initialsOf(name) {
  const parts = String(name ?? "").trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  const first = parts[0][0] ?? ""
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : ""
  return (first + last).toLocaleUpperCase("tr")
}

const routeLabel = (audit, id, t) => t(audit.routes.find((r) => r.id === id)?.labelKey ?? id)

/**
 * `haystack` aramanın samanlığı: ekranda GÖRÜNEN her metin buraya girer, yoksa kullanıcı gördüğü
 * bir kelimeyi arayıp bulamaz. `chips` ikinci sütun; boşsa `note` (simge + soluk cümle) yazılır.
 */
export function buildRows(audit, view, t) {
  if (view === "people") {
    return audit.people.map((p) => {
      // Herkese açık sayfalar her kişide aynı: sütunda yalnız yetkiyle açılanlar.
      const pages = p.routeAccess
        .filter((a) => a.via !== "none" && a.via !== "open")
        .map((a) => ({ id: a.routeId, label: routeLabel(audit, a.routeId, t) }))
      return {
        id: p.id,
        title: p.name,
        subtitle: p.upn,
        // Ek adresler kişi detayında tam yazılır; satırda yalnız sayısı (dar sütunda iki adres kırpılırdı).
        subtitleMore: p.aliases.length,
        initials: initialsOf(p.name),
        tone: p.upn.split("@")[0],
        count: p.routeIds.length,
        total: audit.routes.length,
        badges: [
          p.isAdmin && { text: t("security.badge.admin"), tone: "brand" },
          !p.verified && { text: t("security.badge.unverified"), tone: "warn" },
        ].filter(Boolean),
        chips: p.isAdmin ? [] : pages,
        note: p.isAdmin
          ? { text: t("security.row.allPages"), icon: ShieldKeyIcon, brand: true }
          : { text: t("security.row.openOnly") },
        haystack: [p.name, p.upn, ...p.aliases, ...p.roles.map((r) => r.label), ...p.centers, ...pages.map((x) => x.label)].join(" "),
      }
    })
  }
  if (view === "routes") {
    return audit.routes.map((r) => ({
      id: r.id,
      title: t(r.labelKey),
      subtitle: r.adminOnly ? null : (r.permission ?? t("security.route.noPermission")),
      count: r.people.length,
      total: audit.people.length,
      badges: [
        r.adminOnly && { text: t("security.badge.adminOnly"), tone: "brand" },
        r.openToAll && { text: t("security.badge.openToAll"), tone: "default" },
      ].filter(Boolean),
      chips: r.roles.map((x) => ({ id: x.id, label: x.label })),
      note: r.adminOnly
        ? { text: t("security.badge.adminOnly"), icon: ShieldKeyIcon, brand: true }
        : { text: r.openToAll ? t("security.badge.openToAll") : t("security.detail.noRoleGrants") },
      haystack: [t(r.labelKey), r.permission ?? "", r.id, ...r.roles.map((x) => x.label)].join(" "),
    }))
  }
  if (view === "centers") {
    return audit.centers.map((c) => ({
      id: c.label,
      title: c.label,
      subtitle: c.aliasRaw.length ? c.aliasRaw.join(" · ") : null,
      count: c.people.length,
      warn: c.people.length === 0,
      badges: [],
      chips: c.people.map((p) => ({ id: p.id, label: p.name })),
      note: { text: t("security.badge.nobody"), warn: true },
      haystack: [c.label, ...c.rawNames, ...c.people.map((p) => p.name)].join(" "),
    }))
  }
  return audit.roles.map((r) => ({
    id: r.id,
    title: r.label,
    subtitle: r.grants === "all" ? t("security.role.allPermissions") : r.grants.join(" · "),
    count: r.memberCount,
    total: audit.people.length,
    badges: [r.everyone && { text: t("security.badge.everyone"), tone: "default" }].filter(Boolean),
    chips: r.routeIds.map((id) => ({ id, label: routeLabel(audit, id, t) })),
    note: { text: t("security.detail.opensNothing") },
    haystack: [r.label, r.id, r.grants === "all" ? "" : r.grants.join(" ")].join(" "),
  }))
}
