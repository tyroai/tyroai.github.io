import { useMemo } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import CheckmarkBadge01Icon from "@hugeicons/core-free-icons/CheckmarkBadge01Icon"
import { PersonAvatar } from "@/components/common/PersonAvatar"
import { RefreshButton } from "@/components/common/RefreshButton"
import { useLocale } from "@/hooks/useLocale"
import { usePeoplePhotos } from "@/hooks/usePeoplePhotos"
import { cn } from "@/lib/utils"
import { FROST } from "../header/heroStyles"
import { countText } from "../kinds"
import { updatedText } from "../period/updatedText"
import { TileFace } from "../summary/TileFace"
import { ageGroupOf, overviewOf, STALE_DAYS } from "@/lib/approvals/model"

// Self Servis tepsisinin kutusu (`summary/TileTray`): ince dikey ayraçlı, sakin yüzey.
const GRID = "grid min-w-0 grid-cols-3 rounded-2xl"
const TILE =
  "ss-tile relative min-w-0 rounded-2xl px-3 py-3.5 text-start @[44rem]/ss:px-5 @[44rem]/ss:py-5 [&:not(:first-child)]:before:absolute [&:not(:first-child)]:before:inset-y-4 [&:not(:first-child)]:before:start-0 [&:not(:first-child)]:before:w-px [&:not(:first-child)]:before:bg-border @[44rem]/ss:[&:not(:first-child)]:before:inset-y-5"
const BARE = "mt-1 min-w-0 flex-1 content-center rounded-2xl text-foreground"
const SURFACE =
  "mt-3 min-w-0 rounded-2xl bg-foreground/[0.028] text-foreground dark:bg-foreground/[0.05]"

/**
 * Onayların özet tepsisi — Self Servis'in beyaz tepsisiyle aynı: üstte başlık, son okuma ve
 * Yenile; altında üç kutu (seni bekleyen · süresi geçen · bugün gelen). Kutular bilgi verir,
 * tıklanmaz; türe göre süzme araç çubuğunun çiplerinde.
 */
export function ApprovalsTray({ list, onRefresh, below = false }) {
  const { t, locale } = useLocale()
  const loading = list.status === "loading"
  const now = useMemo(() => new Date(), [list.at]) // eslint-disable-line react-hooks/exhaustive-deps
  const o = useMemo(() => overviewOf(list.items, now), [list.items, now])
  const today = list.items.filter((i) => ageGroupOf(i, now) === "today").length
  const week = list.items.filter((i) => ageGroupOf(i, now) !== "older").length
  const days = (n) => countText(t, locale, "approvals.days", n)
  const tiles = [
    {
      key: "waiting",
      title: t("approvals.tray.waiting"),
      value: String(o.total),
      counter: { value: o.total },
      note: o.total ? t("approvals.tray.oldest", { days: days(o.oldestDays) }) : "—",
    },
    {
      key: "overdue",
      title: t("approvals.tray.overdue"),
      value: String(o.overdue),
      counter: { value: o.overdue },
      note: t("approvals.tray.stale", { n: o.stale, days: STALE_DAYS }),
    },
    {
      key: "today",
      title: t("approvals.tray.today"),
      value: String(today),
      counter: { value: today },
      note: t("approvals.tray.week", { n: week }),
    },
  ]
  const updated = updatedText(list.at, locale)
  const tray = (
    <div className={cn("min-w-0", !below && "flex h-full flex-col")}>
      <div className="ss-tray-bar flex min-w-0 items-center gap-1 px-2.5 pt-0.5">
        <span className="truncate text-[0.8125rem] font-semibold text-foreground">
          {t("approvals.tray.title")}
        </span>
        <span className="flex-1" />
        {updated && (
          <span className="hidden shrink-0 whitespace-nowrap pe-1 text-[0.6875rem] tabular-nums text-muted-foreground @[56rem]/ss:inline">
            {t("approvals.tray.updated", { time: updated })}
          </span>
        )}
        <RefreshButton
          iconOnly
          label={t("approvals.refresh")}
          busy={list.busy}
          onRefresh={onRefresh}
        />
      </div>
      <div className={cn(below ? SURFACE : BARE, GRID)}>
        {tiles.map(({ key, ...tile }) => (
          <div key={key} role="group" aria-label={`${tile.title}: ${tile.value}`} className={TILE}>
            <TileFace {...tile} loading={loading} />
          </div>
        ))}
      </div>
    </div>
  )
  return below ? <div className="ss-tray-below mt-4">{tray}</div> : tray
}

const STACK = 4

/**
 * Kartın kişi satırı (Self Servis'te bağlı olunan kişi ve ekip): onay bekleyenlerin yüzleri üst
 * üste ve tek cümle — "Elif, Mert ve 4 kişi onayını bekliyor". Bekleyen yoksa sakin bir ✓.
 */
export function HeroSummary({ list }) {
  const { t, locale } = useLocale()
  const people = useMemo(() => {
    const seen = new Map()
    for (const i of list.items) {
      if (!seen.has(i.originator.email)) seen.set(i.originator.email, i.originator)
    }
    return [...seen.values()]
  }, [list.items])
  const photos = usePeoplePhotos(people.slice(0, STACK).map((p) => p.email))
  if (list.status === "loading")
    return <span aria-hidden="true" className="block h-9 w-64 rounded-full bg-white/20" />
  const first = (p) => p.name.split(" ")[0]
  const text =
    people.length === 0
      ? t("approvals.hero.clear")
      : people.length <= 2
        ? t("approvals.hero.few", { names: people.map(first).join(" · ") })
        : countText(t, locale, "approvals.hero.many", people.length - 2, {
            names: people.slice(0, 2).map(first).join(", "),
          })
  return (
    <div className="ss-hero-people flex min-w-0 items-center gap-2">
      <span
        className={cn(
          FROST,
          "inline-flex min-h-9 min-w-0 items-center gap-2 rounded-full ps-1 pe-3.5 text-[0.8125rem] font-semibold pointer-coarse:min-h-11",
          people.length === 0 && "ps-3",
        )}
      >
        {people.length ? (
          <span aria-hidden="true" className="flex shrink-0 -space-x-1.5 rtl:space-x-reverse">
            {people.slice(0, STACK).map((p) => (
              <PersonAvatar
                key={p.email}
                name={p.name}
                photo={photos.get(p.email) ?? null}
                className="size-7 rounded-full ring-2 ring-white/60 [&>span:first-of-type]:text-[0.6875rem]"
              />
            ))}
          </span>
        ) : (
          <HugeiconsIcon
            icon={CheckmarkBadge01Icon}
            aria-hidden="true"
            className="size-4"
            strokeWidth={2}
          />
        )}
        <span className="truncate">{text}</span>
      </span>
    </div>
  )
}
