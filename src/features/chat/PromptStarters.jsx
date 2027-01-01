import { useRef, useState, useSyncExternalStore } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Idea01Icon from "@hugeicons/core-free-icons/Idea01Icon"
import Bookmark02Icon from "@hugeicons/core-free-icons/Bookmark02Icon"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import {
  getPromptFavorites,
  getPromptFavoritesServerSnapshot,
  reorderPromptFavorites,
  subscribePromptFavorites,
} from "@/features/chat/lib/promptFavorites"
import { useLocale } from "@/hooks/useLocale"
import { usePrompts } from "@/features/chat/hooks/usePrompts"
import { pickPrompt } from "./pickPrompt"
import { PromptCard } from "./PromptCard"
import { promptIcon } from "./promptIcons"
import { cn } from "@/lib/utils"

const RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"

const VISIBLE_TABS = 4

const CARDS_PER_TAB = 4

const POPULAR = "__popular__"

export function PromptStarters({ agentName, onPick, onOpenLab, collapsed = false }) {
  const { t } = useLocale()
  const { topics: allTopics, starters } = usePrompts(agentName)
  const topics = allTopics.filter((tp) => !tp.labOnly)
  const [openId, setOpenId] = useState(POPULAR)
  const [focusedChip, setFocusedChip] = useState(0)
  const [dragKey, setDragKey] = useState(null)
  const [showAll, setShowAll] = useState(false)
  const rowRef = useRef(null)
  const [panelOpen, setPanelOpen] = useState(false)
  const [page, setPage] = useState(0)
  const favorites = useSyncExternalStore(
    subscribePromptFavorites,
    getPromptFavorites,
    getPromptFavoritesServerSnapshot,
  )

  if (topics.length === 0) return null

  const favSet = new Set(favorites)

  function moveFavorite(fromKey, toKey) {
    if (!fromKey || !toKey || fromKey === toKey) return
    const keys = favorites.slice()
    const from = keys.indexOf(fromKey)
    const to = keys.indexOf(toKey)
    if (from === -1 || to === -1) return
    keys.splice(to, 0, keys.splice(from, 1)[0])
    reorderPromptFavorites(keys)
  }

  function nudgeFavorite(key, delta) {
    const keys = favorites.slice()
    const from = keys.indexOf(key)
    const to = from + delta
    if (from === -1 || to < 0 || to >= keys.length) return
    keys.splice(to, 0, keys.splice(from, 1)[0])
    reorderPromptFavorites(keys)
  }

  const byKey = new Map()
  for (const p of [...starters, ...topics.flatMap((tp) => tp.prompts)]) {
    if (p.key && !byKey.has(p.key)) byKey.set(p.key, p)
  }
  const pinned = favorites.map((k) => byKey.get(k)).filter(Boolean)

  const popular = {
    id: POPULAR,
    label: t("prompts.popular"),
    iconHint: "star",
    prompts: [...pinned, ...starters.filter((s) => !favSet.has(s.key))],
  }
  const tabs = starters.length > 0 ? [popular, ...topics] : topics
  const hidden = showAll ? 0 : Math.max(0, tabs.length - VISIBLE_TABS)
  const shown = hidden > 0 ? tabs.slice(0, VISIBLE_TABS) : tabs
  const hasToggle = hidden > 0 || showAll
  const stops = shown.length + (hasToggle ? 1 : 0) + 1
  const focusIndex = Math.min(focusedChip, stops - 1)

  const active = tabs.find((x) => x.id === openId) ?? tabs[0]
  const ordered =
    active?.id === POPULAR
      ? (active?.prompts ?? [])
      : [
          ...(active?.prompts ?? []).filter((p) => favSet.has(p.key)),
          ...(active?.prompts ?? []).filter((p) => !favSet.has(p.key)),
        ]
  const pageCount = Math.max(1, Math.ceil(ordered.length / CARDS_PER_TAB))
  const pageAt = Math.min(page, pageCount - 1)
  const onPage = (i) => Math.floor(i / CARDS_PER_TAB) === pageAt
  const canPrev = pageAt > 0
  const canNext = pageAt < pageCount - 1
  function stepPage(d) {
    setPage(Math.min(Math.max(pageAt + d, 0), pageCount - 1))
  }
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
    setPage(0)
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

  const ARROW = cn(
    "absolute top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full",
    "border border-border/70 bg-background text-foreground/60 shadow-sm",
    "transition hover:border-brand/40 hover:text-foreground disabled:pointer-events-none disabled:opacity-0",
    "opacity-0 group-hover/cards:opacity-100 focus-visible:opacity-100 [@media(pointer:coarse)]:opacity-100",
    "@max-lg/chat:hidden",
    RING,
  )

  return (
    <div className="w-full">
      {
}
      <div
        role={collapsed ? undefined : "tablist"}
        aria-label={t("prompts.topics")}
        ref={rowRef}
        onKeyDown={onStripKeyDown}
        className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-center gap-1.5 @max-lg/chat:w-fit @max-lg/chat:max-w-full @max-lg/chat:flex-nowrap @max-lg/chat:justify-start @max-lg/chat:overflow-x-auto @max-lg/chat:overscroll-x-contain @max-lg/chat:[scrollbar-width:none] @max-lg/chat:[&::-webkit-scrollbar]:hidden"
      >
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
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-medium transition @max-lg/chat:h-8 @max-lg/chat:px-3 @max-lg/chat:text-[0.8125rem]",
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
            aria-label={
              showAll ? t("prompts.lessTopicsLabel") : t("prompts.moreTopicsLabel", { n: hidden })
            }
            className={cn(
              "inline-flex h-9 shrink-0 items-center rounded-full border border-border/70 bg-background px-3 text-[0.8125rem] font-medium text-foreground/70 transition hover:text-foreground @max-lg/chat:h-8 @max-lg/chat:px-2.5 @max-lg/chat:text-[0.8125rem]",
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
            "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-border bg-background px-3.5 text-[0.8125rem] font-medium text-foreground/70 transition hover:border-brand/40 hover:text-foreground @max-lg/chat:h-8 @max-lg/chat:px-3 @max-lg/chat:text-[0.8125rem]",
            RING,
          )}
        >
          <HugeiconsIcon
            icon={Idea01Icon}
            className="size-4 shrink-0 text-brand-via"
            strokeWidth={1.7}
          />
          {
}
          {t("prompts.allWithCount", { n: allTopics.length })}
        </button>
      </div>

      {
}
      {active && showCards && (
        <div className="group/cards relative mx-auto mt-3 w-full max-w-2xl short:mt-2 @max-lg/chat:mt-2">
          <button
            type="button"
            onClick={() => stepPage(-1)}
            disabled={!canPrev}
            aria-label={t("prompts.prevPrompts")}
            className={cn(ARROW, "-left-9")}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" strokeWidth={1.9} />
          </button>
          <ul
            key={active.id}
            id="prompt-tab-panel"
            role={collapsed ? "group" : "tabpanel"}
            aria-label={active.label}
            className="grid w-full grid-cols-2 gap-2 short:gap-1.5 @max-lg/chat:max-h-[8.75rem] @max-lg/chat:grid-cols-1 @max-lg/chat:gap-1.5 @max-lg/chat:overflow-y-auto @max-lg/chat:overflow-x-hidden @max-lg/chat:overscroll-contain"
          >
            {ordered.map((p, i) => {
              const sortable = active?.id === POPULAR && favSet.has(p.key)
              return (
                <li
                  key={p.id}
                  className={onPage(i) ? undefined : "@lg/chat:hidden"}
                  onDragOver={sortable ? (e) => e.preventDefault() : undefined}
                  onDrop={
                    sortable
                      ? (e) => {
                          e.preventDefault()
                          moveFavorite(dragKey, p.key)
                          setDragKey(null)
                        }
                      : undefined
                  }
                >
                  {
}
                  <PromptCard
                    prompt={p}
                    icon={promptIcon(p.iconHint ?? active.iconHint)}
                    sortable={sortable}
                    dragging={sortable && dragKey === p.key}
                    favorite={favSet.has(p.key)}
                    showHeart={active?.id !== POPULAR || favSet.has(p.key)}
                    onPick={(prompt) => pickPrompt(prompt, onPick)}
                    onDragStart={setDragKey}
                    onDragEnd={() => setDragKey(null)}
                    onNudge={nudgeFavorite}
                  />
                </li>
              )
            })}
          </ul>
          <button
            type="button"
            onClick={() => stepPage(1)}
            disabled={!canNext}
            aria-label={t("prompts.nextPrompts")}
            className={cn(ARROW, "-right-9")}
          >
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" strokeWidth={1.9} />
          </button>
        </div>
      )}

      {
}
      <p className="mt-2 text-center text-[0.6875rem] leading-snug text-muted-foreground/80 short:hidden @max-lg/chat:hidden">
        {t("prompts.pickHint")}
      </p>
    </div>
  )
}
