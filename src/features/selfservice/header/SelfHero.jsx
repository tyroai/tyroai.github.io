import { useId } from "react"
import { PersonAvatar } from "@/components/common/PersonAvatar"
import { useHeroInk } from "@/hooks/useGradientInk"
import { useLocale } from "@/hooks/useLocale"
import { usePeoplePhotos } from "@/hooks/usePeoplePhotos"
import { usePresence } from "@/hooks/usePresence"
import { HERO_INK, HERO_SHADE } from "@/lib/gradientInk"
import { metaOf } from "@/lib/selfServiceProfile"
import { cn } from "@/lib/utils"
import { HeroPeople } from "./HeroPeople"
import { HeroStatsBar } from "./HeroStatsBar"
import { HERO, SOFT_INK, TRAY } from "./heroStyles"
import { MetaChips } from "./MetaChips"
import { usePhone } from "../layout/phone"
import { useIsMobile } from "@/hooks/use-mobile"
import { AvatarCard } from "./ProfileHeader"
import "./selfHero.css"

const OMIT = ["office"]
const PHONE_OMIT = ["office", "department"]

export function SelfHero({ profile, team, tray, people, showMeta = true, band = "wide" }) {
  const { t } = useLocale()
  const compact = band !== "wide"
  const { ink, shade } = useHeroInk()
  const titleId = useId()
  const loading = profile?.status === "loading"
  const address = profile?.address ?? ""
  const upn = profile?.upn || address
  const photos = usePeoplePhotos(profile?.photo || !address ? [] : [address])
  const photo = profile?.photo ?? photos.get(address) ?? null
  const presence = usePresence(upn ? [upn] : []).get(upn)
  const phone = usePhone()
  const handset = useIsMobile()
  const meta = metaOf(profile, { omit: phone ? PHONE_OMIT : OMIT, companyCode: phone })
  const { title } = meta
  const company = showMeta && phone ? meta.chips.find((c) => c.key === "company") : null
  const chips = company ? meta.chips.filter((c) => c !== company) : meta.chips
  const companyCode = company && (
    <span title={company.full ?? company.value}>
      <span className="sr-only">{t("selfService.profile.company")}: </span>
      <span aria-hidden={company.full ? "true" : undefined}>{company.value}</span>
      {company.full && <span className="sr-only">{company.full}</span>}
    </span>
  )
  const personnel = profile?.personnel && (
    <span data-private="" className={cn("shrink-0 text-[0.8125rem] tabular-nums", SOFT_INK)}>
      <span className="sr-only">{t("selfService.profile.personnel")} </span>#{profile.personnel}
    </span>
  )
  const lead = phone ? companyCode : compact && personnel

  return (
    <section
      aria-labelledby={titleId}
      data-ink={ink}
      data-shade={shade ?? undefined}
      style={{ "--hero-ink": HERO_INK[ink] }}
      data-band={band}
      data-phone={(phone && handset) || undefined}
      className={cn(HERO, "ss-hero")}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-from via-brand-via to-brand-to"
      />
      <div data-tray={tray ? "" : undefined} className="ss-hero-grid grid min-w-0 gap-4">
        { }
        <div
          className={cn("ss-hero-main flex min-w-0 flex-col gap-4 p-1 @[40rem]/ss:p-2", HERO_SHADE)}
        >
          <div className="ss-hero-id grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5">
            <AvatarCard profile={profile} address={upn}>
              <PersonAvatar
                name={profile?.name ?? ""}
                photo={photo}
                presence={presence}
                presenceLabel={presence ? t(`calendar.presence.${presence}`) : undefined}
                className="ss-hero-avatar size-12 rounded-full ring-2 ring-white/50 [&>span:first-of-type]:text-[1.0625rem] @[40rem]/ss:size-16"
              />
            </AvatarCard>
            <div className="min-w-0">
              { }
              <div className="flex min-w-0 items-baseline gap-x-2">
                <h2
                  id={titleId}
                  lang="tr"
                  title={profile?.name}
                  className="ss-hero-name min-w-0 truncate text-[1.25rem] font-semibold leading-tight tracking-[-0.02em] @[40rem]/ss:text-[1.625rem]"
                >
                  {profile?.name}
                </h2>
                {(!compact || phone) && personnel}
              </div>
              {loading ? (
                <span
                  aria-hidden="true"
                  className="mt-1.5 block h-3.5 w-48 rounded-full bg-white/25"
                />
              ) : (
                (title || lead) && (
                  <p
                    lang="tr"
                    title={title || undefined}
                    className="mt-0.5 truncate text-[0.875rem] font-medium"
                  >
                    { }
                    {lead}
                    {lead && title && <span aria-hidden="true"> · </span>}
                    {title}
                  </p>
                )
              )}
            </div>
          </div>
          {showMeta && <MetaChips chips={chips} onHero grid={compact} className="ss-hero-chips" />}
          {
}
          {people ??
            (compact ? (
              <HeroStatsBar profile={profile} team={team} />
            ) : (
              <HeroPeople profile={profile} team={team} />
            ))}
        </div>
        {tray && (
          <div data-tour="ss-summary" className={cn(TRAY, "ss-hero-tray")}>
            {tray}
          </div>
        )}
      </div>
    </section>
  )
}
