import { getDateTimeFormat, pluralKey } from "@/lib/intl-cache"
import { countText, number } from "../kinds"

const SHORT = { day: "numeric", month: "short" }

export function shortRange(start, end, locale) {
  if (!start) return "—"
  const fmt = getDateTimeFormat(locale, SHORT)
  if (!end || end.getTime() === start.getTime()) return fmt.format(start)
  return typeof fmt.formatRange === "function"
    ? fmt.formatRange(start, end)
    : `${fmt.format(start)} – ${fmt.format(end)}`
}

export const shortDay = (date, locale) =>
  date ? getDateTimeFormat(locale, SHORT).format(date) : ""

export function leaveAmount(record, t, locale) {
  if (record?.days) return countText(t, locale, "selfService.days", record.days)
  if (record?.hours) return t("selfService.hours", { n: number(record.hours, locale) })
  return ""
}

export const leaveLabel = (record, t) =>
  record?.neutral
    ? t(record.statusKind === "pending" ? "selfService.team.pendingLeave" : "selfService.team.away")
    : record?.typeName || record?.type || ""

export function leaveLine(record, t, locale) {
  return [
    leaveLabel(record, t) || t("selfService.leave.untitled"),
    shortRange(record.start, record.end, locale),
    leaveAmount(record, t, locale),
    record?.statusKind === "pending" && t("selfService.team.pendingTag"),
  ]
    .filter(Boolean)
    .join(" · ")
}

export function relationTitle(relation, t) {
  if (relation === "manager") return t("selfService.team.managerTag")
  if (relation === "self") return t("selfService.team.you")
  if (relation === "peer") return t("selfService.team.pane.peer")
  return t("selfService.team.pane.title")
}

export function byComposition(counts, [reports, teammates, mixed]) {
  if (!counts?.teammates) return reports
  return counts.reports ? mixed : teammates
}

export function statusLine(status, t, locale) {
  if (status?.current) {
    const until = status.until
    const sameDay = until && until.getTime() === status.current.start?.getTime()
    return {
      tone: "away",
      text:
        sameDay || !until
          ? t("selfService.team.status.today")
          : t("selfService.team.status.onLeave", { date: shortDay(until, locale) }),
    }
  }
  if (status?.pendingNow)
    return {
      tone: "pending",
      text: t("selfService.team.status.pendingNow", {
        range: shortRange(status.pendingNow.start, status.pendingNow.end, locale),
      }),
    }
  if (status?.next)
    return {
      tone: "next",
      text: t(
        status.next.statusKind === "pending"
          ? "selfService.team.status.nextPending"
          : "selfService.team.status.next",
        { date: shortDay(status.next.start, locale) },
      ),
    }
  return null
}

export function balanceText(balance, t, locale) {
  if (balance?.remain == null) return ""
  return t("selfService.team.balance", {
    remain: number(balance.remain, locale),
    claim: number(balance.claim ?? 0, locale),
  })
}

export function peopleText(n, t, locale) {
  return t(pluralKey("selfService.team.people", locale, n), { n: number(n, locale) })
}

export function inDaysText(n, t, locale) {
  if (n <= 0) return t("selfService.team.soon.today")
  if (n === 1) return t("selfService.team.soon.tomorrow")
  return t(pluralKey("selfService.team.soon.inDays", locale, n), { n: number(n, locale) })
}

export function occasionLabel(o, t, locale) {
  if (o.kind === "birthday") return t("selfService.team.soon.birthday")
  const years = t("selfService.team.soon.years", { n: number(o.years, locale) })
  return `${t("selfService.team.soon.anniversary")} · ${years}`
}

export const occasionLine = (o, t, locale) =>
  `${occasionLabel(o, t, locale)} · ${shortDay(o.date, locale)}`

export const others = (rows) => rows.filter((r) => r.relation !== "self").length

export const kindLabel = (kind, t) =>
  t(
    kind === "birthday" || kind === "anniversary"
      ? `selfService.team.soon.${kind}`
      : `selfService.team.timeline.legend.${kind}`,
  )
