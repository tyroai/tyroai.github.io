import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { PageHeading } from "@/components/common/PageHeading"
import { UserAvatar } from "@/components/common/UserAvatar"
import { useLocale } from "@/hooks/useLocale"
import { useMe } from "@/hooks/useMe"
import { DrillRow, Group } from "./rows"
import { GROUPS, SECTIONS } from "./sections"
import { DRILL_STATE } from "./useProfileSection"

/** Avatar: Graph fotoğrafı, yoksa markanın küresi + baş harfler. */
export function Avatar({ me, className, textClassName }) {
  return (
    <div className={className}>
      <UserAvatar photoUrl={me.photoUrl} label={me.fullName}>
        <span className={textClassName} style={{ letterSpacing: "-0.02em", color: "var(--avatar-text)" }}>
          {me.initials}
        </span>
      </UserAvatar>
    </div>
  )
}

/**
 * Telefon kökü (iOS Ayarlar): büyük başlık, dokununca Hesap'a inen profil başlığı ve gruplu
 * bölüm satırları. Her satır bir alt sayfaya iner (geçmişe adım).
 */
export function PhoneRoot({ hrefFor }) {
  const { t, locale } = useLocale()
  const me = useMe()
  const previews = { preferences: t(`locale.${locale}`) }

  return (
    <div className="space-y-6">
      <PageHeading eyebrow={t("profile.eyebrow")} title={t("profile.title")} className="px-1" />

      <Link
        to={hrefFor("account")}
        state={DRILL_STATE}
        data-section="account"
        aria-label={`${me.fullName} — ${t("profile.section.account")}`}
        className="flex items-center gap-4 rounded-2xl bg-muted/40 p-4 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/60 active:bg-muted/70 dark:bg-white/[0.04]"
      >
        <Avatar me={me} className="size-16 shrink-0" textClassName="select-none text-xl font-semibold leading-none" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold">{me.fullName}</p>
          <p className="truncate text-sm text-muted-foreground">{me.email}</p>
        </div>
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          className="size-4 shrink-0 text-muted-foreground/70 rtl:rotate-180"
          strokeWidth={2}
          aria-hidden="true"
        />
      </Link>

      {GROUPS.map((group) => (
        <Group key={group.id} level={2} label={t(group.labelKey)}>
          {SECTIONS.filter((s) => s.group === group.id && s.id !== "account").map((s) => (
            <DrillRow
              key={s.id}
              to={hrefFor(s.id)}
              state={DRILL_STATE}
              dataSection={s.id}
              icon={s.icon}
              label={t(s.labelKey)}
              value={previews[s.id]}
            />
          ))}
        </Group>
      ))}
    </div>
  )
}
