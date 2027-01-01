import Building03Icon from "@hugeicons/core-free-icons/Building03Icon"
import File01Icon from "@hugeicons/core-free-icons/File01Icon"
import ShieldKeyIcon from "@hugeicons/core-free-icons/ShieldKeyIcon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import { useLocale } from "@/hooks/useLocale"
import { Block, Chip, Chips, Muted, Note, PeopleList, Shell, ValueChip, ViaBreakdown } from "./DetailParts"
import { PersonDetail } from "./PersonDetail"


export function SecurityDetail({ audit, view, row, onNavigate }) {
  const { t, locale } = useLocale()

  if (view === "people") {
    const person = audit.people.find((p) => p.id === row.id)
    return person ? <PersonDetail audit={audit} person={person} onNavigate={onNavigate} /> : null
  }

  if (view === "routes") {
    const route = audit.routes.find((r) => r.id === row.id)
    if (!route) return null
    return (
      <Shell
        icon={File01Icon}
        title={t(route.labelKey)}
        subtitle={`/${route.id}`}
        badges={[
          route.adminOnly && { text: t("security.badge.adminOnly"), tone: "brand" },
          route.openToAll && { text: t("security.badge.openToAll"), tone: "default" },
        ].filter(Boolean)}
        stats={[
          { value: route.people.length, total: audit.people.length, unitKey: "security.unit.people" },
          { value: route.roles.length, unitKey: "security.unit.roles" },
          {
            value: (route.permission ? 1 : 0) + route.extraPermissions.length,
            unitKey: "security.unit.permissions",
          },
        ]}
        copyText={[
          `${t(route.labelKey)} (/${route.id})`,
          `${t("security.detail.permission")}: ${route.permission ?? t("security.route.noPermission")}`,
          `${t("security.detail.grantedBy")}: ${route.roles.map((r) => r.label).join(", ") || "—"}`,
          `${t("security.detail.whoCanOpen")} (${route.people.length}): ${route.people
            .map((p) => p.name)
            .join(", ")}`,
        ].join("\n")}
      >
        <Block icon={ShieldKeyIcon} title={t("security.detail.permission")}>
          {route.permission ? (
            <ValueChip>
              {route.permission}
            </ValueChip>
          ) : route.adminOnly ? (
            <Note tone="info" text={t("security.detail.adminOnlyNote")} />
          ) : (
            <Note tone="info" text={t("security.detail.openNote")} />
          )}
        </Block>

        {
}
        {route.permission && (
          <Block icon={ShieldKeyIcon} title={t("security.detail.grantedBy")} count={route.roles.length}>
            {route.roles.length === 0 ? (
              <Muted text={t("security.detail.noRoleGrants")} />
            ) : (
              <Chips>
                {route.roles.map((r) => (
                  <Chip key={r.id} onClick={() => onNavigate("roles", r.id)}>
                    {r.label}
                  </Chip>
                ))}
              </Chips>
            )}
          </Block>
        )}

        <Block icon={UserGroupIcon} title={t("security.detail.whoCanOpen")} count={route.people.length}>
          {
}
          <ViaBreakdown counts={route.viaCounts} t={t} />
          <PeopleList people={route.people} onNavigate={onNavigate} t={t} />
        </Block>

        {
}
        {route.extraPermissions.length > 0 && (
          <Block
            icon={ShieldKeyIcon}
            title={t("security.detail.extras")}
            count={route.extraPermissions.length}
          >
            <div className="space-y-3">
              {route.extraPermissions.map((extra) => (
                <div
                  key={extra.permission}
                  className="space-y-2 rounded-2xl bg-muted/40 p-3.5 dark:bg-white/[0.04]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[0.78125rem] font-semibold">{t(extra.labelKey)}</span>
                    <ValueChip>
                      {extra.permission}
                    </ValueChip>
                    {extra.roles.map((r) => (
                      <Chip key={r.id} onClick={() => onNavigate("roles", r.id)}>
                        {r.label}
                      </Chip>
                    ))}
                  </div>
                  <PeopleList people={extra.people} onNavigate={onNavigate} t={t} />
                </div>
              ))}
            </div>
          </Block>
        )}
      </Shell>
    )
  }

  if (view === "centers") {
    const center = audit.centers.find((c) => c.label === row.id)
    if (!center) return null
    const fullAccess = audit.people.filter((p) => p.allCenters)
    return (
      <Shell
        icon={Building03Icon}
        title={center.label}
        subtitle={center.rawNames.join(" · ")}
        badges={[
          center.people.length === 0 && { text: t("security.badge.nobody"), tone: "warn" },
        ].filter(Boolean)}
        stats={[
          { value: center.people.length, unitKey: "security.unit.people", warn: center.people.length === 0 },
          { value: fullAccess.length, unitKey: "security.unit.fullAccess" },
        ]}
        copyText={[
          `${center.label} (${center.rawNames.join(" · ")})`,
          `${t("security.detail.whoSees")} (${center.people.length}): ${
            center.people.map((p) => p.name).join(", ") || "—"
          }`,
          t("security.detail.plusFullAccess").replace("{n}", fullAccess.length),
        ].join("\n")}
      >
        {center.aliasRaw.length > 0 && (
          <Note
            tone="info"
            text={t("security.detail.aliasNote").replace("{names}", center.aliasRaw.join(", "))}
          />
        )}

        <Block icon={UserGroupIcon} title={t("security.detail.whoSees")} count={center.people.length}>
          {center.people.length === 0 ? (
            <Muted text={t("security.detail.nobodyNote")} />
          ) : (
            <PeopleList people={center.people} onNavigate={onNavigate} t={t} />
          )}
        </Block>

        <p lang={locale} className="text-[0.71875rem] leading-relaxed text-muted-foreground">
          {t("security.detail.plusFullAccess").replace("{n}", fullAccess.length)}
        </p>
      </Shell>
    )
  }

  const role = audit.roles.find((r) => r.id === row.id)
  if (!role) return null
  const members = audit.people.filter((p) => p.roles.some((r) => r.id === role.id))
  return (
    <Shell
      icon={ShieldKeyIcon}
      title={role.label}
      subtitle={role.id}
      badges={[role.everyone && { text: t("security.badge.everyone"), tone: "default" }].filter(
        Boolean,
      )}
      stats={[
        { value: members.length, total: audit.people.length, unitKey: "security.unit.members" },
        { value: role.routeIds.length, total: audit.routes.length, unitKey: "security.unit.pages" },
        {
          value:
            role.grants === "all"
              ? Object.keys(audit.permissionLabelKey).length
              : role.grants.length,
          unitKey: "security.unit.permissions",
        },
      ]}
      copyText={[
        `${role.label} (${role.id})`,
        `${t("security.detail.grants")}: ${
          role.grants === "all" ? t("security.role.allPermissions") : role.grants.join(", ")
        }`,
        `${t("security.detail.opensPages")}: ${role.routeIds
          .map((id) => t(audit.routes.find((r) => r.id === id)?.labelKey ?? id))
          .join(", ")}`,
        `${t("security.detail.members")} (${members.length}): ${members.map((p) => p.name).join(", ")}`,
      ].join("\n")}
    >
      <Block icon={File01Icon} title={t("security.detail.grants")}>
        {role.grants === "all" ? (
          <Note tone="info" text={t("security.detail.allPermissionsNote")} />
        ) : (
          <Chips>
            {role.grants.map((g) => (
              <ValueChip key={g}>{g}</ValueChip>
            ))}
          </Chips>
        )}
      </Block>

      {
}
      <Block
        icon={File01Icon}
        title={t("security.detail.opensPages")}
        count={role.routeIds.length}
      >
        {role.routeIds.length === 0 ? (
          <Muted text={t("security.detail.opensNothing")} />
        ) : (
          <Chips>
            {role.routeIds.map((id) => (
              <Chip key={id} onClick={() => onNavigate("routes", id)}>
                {t(audit.routes.find((r) => r.id === id)?.labelKey ?? id)}
              </Chip>
            ))}
          </Chips>
        )}
      </Block>

      <Block icon={UserGroupIcon} title={t("security.detail.members")} count={members.length}>
        {role.everyone && <Note tone="info" text={t("security.detail.everyoneNote")} />}
        <PeopleList people={members} onNavigate={onNavigate} t={t} />
      </Block>
    </Shell>
  )
}
