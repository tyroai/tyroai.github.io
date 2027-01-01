import { useCallback, useEffect, useMemo, useState } from "react"
import { ActionButton } from "@/components/common/ActionButton"
import { InfoTip } from "@/components/common/InfoTip"
import { PageHeading } from "@/components/common/SectionHeading"
import { SegmentedControl } from "@/components/common/SegmentedControl"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { DetailSheet } from "./DetailSheet"
import { Present } from "./Present"
import { ReportContext } from "./ReportContext"
import { activeCount, NO_FILTER, patchOf } from "./lib/filters"
import { isWaiting, whereOf } from "./lib/insights"
import { periodOfDays } from "./lib/period"
import { wordsFor } from "./lib/words"
import { BacklogTab } from "./tabs/BacklogTab"
import { CompareTab } from "./tabs/CompareTab"
import { DeptsTab } from "./tabs/DeptsTab"
import { OverviewTab } from "./tabs/OverviewTab"
import { RootsTab } from "./tabs/RootsTab"
import { StatsTab } from "./tabs/StatsTab"
import { TeamsTab } from "./tabs/TeamsTab"
import { TopicsTab } from "./tabs/TopicsTab"
import { ContextBar } from "./tools/ContextBar"
import { FilterPanel } from "./tools/FilterPanel"
import { PageTools } from "./tools/PageTools"
import { APP, TAB_NAMES } from "./sections"
import { useReportModel } from "./useReportModel"
import { useReportView } from "./useReportView"

const TABS = {
  overview: OverviewTab,
  stats: StatsTab,
  compare: CompareTab,
  topics: TopicsTab,
  depts: DeptsTab,
  teams: TeamsTab,
  backlog: BacklogTab,
  roots: RootsTab,
}

/** Rapor: dönem ve filtre bütün sekmelerde ortak; görünümün tamamı adreste (`useReportView`). */
export function Report({ doc, refresh, problem }) {
  const { t, locale } = useLocale()
  const words = useMemo(() => wordsFor(locale, t), [locale, t])
  const phone = useIsMobile()
  const { tab, filters, period, prefer, query, show, onPeriod } = useReportView(doc)
  const [trail, setTrail] = useState([])
  const [held, setHeld] = useState(doc)
  if (held !== doc) {
    setHeld(doc)
    setTrail([])
  }
  const [filtering, setFiltering] = useState(false)
  const [presenting, setPresenting] = useState(false)
  const [print, setPrint] = useState(null)
  // Tam ekran izni yalnız basışın içinde verilir (telefonda yok, sunum yine açılır).
  const present = () => {
    document.documentElement.requestFullscreen?.().catch(() => {})
    setPresenting(true)
  }
  const stopPresenting = useCallback(() => {
    setPresenting(false)
    if (document.fullscreenElement) document.exitFullscreen?.()
  }, [])
  const model = useReportModel(doc, period, filters, prefer)
  const open = useCallback((pick) => setTrail((s) => [...s, pick]), [])
  const swap = useCallback((pick) => setTrail((s) => [...s.slice(0, -1), pick]), [])
  const setPrefer = useCallback((v) => show({ prefer: v }), [show])
  const onFilters = useCallback((next) => show({ filters: next }), [show])
  // Ayrıntıdaki talepler: bütün rapor onlara süzülür. Açık iş dönemden bağımsız, kendi sekmesinde.
  const narrow = useCallback(
    (pick) => {
      setTrail([])
      show(
        {
          filters: { ...filters, ...patchOf(whereOf(pick)) },
          ...(pick.range && {
            choice: periodOfDays(doc.base, doc.today, pick.range.from, pick.range.to),
          }),
        },
        isWaiting(pick) ? "backlog" : undefined,
      )
    },
    [doc, filters, show],
  )
  // `step`: Genel Bakış'ta basılan adım Kök Neden'de seçili açılır.
  const [step, setStep] = useState(null)
  const goTo = useCallback(
    (name, key = null) => {
      setStep(key)
      show({}, name)
    },
    [show],
  )
  // Kök Neden'den çıkınca seçili adım unutulur (bölüm kenar menüsünden de değişir).
  useEffect(() => (tab === "roots" ? () => setStep(null) : undefined), [tab])
  const title = t(`tibotReport.tab.${tab}`)
  useEffect(() => {
    const before = document.title
    document.title = `${title} · ${APP}`
    return () => {
      document.title = before
    }
  }, [title])
  const context = useMemo(
    () => ({ doc, words, open, swap, narrow, setPrefer, goTo, step, t }),
    [doc, words, open, swap, narrow, setPrefer, goTo, step, t],
  )
  const asOf = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    numberingSystem: "latn",
  }).format(new Date(doc.asOf))
  const View = TABS[tab]
  // Bekleyen iş dönemden bağımsız: dönem boş olsa da gösterilir.
  const empty = tab === "backlog" ? !model.all.length : !model.rows.length
  return (
    <ReportContext value={context}>
      <PageHeading
        className="trp-head"
        eyebrow={
          // Üst etiket büyük harfle yazılır; uygulamanın adı kendi yazımıyla kalır.
          <>
            <span className="trp-app">{APP}</span>
            <span>· {t("tibotReport.eyebrow")}</span>
          </>
        }
        title={title}
        actions={
          <PageTools
            period={period}
            onPeriod={onPeriod}
            count={activeCount(filters)}
            onFilter={() => setFiltering(true)}
            onRefresh={refresh}
            model={model}
            waiting={tab === "backlog"}
            filters={filters}
            query={query}
            onPresent={model.rows.length ? present : undefined}
            onPdf={model.rows.length ? () => setPrint({ kind: "page" }) : undefined}
          />
        }
      />
      {/* Geniş ekranda bölümler kenar menüsünde; telefonda menü çekmecede, şerit tek dokunuş. */}
      {phone && (
        <div className="trp-tabs">
          <SegmentedControl
            label={t("tibotReport.tabs")}
            value={tab}
            onChange={(v) => goTo(v)}
            options={TAB_NAMES.map((value) => ({
              value,
              label: t(`tibotReport.tab.${value}`),
            }))}
          />
        </div>
      )}
      <ContextBar
        model={model}
        period={period}
        waiting={tab === "backlog"}
        chosen={tab === "compare"}
        filters={filters}
        onFilters={onFilters}
        query={query}
        phone={phone}
      />
      <div key={tab} className="trp-view">
        {empty ? (
          <div className="trp-empty">
            <h2>{t("tibotReport.empty")}</h2>
            <ActionButton tone="soft" onClick={() => show({ filters: NO_FILTER, choice: "m3" })}>
              {t("tibotReport.empty.reset")}
            </ActionButton>
          </div>
        ) : (
          <View model={model} filters={filters} period={period} onPeriod={onPeriod} />
        )}
      </div>
      <footer className="trp-foot">
        {problem && <p role="alert">{t(`tibotReport.stale.${problem}`)}</p>}
        {t("tibotReport.asOf", { d: asOf, n: words.num(doc.cols.day.length) })}
        <InfoTip
          label={t("tibotReport.method.label")}
          text={t("tibotReport.method", {
            n: words.num(doc.method.labelled),
            p: words.pct(doc.method.accuracy / 100),
          })}
        />
      </footer>
      <DetailSheet
        trail={trail}
        onBack={() => setTrail((s) => s.slice(0, -1))}
        onClose={() => setTrail([])}
        model={model}
        filters={filters}
      />
      <Present
        model={model}
        period={period}
        filters={filters}
        asOf={asOf}
        on={presenting}
        onClose={stopPresenting}
        print={print}
        onPrint={setPrint}
      />
      <FilterPanel
        open={filtering}
        onClose={() => setFiltering(false)}
        filters={filters}
        onApply={onFilters}
        range={model.range}
      />
    </ReportContext>
  )
}
