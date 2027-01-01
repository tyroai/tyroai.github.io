import { useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Idea01Icon from "@hugeicons/core-free-icons/Idea01Icon"
import Bookmark02Icon from "@hugeicons/core-free-icons/Bookmark02Icon"
import { useLocale } from "@/hooks/useLocale"
import { usePrompts } from "@/hooks/usePrompts"
import { promptIcon } from "./promptIcons"
import { PromptText } from "./PromptText"
import { cn } from "@/lib/utils"
import { useLocation } from "react-router-dom"
import { chatSectionOf, topicsForSection } from "@/lib/chatSection"

const RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"

const VISIBLE_TABS = 4

const CARDS_PER_TAB = 4

const POPULAR = "__popular__"

export function PromptStarters({ agentName, onPick, onOpenLab, collapsed = false }) {
  const { t } = useLocale()
  const { topics: agentTopics, starters: agentStarters } = usePrompts(agentName)
  const { pathname } = useLocation()
  const { topics: allTopics, starters } = topicsForSection(agentTopics, agentStarters, chatSectionOf(pathname))
  const topics = allTopics.filter((tp) => !tp.labOnly)
  const [openId, setOpenId] = useState(POPULAR)
  const [focusedChip, setFocusedChip] = useState(0)
  const [showAll, setShowAll] = useState(false)
  const rowRef = useRef(null)

  const [panelOpen, setPanelOpen] = useState(false)

  if (topics.length === 0) return null

  const popular = {
    id: POPULAR,
    label: t("prompts.popular"),
    iconHint: "star",
    prompts: starters,
  }
  const tabs = starters.length > 0 ? [popular, ...topics] : topics
  const hidden = showAll ? 0 : Math.max(0, tabs.length - VISIBLE_TABS)
  const shown = hidden > 0 ? tabs.slice(0, VISIBLE_TABS) : tabs
  const hasToggle = hidden > 0 || showAll
  const stops = shown.length + (hasToggle ? 1 : 0) + 1
  const focusIndex = Math.min(focusedChip, stops - 1)

  const active = tabs.find((x) => x.id === openId) ?? tabs[0]
  const cards = (active?.prompts ?? []).slice(0, CARDS_PER_TAB)
  const showCards = !collapsed || panelOpen

  function pickTab(id) {
    if (collapsed) {
      if (id === openId && panelOpen) {
        setPanelOpen(false)
        return
      }
      setPanelOpen(true)
    }
    setOpenId(id)
  }

  function moveFocus(next) {
    const i = (next + stops) % stops
    setFocusedChip(i)
    rowRef.current?.querySelectorAll("[data-chip]")[i]?.focus()
  }

  function onStripKeyDown(e) {
    if (e.key === "ArrowRight") {
      e.preventDefault()
      moveFocus(focusIndex + 1)
    } else if (e.key === "ArrowLeft") {
      e.preventDefault()
      moveFocus(focusIndex - 1)
    } else if (e.key === "Home") {
      e.preventDefault()
      moveFocus(0)
    } else if (e.key === "End") {
      e.preventDefault()
      moveFocus(stops - 1)
    }
  }

  return (
    <div className="w-full">
      {
}
      <div
        ref={rowRef}
        onKeyDown={onStripKeyDown}
        className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-center gap-1.5 @max-lg/chat:w-fit @max-lg/chat:max-w-full @max-lg/chat:flex-nowrap @max-lg/chat:justify-start @max-lg/chat:overflow-x-auto @max-lg/chat:overscroll-x-contain @max-lg/chat:[scrollbar-width:none] @max-lg/chat:[&::-webkit-scrollbar]:hidden"
      >
        {
}
        <div role={collapsed ? undefined : "tablist"} aria-label={t("prompts.topics")} className="contents">
        {shown.map((tab, i) => {
          const selected = tab.id === active?.id && showCards
          return (
            <button
              key={tab.id}
              type="button"
              role={collapsed ? undefined : "tab"}
              data-chip=""
              tabIndex={focusIndex === i ? 0 : -1}
              onFocus={() => setFocusedChip(i)}
              aria-selected={collapsed ? undefined : selected}
              aria-expanded={collapsed ? selected : undefined}
              aria-controls="prompt-tab-panel"
              onClick={() => pickTab(tab.id)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-medium transition @max-lg/chat:h-8 @max-lg/chat:px-3 @max-lg/chat:text-[0.78125rem]",
                RING,
                selected
                  ? "border-brand/40 bg-brand/10 text-brand-ink"
                  : "border-border/70 bg-background text-foreground/80 hover:text-foreground",
              )}
            >
              <HugeiconsIcon
                icon={tab.id === POPULAR ? Bookmark02Icon : promptIcon(tab.iconHint)}
                className={cn("size-4 shrink-0", selected ? "text-brand-ink" : "text-brand-via")}
                strokeWidth={1.7}
              />
              {tab.label}
            </button>
          )
        })}
        </div>

        { }
        {hasToggle && (
          <button
            type="button"
            data-chip=""
            tabIndex={focusIndex === shown.length ? 0 : -1}
            onFocus={() => setFocusedChip(shown.length)}
            aria-expanded={showAll}
            onClick={() => {
              if (showAll) {
                setShowAll(false)
                if (!tabs.slice(0, VISIBLE_TABS).some((x) => x.id === openId)) setOpenId(tabs[0].id)
              } else {
                setShowAll(true)
              }
            }}
            aria-label={showAll ? t("prompts.lessTopicsLabel") : t("prompts.moreTopicsLabel", { n: hidden })}
            className={cn(
              "inline-flex h-9 shrink-0 items-center rounded-full border border-border/70 bg-background px-3 text-[0.8125rem] font-medium text-foreground/70 transition hover:text-foreground @max-lg/chat:h-8 @max-lg/chat:px-2.5 @max-lg/chat:text-[0.78125rem]",
              RING,
            )}
          >
            {showAll ? t("prompts.lessTopics") : t("prompts.moreTopics", { n: hidden })}
          </button>
        )}

        <button
          type="button"
          data-chip=""
          tabIndex={focusIndex === stops - 1 ? 0 : -1}
          onFocus={() => setFocusedChip(stops - 1)}
          onClick={onOpenLab}
          aria-label={t("prompts.allPrompts")}
          className={cn(
            "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-border bg-background px-3.5 text-[0.8125rem] font-medium text-foreground/70 transition hover:border-brand/40 hover:text-foreground @max-lg/chat:h-8 @max-lg/chat:px-3 @max-lg/chat:text-[0.78125rem]",
            RING,
          )}
        >
          <HugeiconsIcon icon={Idea01Icon} className="size-4 shrink-0 text-brand-via" strokeWidth={1.7} />
          {
}
          {t("prompts.allWithCount", { n: allTopics.length })}
        </button>
      </div>

      {
}
      {active && showCards && (
          <ul
            key={active.id}
            id="prompt-tab-panel"
            role={collapsed ? "group" : "tabpanel"}
            aria-label={active.label}
            className="mx-auto mt-3 grid w-full max-w-2xl grid-cols-2 gap-2 short:mt-2 short:gap-1.5 @max-lg/chat:mt-2 @max-lg/chat:max-h-[8.75rem] @max-lg/chat:grid-cols-1 @max-lg/chat:gap-1.5 @max-lg/chat:overflow-y-auto @max-lg/chat:overflow-x-hidden @max-lg/chat:overscroll-contain"
          >
            {cards.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onPick(p.text)}
                  className={cn(
                    "group/starter flex h-full w-full items-start gap-2.5 rounded-xl border border-border/60 bg-card px-3 py-2.5 text-left transition short:py-2 hover:border-brand/40 hover:bg-brand/[0.04] @max-lg/chat:gap-2 @max-lg/chat:py-2",
                    RING,
                  )}
                >
                  <span className="mt-px grid size-6 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand-ink">
                    <HugeiconsIcon
                      icon={promptIcon(p.iconHint ?? active.iconHint)}
                      className="size-3.5"
                      strokeWidth={1.9}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.78125rem] font-semibold leading-tight text-foreground">
                      {p.title}
                    </span>
                    {
}
                    {
}
                    <span className="mt-0.5 line-clamp-2 block text-[0.71875rem] leading-[1.35] text-muted-foreground [overflow-wrap:anywhere]">
                      <PromptText text={p.text} />
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
      )}

      {
}
      <p className="mt-2 text-center text-[0.6875rem] leading-snug text-muted-foreground/80 short:hidden @max-lg/chat:hidden">
        {t("prompts.pickHint")}
      </p>
    </div>
  )
}
