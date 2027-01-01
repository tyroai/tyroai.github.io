import { useCallback, useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { RefreshButton } from "@/components/common/RefreshButton"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { useLocale } from "@/hooks/useLocale"
import { ActionButton } from "@/components/common/ActionButton"
import { usePeoplePhotos } from "@/hooks/usePeoplePhotos"
import { usePresence } from "@/hooks/usePresence"
import { useSelfServiceTeam } from "@/hooks/useSelfServiceTeam"
import { useTeamDates } from "@/hooks/useTeamDates"
import { memberKey } from "@/lib/selfServiceTeamQuery"
import { yearEndLeave } from "@/features/selfservice/lib/yearEndLeave"
import { selfMember } from "@/lib/teamCircle"
import { cn } from "@/lib/utils"
import { AskPopover } from "../ask/AskPopover"
import { usePhone } from "../layout/phone"
import { updatedText } from "../period/updatedText"
import { MemberSheet } from "./MemberSheet"
import { TeamList } from "./TeamList"
import { TextTabs } from "../board/TextTabs"
import { ErrorCause } from "@/components/common/ErrorCause"
import { TeamNotice } from "./TeamNotice"
import { TeamCards, TeamRank } from "./TeamCards"
import { TeamSummary } from "./TeamSummary"
import { YearEndLeave } from "./YearEndLeave"
import { TeamTimeline } from "./TeamTimeline"
import { TeamUpcoming } from "./TeamUpcoming"
import { byComposition, peopleText } from "./teamText"
import { useTeamView } from "./useTeamView"
import { ViewAsBanner, ViewAsControl } from "./ViewAsControl"

function TeamSkeleton() {
  return (
    <div aria-hidden="true" className="mt-4 @[40rem]/ss:mt-5">
      <span className="ms-skeleton block h-8 w-48 rounded-full" />
      <span className="ms-skeleton mt-3 block h-16 rounded-[1.25rem] @[44rem]/ss:h-[4.75rem]" />
      <span className="ms-skeleton mt-5 block h-56 rounded-2xl" />
      <div className="mt-5 space-y-px overflow-hidden rounded-2xl">
        {[0, 1, 2].map((i) => (
          <span key={i} className="ms-skeleton block h-14" />
        ))}
      </div>
    </div>
  )
}

export function TeamView({ onAsk, me = null, cards = false, lead = null }) {
  const { t, locale } = useLocale()
  const phone = usePhone()
  const [params, setParams] = useSearchParams()
  const isAppAdmin = useIsAppAdmin() === true
  const asUpn = isAppAdmin ? params.get("as") || null : null
  const setAs = useCallback(
    (upn) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (upn) next.set("as", upn)
          else next.delete("as")
          return next
        },
        { replace: true },
      ),
    [setParams],
  )
  const team = useSelfServiceTeam(true, asUpn)
  const self = useMemo(() => (asUpn ? null : selfMember(me?.profile)), [asUpn, me?.profile])
  const people = useMemo(() => (self ? [self, ...team.people] : team.people), [self, team.people])
  const myLeaves = me?.leaves ?? null
  const myBalance = me?.balance ?? null
  const merged = useMemo(() => {
    if (!self || !myLeaves) return { people, leave: team.leave }
    const mine = { personnel: self.employeeId, relation: self.relation, balance: myBalance }
    return {
      people,
      leave: {
        ...team.leave,
        members: { ...team.leave.members, [memberKey(self)]: { ...mine, leaves: myLeaves } },
      },
    }
  }, [self, people, team.leave, myLeaves, myBalance])
  const dates = useTeamDates(people)
  const [nav, setNav] = useState({ start: null, weeks: 6 })
  const view = useTeamView(merged, dates, nav)
  const onNav = useCallback((start) => setNav((v) => ({ ...v, start })), [])
  const onWeeks = useCallback((weeks) => setNav((v) => ({ ...v, weeks })), [])
  const [picked, setPicked] = useState([])
  const [openKey, setOpenKey] = useState(null)
  const [pane, setPane] = useState("timeline")
  const returnTo = useRef(null)
  const openMember = useCallback((key) => {
    const el = document.activeElement
    returnTo.current = el && el !== document.body ? el : null
    setOpenKey(key)
  }, [])
  const addresses = useMemo(() => people.map((p) => p.address), [people])
  const upns = useMemo(() => people.map((p) => p.upn), [people])
  const photos = usePeoplePhotos(addresses)
  const presence = usePresence(upns)
  const leave = team.leave
  const part = (name) =>
    leave.status === "ready" && leave.failed?.includes(name) ? "error" : leave.status
  const status = {
    all: leave.status,
    reason: leave.reason,
    leaves: part("leaves"),
    balance: part("balance"),
  }
  const open = openKey ? (view.rows.find((r) => r.key === openKey) ?? null) : null
  const updated = updatedText(leave.updatedAt, locale)
  const filter = { picked, onPick: setPicked }
  const shared = { rows: view.rows, photos, presence, onOpen: openMember }
  const askTab = byComposition(view.summary, ["team", "teammates", "mixed"])
  const split = view.groups.length > 1
  const missing = (team.failed?.length ?? 0) > 0

  const leadBar = lead && <div className="flex min-h-9 items-center">{lead}</div>
  if (team.status === "loading")
    return (
      <>
        {leadBar}
        <TeamSkeleton />
      </>
    )
  if (!team.people.length) {
    return (
      <>
        {leadBar}
        { }
        <ViewAsBanner asUpn={asUpn} subject={team.subject} onClear={() => setAs(null)} />
        <div className="mt-5 rounded-2xl border border-dashed border-border px-6 py-8 text-center text-[0.8125rem] text-muted-foreground">
          <p>
            {t(
              team.status === "ready" && !missing
                ? "selfService.team.empty"
                : "selfService.team.unavailable",
            )}
          </p>
          <ErrorCause detail={team.detail} className="mx-auto" />
          {missing && (
            <ActionButton tone="soft" size="toolbar" className="mt-3" onClick={team.refresh}>
              {t("selfService.state.retry")}
            </ActionButton>
          )}
        </div>
      </>
    )
  }
  const ranked = status.balance === "ready" && yearEndLeave(view.rows).length > 0
  const sideRows = Math.max(
    3,
    Math.floor(
      (90 + 54 * people.length + (split ? 45 * view.groups.length : 0) - (ranked ? 272 : 0)) / 72,
    ),
  )
  const tabs = (
    <TextTabs
      kind="tabs"
      label={t("selfService.team.tabs.label")}
      options={[
        { value: "timeline", label: t("selfService.team.tabs.timeline") },
        { value: "members", label: t("selfService.team.tabs.members"), count: view.summary.size },
      ]}
      value={pane}
      onChange={setPane}
      idPrefix="ss-team-tab"
      controls="ss-team-panel"
      rail
      className={cards ? "px-4 pt-1" : "mt-6"}
    />
  )
  const panel = (
    <div
      id="ss-team-panel"
      role="tabpanel"
      aria-labelledby={`ss-team-tab-${pane}`}
      className={cn("min-w-0", !cards && "mt-4")}
    >
      {pane === "timeline" ? (
        <>
          {status.leaves === "loading" && (
            <span
              aria-hidden="true"
              style={{ "--rows": people.length, "--groups": split ? view.groups.length : 0 }}
              className={cn(
                "ms-skeleton block h-[calc(2.75rem+min(var(--rows),5)*3.5rem)] rounded-2xl",
                !phone && "@[48rem]/ss:h-[calc(5.25rem+var(--rows)*2.5rem+var(--groups)*2rem)]",
              )}
            />
          )}
          {status.leaves === "ready" &&
            (phone ? (
              <TeamUpcoming
                upcoming={view.soon}
                window={view.window}
                onNav={onNav}
                {...filter}
                {...shared}
              />
            ) : (
              <>
                <TeamTimeline
                  timeline={view.timeline}
                  marks={view.marks}
                  window={view.window}
                  onNav={onNav}
                  onWeeks={onWeeks}
                  groups={view.groups}
                  className={cn("hidden @[48rem]/ss:block", cards && "rounded-none border-0")}
                  {...filter}
                  {...shared}
                />
                <TeamUpcoming
                  upcoming={view.soon}
                  window={view.window}
                  onNav={onNav}
                  className={cn("@[48rem]/ss:hidden", cards && "rounded-none border-0")}
                  {...filter}
                  {...shared}
                />
              </>
            ))}
        </>
      ) : (
        <div className={cards ? "p-3" : undefined}>
          <TeamList groups={view.groups} status={status} {...shared} />
        </div>
      )}
    </div>
  )
  return (
    <section aria-labelledby="ss-team" className={cn("min-w-0", !lead && "mt-5 @[56rem]/ss:mt-8")}>
      <div className="flex min-w-0 items-center gap-2">
        {lead}
        <h2
          id="ss-team"
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2 text-[0.9375rem] font-semibold",
            !phone && "px-1",
            lead && "sr-only",
          )}
        >
          { }
          {!phone && (
            <HugeiconsIcon
              icon={UserGroupIcon}
              aria-hidden="true"
              className="size-4 shrink-0 text-brand-ink"
            />
          )}
          <span className="truncate">{t("selfService.view.team")}</span>
          <span className="shrink-0 text-[0.8125rem] font-normal text-muted-foreground">
            · {peopleText(team.people.length, t, locale)}
          </span>
        </h2>
        {lead && <span className="flex-1" />}
        {updated && (
          <span className="hidden shrink-0 whitespace-nowrap text-[0.6875rem] tabular-nums text-muted-foreground @[56rem]/ss:inline">
            {t("selfService.updated", { time: updated })}
          </span>
        )}
        { }
        <RefreshButton
          iconOnly={!lead}
          label={t(lead ? "toolbar.refresh" : "selfService.team.refresh")}
          busy={team.busy}
          onRefresh={team.refresh}
          className={lead ? "ssc-refresh" : undefined}
        />
        {isAppAdmin && <ViewAsControl asUpn={asUpn} subject={team.subject} onChange={setAs} />}
        {lead ? (
          <span className="ssc-ask">
            <AskPopover tab={askTab} onAsk={onAsk} compact={phone} />
          </span>
        ) : (
          <AskPopover tab={askTab} onAsk={onAsk} compact={phone} />
        )}
      </div>
      <ViewAsBanner asUpn={asUpn} subject={team.subject} onClear={() => setAs(null)} />
      <TeamNotice
        leave={leave}
        missing={missing}
        missingDetail={team.detail}
        busy={team.busy}
        onRetry={team.refresh}
        onConnect={team.connect}
        className="mt-3"
      />
      {cards ? (
        <>
          <TeamCards
            summary={view.summary}
            rows={view.rows}
            status={status}
            photos={photos}
            className="mt-3"
          />
          <div className="ssc-body">
            { }
            <div className="ssc-side">
              <TeamRank rows={view.rows} status={status} />
              {status.leaves === "ready" && (
                <div className="ssc-card ssc-board ssc-side-list">
                  <TeamUpcoming
                    upcoming={view.soon}
                    window={view.window}
                    first={sideRows}
                    className="rounded-none border-0"
                    {...shared}
                  />
                </div>
              )}
            </div>
            <div className="ssc-card ssc-board">
              {tabs}
              {panel}
            </div>
          </div>
        </>
      ) : (
        <>
          <TeamSummary summary={view.summary} rows={view.rows} status={status} className="mt-4" />
          {status.balance === "ready" && <YearEndLeave rows={view.rows} className="mt-3" />}
          {tabs}
          {panel}
        </>
      )}
      <MemberSheet
        row={open}
        rows={view.rows}
        today={view.today}
        status={status}
        onOpenChange={(o) => !o && setOpenKey(null)}
        onAsk={onAsk}
        onSwitch={setOpenKey}
        returnTo={returnTo}
      />
    </section>
  )
}
