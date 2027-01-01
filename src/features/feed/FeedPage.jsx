import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react"
import { PageShell } from "@/components/layout/PageShell"
import { SectionHeading } from "@/components/common/SectionHeading"
import { useMsal } from "@azure/msal-react"
import { useFeedPosts, useImportantMail, useMailById } from "@/features/feed/hooks/useFeedPosts"
import { usePageAccess } from "@/hooks/usePageAccess"
import { useLocale } from "@/hooks/useLocale"
import { usePeoplePhotos } from "@/hooks/usePeoplePhotos"
import { ETHICS_LINE } from "@/features/feed/lib/ethicsLine"
import { mergeTimeline, searchPosts } from "@/lib/feed"
import { FEED, FEED_SOURCES } from "@/lib/feedPolicy"
import { writeFeedSeen } from "@/lib/feedSeen"
import { STATUS, requestGraphScopes } from "@/lib/graph"
import { cn } from "@/lib/utils"
import { Tour } from "@/components/tour/Tour"
import { EthicsHotline } from "./EthicsHotline"
import { FeedHeader } from "./FeedHeader"
import { useFeedRefresh } from "./useFeedRefresh"
import { PERSONAL, SECTION_HEADING } from "./feedSections"
import { useFeedNav } from "./useFeedNav"
import { useFeedHidden } from "./useFeedHidden"
import { FeedTimeline } from "./timeline/FeedTimeline"
import { FeedPostDialog } from "./FeedPostDialog"
import { FeedTrends } from "./rail/FeedTrends"
import { isHiddenPost } from "./rail/railModel"
import { FeedLayoutContext, useSocialLayout } from "./feedLayout"
import { useFeedCongrats } from "./useFeedCongrats"
import { BackToTop } from "./mobile/BackToTop"
import { FeedStories } from "./mobile/FeedStories"
import { PullToRefresh } from "./mobile/PullToRefresh"
import { TrendsSheet } from "./mobile/TrendsSheet"
import { ForYouSkeleton } from "./foryou/ForYouSkeleton"
import { useAgendaHold } from "./hooks/useAgendaHold"

const PHOTO = { size: 120 }

const ForYouPanel = lazy(() =>
  import("./foryou/ForYouPanel").then((m) => ({ default: m.ForYouPanel })),
)


export function FeedPage() {
  const { t } = useLocale()
  const { instance, accounts } = useMsal()
  const nav = useFeedNav()
  const { section, tag, personalOnly, fromAddress, openId, congratsLink } = nav
  const { setTag, setFrom, setOpen, setSection } = nav
  const [query, setQuery] = useState("")
  const [trendsOpen, setTrendsOpen] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(id)
  }, [])

  const showRail = section === "agenda"
  const access = usePageAccess()
  const important = useImportantMail(section === "important" || section === "agenda")

  const {
    status,
    detail,
    posts,
    hasMore,
    loadingMore,
    loadError,
    loadMore,
    refresh,
    refreshing,
    pages,
  } = useFeedPosts(tag)
  const { onRefresh, onRefreshImportant, busyRefresh } = useFeedRefresh({
    section,
    feed: { refresh, refreshing },
    important,
  })
  const scrollerRef = useRef(null)
  const photos = usePeoplePhotos(
    FEED_SOURCES.map((s) => s.address),
    PHOTO,
  )

  const newestIso = tag ? null : (posts[0]?.received?.toISOString() ?? null)
  useEffect(() => {
    if (newestIso) writeFeedSeen(newestIso)
  }, [newestIso])

  const feedHidden = useFeedHidden()
  const pinnedHidden = feedHidden.hidden.has("pinned")
  const merged = useMemo(
    () =>
      (tag || status !== STATUS.ready || important.status !== STATUS.ready
        ? posts
        : mergeTimeline(posts, important.items, { hasMore })
      ).filter(
        (p) => !pinnedHidden || !p.pinned || p.flag === "flagged" || p.importance === "high",
      ),
    [posts, important.items, important.status, status, tag, hasMore, pinnedHidden],
  )
  const holdAgenda = useAgendaHold({
    active: section === "agenda" && !tag,
    status,
    importantStatus: important.status,
  })
  const personalAddresses = useMemo(
    () => [...new Set(merged.filter((p) => p.personal && p.address).map((p) => p.address))],
    [merged],
  )
  const personalPhotos = usePeoplePhotos(personalAddresses, PHOTO)
  const photoFor = (address) => photos.get(address) ?? personalPhotos.get(address)
  const visible = useMemo(
    () =>
      personalOnly
        ? merged.filter((p) => p.personal && (!fromAddress || p.address === fromAddress))
        : tag || !feedHidden.hidden.size
          ? merged
          : merged.filter((p) => !isHiddenPost(p, feedHidden.hidden)),
    [merged, tag, personalOnly, fromAddress, feedHidden.hidden],
  )
  const personalPosts = useMemo(() => merged.filter((p) => p.personal), [merged])
  const from = fromAddress
    ? {
        address: fromAddress,
        name: personalPosts.find((p) => p.address === fromAddress)?.author ?? fromAddress,
      }
    : null
  const shown = useMemo(() => searchPosts(visible, query), [visible, query])
  const counts = useMemo(() => {
    if (tag) return {}
    const out = {}
    for (const p of merged) {
      const k = p.personal ? "personal" : p.tag
      out[k] = (out[k] ?? 0) + 1
    }
    return out
  }, [merged, tag])

  const listed =
    merged.find((p) => p.id === openId) ?? important.items?.find((p) => p.id === openId) ?? null
  const fetched = useMailById(openId, Boolean(openId) && !listed && important.status !== "loading")
  const open = listed ?? fetched
  const openPhotos = usePeoplePhotos(open && !open.tag && open.address ? [open.address] : [], PHOTO)

  async function connect() {
    const ok = await requestGraphScopes(instance, accounts[0], ["Mail.Read"])
    if (ok) {
      refresh()
      important.refresh()
    }
  }

  const personalRow = {
    active: section === "important",
    onSelect: () => {
      setSection(section === "important" ? "agenda" : "important")
      scrollerRef.current?.scrollTo({ top: 0 })
    },
  }

  const trends = {
    counts,
    tag: personalOnly ? PERSONAL : tag,
    onTagChange: setTag,
    personal: personalRow,
    personalPosts,
    marked: important.items,
    activeFrom: fromAddress,
    onSelectSender: setFrom,
    photoFor,
    onOpen: setOpen,
    hidden: feedHidden.hidden,
  }

  const { celebrations, people, empty } = useFeedCongrats({ posts, now, onOpen: setOpen })
  const layout = useSocialLayout(scrollerRef)

  return (
    <FeedLayoutContext.Provider value={layout}>
      <div className="relative flex h-full min-h-0 w-full flex-col">
        {
}
        <PageShell
          ref={scrollerRef}
          notch={false}
          className="flex h-full flex-col overflow-y-auto overflow-x-hidden pb-12 pt-0 shortest:pt-0"
          style={{ scrollPaddingTop: "var(--feed-head, 0px)" }}
        >
          <div className="@container/feed flex w-full max-w-6xl flex-col">
            { }
            {
}
            {
}
            <SectionHeading
              eyebrow={t(SECTION_HEADING[section].eyebrow)}
              title={t(SECTION_HEADING[section].title)}
              className="notch-gutter mb-4 pt-page @max-[40rem]/feed:hidden shortest:hidden"
            />
            <FeedHeader
              scrollerRef={scrollerRef}
              section={section}
              onSection={setSection}
              tag={personalOnly ? PERSONAL : tag}
              onTagChange={setTag}
              counts={counts}
              showRail={showRail}
              important={important}
              query={query}
              onQuery={setQuery}
              busyRefresh={busyRefresh}
              onRefresh={onRefresh}
              feedHidden={feedHidden}
              onTrends={() => setTrendsOpen(true)}
              from={from}
              onClearFrom={() => setTag(PERSONAL)}
            />

            {
}
            <div
              data-section={section}
              className={cn(
                "feed-grid notch-gutter mt-4 grid shrink-0 grid-cols-1 items-start gap-5 @max-[40rem]/feed:mt-2",
                showRail && "@[64rem]/feed:grid-cols-[minmax(0,1fr)_17rem]",
              )}
            >
              <div
                role="tabpanel"
                id="feed-panel-agenda"
                aria-labelledby="feed-sec-agenda"
                hidden={section !== "agenda"}
                className={cn(
                  "flex min-w-0 flex-col gap-3 @[64rem]/feed:col-start-1",
                  layout.social && "mx-auto w-full max-w-2xl gap-4",
                  section !== "agenda" && "hidden",
                )}
              >
                {
}
                {(layout.social ? !query.trim() : !tag && !personalOnly && !query.trim()) && (
                  <div>
                    <FeedStories
                      celebrations={celebrations}
                      posts={posts}
                      now={now}
                      onOpen={setOpen}
                      people={people}
                      empty={empty}
                      initialOpen={congratsLink}
                    />
                  </div>
                )}
                <FeedTimeline
                  status={status}
                  posts={shown}
                  total={merged.length}
                  hold={holdAgenda}
                  importantLoading={important.status === "loading"}
                  photoFor={photoFor}
                  now={now}
                  scrollerRef={scrollerRef}
                  onOpen={setOpen}
                  hasMore={hasMore}
                  loadingMore={loadingMore}
                  loadError={loadError}
                  detail={detail}
                  loadMore={loadMore}
                  pages={pages}
                  maxPages={FEED.maxPages}
                  onConnect={connect}
                  onRefresh={onRefresh}
                />
              </div>

              {
}
              {section === "important" && (
                <div
                  role="tabpanel"
                  id="feed-panel-important"
                  aria-labelledby="feed-sec-important"
                  className="min-w-0 @[64rem]/feed:col-start-1 @[64rem]/feed:row-start-1"
                >
                  <Suspense fallback={<ForYouSkeleton now={now} />}>
                    <ForYouPanel
                      state={important}
                      query={query}
                      now={now}
                      onOpen={setOpen}
                      onConnect={connect}
                      onRetry={onRefreshImportant}
                      onClearQuery={() => setQuery("")}
                      todoOpen={access.todo}
                    />
                  </Suspense>
                </div>
              )}

              {
}
              {showRail && (
                <aside
                  data-tour="feed-trends"
                  className="hidden flex-col gap-3 @[64rem]/feed:sticky @[64rem]/feed:top-[calc(var(--feed-head,0px)-0.5rem)] @[64rem]/feed:col-start-2 @[64rem]/feed:row-start-1 @[64rem]/feed:flex @[64rem]/feed:max-h-[calc(100dvh-var(--feed-head,0px)-7rem)] @[64rem]/feed:overflow-y-auto @[64rem]/feed:[scrollbar-width:thin] [&>*]:shrink-0"
                >
                  <FeedTrends {...trends} />
                  {!layout.social && people}
                </aside>
              )}
            </div>

            <FeedPostDialog
              post={open}
              photoFor={(p) => photos.get(p.address) ?? openPhotos.get(p.address)}
              open={Boolean(open)}
              onOpenChange={(next) => !next && setOpen(null)}
              list={section === "agenda" ? shown : null}
              onNavigate={(id) => setOpen(id, true)}
            />
            {showRail && (
              <TrendsSheet
                open={trendsOpen}
                onOpenChange={setTrendsOpen}
                social={layout.social}
                trends={trends}
              />
            )}
          </div>
        </PageShell>

        { }
        <PullToRefresh scrollerRef={scrollerRef} onRefresh={onRefresh} busy={busyRefresh} />
        <BackToTop scrollerRef={scrollerRef} />

        {
}
        {ETHICS_LINE.enabled && (
          <div className="feed-fab-dock">
            <EthicsHotline />
          </div>
        )}
        { }
        <Tour id="feed" page when={section === "agenda" && status === STATUS.ready} />
      </div>
    </FeedLayoutContext.Provider>
  )
}
