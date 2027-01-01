import "@/lib/i18n/selfService"
import "@/lib/i18n/approvals"
import { useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { PageShell } from "@/components/layout/PageShell"
import { PageHeading } from "@/components/common/SectionHeading"
import { useLocale } from "@/hooks/useLocale"
import { useSelfServiceProfile } from "@/hooks/useSelfServiceProfile"
import { cn } from "@/lib/utils"
import { SelfHero } from "../header/SelfHero"
import { PhoneContext, usePageLayout } from "../layout/phone"
import { ApprovalSheet } from "./ApprovalSheet"
import { ApprovalsList } from "./ApprovalsList"
import { ApprovalsToolbar } from "./ApprovalsToolbar"
import { ApprovalsTray, HeroSummary } from "./ApprovalsTray"
import { BulkBar } from "./BulkBar"
import { MockNote } from "./MockNote"
import { awaitsMe, filterApprovals } from "@/lib/approvals/model"
import { useActionFlow } from "./useActionFlow"
import { useApprovals } from "./useApprovals"
import "./approvals.css"

/**
 * ONAYLARIM — ERP iş akışında kişiye düşen görevler (`lib/approvalsPolicy`).
 * Self Servis'in dili: aynı kişi kartı (`SelfHero`), beyaz tepside onay sayıları (`ApprovalsTray`),
 * altta tür çipleri + sıralama + arama, bugün · bu hafta · daha
 * önce grupları. Satıra basınca ayrıntı penceresi (`ApprovalSheet`); fareyle satırın üstünde
 * Reddet · Onayla; birden çok seçilince alttan toplu işlem çubuğu (`BulkBar`). İşlem öncesi kısa
 * karar kartı (`Composer`, reddetmede gerekçe zorunlu).
 */
export function ApprovalsPage() {
  const { t } = useLocale()
  const box = useRef(null)
  const { phone, hero } = usePageLayout(box)
  const profile = useSelfServiceProfile(null, { erpLoading: false })
  const list = useApprovals()
  const [filters, setFilters] = useState({ kind: "all", query: "" })
  const [order, setOrder] = useState("oldest")
  const [selected, setSelected] = useState(() => new Set())
  // `?open=<görev>`: çan ve Kadran bir görevi doğrudan açar; pencere kapanınca adres temizlenir.
  const [params, setParams] = useSearchParams()
  const [openId, setOpenIdState] = useState(() => params.get("open"))
  const dropOpenParam = () => {
    if (!params.has("open")) return
    setParams(
      (p) => {
        p.delete("open")
        return p
      },
      { replace: true },
    )
  }
  const setOpenId = (next) => {
    setOpenIdState(next)
    if (!next) dropOpenParam()
  }
  const flow = useActionFlow(list, {
    onDone: (ids) => {
      setSelected((prev) => new Set([...prev].filter((id) => !ids.includes(id))))
      setOpenIdState((cur) => (ids.includes(cur) ? null : cur))
      if (ids.includes(params.get("open"))) dropOpenParam()
    },
  })
  // Liste ilk açılışta hepsini gösterir (geri dönenler İptal et / Yeniden gönder için burada);
  // kutucuk geri dönenleri gizler. Özet yalnız onayına düşen işi sayar.
  const [hideReturned, setHideReturned] = useState(false)
  const awaiting = useMemo(() => list.items.filter(awaitsMe), [list.items])
  const returned = list.items.length - awaiting.length
  const shown = hideReturned ? awaiting : list.items
  const summary = useMemo(() => ({ ...list, items: awaiting }), [list, awaiting])
  const rows = useMemo(() => filterApprovals(shown, filters), [shown, filters])
  const open = list.items.find((i) => i.id === openId) ?? null
  const picked = list.items.filter((i) => selected.has(i.id))
  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const trayInside = !phone && (hero === "wide" || hero === "mid")
  const tray = <ApprovalsTray list={summary} onRefresh={list.refresh} below={!trayInside} />
  return (
    <PhoneContext value={phone}>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          className={cn(
            "ms-scroll flex min-h-0 flex-1 flex-col overflow-y-auto",
            phone && "scroll-pt-24 shortest:scroll-pt-0",
          )}
        >
          <PageShell className="pb-28">
            <div ref={box} className="@container/ss" data-private="">
              {phone ? (
                <h1 className="sr-only">{t("approvals.title")}</h1>
              ) : (
                <PageHeading
                  eyebrow={t("approvals.eyebrow")}
                  title={t("approvals.title")}
                  className="mb-6"
                />
              )}
              <SelfHero
                profile={profile}
                team={null}
                band={hero}
                tray={trayInside && tray}
                showMeta={false}
                people={<HeroSummary list={summary} />}
              />
              {!trayInside && tray}
              <MockNote />
              <section aria-labelledby="ap-list" className={cn("min-w-0", phone ? "mt-6" : "mt-8")}>
                <h2 id="ap-list" className="sr-only">
                  {t("approvals.title")}
                </h2>
                <ApprovalsToolbar
                  items={shown}
                  returned={returned}
                  hideReturned={hideReturned}
                  onHideReturned={setHideReturned}
                  filters={filters}
                  onFilters={setFilters}
                  order={order}
                  onOrder={setOrder}
                  onRefresh={list.refresh}
                  busy={list.busy}
                />
                <ApprovalsList
                  status={list.status}
                  rows={rows}
                  total={shown.length}
                  order={order}
                  working={list.working}
                  leaving={list.leaving}
                  selected={selected}
                  onToggle={toggle}
                  onOpen={(item) => setOpenId(item.id)}
                  onQuick={(item, action) => flow.start([item], action)}
                  onClearFilters={() => setFilters({ kind: "all", query: "" })}
                  openId={openId}
                />
              </section>
            </div>
          </PageShell>
        </div>
        <BulkBar
          items={picked}
          onClear={() => setSelected(new Set())}
          onAction={(action) => flow.start(picked, action)}
          busy={picked.some((i) => list.working.has(i.id))}
        />
      </div>
      <ApprovalSheet
        item={open}
        working={open ? list.working.has(open.id) : false}
        onOpenChange={(o) => !o && setOpenId(null)}
        onAction={(action) => open && flow.start([open], action)}
        onStale={list.refresh}
      />
      {flow.composer}
    </PhoneContext>
  )
}
