import "@/lib/i18n/onenote"
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import LockKeyIcon from "@hugeicons/core-free-icons/LockKeyIcon"
import NotebookTabsIcon from "@hugeicons/core-free-icons/NotebookTabsIcon"
import NoteAddIcon from "@hugeicons/core-free-icons/NoteAddIcon"
import { ActionButton } from "@/components/common/ActionButton"
import { OneNoteNewPage } from "@/components/onenote/OneNoteNewPage"
import { OneNoteReader } from "@/components/onenote/OneNoteReader"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { useOneNotePages } from "@/hooks/useOneNotePages"
import { fold } from "@/lib/fold"
import { STATUS } from "@/lib/graph"
import { groupBySection, isUngrouped } from "@/lib/onenote/onenoteGroups"
import { pagesOfTarget, searchPages } from "@/lib/onenote/onenoteItem"
import { notebooksOf } from "@/lib/onenote/onenotePages"
import { FileGroup } from "../FileRow"
import { RowsSkeleton, StateRow } from "../FilesStates"
import { SectionTitle } from "../FilesViews"
import { getOneNoteFocus, setOneNoteFocus, subscribeOneNoteFocus } from "./oneNoteFocus"
import { NotebookPicker } from "./NotebookPicker"
import { OneNoteMore, SlowHint } from "./OneNoteLoadParts"
import { OneNotePageRow } from "./OneNotePageRow"
import { OneNoteSections } from "./OneNoteSections"
import { useAskPage } from "./useAskPage"

export default function OneNoteFind({ text, now }) {
  const { t } = useLocale()
  const res = useOneNotePages()
  const focus = useSyncExternalStore(subscribeOneNoteFocus, getOneNoteFocus)
  const [reading, setReading] = useState(null)
  const [creating, setCreating] = useState(false)
  const mobile = useIsMobile()
  const ask = useAskPage()
  const pages = res.pages
  const notebooks = useMemo(() => notebooksOf(pages), [pages])
  const scoped = useMemo(() => (focus ? pagesOfTarget(pages, focus) : pages), [pages, focus])
  const shown = useMemo(
    () => searchPages(scoped, text).map((p) => ({ ...p, modified: p.edited?.toISOString() })),
    [scoped, text],
  )
  const groups = useMemo(() => groupBySection(shown), [shown])
  const ready = res.status === STATUS.ready
  const picked = focus?.notebook
    ? (notebooks.find((nb) => fold(nb.name) === fold(focus.notebook))?.id ?? "")
    : ""

  const autoOpen =
    ready && focus?.open
      ? focus.open === "latest" || scoped.length === 1
        ? scoped[0]
        : null
      : null
  useEffect(() => {
    if (!ready || !focus?.open) return
    setOneNoteFocus({ ...focus, open: null })
  }, [ready, focus])
  const [openedFor, setOpenedFor] = useState(null)
  if (autoOpen && openedFor !== focus) {
    setOpenedFor(focus)
    setReading(autoOpen)
  }

  const opener = useRef(null)
  const openPage = (page) => {
    opener.current = document.activeElement
    setReading(page)
  }
  const closeReader = () => {
    setReading(null)
    const el = opener.current
    requestAnimationFrame(() => el?.isConnected && el.focus())
  }
  const pick = (id) => {
    const nb = notebooks.find((n) => n.id === id)
    setOneNoteFocus(nb ? { notebook: nb.name, section: "", open: null } : null)
  }

  const onCreated = (page) => {
    setCreating(false)
    res.refresh()
    setReading(page)
  }

  const picker = ready && notebooks.length > 1
  const chips = [
    focus?.notebook && !(picker && picked) && { key: "nb", label: focus.notebook, clear: null },
    focus?.section && {
      key: "sec",
      label: t("onenote.find.section", { name: focus.section }),
      clear: { ...focus, section: "", open: null },
    },
  ].filter(Boolean)

  let body
  if (res.status === "loading")
    body = (
      <>
        <RowsSkeleton rows={6} />
        <SlowHint />
      </>
    )
  else if (res.status === STATUS.denied)
    body = (
      <StateRow
        icon={LockKeyIcon}
        tone="warn"
        title={t("onenote.denied")}
        body={t("onenote.deniedHint")}
      />
    )
  else if (!ready)
    body = (
      <StateRow
        tone="warn"
        title={t("onenote.error")}
        cause={res.detail}
        action={t("onenote.retry")}
        onAction={res.refresh}
      />
    )
  else if (!pages.length) body = <StateRow icon={NotebookTabsIcon} title={t("onenote.empty")} />
  else if (!scoped.length)
    body = (
      <StateRow
        icon={NotebookTabsIcon}
        title={t("onenote.find.notFound")}
        body={t("onenote.find.notFoundBody")}
        action={t(focus.webUrl ? "onenote.open" : "onenote.find.showAll")}
        actionIcon={focus.webUrl ? ArrowUpRight01Icon : undefined}
        onAction={() =>
          focus.webUrl
            ? window.open(focus.webUrl, "_blank", "noopener,noreferrer")
            : setOneNoteFocus(null)
        }
      />
    )
  else if (!shown.length)
    body = (
      <StateRow
        icon={NotebookTabsIcon}
        title={t("onenote.find.noMatch")}
        body={t("onenote.find.noMatchBody")}
      />
    )
  else if (isUngrouped(groups))
    body = (
      <FileGroup>
        {shown.map((p) => (
          <OneNotePageRow key={p.id} page={p} now={now} query={text} onOpen={openPage} ask={ask} />
        ))}
      </FileGroup>
    )
  else
    body = (
      <OneNoteSections
        groups={groups}
        text={text}
        focusSection={focus?.section}
        notebookHeader={!(focus?.notebook && groups.length === 1)}
        now={now}
        row={{ query: text, onOpen: openPage, ask }}
      />
    )

  return (
    <section aria-labelledby="files-onenote-title" className="min-w-0">
      <h2 id="files-onenote-title" className="sr-only">
        {t("myfiles.source.onenote")}
      </h2>
      <SectionTitle
        count={ready ? `${shown.length}${res.hasMore ? "+" : ""}` : null}
        action={
          <div className="flex items-center gap-controls">
            {picker && (
              <NotebookPicker
                notebooks={notebooks}
                value={picked}
                total={pages.length}
                onPick={pick}
                onRefresh={res.refresh}
              />
            )}
            {ready && (
              <ActionButton
                tone="soft"
                size="inline"
                iconOnly={mobile}
                onClick={() => setCreating(true)}
                aria-label={mobile ? t("onenote.new.button") : undefined}
                title={mobile ? t("onenote.new.button") : undefined}
              >
                <HugeiconsIcon icon={NoteAddIcon} strokeWidth={2} aria-hidden="true" />
                {!mobile && t("onenote.new.button")}
              </ActionButton>
            )}
          </div>
        }
      >
        {t("myfiles.source.onenote")}
      </SectionTitle>
      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 pb-3">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setOneNoteFocus(c.clear)}
              aria-label={t("myfiles.filter.remove", { label: c.label })}
              className="files-active-chip"
            >
              <HugeiconsIcon
                icon={NotebookTabsIcon}
                className="size-3.5 text-brand"
                strokeWidth={1.9}
              />
              <span dir="auto" className="truncate">
                {c.label}
              </span>
              <HugeiconsIcon icon={Cancel01Icon} className="size-3 opacity-70" strokeWidth={2.2} />
            </button>
          ))}
        </div>
      )}
      {body}
      {ready && (res.hasMore || res.moreError) && (
        <OneNoteMore
          hasMore={res.hasMore}
          loading={res.loadingMore}
          error={res.moreError}
          count={pages.length}
          auto={!text && shown.length > 0}
          onMore={res.loadMore}
        />
      )}
      <OneNoteReader page={reading} onClose={closeReader} />
      <OneNoteNewPage
        open={creating}
        pages={pages}
        focus={focus}
        onClose={() => setCreating(false)}
        onCreated={onCreated}
      />
    </section>
  )
}
