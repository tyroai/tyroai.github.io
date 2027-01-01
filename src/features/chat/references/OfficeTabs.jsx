import { forwardRef, useEffect, useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { useLocale } from "@/hooks/useLocale"
import { useCalendarEvents } from "@/hooks/useCalendarEvents"
import { useMailMessages } from "@/hooks/useMailMessages"
import { useDriveItems, IDLE, searchLocation, FILES_SCOPES } from "@/hooks/useDriveItems"
import { useRecentFiles } from "@/hooks/useRecentFiles"
import { useRecentPeople } from "@/hooks/useRecentPeople"
import { useMyDriveId } from "@/features/chat/hooks/useMyDriveId"
import { defaultCalendarRange } from "@/lib/calendarRange"
import { derivePeopleFromEvents, derivePeopleFromMessages, mergePeople } from "@/lib/derivePeople"
import { readSharedCalendars } from "@/lib/sharedCalendars"
import { STATUS, requestGraphScopes } from "@/lib/graph"
import { isOwnDrive } from "@/lib/fileActions"
import { ReferenceList } from "./ReferenceList"
import { filterRows, initialsOf, searchKey } from "./referenceSources"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import File01Icon from "@hugeicons/core-free-icons/File01Icon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"


function stamp(d, withTime = true) {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return ""
  const p = (n) => String(n).padStart(2, "0")
  const date = `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`
  return withTime ? `${date} ${p(d.getHours())}:${p(d.getMinutes())}` : date
}

function useConnect(scopes, refresh) {
  const { instance, accounts } = useMsal()
  return async () => {
    const ok = await requestGraphScopes(instance, accounts[0], scopes)
    if (ok) refresh?.()
  }
}

export const MeetingsTab = forwardRef(function MeetingsTab(
  { query, onPick, footer, compact, index, onIndexChange },
  ref,
) {
  const { t } = useLocale()
  const { rangeStart, rangeEnd } = useMemo(() => defaultCalendarRange(), [])
  const people = useMemo(() => readSharedCalendars(), [])
  const { status, events, error, detail, refresh } = useCalendarEvents(
    rangeStart,
    rangeEnd,
    true,
    people,
  )
  const connect = useConnect(["Calendars.Read"], refresh)

  const [now] = useState(() => Date.now())
  const rows = useMemo(() => {
    const ms = (e) => (e.start instanceof Date ? e.start.getTime() : 0)
    const upcoming = events.filter((e) => ms(e) >= now - 3600_000).sort((a, b) => ms(a) - ms(b))
    const past = events.filter((e) => ms(e) < now - 3600_000).sort((a, b) => ms(b) - ms(a))
    return [...upcoming, ...past].map((e, i) => {
      const when = stamp(e.start)
      const title = e.subject || t("ref.untitledMeeting")
      return {
        id: `mtg-${e.id ?? i}`,
        icon: Calendar03Icon,
        title,
        subtitle: e.organizer || e.organizerAddress || "",
        meta: when,
        search: searchKey(title, e.organizer, e.organizerAddress, when),
        token: `${t("ref.token.meeting")} "${title}" ${when}`.trim(),
      }
    })
  }, [events, t, now])

  return (
    <Filtered
      ref={ref}
      {...{
        status,
        error,
        detail,
        rows,
        query,
        onPick,
        connect,
        refresh,
        footer,
        compact,
        index,
        onIndexChange,
      }}
      emptyKey="ref.empty.meetings"
    />
  )
})

export const PeopleTab = forwardRef(function PeopleTab(
  { query, onPick, footer, compact, index, onIndexChange },
  ref,
) {
  const { t } = useLocale()
  const { accounts } = useMsal()
  const me = (accounts[0]?.username ?? "").toLowerCase()
  const { rangeStart, rangeEnd } = useMemo(() => defaultCalendarRange(), [])
  const people = useMemo(() => readSharedCalendars(), [])
  const {
    status: calStatus,
    events,
    error: calError,
    detail: calDetail,
    refresh,
  } = useCalendarEvents(rangeStart, rangeEnd, true, people)
  const {
    status: mailStatus,
    messages,
    detail: mailDetail,
    refresh: refreshMail,
  } = useMailMessages(12)

  const base = useMemo(
    () => mergePeople(derivePeopleFromEvents(events, me), derivePeopleFromMessages(messages, me)),
    [events, messages, me],
  )

  const q = query.trim()
  const baseRows = useMemo(() => base.map((p) => toPersonRow(p, t)), [base, t])
  const baseHits = useMemo(() => filterRows(baseRows, query), [baseRows, query])

  const wantMore = q.length >= 2 && baseHits.rows.length === 0
  const recent = useRecentPeople(wantMore)
  const rows = useMemo(
    () =>
      wantMore
        ? mergePeople(
            base,
            recent.map((p) => ({ ...p, n: 0 })),
          ).map((p) => toPersonRow(p, t))
        : baseRows,
    [wantMore, base, recent, baseRows, t],
  )

  const status =
    calStatus === STATUS.ready || mailStatus === STATUS.ready ? STATUS.ready : calStatus
  const connect = useConnect(["Calendars.Read", "Mail.Read"], () => {
    refresh()
    refreshMail()
  })

  return (
    <Filtered
      ref={ref}
      {...{
        status,
        error: calError,
        detail: calDetail ?? mailDetail,
        rows,
        query,
        onPick,
        connect,
        refresh,
        footer,
        compact,
        index,
        onIndexChange,
      }}
      emptyKey="ref.empty.people"
      hint={wantMore && recent.length === 0 ? t("ref.searchingInbox") : null}
    />
  )
})

function toPersonRow(p, t) {
  return {
    id: `person-${p.address.toLowerCase()}`,
    icon: UserGroupIcon,
    initials: initialsOf(p.name),
    title: p.name,
    subtitle: p.address,
    search: searchKey(p.name, p.address),
    token: `${t("ref.token.person")} ${p.name} <${p.address}>`,
  }
}

export const MailTab = forwardRef(function MailTab(
  { query, onPick, footer, compact, index, onIndexChange },
  ref,
) {
  const { t } = useLocale()
  const { status, messages, error, detail, refresh } = useMailMessages(12)
  const connect = useConnect(["Mail.Read"], refresh)

  const rows = useMemo(
    () =>
      messages.map((m) => {
        const when = stamp(m.received, false)
        const subject = m.subject || t("ref.untitledMail")
        return {
          id: `mail-${m.id}`,
          icon: Mail01Icon,
          title: subject,
          subtitle: m.from,
          meta: when,
          search: searchKey(subject, m.from, m.fromAddress),
          token: `${t("ref.token.mail")} "${subject}" — ${m.from}, ${when}`,
        }
      }),
    [messages, t],
  )

  return (
    <Filtered
      ref={ref}
      {...{
        status,
        error,
        detail,
        rows,
        query,
        onPick,
        connect,
        refresh,
        footer,
        compact,
        index,
        onIndexChange,
      }}
      emptyKey="ref.empty.mail"
    />
  )
})


function useFileRows({ mine, query, t }) {
  const [nonce, setNonce] = useState(0)
  const myDriveId = useMyDriveId()
  const trimmed = query.trim()
  const [deferred, setDeferred] = useState(trimmed)
  useEffect(() => {
    if (trimmed === deferred) return
    const id = setTimeout(() => setDeferred(trimmed), 350)
    return () => clearTimeout(id)
  }, [trimmed, deferred])

  const searching = deferred.length >= 2
  const loc = useMemo(() => (searching ? searchLocation(deferred) : IDLE), [searching, deferred])
  const found = useDriveItems(loc, nonce)
  const recent = useRecentFiles({ enabled: !searching, nonce })
  const { status, items, scopes, error, detail } = searching
    ? found
    : {
        status: recent.status,
        items: recent.items ?? [],
        scopes: FILES_SCOPES,
        error: null,
        detail: recent.detail,
      }
  const refresh = () => setNonce((n) => n + 1)

  const rows = useMemo(
    () =>
      items
        .filter((it) => it.kind === "file")
        .filter((it) => isOwnDrive(it, myDriveId) === mine)
        .map((it) => ({
          id: `file-${it.id}`,
          icon: File01Icon,
          title: it.name,
          subtitle: it.modifiedBy || "",
          meta: stamp(it.modified ? new Date(it.modified) : null, false),
          search: searchKey(it.name, it.modifiedBy),
          token: `${t("ref.token.file")} "${it.name}"${it.webUrl ? ` ${it.webUrl}` : ""}`,
        })),
    [items, mine, myDriveId, t],
  )

  const allInOtherTab = rows.length === 0 && items.some((it) => it.kind === "file")
  return {
    status,
    error,
    detail,
    rows,
    scopes,
    refresh,
    allInOtherTab,
    serverFiltered: deferred.length >= 2,
  }
}

export const OneDriveTab = forwardRef(function OneDriveTab(
  { query, onPick, footer, compact, index, onIndexChange },
  ref,
) {
  const { t } = useLocale()
  const { status, error, detail, rows, scopes, refresh, allInOtherTab, serverFiltered } =
    useFileRows({
      mine: true,
      query,
      t,
    })
  const connect = useConnect(scopes ?? FILES_SCOPES, refresh)
  return (
    <Filtered
      ref={ref}
      {...{
        status,
        error,
        detail,
        rows,
        query: serverFiltered ? "" : query,
        onPick,
        connect,
        refresh,
        footer,
        compact,
        index,
        onIndexChange,
      }}
      emptyKey={
        serverFiltered ? "ref.noMatch" : allInOtherTab ? "ref.empty.otherTab" : "ref.empty.onedrive"
      }
    />
  )
})

export const SharePointTab = forwardRef(function SharePointTab(
  { query, onPick, footer, compact, index, onIndexChange },
  ref,
) {
  const { t } = useLocale()
  const { status, error, detail, rows, scopes, refresh, allInOtherTab, serverFiltered } =
    useFileRows({
      mine: false,
      query,
      t,
    })
  const connect = useConnect(scopes ?? FILES_SCOPES, refresh)
  return (
    <Filtered
      ref={ref}
      {...{
        status,
        error,
        detail,
        rows,
        query: serverFiltered ? "" : query,
        onPick,
        connect,
        refresh,
        footer,
        compact,
        index,
        onIndexChange,
      }}
      emptyKey={
        serverFiltered
          ? "ref.noMatch"
          : allInOtherTab
            ? "ref.empty.otherTab"
            : "ref.empty.sharepoint"
      }
    />
  )
})

const Filtered = forwardRef(function Filtered(
  {
    status,
    error,
    detail,
    rows,
    query,
    onPick,
    connect,
    refresh,
    footer,
    emptyKey,
    hint,
    compact,
    index,
    onIndexChange,
  },
  ref,
) {
  const hits = useMemo(() => filterRows(rows, query), [rows, query])
  return (
    <>
      {hint && <p className="px-3 pt-2 text-[0.6875rem] text-muted-foreground">{hint}</p>}
      <ReferenceList
        ref={ref}
        status={status}
        error={error}
        detail={detail}
        rows={hits.rows}
        query={query}
        onPick={onPick}
        onConnect={connect}
        onRetry={refresh}
        emptyKey={emptyKey}
        total={hits.total}
        footer={footer}
        compact={compact}
        index={index}
        onIndexChange={onIndexChange}
        listId="ref-list"
      />
    </>
  )
})
