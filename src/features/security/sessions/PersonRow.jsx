import { useId } from "react"
import { ActionButton } from "@/components/common/ActionButton"
import { useLocale } from "@/hooks/useLocale"
import { formatDuration } from "./sessionsModel"
import { PILL, ROW_BUTTON } from "./sessionStyles"
import { Chevron, DurationList } from "./SessionRow"

const RECENT_MAX = 8

/**
 * Kişi satırı (Kişiler görünümü): aralıktaki oturum sayısı, toplam etkin ve açık süre, en çok
 * kullandığı uygulamalar, son görülme. Açınca uygulama başına süre ve son oturumlar.
 * Kişisel veri: `data-private`.
 */
export function PersonRow({ group, open, onToggle, onShowPerson, timeFmt }) {
  const { t } = useLocale()
  const detailId = useId()
  const who = group.name || group.email || t("security.errors.unknownPerson")
  const dur = (s) => formatDuration(s, t)
  const recent = group.sessions
    .slice(0, RECENT_MAX)
    .map((s) => [
      [s.app, s.startedOn && timeFmt.format(new Date(s.startedOn))].filter(Boolean).join(" · "),
      s.active,
    ])
  return (
    <li data-private className="px-4 py-3">
      <button
        type="button"
        onClick={() => onToggle(group.key)}
        aria-expanded={open}
        aria-controls={detailId}
        className={ROW_BUTTON}
      >
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-body font-medium [overflow-wrap:anywhere]">{who}</span>
            {group.apps.slice(0, 3).map(([app]) => (
              <span key={app} className={PILL}>
                {app}
              </span>
            ))}
          </span>
          <span className="mt-0.5 block text-footnote text-muted-foreground tabular-nums">
            {[
              t("security.sessions.sessions", { n: group.sessions.length }),
              t("security.sessions.active", { d: dur(group.active) }),
              t("security.sessions.open", { d: dur(group.visible) }),
            ].join(" · ")}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-footnote tabular-nums text-muted-foreground">
          {group.lastSeenOn ? timeFmt.format(new Date(group.lastSeenOn)) : ""}
          <Chevron open={open} />
        </span>
      </button>
      {open ? (
        <div id={detailId} className="mt-2.5 space-y-2.5">
          {group.email ? (
            <p className="text-footnote text-muted-foreground">{group.email}</p>
          ) : null}
          <DurationList title={t("security.sessions.appsTitle")} items={group.apps} />
          <DurationList title={t("security.sessions.recentTitle")} items={recent} />
          {group.email ? (
            <ActionButton tone="soft" size="inline" onClick={() => onShowPerson(group.email)}>
              {t("security.errors.showPerson")}
            </ActionButton>
          ) : null}
        </div>
      ) : null}
    </li>
  )
}
