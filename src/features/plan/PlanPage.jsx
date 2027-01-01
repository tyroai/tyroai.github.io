import { createElement, Suspense, useCallback, useMemo, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import AiMagicIcon from "@hugeicons/core-free-icons/AiMagicIcon"
import GridViewIcon from "@hugeicons/core-free-icons/GridViewIcon"
import ListViewIcon from "@hugeicons/core-free-icons/ListViewIcon"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { BottomSheet } from "@/components/common/BottomSheet"
import { PageHeading } from "@/components/common/SectionHeading"
import { SegmentedControl } from "@/components/common/SegmentedControl"
import { PageDockPortal } from "@/components/layout/PageDock"
import { PageShell } from "@/components/layout/PageShell"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { useMinuteNow } from "@/hooks/useMinuteNow"
import { usePageAccess } from "@/hooks/usePageAccess"
import { useToday } from "@/hooks/useToday"
import { widgetSlot } from "@/lib/widgetSlots"
import { DayList } from "./DayList"
import { PlanBar, PlanFilters } from "./PlanBar"
import { PlanDetail } from "./PlanDetail"
import { PlanFab } from "./PlanFab"
import { PlanGrid } from "./PlanGrid"
import { usePeopleDays } from "@/features/calendar"
import { PlanMonth } from "./PlanMonth"
import { PlanLeaves } from "./PlanNudges"
import { PlanPanelBody, PlanPanelHead } from "./PlanPanel"
import { usePlanActions } from "./hooks/usePlanActions"
import { usePlanCreate } from "./hooks/usePlanCreate"
import { usePlanCursor } from "./hooks/usePlanCursor"
import { usePlanData } from "./hooks/usePlanData"
import { usePlanView } from "./hooks/usePlanView"
import { useTaskDrag } from "./hooks/useTaskDrag"
import { dayLong } from "./lib/planText"
import "@/lib/i18n/plan"
import "./plan.css"
import "./planList.css"
import { useUrlCommand } from "@/hooks/useUrlCommand"

const isPlanFilter = (v) => v === "tasks" || v === "meetings" || v === "suggestions"

// Kabuğun kenar paneli bu genişlikten itibaren sayfayı ezmeden sığar (Güvenlik'le aynı eşik).
const DOCK_QUERY = "(min-width: 1180px)"
const NO_LEAVES = []

export function PlanPage() {
  const { t, locale } = useLocale()
  const access = usePageAccess()
  const today = useToday()
  const now = useMinuteNow()
  const phone = useIsMobile()
  const dockable = useMediaQuery(DOCK_QUERY) && !phone
  // Yatay telefon: genişlik var, boy yok — ızgara sığan kadar gün, listenin yanında TYRO paneli.
  const wide = useMediaQuery("(orientation: landscape)") && phone

  const [view, setView] = usePlanView()
  const [filter, setFilter] = useState("all")
  const [query, setQuery] = useState("")
  // Telefonda arama başlıktaki büyüteçle açılır (filtre satırı yok).
  const [searching, setSearching] = useState(false)
  const { scope, setScope, day, span, shift, goToday, pickDay, openDay } = usePlanCursor(today)

  // Self Servis izin kayıtları (liste ve takvimde izin, imzalı form hatırlatması); yalnız yetkilide.
  const [leaves, setLeaves] = useState(NO_LEAVES)
  // Ekibin izinleri (Self Servis kapısı açıksa) ve kutlamalar: Takvim'in kaynakları.
  const people = usePeopleDays({
    first: span[0],
    last: span[span.length - 1],
    today,
    team: Boolean(access.selfService),
  })
  const peopleDays = people.days
  // Sayfanın Yenile'si kendi izinlerini de (Self Servis) yeniden okusun: `PlanLeaves` bu sayaca bakar.
  const [leaveTick, setLeaveTick] = useState(0)
  const actions = usePlanActions()
  const data = usePlanData({
    span,
    day,
    scope,
    today,
    now,
    gone: actions.gone,
    wanted: actions.wanted,
    moved: actions.moved,
    leaves,
    peopleDays,
  })
  const { board, days } = data
  // Saat seçicinin ortak girdisi (odak zamanı ve önerilerin "Başka saat"i).
  const slot = useMemo(
    () => ({ events: data.events, days, now, day }),
    [data.events, days, now, day],
  )
  const failed = data.status === "error"
  const act = useMemo(
    () => ({ ...actions, complete: (id) => board.updateTask(id, { done: true }) }),
    [actions, board],
  )
  const { moveTask } = actions
  const drag = useTaskDrag(useCallback((id, key) => moveTask(board, id, key), [moveTask, board]))

  // Planlama'nın ana verisi: takvim, görevler, kendi izinlerin ve ekibin izinleri (kutlamalar günlük).
  const refreshCal = data.refresh
  const refreshBoard = board.refresh
  const refreshTeam = people.refresh
  const refreshAll = useCallback(() => {
    refreshCal?.()
    refreshBoard?.()
    refreshTeam()
    setLeaveTick((n) => n + 1)
  }, [refreshCal, refreshBoard, refreshTeam])

  // Yeni toplantı ve yeni görev: Takvim'in pencereleri, bu sayfanın üstünde.
  const { create, meeting, task, closeMeeting, closeTask } = usePlanCreate({
    day,
    today,
    addFocus: actions.addFocus,
    selfService: access.selfService,
  })
  // Yuvadaki bileşen kabukta bir kez kaydedilir (sabit tür); `createElement` ile çizilir.
  const meetingDialog = widgetSlot("calendar-meeting-dialog")
  const taskDialog = widgetSlot("calendar-task-dialog")

  // Tıklanan satırın ayrıntısı (toplantı kartı ya da görev kartı).
  const [detail, setDetail] = useState(null)
  const closeDetail = useCallback(() => setDetail(null), [])
  const openHolidays = useCallback((year) => setDetail({ kind: "holidays", year }), [])

  // Geniş pencerede panel açık başlar; dar pencerede ve telefonda düğmeyle açılır.
  const [panel, setPanel] = useState(true)
  const [sheet, setSheet] = useState(false)
  // Panelin özeti sayfayı yönetir: güne gider, listeyi filtreler. Telefonda çekmece kapanır: sonuç
  // altında görünsün.
  const go = useMemo(
    () => ({
      day: (key) => {
        pickDay(key)
        setSheet(false)
      },
      filter: (f) => {
        setView("list")
        setFilter(f)
        setSheet(false)
      },
    }),
    [pickDay, setView],
  )
  // `?filter=tasks|meetings|suggestions` (aramanın "Gecikmiş görevler"i): listeyi o filtreyle açar.
  useUrlCommand("filter", isPlanFilter, go.filter)
  const closePanel = useCallback(() => setPanel(false), [])
  const label = t("plan.panel.label")
  const views = useMemo(
    () => [
      { value: "list", label: t("plan.view.list") },
      { value: "grid", label: t("plan.view.grid") },
    ],
    [t],
  )

  return (
    <div className="pl-page @container/plan flex min-h-0 w-full flex-1 flex-col overflow-y-auto">
      <PageShell notch={false}>
        <PageHeading
          eyebrow={t("plan.eyebrow")}
          title={t("plan.title")}
          description={dayLong(today, locale)}
          className={phone ? "pl-head pl-head-phone" : "pl-head"}
          actions={
            <>
              {(dockable ? !panel : true) && (
                <ActionButton
                  className="pl-tyro"
                  iconOnly={phone}
                  aria-label={phone ? "TYRO" : undefined}
                  onClick={() => (dockable ? setPanel(true) : setSheet(true))}
                  aria-haspopup={dockable ? undefined : "dialog"}
                >
                  <HugeiconsIcon icon={AiMagicIcon} />
                  {!phone && <span>TYRO</span>}
                </ActionButton>
              )}
              {/* Telefonda görünüm seçici tek simge düğmesi (öbür görünüme geçer): başlığın yanında
                  TYRO'yla tek satır, girişte iki sıra düğme olmasın. */}
              {phone && (
                <ActionButton
                  iconOnly
                  onClick={() => {
                    setView("list")
                    setSearching(true)
                  }}
                  aria-label={t("plan.search.label")}
                >
                  <HugeiconsIcon icon={Search01Icon} />
                </ActionButton>
              )}
              {phone ? (
                <ActionButton
                  iconOnly
                  onClick={() => setView(view === "list" ? "grid" : "list")}
                  aria-label={t(view === "list" ? "plan.view.toGrid" : "plan.view.toList")}
                  title={t(view === "list" ? "plan.view.toGrid" : "plan.view.toList")}
                >
                  <HugeiconsIcon icon={view === "list" ? GridViewIcon : ListViewIcon} />
                </ActionButton>
              ) : (
                <SegmentedControl
                  options={views}
                  value={view}
                  onChange={setView}
                  label={t("plan.view.label")}
                />
              )}
            </>
          }
        />

        <PlanBar
          days={days}
          day={day}
          scope={scope}
          onScope={setScope}
          onShift={shift}
          onToday={goToday}
          create={create}
          busyFocus={actions.busy === "focus"}
          slot={slot}
          onRefresh={refreshAll}
          phone={phone}
          refreshing={data.loading || board.refreshing}
        />

        {view === "list" ? (
          <>
            <PlanFilters
              value={filter}
              onChange={setFilter}
              query={query}
              onQuery={setQuery}
              phone={phone}
              searching={searching}
              onSearching={setSearching}
            />
            <div className="pl-split" data-on={wide ? "" : undefined}>
              <div className="pl-split-main">
                <DayList
                  data={data}
                  filter={filter}
                  query={query}
                  act={act}
                  failed={failed}
                  now={now}
                  slot={slot}
                  onOpen={setDetail}
                  onHolidays={openHolidays}
                />
              </div>
              {wide && (
                <aside className="pp pl-split-side" aria-label={label}>
                  <PlanPanelBody
                    data={data}
                    day={day}
                    now={now}
                    act={act}
                    slot={slot}
                    scope={scope}
                    go={go}
                    onOpen={setDetail}
                  />
                </aside>
              )}
            </div>
          </>
        ) : scope === "month" ? (
          <PlanMonth data={data} onPick={openDay} onOpen={setDetail} />
        ) : (
          <PlanGrid
            data={data}
            now={now}
            act={act}
            only={scope === "day" || (phone && !wide) ? data.dayKey : null}
            strip={phone && !wide && scope !== "day"}
            onPick={pickDay}
            onOpen={setDetail}
            onSlot={create.meetingAt}
            onTask={create.taskAt}
            onHolidays={openHolidays}
            slot={slot}
          />
        )}
      </PageShell>

      {dockable ? (
        <PageDockPortal open={panel} onClose={closePanel} label={label}>
          <div className="pp">
            <PlanPanelHead onClose={closePanel} now={now} />
            <PlanPanelBody
              data={data}
              day={day}
              now={now}
              act={act}
              drag={drag}
              slot={slot}
              scope={scope}
              go={go}
              onOpen={setDetail}
            />
          </div>
        </PageDockPortal>
      ) : (
        <BottomSheet
          open={sheet}
          onOpenChange={setSheet}
          title="TYRO"
          description={t("plan.panel.sub")}
          closeOnBack
          scrollLabel={label}
        >
          <div className="pp" data-surface="sheet">
            <PlanPanelBody
              data={data}
              day={day}
              now={now}
              act={act}
              slot={slot}
              scope={scope}
              go={go}
              onOpen={setDetail}
            />
          </div>
        </BottomSheet>
      )}

      {access.selfService && <PlanLeaves onLeaves={setLeaves} refresh={leaveTick} />}
      {phone && <PlanFab create={create} slot={slot} />}
      <PlanDetail item={detail} phone={phone} now={now} act={act} onClose={closeDetail} />

      <Suspense fallback={null}>
        {meetingDialog && createElement(meetingDialog, { target: meeting, onClose: closeMeeting })}
        {taskDialog && createElement(taskDialog, { target: task, board, onClose: closeTask })}
      </Suspense>
    </div>
  )
}
