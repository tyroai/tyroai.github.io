import { useMemo } from "react"
import { useCalendarEvents } from "@/hooks/useCalendarEvents"
import { useManager } from "@/hooks/useManager"
import { useSelfServiceTeam } from "@/hooks/useSelfServiceTeam"
import { bridgeAround, upcomingBridges } from "@/lib/leaveBridges"
import {
  addDays,
  dayBreakdown,
  isCovered,
  nonWorkingEdgeHint,
  startOfDay,
  withHalf,
  ymd,
} from "@/lib/leaveDays"
import {
  balanceImpact,
  meetingsInRange,
  ownLeaveDays,
  ownOverlap,
  pendingAnnual,
  pendingLeaves,
  teamLeaveDays,
  teamOverlap,
} from "@/lib/leaveImpact"
import { leaveWorkdays } from "@/lib/requestForm"

const BACK = 90
const AHEAD = 400
const NO_DAYS = new Map()

export function useLeaveImpact({ values, leaves, balance, teamEnabled, today }) {
  const { kind, start, end, half } = values
  const annual = kind === "annual"
  const has = Boolean(start && end && end >= start)
  const sKey = start ? ymd(start) : ""
  const eKey = end ? ymd(end) : ""
  const tKey = ymd(today)

  const own = useMemo(
    () => ownLeaveDays(leaves, addDays(today, -BACK), addDays(today, AHEAD)),
    [leaves, tKey],
  )
  const pending = useMemo(
    () => pendingAnnual(leaves, today),
    [leaves, tKey],
  )
  const waiting = useMemo(
    () => pendingLeaves(leaves, today),
    [leaves, tKey],
  )
  const bridges = useMemo(
    () => upcomingBridges(today),
    [tKey],
  )

  const range = useMemo(() => {
    if (!has) return null
    const days = withHalf(leaveWorkdays(start, end), half) ?? 0
    const breakdown = dayBreakdown(start, end)
    return {
      days,
      calendarDays: breakdown.length,
      breakdown,
      covered: isCovered(start, end),
      edge: nonWorkingEdgeHint(start, end),
      overlap: ownOverlap(leaves, start, end),
      bridge: annual ? bridgeAround(start, end, { blocked: (d) => own.has(ymd(d)) }) : null,
    }
  }, [has, sKey, eKey, half, annual, leaves, own])

  const balanceInfo =
    annual && range
      ? balanceImpact({ remain: balance?.remain ?? null, days: range.days, pending: pending.days })
      : null

  const from = has ? startOfDay(start) : today
  const to = has ? addDays(startOfDay(end), 1) : today
  const cal = useCalendarEvents(from, to, has)
  const meetings = useMemo(
    () => (has && cal.status === "ready" ? meetingsInRange(cal.events, start, end) : []),
    [has, cal.status, cal.events, sKey, eKey],
  )
  const team = useSelfServiceTeam(Boolean(teamEnabled))
  const members = team.leave?.members
  const teamDays = useMemo(
    () =>
      teamEnabled && members
        ? teamLeaveDays(team.people, members, addDays(today, -BACK), addDays(today, AHEAD))
        : NO_DAYS,
    [teamEnabled, members, team.people, tKey],
  )
  const teamRows = useMemo(
    () => (teamEnabled && has && members ? teamOverlap(team.people, members, start, end) : []),
    [teamEnabled, has, members, team.people, sKey, eKey],
  )
  const manager = useManager()

  return {
    annual,
    has,
    own,
    pending,
    waiting,
    bridges,
    range,
    balance: balanceInfo,
    meetings,
    team: teamRows,
    teamDays,
    manager,
  }
}
