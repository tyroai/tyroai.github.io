import { useEffect, useMemo, useState } from "react"
import { useLocation } from "react-router-dom"
import { canOpenRoute } from "@/access"
import { useAccess } from "@/hooks/useAccess"
import { queryTerms } from "./changelogSearch"
import {
  countByKind,
  groupByDate,
  lastUnreadIndex,
  monthsOf,
  orderWithinDays,
  PAGE_SIZE,
  searchEntries,
} from "./changelogList"
import { entriesSince, latestEntryId, readSeenId, visibleEntries, writeSeenId } from "./entryText"
import { useNews } from "@/lib/newsStore"

export function useChangelogView() {
  const access = useAccess()
  const [seenBefore] = useState(() => readSeenId())
  const [query, setQuery] = useState("")
  const [kind, setKind] = useState("all")
  const [limit, setLimit] = useState(PAGE_SIZE)
  const hash = useLocation().hash
  const targetId = hash ? decodeURIComponent(hash.slice(1)) : ""

  const news = useNews()
  const entries = useMemo(
    () => visibleEntries(news.entries, { isAdmin: access.isAdmin, canOpen: (r) => canOpenRoute(access, r) }),
    [access, news.entries],
  )
  const latest = latestEntryId(entries)
  useEffect(() => {
    if (latest) writeSeenId(latest)
  }, [latest])

  const unreadIds = useMemo(
    () => new Set(entriesSince(seenBefore, entries).map((e) => e.id)),
    [seenBefore, entries],
  )

  return {
    status: news.status,
    isAdmin: access.isAdmin,
    entries,
    latest: entries[0] ?? null,
    unreadIds,
    returning: Boolean(seenBefore),
    query,
    kind,
    limit,
    targetId,
    setQuery: (value) => {
      setQuery(value)
      setLimit(PAGE_SIZE)
    },
    setKind: (value) => {
      setKind(value)
      setLimit(PAGE_SIZE)
    },
    setLimit,
  }
}

export function useTimeline(view, locale) {
  const { entries, query, kind, limit, targetId, unreadIds } = view
  const terms = useMemo(() => queryTerms(query), [query])
  const matched = useMemo(() => searchEntries(entries, terms, locale), [entries, terms, locale])
  const counts = useMemo(() => countByKind(matched), [matched])
  const ordered = useMemo(
    () => orderWithinDays(kind === "all" ? matched : matched.filter((e) => e.kind === kind)),
    [matched, kind],
  )

  const effectiveLimit = useMemo(() => {
    if (!targetId) return limit
    const i = ordered.findIndex((e) => e.id === targetId)
    return i < 0 ? limit : Math.max(limit, i + 1)
  }, [targetId, ordered, limit])

  useEffect(() => {
    if (!targetId) return
    document.getElementById(targetId)?.scrollIntoView({ block: "center" })
  }, [targetId, effectiveLimit])

  const groups = useMemo(() => groupByDate(ordered, effectiveLimit), [ordered, effectiveLimit])
  const months = useMemo(() => monthsOf(ordered), [ordered])
  const visible = Math.min(ordered.length, effectiveLimit)
  const divider = useMemo(() => {
    const at = lastUnreadIndex(ordered.slice(0, visible), unreadIds)
    return at >= 0 && at < visible - 1 ? ordered[at].id : null
  }, [ordered, visible, unreadIds])

  return {
    terms,
    counts,
    total: ordered.length,
    groups,
    months,
    remaining: ordered.length - visible,
    effectiveLimit,
    divider,
    filtered: terms.length > 0 || kind !== "all",
  }
}
