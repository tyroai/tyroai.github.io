import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Award01Icon from "@hugeicons/core-free-icons/Award01Icon"
import BirthdayCakeIcon from "@hugeicons/core-free-icons/BirthdayCakeIcon"
import UserAdd01Icon from "@hugeicons/core-free-icons/UserAdd01Icon"
import { PersonAvatar } from "@/components/common/PersonAvatar"
import { PersonPopover } from "@/components/common/PersonPopover"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import { Skeleton } from "@/components/ui/skeleton"
import { useLocale } from "@/hooks/useLocale"
import { usePeoplePhotos } from "@/hooks/usePeoplePhotos"
import { usePeopleTitles } from "@/features/feed/hooks/usePeopleTitles"
import { useMyIdentity } from "@/hooks/useMyCelebration"
import { isMine } from "@/lib/myCelebration"
import { formatAgo } from "@/lib/date"
import { deriveHighlights, peopleRows } from "@/lib/feed"
import { cn } from "@/lib/utils"
import { celebrationWhen } from "./feedText"


const MAX_PEOPLE_ROWS = 50

export function RailSection({ title, icon, meta, children, accentTop }) {
  const { locale } = useLocale()
  return (
    <section className="ms-surface relative overflow-hidden rounded-[1.5rem] p-4">
      {
}
      {accentTop && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-brand-from via-brand-via to-brand-to opacity-70"
        />
      )}
      <div className="flex items-center justify-between gap-2">
        <h2
          lang={locale}
          className="flex min-w-0 items-center gap-2 text-[0.9375rem] font-bold tracking-[-0.01em] text-foreground"
        >
          {icon && (
            <HugeiconsIcon
              icon={icon}
              className="size-4 shrink-0 text-muted-foreground"
              strokeWidth={1.9}
            />
          )}
          <span className="truncate">{title}</span>
        </h2>
        {meta != null && (
          <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-foreground/70">
            {meta}
          </span>
        )}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  )
}

export function FeedPeople({ kind, posts, now, onOpen }) {
  const { t, locale } = useLocale()
  const [expanded, setExpanded] = useState(false)
  const items = deriveHighlights(posts, kind, now)
  const all = peopleRows(items, MAX_PEOPLE_ROWS)
  const rows = expanded ? all : all.slice(0, 3)
  const hidden = all.length - rows.length
  const titles = usePeopleTitles(rows.filter((r) => r.isPerson).map((r) => r.label))
  if (!all.length) return null
  const birthday = kind === "birthday"
  return (
    <RailSection
      title={t(birthday ? "feed.birthdays" : "feed.joiners")}
      icon={birthday ? BirthdayCakeIcon : UserAdd01Icon}
      meta={all.length}
    >
      <ul className={cn("flex flex-col gap-0.5", expanded && "max-h-[20rem] overflow-y-auto")}>
        {rows.map((row) => (
          <li key={row.key}>
            {
}
            <PersonPopover
              person={{ name: row.label }}
              side="left"
              context={
                row.isPerson
                  ? {
                      kind: birthday ? "birthday" : "joiner",
                      text: t("person.announced", { when: formatAgo(row.received, locale) }),
                    }
                  : undefined
              }
              extraAction={{
                label: t("person.openPost"),
                icon: ArrowUpRight01Icon,
                onClick: () => onOpen(row.postId),
              }}
            >
              {(trigger) => (
                <button
                  {...(row.isPerson
                    ? trigger
                    : { type: "button", onClick: () => onOpen(row.postId) })}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 aria-expanded:bg-accent/60 [@media(pointer:coarse)]:min-h-11"
                >
                  {
}
                  {row.isPerson && (
                    <PersonAvatar name={row.label} className="size-8 shrink-0 text-[0.6875rem]" />
                  )}
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span
                      lang={locale}
                      className={cn(
                        "text-[0.75rem] leading-snug text-foreground/90",
                        row.isPerson
                          ? "truncate font-semibold tracking-[-0.01em]"
                          : "font-medium [overflow-wrap:anywhere]",
                      )}
                    >
                      {row.label || t("feed.noSubject")}
                    </span>
                    {
}
                    {titles.get(row.label) && (
                      <span className="truncate text-[0.6875rem] leading-snug text-muted-foreground">
                        {titles.get(row.label)}
                      </span>
                    )}
                    <span className="text-[0.6875rem] text-muted-foreground">
                      {formatAgo(row.received, locale)}
                    </span>
                  </span>
                </button>
              )}
            </PersonPopover>
          </li>
        ))}
      </ul>
      {(hidden > 0 || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          lang={locale}
          className="mt-1 w-full rounded-lg px-2 py-1.5 text-[0.6875rem] font-medium text-muted-foreground transition hover:bg-accent/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [@media(pointer:coarse)]:min-h-9"
        >
          {expanded ? t("feed.cel.showLess") : t("feed.cel.showMore", { count: hidden })}
        </button>
      )}
    </RailSection>
  )
}

export function CelebrationPeople({ kind, people }) {
  const { t, locale } = useLocale()
  const [expanded, setExpanded] = useState(false)
  const shown = expanded ? (people ?? []) : (people ?? []).slice(0, 3)
  const photos = usePeoplePhotos(shown.map((p) => p.mail).filter(Boolean))
  const photoOf = (mail) => (mail ? photos.get(String(mail).toLowerCase()) : undefined)
  const ids = useMyIdentity()
  if (!people?.length) return null
  const birthday = kind === "birthday"
  const anniversary = kind === "anniversary"
  const rows = expanded ? people : people.slice(0, 3)
  const hidden = people.length - rows.length
  return (
    <RailSection
      title={t(anniversary ? "feed.anniversaries" : birthday ? "feed.birthdays" : "feed.joiners")}
      icon={anniversary ? Award01Icon : birthday ? BirthdayCakeIcon : UserAdd01Icon}
      meta={people.length}
    >
      {
}
      <ul className={cn("flex flex-col gap-0.5", expanded && "max-h-[20rem] overflow-y-auto")}>
        {rows.map((person) => (
          <li key={person.key} className="shrink-0">
            {
}
            <PersonPopover
              person={{ name: person.name, address: person.mail, title: person.title }}
              side="left"
              context={{ kind, text: celebrationWhen(t, person, kind), years: person.years }}
            >
              {(trigger) => (
                <button
                  {...trigger}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 aria-expanded:bg-accent/60 [@media(pointer:coarse)]:min-h-11"
                >
                  <PersonAvatar
                    name={person.name}
                    photo={photoOf(person.mail)}
                    className="size-8 shrink-0 text-[0.6875rem]"
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        lang="tr"
                        className="truncate text-[0.75rem] font-semibold leading-snug tracking-[-0.01em] text-foreground/90"
                      >
                        {person.name}
                      </span>
                      {
}
                      {isMine(ids, person.mail) && (
                        <span
                          lang={locale}
                          className="shrink-0 rounded-full bg-brand/[0.1] px-1.5 py-px text-[0.5625rem] font-semibold uppercase tracking-[0.04em] text-brand-text"
                        >
                          {t("person.you")}
                        </span>
                      )}
                    </span>
                    {person.title && (
                      <span
                        lang="tr"
                        className="truncate text-[0.6875rem] leading-snug text-muted-foreground"
                      >
                        {person.title}
                      </span>
                    )}
                    <span lang={locale} className="text-[0.6875rem] text-muted-foreground">
                      {isMine(ids, person.mail) && person.inDays === 0 && kind !== "joiner"
                        ? kind === "anniversary"
                          ? `${t("feed.cel.years", { count: person.years })} · ${t("person.selfDay")}`
                          : t("person.selfDay")
                        : celebrationWhen(t, person, kind)}
                    </span>
                  </span>
                </button>
              )}
            </PersonPopover>
          </li>
        ))}
      </ul>
      {(hidden > 0 || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          lang={locale}
          className="mt-1 w-full rounded-lg px-2 py-1.5 text-[0.6875rem] font-medium text-muted-foreground transition hover:bg-accent/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [@media(pointer:coarse)]:min-h-9"
        >
          {expanded ? t("feed.cel.showLess") : t("feed.cel.showMore", { count: hidden })}
        </button>
      )}
    </RailSection>
  )
}

export function CelebrationSkeleton({ kind }) {
  const { t } = useLocale()
  const anniversary = kind === "anniversary"
  const birthday = kind === "birthday"
  return (
    <RailSection
      title={t(anniversary ? "feed.anniversaries" : birthday ? "feed.birthdays" : "feed.joiners")}
      icon={anniversary ? Award01Icon : birthday ? BirthdayCakeIcon : UserAdd01Icon}
    >
      <div className="flex flex-col gap-0.5" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-2.5 px-2 py-1.5">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-2.5 w-28" />
              <Skeleton className="h-2 w-20" />
            </div>
          </div>
        ))}
      </div>
    </RailSection>
  )
}
