import { useState } from "react"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import { useLocale } from "@/hooks/useLocale"
import { Shell } from "./DetailParts"
import { PersonAccess } from "./PersonAccess"
import { PersonEditFooter, PersonEditor } from "./PersonEditor"
import { Segmented } from "./primitives"
import { usePersonDraft } from "./usePersonDraft"

/**
 * Kişinin ayrıntısı: başlık + iki sekme. Panel hep **Erişim**de açılır (okunacak hâl: rol, açık
 * sayfalar, kapsam); **Düzenle** bilerek seçilir ve Kaydet altta sabittir. Okuma ile düzenleme
 * tek uzun sayfada karışınca yönetici hem Kaydet'i hem cevabı arıyordu (docs/features/guvenlik.md).
 * Taslak burada tutulur: sekme değiştirmek kaydedilmemiş değişikliği silmez, sekmede nokta kalır.
 */
export function PersonDetail({ audit, person, onNavigate }) {
  const { t } = useLocale()
  const d = usePersonDraft(person.upn, person.name)
  const [tab, setTab] = useState("access")
  const editing = tab === "edit" && d.editable
  const centerCount = person.allCenters ? audit.centers.length : person.centers.length

  return (
    <Shell
      icon={UserGroupIcon}
      title={person.name}
      subtitle={[person.upn, ...person.aliases]}
      badges={[
        person.isAdmin && { text: t("security.badge.admin"), tone: "brand" },
        !person.verified && { text: t("security.badge.unverified"), tone: "warn" },
      ].filter(Boolean)}
      stats={[
        { value: person.routeIds.length, total: audit.routes.length, unitKey: "security.unit.pages" },
        { value: person.roles.length, unitKey: "security.unit.roles" },
        { value: centerCount, total: audit.centers.length, unitKey: "security.unit.centers" },
      ]}
      copyText={copyText(t, audit, person)}
      toolbar={
        d.editable && (
          <Segmented
            label={t("security.tab.label")}
            value={tab}
            onChange={setTab}
            className="w-full [&>div]:w-full [&_button]:flex-1"
            options={[
              { value: "access", label: t("security.tab.access") },
              { value: "edit", label: d.dirty ? `${t("security.tab.edit")} •` : t("security.tab.edit") },
            ]}
          />
        )
      }
      footer={editing && <PersonEditFooter d={d} />}
    >
      {editing ? <PersonEditor d={d} /> : <PersonAccess audit={audit} person={person} onNavigate={onNavigate} />}
    </Shell>
  )
}

function copyText(t, audit, person) {
  return [
    `${person.name} <${person.upn}>`,
    ...(person.aliases.length ? [`${t("security.excel.col.aliases")}: ${person.aliases.join(", ")}`] : []),
    `${t("security.detail.roles")}: ${person.roles.map((r) => r.label).join(", ") || "—"}`,
    `${t("security.detail.pages")}: ${person.routeAccess
      .filter((a) => a.via !== "none")
      .map((a) => t(audit.routes.find((r) => r.id === a.routeId)?.labelKey ?? a.routeId))
      .join(", ")}`,
    `${t("security.detail.centers")}: ${person.allCenters ? t("security.detail.allCentersRole") : person.centers.join(", ") || "—"}`,
    ...(person.vesselSegments.length
      ? [`${t("nav.vessels")}: ${t("security.via.segments", { s: person.vesselSegments.join(", ") })}`]
      : []),
  ].join("\n")
}
