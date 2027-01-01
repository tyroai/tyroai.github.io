import { Fragment, forwardRef, lazy, Suspense, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { REFERENCE_TABS, tabsForAgent } from "./references/referenceSources"
import { MeetingsTab, PeopleTab, MailTab, OneDriveTab, SharePointTab } from "./references/OfficeTabs"

const TraderTab = lazy(() =>
  import("./references/TraderTabs").then((m) => ({ default: m.TraderTab })),
)

function activeIdOf(tabs, tabId) {
  return tabs.some((x) => x.id === tabId) ? tabId : (tabs[0]?.id ?? "")
}

const OFFICE_BODIES = {
  meetings: MeetingsTab,
  people: PeopleTab,
  mail: MailTab,
  onedrive: OneDriveTab,
  sharepoint: SharePointTab,
}

export const ReferencePicker = forwardRef(function ReferencePicker(
  { anchorRef, agentName, query, onPick, onClose, autoFocusSearch, onActiveOptionChange },
  ref,
) {
  const { t } = useLocale()
  const tabs = tabsForAgent(agentName)
  const [tabId, setTabId] = useState(tabs[0]?.id ?? REFERENCE_TABS[0].id)
  const bodyRef = useRef(null)
  const panelRef = useRef(null)
  const searchRef = useRef(null)
  const [pos, setPos] = useState(null)
  const [panelQuery, setPanelQuery] = useState("")
  const effectiveQuery = panelQuery.trim() ? panelQuery : query

  const selKey = `${activeIdOf(tabs, tabId)}::${effectiveQuery}`
  const [sel, setSel] = useState({ key: selKey, i: 0 })
  const index = sel.key === selKey ? sel.i : 0

  const activeId = activeIdOf(tabs, tabId)
  const activeTab = tabs.find((x) => x.id === activeId) ?? tabs[0]

  const measure = useCallback(() => {
    const el = anchorRef?.current
    if (!el) return
    if (el.checkVisibility && !el.checkVisibility()) return onClose()
    const r = el.getBoundingClientRect()
    if (r.width === 0 && r.height === 0) return onClose()
    const width = Math.min(r.width, 640)
    const height = panelRef.current?.offsetHeight || 320
    const above = r.top >= height + 12
    setPos({
      left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
      width,
      ...(above ? { bottom: window.innerHeight - r.top + 8 } : { top: r.bottom + 8 }),
    })
  }, [anchorRef, onClose])

  useLayoutEffect(() => {
    measure()
  }, [measure, query, panelQuery, activeId])

  useEffect(() => {
    if (autoFocusSearch) searchRef.current?.focus()
  }, [autoFocusSearch])

  useEffect(() => {
    let frame = 0
    const onAny = (e) => {
      if (e?.target?.nodeType === 1 && panelRef.current?.contains(e.target)) return
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        measure()
      })
    }
    window.addEventListener("resize", onAny)
    window.addEventListener("scroll", onAny, true)
    const ro = anchorRef?.current ? new ResizeObserver(() => onAny()) : null
    if (ro && anchorRef.current) ro.observe(anchorRef.current)
    window.visualViewport?.addEventListener("resize", onAny)
    window.visualViewport?.addEventListener("scroll", onAny)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener("resize", onAny)
      window.removeEventListener("scroll", onAny, true)
      window.visualViewport?.removeEventListener("resize", onAny)
      window.visualViewport?.removeEventListener("scroll", onAny)
      ro?.disconnect()
    }
  }, [measure, anchorRef])

  useEffect(() => {
    function onDown(e) {
      if (panelRef.current?.contains(e.target)) return
      if (anchorRef?.current?.contains(e.target)) return
      onClose()
    }
    document.addEventListener("pointerdown", onDown, true)
    return () => document.removeEventListener("pointerdown", onDown, true)
  }, [anchorRef, onClose])

  useEffect(() => {
    panelRef.current
      ?.querySelector('[role="tab"][aria-selected="true"]')
      ?.scrollIntoView({ inline: "nearest", block: "nearest" })
  }, [activeId])

  useEffect(() => {
    onActiveOptionChange?.(index >= 0 ? `ref-list-${index}` : null)
    return () => onActiveOptionChange?.(null)
  }, [index, onActiveOptionChange])

  const step = useCallback(
    (delta) => {
      const i = tabs.findIndex((x) => x.id === activeId)
      const next = tabs[(i + delta + tabs.length) % tabs.length]
      if (next) setTabId(next.id)
    },
    [tabs, activeId],
  )

  useImperativeHandle(
    ref,
    () => ({
      move: (d) => bodyRef.current?.move(d),
      pick: () => bodyRef.current?.pick() ?? false,
      nextTab: () => step(1),
      prevTab: () => step(-1),
      activeOptionId: bodyRef.current?.activeId ?? null,
    }),
    [step],
  )

  if (!pos) return null

  const compact = pos.width < 380
  const Body = OFFICE_BODIES[activeId]
  const scopeNote = activeTab ? t(activeTab.scopeKey) : ""

  return createPortal(
    <div
      ref={panelRef}
      data-ref-layer=""
      style={{ position: "fixed", ...pos }}
      className="z-[60] overflow-hidden rounded-2xl border border-border/70 bg-popover shadow-xl"
    >
      <div
        role="tablist"
        aria-label={t("ref.tabs")}
        className="flex flex-wrap gap-1 border-b border-border/60 p-2"
      >
        {tabs.map((tab, i) => {
          const active = tab.id === activeId
          const groupBreak = i > 0 && tabs[i - 1].group !== tab.group
          return (
            <Fragment key={tab.id}>
              {groupBreak && <span aria-hidden className="mx-1 my-1 w-px self-stretch bg-border/70" />}
            <button
              type="button"
              role="tab"
              aria-selected={active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setTabId(tab.id)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[0.71875rem] font-medium transition-colors",
                active
                  ? "border-brand/30 bg-brand/10 text-brand-ink"
                  : "border-transparent text-muted-foreground hover:bg-accent/60 hover:text-foreground",
              )}
            >
              {
}
              {!compact && (
                <HugeiconsIcon icon={tab.icon} className="size-3.5 shrink-0" strokeWidth={1.8} />
              )}
              <span className="whitespace-nowrap">{t(tab.labelKey)}</span>
            </button>
            </Fragment>
          )
        })}
      </div>

      {
}
      <div className="border-b border-border/60 px-2 py-1.5">
        <div className="flex items-center gap-1.5 rounded-lg bg-foreground/[0.04] px-2 py-1.5">
          <HugeiconsIcon icon={Search01Icon} className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={1.8} />
          <input
            ref={searchRef}
            value={panelQuery}
            onChange={(e) => setPanelQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent?.isComposing || e.keyCode === 229) return
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault()
                bodyRef.current?.move(e.key === "ArrowDown" ? 1 : -1)
                return
              }
              if (e.key === "Enter") {
                e.preventDefault()
                bodyRef.current?.pick()
                return
              }
              if (e.key === "Escape") {
                e.preventDefault()
                e.stopPropagation()
                onClose()
              }
            }}
            placeholder={t("ref.search", { tab: activeTab ? t(activeTab.labelKey) : "" })}
            aria-label={t("ref.search", { tab: activeTab ? t(activeTab.labelKey) : "" })}
            className="min-w-0 flex-1 bg-transparent text-[0.78125rem] outline-none placeholder:text-muted-foreground/70"
          />
          {panelQuery && (
            <button
              type="button"
              aria-label={t("ref.clearSearch")}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setPanelQuery("")
                searchRef.current?.focus()
              }}
              className="grid size-4 place-items-center rounded-sm text-muted-foreground hover:text-foreground"
            >
              <HugeiconsIcon icon={Cancel01Icon} className="size-3" strokeWidth={2.4} />
            </button>
          )}
        </div>
      </div>

      {Body ? (
        <Body ref={bodyRef} query={effectiveQuery} onPick={onPick} compact={compact} index={index} onIndexChange={(i) => setSel({ key: selKey, i })} />
      ) : (
        <Suspense
          fallback={<div className="px-4 py-6 text-center text-[0.75rem] text-muted-foreground">{t("ref.loading")}</div>}
        >
          <TraderTab ref={bodyRef} tabId={activeId} query={effectiveQuery} onPick={onPick} compact={compact} index={index} onIndexChange={(i) => setSel({ key: selKey, i })} />
        </Suspense>
      )}

      {
}
      <div className="flex items-center justify-between gap-3 border-t border-border/60 bg-muted/30 px-3 py-1.5">
        <p className="min-w-0 flex-1 text-[0.65625rem] leading-snug text-muted-foreground">{scopeNote}</p>
        {
}
        {!compact && (
          <p className="shrink-0 text-[0.625rem] text-muted-foreground/70">{t("ref.keyHint")}</p>
        )}
      </div>
    </div>,
    document.body,
  )
})

export default ReferencePicker
