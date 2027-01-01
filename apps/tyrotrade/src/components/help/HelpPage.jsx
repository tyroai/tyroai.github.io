import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { useReducedMotion } from "motion/react"
import { useLocale } from "@/hooks/useLocale"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { canOpenRoute } from "@/access"
import { useAccess } from "@/hooks/useAccess"
import { requestOpenChat, setPendingAsk } from "@/lib/chatBus"
import { cn } from "@/lib/utils"
import { PageHeading } from "./PageHeading"
import { reveal } from "./scrollReveal"
import { usePaneLayout } from "./usePaneLayout"
import { useScrollSpy } from "./useScrollSpy"
import { HelpNav } from "./HelpNav"
import { HelpPages } from "./HelpPageList"
import { AskTyroRow, NoResults } from "./HelpResults"
import { HelpSearchField, PopularChips } from "./HelpSearchField"
import { HelpShortcuts } from "./HelpShortcuts"
import { HelpSupport } from "./HelpSupport"
import {
  faqDomId,
  faqFromHash,
  helpSpyIds,
  pageDomId,
  pageOfFaq,
  routeIdOf,
  urlWithQuery,
} from "./helpContent"
import { PAGES } from "./helpPages"
import { matchesWords, queryTerms } from "./helpSearch"

const OFFICE_AGENT = "tyro office"
const PAGE_PREFIX = pageDomId("")

const PANE_MIN = 872
const NARROW_BOX =
  "mx-auto flex w-full max-w-[56rem] flex-col px-4 pb-10 pt-6 @2xl/help:px-6 @2xl/help:pb-16 @2xl/help:pt-10"
const WIDE_BOX = "mx-auto w-full max-w-[76rem] px-4 pb-10 pt-8 sm:px-6"
const NARROW_STICKY =
  "sticky top-0 z-10 -mx-4 bg-background px-4 pb-3 pt-5 transition-[box-shadow] lg:pt-4 @2xl/help:-mx-6 @2xl/help:px-6"
const WIDE_STICKY =
  "sticky top-0 z-10 bg-background pb-3 pt-4 transition-[box-shadow]"

export function HelpPage() {
  const { t, locale } = useLocale()
  const access = useAccess()
  const canOpen = useCallback(
    (to) => {
      const id = routeIdOf(to)
      return !id || canOpenRoute(access, id)
    },
    [access],
  )
  const { hash, search } = useLocation()
  const reduce = useReducedMotion()
  const fine = useMediaQuery("(pointer: fine)")
  const inputRef = useRef(null)
  const sentinel = useRef(null)
  const scroller = useRef(null)
  const [scrollEl, setScrollEl] = useState(null)
  const bindScroller = useCallback((el) => {
    scroller.current = el
    setScrollEl(el)
  }, [])
  const wide = usePaneLayout(scroller, PANE_MIN)
  const [query, setQuery] = useState(() => new URLSearchParams(search).get("q") ?? "")
  const [open, setOpen] = useState(() => new Set())
  const [collapsed, setCollapsed] = useState(() => new Set())
  const [openPages, setOpenPages] = useState(() => new Set())
  const openPage = (id) => setOpenPages((prev) => (prev.has(id) ? prev : new Set(prev).add(id)))
  const [stuck, setStuck] = useState(false)

  const [seenHash, setSeenHash] = useState(null)
  if (hash !== seenHash) {
    setSeenHash(hash)
    const n = faqFromHash(hash)
    if (n) {
      setQuery("")
      setCollapsed(new Set())
      setOpen((prev) => new Set(prev).add(n))
      openPage(pageOfFaq(n))
    }
  }
  useEffect(() => {
    const n = faqFromHash(hash)
    if (!n) return undefined
    const frame = requestAnimationFrame(() => {
      reveal(scroller.current, document.getElementById(faqDomId(n)), !reduce)
      document.getElementById(`${faqDomId(n)}-q`)?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [hash, reduce])

  useEffect(() => {
    const next = urlWithQuery(window.location.href, query)
    if (next) window.history.replaceState(window.history.state, "", next)
  }, [query])

  useEffect(() => {
    const el = sentinel.current
    if (!el || typeof IntersectionObserver === "undefined") return undefined
    const io = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const handleQuery = (next) => {
    setQuery(next)
    setCollapsed(new Set())
  }
  const pick = (term) => {
    handleQuery(term)
    if (fine) inputRef.current?.focus()
  }

  const terms = useMemo(() => queryTerms(query), [query])
  const searching = terms.length > 0

  const pages = useMemo(() => PAGES.filter((p) => !p.to || canOpen(p.to)), [canOpen])
  const entries = useMemo(() => {
    return pages
      .map((page) => {
        const name = t(page.titleKey)
        const hit =
          !searching ||
          matchesWords(
            `${name} ${t(`help.guides.${page.id}.body`)} ${t(`help.guides.${page.id}.keys`, "")}`,
            terms,
          )
        const faq = page.faq.filter(
          (f) =>
            !searching || matchesWords(`${t(`help.faq.q${f.n}`)} ${t(`help.faq.a${f.n}`)}`, terms),
        )
        return { page, hit, faq }
      })
      .filter((e) => !searching || e.hit || e.faq.length > 0)
  }, [pages, searching, terms, t])
  const hits = entries.reduce((sum, e) => sum + (searching && e.hit ? 1 : 0) + e.faq.length, 0)

  const isOpen = (n) => (searching ? !collapsed.has(n) : open.has(n))
  const toggle = (n) => {
    const flip = (prev) => {
      const next = new Set(prev)
      if (next.has(n)) next.delete(n)
      else next.add(n)
      return next
    }
    if (searching) setCollapsed(flip)
    else setOpen(flip)
  }

  const pendingAnchor = useRef(null)
  const scrollTo = (id) => {
    const el = document.getElementById(id)
    reveal(scroller.current, el, !reduce)
    el?.querySelector("h2, h3")?.focus({ preventScroll: true })
  }
  const goAnchor = (id) => {
    if (!searching || document.getElementById(id)) return scrollTo(id)
    pendingAnchor.current = id
    handleQuery("")
  }
  const { active, hold, watchEnd } = useScrollSpy(
    scrollEl,
    helpSpyIds({ pageIds: pages.map((p) => p.id), shortcuts: fine }),
    wide && !searching,
  )
  const jump = (id) => {
    if (id.startsWith(PAGE_PREFIX)) openPage(id.slice(PAGE_PREFIX.length))
    hold(id)
    goAnchor(id)
  }
  useEffect(() => {
    if (searching || !pendingAnchor.current) return
    scrollTo(pendingAnchor.current)
    pendingAnchor.current = null
  }, [searching])

  const ask = () => {
    setPendingAsk({ question: query.trim(), context: t("help.ask.context"), agent: OFFICE_AGENT })
    requestOpenChat({ focusComposer: fine })
  }

  const count = t("help.search.results", { n: new Intl.NumberFormat(locale).format(hits) })

  const searchBlock = (
    <>
      <div ref={sentinel} aria-hidden="true" className="h-px shrink-0" />
      {
}
      <div
        className={cn(
          wide ? WIDE_STICKY : NARROW_STICKY,
          stuck && "shadow-[0_1px_0_var(--color-border)]",
        )}
      >
        <HelpSearchField query={query} onQuery={handleQuery} inputRef={inputRef} />
        {
}
        <p
          role="status"
          className={cn(
            "mt-2 px-1 text-xs text-muted-foreground",
            (!searching || !hits) && "sr-only",
          )}
        >
          {searching ? (hits ? count : t("help.search.empty")) : ""}
        </p>
      </div>
      {searching ? null : (
        <div className="pb-1 pt-1">
          <PopularChips
            terms={t("help.search.popularItems")
              .split(",")
              .map((x) => x.trim())
              .filter(Boolean)}
            onPick={pick}
          />
        </div>
      )}
    </>
  )

  const sections = (
    <div className="mt-6 flex flex-col gap-8 @2xl/help:mt-8 @2xl/help:gap-10">
      {searching && hits === 0 ? (
        <NoResults
          onClear={() => {
            handleQuery("")
            inputRef.current?.focus()
          }}
          onAsk={ask}
        />
      ) : (
        <HelpPages
          entries={entries}
          heading={t("help.sections.pages")}
          searching={searching}
          terms={terms}
          expanded={(id) => openPages.has(id)}
          onTogglePage={(id) =>
            setOpenPages((prev) => {
              const next = new Set(prev)
              if (next.has(id)) next.delete(id)
              else next.add(id)
              return next
            })
          }
          isOpen={isOpen}
          onToggle={toggle}
          canOpen={canOpen}
        />
      )}
      {searching && hits > 0 ? <AskTyroRow query={query.trim()} onAsk={ask} /> : null}
      {searching ? null : <HelpShortcuts wide={wide} />}
      <HelpSupport />
    </div>
  )

  return (
    <div
      ref={bindScroller}
      className="@container/help flex min-h-0 w-full flex-1 flex-col overflow-y-auto"
    >
      <div className={wide ? WIDE_BOX : NARROW_BOX}>
        <PageHeading
          eyebrow={t("help.eyebrow")}
          title={t("help.title")}
          description={t("help.subtitle")}
          className={wide ? "mb-4" : undefined}
        />
        {wide ? (
          <div className="grid grid-cols-[15rem_minmax(0,1fr)] gap-10">
            <aside className="sticky top-0 self-start pt-4">
              <HelpNav current={active} onSelect={jump} pages={pages} shortcuts={fine} />
            </aside>
            <div className="@container/helpc flex min-w-0 flex-col">
              {searchBlock}
              {sections}
            </div>
          </div>
        ) : (
          <>
            {searchBlock}
            {sections}
          </>
        )}
      </div>
      { }
      {wide ? <div ref={watchEnd} aria-hidden="true" className="h-px shrink-0" /> : null}
    </div>
  )
}
