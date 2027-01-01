import { motion, useReducedMotion } from "motion/react"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { Tour } from "@/components/tour/Tour"
import { BoardToolbar } from "./board/BoardToolbar"
import { PhoneToolbar } from "./board/PhoneToolbar"
import { RecordList } from "./board/RecordList"
import { RecordsPane } from "./cards/RecordsPane"
import { RecordTabs } from "./board/RecordTabs"
import { NewRequestFab } from "./header/NewRequestFab"
import { NewRequestWand } from "./header/NewRequestWand"
import { StickyBar } from "./board/StickyBar"
import { DelegationsPanel } from "./delegations/DelegationsPanel"
import { useNewKinds } from "./header/useNewKinds"
import { isPanelTab, tabOf } from "./kinds"
import { RefreshButton } from "@/components/common/RefreshButton"
import { refreshAll } from "./lib/refreshAll"
import { usePhone } from "./layout/phone"
import { exportRecords } from "./period/exportRecords"
import { PhoneSummary } from "./summary/PhoneSummary"

export function MyRecords({
  data,
  sel,
  view,
  years,
  update,
  query,
  onQuery,
  updatedAt,
  onRefresh,
  busy,
  onOpen,
  openId,
  onAsk,
  newKeys,
  onNew,
  person,
  accrual,
  plain = false,
}) {
  const { t } = useLocale()
  const phone = usePhone()
  const reduce = useReducedMotion()
  const year = sel.year
  const tab = sel.tab
  const exportCsv = () => exportRecords(t, { tab, year, view })
  const clearFilters = () => update({ status: null, facet: null, month: null })
  const clear = () => {
    onQuery("")
    clearFilters()
  }
  const List = plain ? RecordsPane : RecordList
  const total = data?.[tabOf(tab).data]?.length ?? 0
  const panel = isPanelTab(tab)
  const canDelegate = useNewKinds().some((k) => k.id === "delegate")
  const filtered = Boolean(query || view.filters.status || view.filters.facet || view.filters.month)

  const tabs = (
    <div data-tour="ss-tabs" className="flex items-end gap-3 shadow-[inset_0_-1px_0_var(--border)]">
      <div className="min-w-0 flex-1">
        <RecordTabs data={data} tab={tab} year={year} onTab={(id) => update({ tab: id })} />
      </div>
      {onNew && !phone && !plain && (
        <div className="flex shrink-0 items-center gap-1 pb-2">
          <RefreshButton
            iconOnly
            label={t("selfService.refresh")}
            busy={busy}
            onRefresh={() => refreshAll(onRefresh)}
          />
          <NewRequestWand onNew={onNew} />
        </div>
      )}
    </div>
  )
  const filterProps = {
    tab,
    query,
    onQuery,
    view,
    onFacet: (facet) => update({ facet }),
    onMonth: (month) => update({ month }),
    onStatus: (status) => update({ status }),
  }

  return (
    <>
      { }
      <Tour id="selfservice" page />
      {phone && onNew && <NewRequestFab onNew={onNew} />}
      {phone && (
        <PhoneSummary
          data={data}
          summary={view.summary}
          year={year}
          accrual={accrual}
          years={years}
          onYear={(y) => update({ year: y })}
          updatedAt={updatedAt}
          onRefresh={() => refreshAll(onRefresh)}
          busy={busy}
          onExport={exportCsv}
          exportCount={view.shown.length}
          className="mt-6"
        />
      )}
      <section
        aria-labelledby="ss-records"
        className={cn("min-w-0", !phone && (plain ? "mt-5" : "mt-8"))}
      >
        { }
        <h2 id="ss-records" className="sr-only">
          {t("selfService.records")}
        </h2>
        {phone ? <StickyBar>{tabs}</StickyBar> : tabs}
        <div
          id="ss-panel"
          role="tabpanel"
          aria-labelledby={`ss-tab-${tab}`}
          className={cn(phone ? "mt-1.5 min-w-0" : "mt-4 min-w-0", plain && "ssc-panel")}
        >
          <motion.div
            key={tab}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="min-w-0"
          >
            {panel ? (
              <DelegationsPanel
                data={data}
                onNew={canDelegate ? onNew : null}
                onChanged={onRefresh}
              />
            ) : (
              <>
                {phone ? (
                  <PhoneToolbar {...filterProps} onFilters={(f) => update(f)} />
                ) : (
                  <BoardToolbar {...filterProps} onClear={clear} />
                )}
                <List
                  tab={tab}
                  view={view}
                  failed={view.failed}
                  filtered={filtered}
                  onOpen={onOpen}
                  onAsk={onAsk}
                  openId={openId}
                  person={person}
                  newKeys={newKeys}
                  onNew={onNew}
                  onClear={clear}
                  onAllYears={year != null && total > 0 ? () => update({ year: null }) : null}
                  pageKey={[tab, year, ...Object.values(view.filters), query].join("|")}
                />
              </>
            )}
          </motion.div>
        </div>
      </section>
    </>
  )
}
