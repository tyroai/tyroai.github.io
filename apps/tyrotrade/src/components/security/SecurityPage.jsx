import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { lookupUpn } from "@/access/accessStore"
import { buildAuditFromRows } from "@/access/auditRows"
import { useAccess } from "@/hooks/useAccess"
import { useLocale } from "@/hooks/useLocale"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { AddPersonDialog } from "./AddPersonDialog"
import { DetailFrame } from "./DetailFrame"
import { SecurityEditContext } from "./detailContext"
import { Findings } from "./Findings"
import { KpiStrip } from "./KpiStrip"
import { MasterList } from "./MasterList"
import { PageHead } from "./PageHead"
import { LensTabs, Toolbar } from "./Toolbar"
import { buildRows } from "./rows"
import { exportSecurityExcel } from "./securityExcel"
import { foldSearch, VIEWS } from "./securityModel"
import { useSecurityRows } from "./useSecurityRows"

// Bu pencere genişliğinden itibaren ayrıntı kabuğun kenar panelinde (sohbet gibi); altında sağdan
// açılan çekmece. Pencereye bakılır, listeye değil: panel açılınca liste daralır, kip dönmemeli.
const DOCK_QUERY = "(min-width: 1180px)"
// Liste bu genişlikten itibaren iki sütun (ad · çipler); altında alt alta.
const WIDE_PX = 720
// Telefonda dört sekme sayılarıyla sığmıyor: bir boy küçük ve sayısız (sayılar özet şeridinde).
const COMPACT_PX = 560

/** Kabın genişliği (boyamadan önce ölçülür: düzen bir kare bile yanlış çizilmez). */
function useWidth(ref) {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    setWidth(el.getBoundingClientRect().width)
    if (typeof ResizeObserver === "undefined") return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return width
}

/**
 * Güvenlik — yetki ekranı (yalnızca yönetici): yetki tablosunu (`tyro_TradeUserSecurity`) okur,
 * kişi ekler, siler ve kişinin bayraklarını/listelerini düzenler (ayrıntı panelindeki blok). Düzen tyro'nun Güvenlik
 * sayfasının aynısı: sayfa başı, özet şeridi, bulgular, sekme şeridi, araç çubuğu, kart listesi ve
 * satıra basınca kenar panelinde açılan ayrıntı.
 *
 * Yetki bir MATRİStir; ekran tek matrise DÖRT MERCEKten bakar (Kişiler · Sayfalar · Merkezler ·
 * Roller). Ayrıntıdaki her çapraz referans tıklanabilir: iki soru ("Özgür neleri görüyor" / "bu
 * merkezi kimler görüyor") arası mesafe tek tık. Durum URL'de (`?v=people&id=…`): yetki bir
 * bağlantı olarak paylaşılabilir ve bağlantı ayrıntıyı açık getirir.
 */
export function SecurityPage() {
  const { t, locale } = useLocale()
  const security = useSecurityRows()
  const access = useAccess()
  const audit = useMemo(
    () => buildAuditFromRows(security.rows, security.names, t),
    [security.rows, security.names, t],
  )
  const [adding, setAdding] = useState(false)
  const edit = useMemo(
    () => ({
      rowsByUpn: new Map(security.rows.map((r) => [r.upn, r])),
      myUpn: lookupUpn(access.identity),
      save: security.save,
      remove: security.remove,
    }),
    [security.rows, security.save, security.remove, access.identity],
  )
  const [params, setParams] = useSearchParams()

  const view = VIEWS.some((v) => v.id === params.get("v")) ? params.get("v") : "people"
  const [query, setQuery] = useState("")
  // Sıralama merceğin İÇİNDE bir tercih: "kapsam" her mercekte başka bir şeyi sayıyor.
  const [sort, setSort] = useState("natural")
  const listRef = useRef(null)
  const boxRef = useRef(null)
  const width = useWidth(boxRef)
  const wide = width >= WIDE_PX
  const mode = useMediaQuery(DOCK_QUERY) ? "dock" : "sheet"

  const rows = useMemo(() => buildRows(audit, view, t), [audit, view, t])
  const q = foldSearch(query)
  const visible = useMemo(() => {
    const found = q ? rows.filter((r) => foldSearch(r.haystack).includes(q)) : rows
    if (sort !== "coverage") return found
    // Kopya üstünde sıralanır: `rows` memo'su paylaşılıyor.
    return [...found].sort((a, b) => b.count - a.count || a.title.localeCompare(b.title, "tr"))
  }, [rows, q, sort])
  // Açık kayıt aramanın dışında kalsa da ayrıntı kapanmaz: `rows`tan bulunur, `visible`dan değil.
  const open = rows.find((r) => r.id === params.get("id")) ?? null

  // Açık satır listede görünür kılınır (`nearest`: görünürse dokunmaz) — çapraz referans başka
  // merceğe geçirince de.
  useEffect(() => {
    if (!open?.id) return
    listRef.current
      ?.querySelector(`[data-row-id="${CSS.escape(open.id)}"]`)
      ?.scrollIntoView({ block: "nearest" })
  }, [open?.id, view])

  const select = useCallback(
    (nextView, id) => {
      // Mercek değişiyorsa arama sıfırlanır: başka merceğin listesinde aynı sorgu boş döner.
      if (nextView !== view) setQuery("")
      const next = new URLSearchParams()
      next.set("v", nextView)
      if (id) next.set("id", id)
      setParams(next, { replace: true })
    },
    [setParams, view],
  )
  const close = useCallback(() => {
    const id = open?.id
    select(view, null)
    // Odak açan satıra döner (klavyeyle gezinme kopmasın).
    requestAnimationFrame(() =>
      id && listRef.current?.querySelector(`[data-row-id="${CSS.escape(id)}"]`)?.focus(),
    )
  }, [open?.id, select, view])

  /** ↑/↓ satırlar arası odak; ayrıntı açıksa odaktaki satır açılır. */
  function onListKeyDown(e) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return
    const buttons = [...e.currentTarget.querySelectorAll("[data-row-id]")]
    const at = buttons.indexOf(document.activeElement)
    if (at === -1) return
    e.preventDefault()
    const target = buttons[Math.min(buttons.length - 1, Math.max(0, at + (e.key === "ArrowDown" ? 1 : -1)))]
    target?.focus()
    if (open && target) select(view, target.dataset.rowId)
  }

  const { stats } = audit
  const ungranted = audit.centers.filter((c) => c.people.length === 0)
  const unverified = audit.people.filter((p) => !p.verified)
  // AÇIK bulgu sayısı: ad çokluğu sayılmaz (bir not). Hüküm cümlesi ile şerit aynı sayıyı okur.
  const findingCount = ungranted.length + unverified.length

  const [copied, setCopied] = useState(false)
  /** Raporu düz metin olarak panoya kopyalar; metin ekrandaki SIRAYI izler. */
  const copyReport = useCallback(() => {
    const lines = [
      t("security.title"),
      t("security.verdict")
        .replace("{people}", stats.people)
        .replace("{roles}", stats.roles)
        .replace("{centers}", stats.centersTotal),
      "",
      `${t("security.findings.title")}:`,
      ...(ungranted.length
        ? [
            `- ${t("security.findings.ungranted.title").replace("{n}", ungranted.length)}: ${ungranted
              .map((c) => c.label)
              .join(", ")}`,
          ]
        : []),
      ...(unverified.length
        ? [
            `- ${t("security.findings.unverified.title").replace("{n}", unverified.length)}: ${unverified
              .map((p) => `${p.name} <${p.upn}>`)
              .join(", ")}`,
          ]
        : []),
      ...(findingCount === 0 ? [`- ${t("security.findings.clean")}`] : []),
      "",
      `${t("security.view.roles")}:`,
      ...audit.roles.map((r) => `- ${r.label} (${r.memberCount})`),
      "",
      `${t("security.view.centers")}:`,
      ...audit.centers.map(
        (c) => `- ${c.label}: ${c.people.length ? c.people.map((p) => p.name).join(", ") : "—"}`,
      ),
    ]
    navigator.clipboard?.writeText(lines.join("\n"))
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }, [audit, stats, ungranted, unverified, findingCount, t])

  const kpis = [
    { key: "people", label: t("security.stat.people"), value: stats.people, hint: t("security.stat.people.hint") },
    { key: "admins", label: t("security.stat.admins"), value: stats.admins, hint: t("security.stat.admins.hint"), onClick: () => select("roles", "admin") },
    { key: "roles", label: t("security.stat.roles"), value: stats.roles, hint: t("security.stat.roles.hint"), onClick: () => select("roles", null) },
    { key: "centers", label: t("security.stat.centers"), value: `${stats.centersGranted}/${stats.centersTotal}`, hint: t("security.stat.centers.hint"), onClick: () => select("centers", null) },
    {
      key: "ungranted",
      label: t("security.stat.ungranted"),
      value: ungranted.length,
      hint: t("security.stat.ungranted.hint"),
      warn: ungranted.length > 0,
      onClick: ungranted.length ? () => select("centers", ungranted[0].label) : undefined,
    },
  ]

  return (
    // Tek kaydırma: kayan sayfanın kendisi, liste akışta (tyro'nun Kullanıcılar listesi gibi).
    <div className="@container/sec mx-auto flex h-full w-full max-w-[87.5rem] flex-1 flex-col gap-4 overflow-y-auto overflow-x-hidden px-3 pt-4 pb-12 sm:px-4 sm:pt-5 lg:px-6">
      <PageHead
        stats={stats}
        findingCount={findingCount}
        copied={copied}
        onCopy={copyReport}
        onExport={() => exportSecurityExcel(audit, t)}
        onAdd={security.status === "ready" ? () => setAdding(true) : undefined}
      />
      <AddPersonDialog
        open={adding}
        onOpenChange={setAdding}
        existing={edit.rowsByUpn}
        onAdd={async (upn) => {
          const row = await security.add(upn)
          select("people", row.upn)
        }}
      />
      {security.status !== "ready" && (
        <LoadState status={security.status} error={security.error} onRetry={security.reload} t={t} />
      )}
      <KpiStrip stats={kpis} />
      <Findings
        t={t}
        locale={locale}
        ungranted={ungranted}
        unverified={unverified}
        aliasCount={stats.centersWithAlias}
        onSelectCenter={(label) => select("centers", label)}
        onSelectPerson={(id) => select("people", id)}
      />
      <div className="mt-2">
        <LensTabs audit={audit} view={view} onView={(v) => select(v, null)} compact={width > 0 && width < COMPACT_PX} />
      </div>
      <div
        ref={boxRef}
        id="security-panel"
        role="tabpanel"
        aria-labelledby={`security-tab-${view}`}
        className="mt-2 flex min-w-0 flex-col gap-3"
      >
        <Toolbar view={view} query={query} onQuery={setQuery} sort={sort} onSort={setSort} />
        <MasterList
          view={view}
          rows={rows}
          visible={visible}
          openId={open?.id}
          wide={wide}
          onOpen={(id) => select(view, id)}
          listRef={listRef}
          onKeyDown={onListKeyDown}
        />
      </div>
      <SecurityEditContext.Provider value={edit}>
        <DetailFrame audit={audit} view={view} row={open} mode={mode} onClose={close} onNavigate={select} />
      </SecurityEditContext.Provider>
    </div>
  )
}

/** Tablo okunurken / okunamadıysa listenin üstündeki şerit — "soramadık" ile "boş" ayrı. */
function LoadState({ status, error, onRetry, t }) {
  if (status === "loading") {
    return <p className="text-sm text-muted-foreground">{t("security.load.loading")}</p>
  }
  return (
    <div role="alert" className="rounded-xl border border-warning/30 bg-warning/[0.06] p-3 text-sm">
      <p className="font-semibold">{t("security.load.failed")}</p>
      <p className="mt-1 text-[0.75rem] text-muted-foreground">{t("security.load.failedBody")}</p>
      {error?.message && (
        <details className="mt-1.5 text-[0.6875rem] text-muted-foreground">
          <summary className="cursor-pointer select-none">{t("access.app.technical")}</summary>
          <p className="mt-1 break-all font-mono">{error.message}</p>
        </details>
      )}
      <button
        type="button"
        onClick={onRetry}
        className="mt-2 inline-flex h-8 items-center rounded-lg border border-border bg-background px-3 text-[0.8125rem] font-medium hover:bg-foreground/[0.04] [@media(pointer:coarse)]:h-11"
      >
        {t("security.load.retry")}
      </button>
    </div>
  )
}
