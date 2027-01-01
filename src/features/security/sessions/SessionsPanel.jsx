import { useMemo, useState } from "react"
import { RefreshButton } from "@/components/common/RefreshButton"
import { SegmentedControl } from "@/components/common/SegmentedControl"
import { useLocale } from "@/hooks/useLocale"
import { InboxEmpty, InboxSkeleton } from "../requests/InboxParts"
import { SearchBox } from "../requests/SearchBox"
import { PersonRow } from "./PersonRow"
import { SessionRow } from "./SessionRow"
import { appsOf, filterRows, formatDuration, groupByPerson, summaryOf } from "./sessionsModel"
import { useSessionLog } from "./useSessionLog"

const LIST =
  "divide-y divide-border/60 overflow-hidden rounded-2xl bg-muted/40 dark:bg-white/[0.04]"

/**
 * Güvenlik › Oturumlar — kim, hangi uygulamada, ne kadar kaldı (`lib/sessionTracker` yazar,
 * görevli saklar). Son 24 saat ön seçili; kişiye göre (en çok etkin olan önce) ya da oturum oturum;
 * uygulama ve arama filtresi. Belge: `docs/features/oturum-kaydi.md`.
 */
export function SessionsPanel({ onShowPerson }) {
  const { t, locale } = useLocale()
  const [range, setRange] = useState("day")
  const [view, setView] = useState("people")
  const [app, setApp] = useState("all")
  const [query, setQuery] = useState("")
  const [openId, setOpenId] = useState(null)
  const log = useSessionLog(range)

  const timeFmt = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }),
    [locale],
  )
  const apps = useMemo(() => appsOf(log.rows), [log.rows])
  const rows = useMemo(() => filterRows(log.rows, { app, query }), [log.rows, app, query])
  const people = useMemo(() => (view === "people" ? groupByPerson(rows) : []), [rows, view])
  const sum = summaryOf(rows)
  const toggle = (key) => setOpenId((cur) => (cur === key ? null : key))
  const n = (v) => v.toLocaleString(locale)
  const firstLoad = log.status === "loading" && log.rows.length === 0

  return (
    <section aria-labelledby="security-sessions-h" className="flex max-w-6xl flex-col gap-4">
      <h2 id="security-sessions-h" className="sr-only">
        {t("security.tab.sessions")}
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          label={t("security.sessions.range")}
          value={range}
          onChange={setRange}
          options={[
            { value: "day", label: t("security.sessions.range.day") },
            { value: "week", label: t("security.sessions.range.week") },
            { value: "month", label: t("security.sessions.range.month") },
          ]}
        />
        <SegmentedControl
          label={t("security.sessions.view")}
          value={view}
          onChange={(v) => {
            setView(v)
            setOpenId(null)
          }}
          options={[
            { value: "people", label: t("security.sessions.view.people") },
            { value: "list", label: t("security.sessions.view.list") },
          ]}
        />
        {/* Arama + Yenile birlikte: dar ekranda Yenile tek başına bir satıra düşmesin. */}
        <div className="flex min-w-60 flex-1 items-center gap-2">
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder={t("security.sessions.search")}
            className="min-w-0 flex-1"
          />
          <RefreshButton onRefresh={log.reload} busy={log.status === "loading"} iconOnly />
        </div>
      </div>

      {apps.length > 1 ? (
        <div className="flex min-w-0">
          <SegmentedControl
            label={t("security.sessions.appFilter")}
            value={app}
            onChange={setApp}
            options={[
              { value: "all", label: t("security.sessions.app.all") },
              ...apps.map((a) => ({ value: a, label: a })),
            ]}
          />
        </div>
      ) : null}

      {log.status === "error" ? (
        <p role="alert" className="rounded-2xl bg-warning/12 px-4 py-3 text-callout">
          {t("security.sessions.loadFailed")}
        </p>
      ) : null}

      {firstLoad ? (
        <InboxSkeleton />
      ) : rows.length === 0 && log.status !== "error" ? (
        <InboxEmpty
          success={false}
          title={t(
            query || app !== "all" ? "security.sessions.noMatch" : "security.sessions.empty",
          )}
          action={
            range !== "month" && !query && app === "all"
              ? { label: t("security.sessions.range.month"), onClick: () => setRange("month") }
              : null
          }
        />
      ) : rows.length > 0 ? (
        <>
          <p className="px-4 text-footnote text-muted-foreground tabular-nums">
            {t("security.sessions.summary", {
              sessions: n(sum.sessions),
              people: n(sum.people),
              active: formatDuration(sum.active, t),
            })}
            {log.more ? ` · ${t("security.sessions.more")}` : ""}
          </p>
          <ul className={LIST}>
            {view === "people"
              ? people.map((group) => (
                  <PersonRow
                    key={group.key}
                    group={group}
                    open={openId === group.key}
                    onToggle={toggle}
                    onShowPerson={onShowPerson}
                    timeFmt={timeFmt}
                  />
                ))
              : rows.map((row) => (
                  <SessionRow
                    key={row.id}
                    row={row}
                    open={openId === row.id}
                    onToggle={toggle}
                    onShowPerson={onShowPerson}
                    timeFmt={timeFmt}
                  />
                ))}
          </ul>
        </>
      ) : null}
    </section>
  )
}
