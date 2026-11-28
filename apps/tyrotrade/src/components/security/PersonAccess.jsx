import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { AccessGlyph, Chip, Chips, Muted, Note } from "./DetailParts"
import { InsetGroup, RING } from "./primitives"

/** Segment kapsamının daralttığı sayfalar: Sefer Takibi, Projeler ve tyroEnergy Vessel Ops. */
const SEGMENT_ROUTES = new Set(["vessels", "data", "nonagro-vessels"])

/**
 * Kişinin erişimi, okunacak hâliyle (Güvenlik → kişi → Erişim). Yöneticinin ilk sorusu "bu kişi
 * ne görüyor?": önce rol, sonra AÇIK sayfalar ve her birinin NEREDEN açıldığı (satırda, gri),
 * sonra kapsam (segment, merkez). Herkese açık sayfalar tek satırda; kapalılar katlı — on dört
 * satırın altısı "kapalı" diye okunmak zorunda değil. Her ad tıklanabilir, mercek değiştirir.
 */
export function PersonAccess({ audit, person, onNavigate }) {
  const { t } = useLocale()
  const [showClosed, setShowClosed] = useState(false)
  const label = (routeId) => t(audit.routes.find((r) => r.id === routeId)?.labelKey ?? routeId)
  const earned = person.routeAccess.filter((a) => a.via !== "none" && a.via !== "open")
  const open = person.routeAccess.filter((a) => a.via === "open")
  const closed = person.routeAccess.filter((a) => a.via === "none")
  const centerCount = person.allCenters ? audit.centers.length : person.centers.length

  const via = (a) => {
    const base =
      a.via === "role"
        ? t("security.via.role", { role: person.roles.find((r) => r.id === a.roleId)?.label ?? a.roleId })
        : a.via === "admin"
          ? t("security.via.admin")
          : t("security.via.centers", { n: person.centers.length })
    // Segment kapsamı sayfayı açmaz, daraltır — kaynağın yanına yazılır.
    return SEGMENT_ROUTES.has(a.routeId) && person.vesselSegments.length > 0
      ? `${base} · ${t("security.via.segments", { s: person.vesselSegments.join(", ") })}`
      : base
  }

  return (
    <div className="space-y-6">
      {!person.verified && <Note tone="warn" text={t("security.detail.unverifiedNote")} />}

      <InsetGroup plain title={t("security.detail.roles")} count={person.roles.length}>
        {person.roles.length === 0 ? (
          <Muted text={t("security.detail.noRoles")} />
        ) : (
          <Chips>
            {person.roles.map((r) => (
              <Chip key={r.id} onClick={() => onNavigate("roles", r.id)}>
                {r.label}
              </Chip>
            ))}
          </Chips>
        )}
      </InsetGroup>

      <InsetGroup
        title={t("security.access.openPages")}
        count={earned.length}
        hint={
          open.length > 0 && (
            <p className="text-[0.75rem] leading-relaxed text-muted-foreground">
              {t("security.access.openToAll", { list: open.map((a) => label(a.routeId)).join(", ") })}
            </p>
          )
        }
      >
        {earned.length === 0 ? (
          <li className="px-3.5 py-3 text-[0.8125rem] text-muted-foreground">{t("security.access.noOwnPages")}</li>
        ) : (
          earned.map((a) => (
            <li key={a.routeId}>
              <button
                type="button"
                onClick={() => onNavigate("routes", a.routeId)}
                className={cn("flex min-h-11 w-full items-center gap-3 px-3.5 py-2 text-start transition-colors hover:bg-foreground/[0.04]", RING)}
              >
                <AccessGlyph via={a.via} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.8125rem] font-medium">{label(a.routeId)}</span>
                  <span className="block truncate text-[0.75rem] text-muted-foreground">{via(a)}</span>
                </span>
              </button>
            </li>
          ))
        )}
      </InsetGroup>

      {closed.length > 0 && (
        <div>
          <button
            type="button"
            aria-expanded={showClosed}
            onClick={() => setShowClosed((v) => !v)}
            className={cn("flex min-h-9 items-center gap-1.5 rounded-full px-1 text-[0.75rem] font-medium text-muted-foreground transition-colors hover:text-foreground", RING)}
          >
            {t("security.access.closedPages", { n: closed.length })}
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              size={13}
              strokeWidth={2}
              className={cn("transition-transform duration-150", showClosed && "rotate-180")}
            />
          </button>
          {showClosed && (
            <p className="px-1 pt-1 text-[0.75rem] leading-relaxed text-muted-foreground/80">
              {closed.map((a) => label(a.routeId)).join(" · ")}
            </p>
          )}
        </div>
      )}

      <InsetGroup plain title={t("security.detail.centers")} count={centerCount}>
        {person.allCenters ? (
          <Note text={person.isAdmin ? t("security.detail.allCentersAdmin") : t("security.detail.allCentersRole")} />
        ) : person.centers.length === 0 ? (
          <Muted text={t("security.detail.noCenters")} />
        ) : (
          <Chips>
            {person.centers.map((c) => (
              <Chip key={c} onClick={() => onNavigate("centers", c)}>
                {c}
              </Chip>
            ))}
          </Chips>
        )}
      </InsetGroup>

      {person.vesselSegments.length > 0 && (
        <InsetGroup plain title={t("security.access.segments")} count={person.vesselSegments.length}>
          <Chips>
            {person.vesselSegments.map((s) => (
              <span key={s} className="inline-flex h-7 items-center rounded-full bg-foreground/[0.06] px-2.5 text-[0.75rem] font-medium">
                {s}
              </span>
            ))}
          </Chips>
        </InsetGroup>
      )}
    </div>
  )
}
