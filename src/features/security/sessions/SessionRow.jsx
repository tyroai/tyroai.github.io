import { useId } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { formatDuration, pagesOf } from "./sessionsModel"
import { PILL, ROW_BUTTON } from "./sessionStyles"

export function Chevron({ open }) {
  return (
    <HugeiconsIcon
      icon={ArrowDown01Icon}
      aria-hidden="true"
      className={cn("size-4 transition-transform", !open && "-rotate-90 rtl:rotate-90")}
      strokeWidth={2}
    />
  )
}

/** Sayfa → etkin süre listesi (kişi ve oturum ayrıntısında ortak). */
export function DurationList({ title, items }) {
  const { t } = useLocale()
  if (!items.length) return null
  return (
    <div>
      <p className="text-footnote font-medium text-muted-foreground">{title}</p>
      <ul className="mt-1 space-y-0.5">
        {items.map(([label, secs]) => (
          <li key={label} className="flex gap-3 text-footnote">
            <span className="min-w-0 flex-1 truncate">{label}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {formatDuration(secs, t)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Tek oturum: kişi + uygulama · başlangıç, etkin ve açık süre · son görülme. Açınca sayfalarda
 * geçen süre, giriş türü, bitiş, cihaz ve "Yetkilerine bak". Kişisel veri: `data-private`.
 */
export function SessionRow({ row, open, onToggle, onShowPerson, timeFmt }) {
  const { t } = useLocale()
  const detailId = useId()
  const who = row.name || row.email || t("security.errors.unknownPerson")
  const dur = (s) => formatDuration(s, t)
  const facts = [
    row.startedOn && t("security.sessions.started", { t: timeFmt.format(new Date(row.startedOn)) }),
    t("security.sessions.active", { d: dur(row.active) }),
    t("security.sessions.open", { d: dur(row.visible) }),
    t("security.sessions.pages", { n: row.pageviews }),
  ].filter(Boolean)
  const env = [
    row.device && t(`security.sessions.device.${row.device}`),
    row.pwa && t("security.sessions.pwa"),
    row.browser,
    row.build && t("security.errors.build", { v: row.build }),
  ].filter(Boolean)
  return (
    <li data-private className="px-4 py-3">
      <button
        type="button"
        onClick={() => onToggle(row.id)}
        aria-expanded={open}
        aria-controls={detailId}
        className={ROW_BUTTON}
      >
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-body font-medium [overflow-wrap:anywhere]">{who}</span>
            {row.app ? <span className={PILL}>{row.app}</span> : null}
          </span>
          <span className="mt-0.5 block text-footnote text-muted-foreground tabular-nums">
            {facts.join(" · ")}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-footnote tabular-nums text-muted-foreground">
          {row.lastSeenOn ? timeFmt.format(new Date(row.lastSeenOn)) : ""}
          <Chevron open={open} />
        </span>
      </button>
      {open ? (
        <div id={detailId} className="mt-2.5 space-y-2.5">
          {row.email ? <p className="text-footnote text-muted-foreground">{row.email}</p> : null}
          <DurationList title={t("security.sessions.pagesTitle")} items={pagesOf(row)} />
          <p className="text-footnote text-muted-foreground">
            {[
              row.login && t(`security.sessions.login.${row.login}`),
              t(`security.sessions.end.${row.end ?? "none"}`),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {env.length ? (
            <p className="text-footnote text-muted-foreground">{env.join(" · ")}</p>
          ) : null}
          {row.email ? (
            <ActionButton tone="soft" size="inline" onClick={() => onShowPerson(row.email)}>
              {t("security.errors.showPerson")}
            </ActionButton>
          ) : null}
        </div>
      ) : null}
    </li>
  )
}
