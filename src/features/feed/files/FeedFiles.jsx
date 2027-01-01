import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { useMsal } from "@azure/msal-react"
import { FilePreviewDialog } from "@/components/common/FilePreviewDialog"
import { FileMailDialog } from "@/components/common/FileMailDialog"
import { ImageLightbox } from "@/components/common/ImageLightbox"
import { useLocale } from "@/hooks/useLocale"
import { useMyDrive } from "@/hooks/useMyDrive"
import { useFilesSearch } from "@/hooks/useFilesSearch"
import { useFilesListing } from "@/features/feed/hooks/useFilesListing"
import { useMineRung, useRecentFiles } from "@/hooks/useRecentFiles"
import { useLocationMeta } from "@/features/feed/hooks/useLocationMeta"
import { useMailAttachments } from "@/features/feed/hooks/useMailAttachments"
import { usePolicyFolder } from "@/features/feed/hooks/usePolicyFolder"
import { STATUS } from "@/lib/graph"
import { othersAvailable } from "@/lib/filesIdentity"
import { firstDayOfWeek } from "@/lib/weekStart"
import { FILES_PAGE } from "@/lib/filesPolicy"
import { CDN_FOLDERS, POLICY_ITEMS, searchCorporate } from "@/features/feed/lib/corporateFiles"
import { decodeLoc, listingFor, tokenFor } from "@/features/feed/lib/filesLocation"
import { lastQuery, rememberMeta, rememberQuery, rememberStep, trailFor } from "@/lib/filesNav"
import { spRootFrom } from "@/features/feed/lib/filesPaths"
import { resolveScope } from "@/features/feed/lib/filesScope"
import {
  facetFolders,
  matchesFilters,
  matchesText,
  parseFilterParams,
  pathKql,
  typeCounts,
  writeFilterParams,
} from "@/lib/filesQuery"
import { BrowseView } from "./BrowseView"
import { FilesHome } from "./FilesHome"
import { FilesSearchBar } from "./FilesSearchBar"
import { SortMenu } from "./FilesToolbar"
import { SearchView } from "./SearchView"
import { FILES, meOf } from "./filesShared"
import { useFileActions } from "./useFileActions"
import { useFilePlace } from "./useFilePlace"
import { useFilesCrumbs } from "./useFilesCrumbs"
import { useFilesRefresh } from "./useFilesRefresh"
import "./files.css"
import { MailAttachmentsView } from "./MailAttachmentsView"
import { MailMatchesBand } from "./MailMatchesBand"
import { OneNoteScope } from "./onenote/OneNoteScope"
import { useFilesHrefs } from "./useFilesHrefs"
import { useSlashFocus } from "./useSlashFocus"
import { FindBands } from "../find/FindBands"


export function FeedFiles({ scrollerRef, now }) {
  const { t, locale } = useLocale()
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const upn = account?.username ?? ""
  const me = useMemo(() => meOf(account), [account])
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [nonce, setNonce] = useState(0)
  const myDrive = useMyDrive({ nonce })
  const myRoot = myDrive.webUrl
  const spRoot = useMemo(() => spRootFrom(myRoot), [myRoot])

  const token = params.get("floc")
  const loc = useMemo(() => decodeLoc(token), [token])
  const rawSource = params.get("fsrc")
  const filters = useMemo(() => parseFilterParams(params), [params])

  const [text, setText] = useState(() => lastQuery())
  const [q, setQ] = useState(() => lastQuery().trim())
  useEffect(() => {
    rememberQuery(text)
    const id = setTimeout(() => setQ(text.trim()), FILES_PAGE.debounceMs)
    return () => clearTimeout(id)
  }, [text])
  const inputRef = useRef(null)
  const titleRef = useRef(null)

  const hasText = q.length >= FILES_PAGE.minQuery
  const contentFilters =
    filters.types.length > 0 || Boolean(filters.date) || Boolean(filters.person)
  const searching = (hasText || contentFilters) && rawSource !== "onenote"
  const staticOnly = loc?.kind === "cdnRoot" || loc?.kind === "cdnFolder"

  const meta = useLocationMeta(loc, nonce)
  const policy =
    loc?.kind === "policy" ? (POLICY_ITEMS.find((p) => p.policyId === loc.policyId) ?? null) : null
  const policyFolder = usePolicyFolder(policy, nonce)
  const cdnFolder =
    loc?.kind === "cdnFolder"
      ? (CDN_FOLDERS.find((f) => f.cdnFolderId === loc.cdnFolderId) ?? null)
      : null
  const { source, scopeUrl, scopeReady, scopeFailure } = resolveScope({
    loc,
    rawSource,
    meta,
    myDrive,
    myRoot,
    spRoot,
    policy,
    policyFolder,
  })

  const sortOptions = searching
    ? hasText
      ? ["relevance", "modified", "name", "size"]
      : ["modified", "name", "size"]
    : ["name", "modified", "size"]
  const sort = sortOptions.includes(filters.sort) ? filters.sort : sortOptions[0]

  const scopeKql = scopeUrl ? [pathKql(scopeUrl)] : []
  const searchReq =
    searching && !staticOnly && scopeReady
      ? {
          text: hasText ? q : "",
          scope: scopeKql,
          kind: "files",
          types: filters.types,
          date: filters.date,
          person: filters.person,
          upn,
          sort: sort === "relevance" ? "" : sort,
          withAggregations: !filters.types.length,
        }
      : null
  const results = useFilesSearch(searchReq, { nonce })
  const folderReq =
    hasText && q.length >= 3 && !filters.types.length && !filters.date && !staticOnly && scopeReady
      ? { text: q, scope: scopeKql, kind: "folders" }
      : null
  const folderHits = useFilesSearch(folderReq, { nonce, firstPage: FILES_PAGE.folderBand })

  const home = !searching && !loc && source === "all"
  const recent = useRecentFiles({
    enabled: home,
    upn,
    myRoot,
    nonce,
    firstPage: FILES_PAGE.homeFirst,
  })
  const mail = useMailAttachments(home, nonce)
  const spHome = (!loc && !searching && source === "sharepoint") || loc?.kind === "sites"
  const sitesList = useFilesListing(
    spHome ? { kind: "sites", teams: true } : home ? { kind: "sites" } : null,
    { nonce },
  )

  const listingLoc = searching
    ? null
    : loc?.kind === "policy"
      ? policyFolder.status === STATUS.ready && policyFolder.driveId
        ? { kind: "folder", driveId: policyFolder.driveId, itemId: policyFolder.itemId }
        : null
      : loc
        ? loc.kind === "sites"
          ? null
          : listingFor(loc)
        : source === "onedrive"
          ? { kind: "onedrive" }
          : null
  const listing = useFilesListing(listingLoc, { sort, nonce })
  const showSort = searching ? !staticOnly : Boolean(listingLoc) && loc?.kind !== "site"

  const mineRung = useMineRung()
  const canOthers = othersAvailable(mineRung)
  const personOptions = canOthers ? ["any", "me", "others"] : ["any", "me"]
  useEffect(() => {
    if (canOthers || filters.person !== "others") return
    setParams(writeFilterParams(params, { ...filters, person: "" }), { replace: true })
  }, [canOthers, filters, params, setParams])

  const { hrefWith, hrefFor, hrefs } = useFilesHrefs(params, location.pathname)
  function setFilter(patch) {
    const cur = new URLSearchParams(window.location.search)
    setParams(writeFilterParams(cur, { ...parseFilterParams(cur), ...patch }), { replace: true })
  }
  function clearAll() {
    setText("")
    setQ("")
    setParams(writeFilterParams(params, { types: [], date: "", person: "", sort: "" }), {
      replace: true,
    })
  }
  function setSource(s) {
    const p = new URLSearchParams(params)
    p.delete("floc")
    if (s === "all") p.delete("fsrc")
    else p.set("fsrc", s)
    setParams(p, { replace: true })
  }
  function widen() {
    const p = new URLSearchParams(params)
    p.delete("floc")
    p.delete("fsrc")
    setParams(p, { replace: false })
  }
  const pendingFocus = useRef(false)
  function door(patch) {
    pendingFocus.current = true
    setFilter(patch)
  }
  useEffect(() => {
    if (!pendingFocus.current || !searching) return
    pendingFocus.current = false
    scrollerRef?.current?.scrollTo({ top: 0 })
    titleRef.current?.focus({ preventScroll: true })
  }, [searching, scrollerRef])

  const { current, crumbs, upHref } = useFilesCrumbs({
    loc,
    source,
    policy,
    cdnFolder,
    meta,
    hrefWith,
    t,
  })

  const onNavigate = useCallback(
    (item) => {
      const tk = tokenFor(item)
      if (!tk) return
      rememberMeta(tk, { name: item.name, webUrl: item.webUrl })
      if (current) rememberStep(current, { token: tk, name: item.name })
      setText("")
      setQ("")
    },
    [current, setText, setQ],
  )
  const prevToken = useRef(token)
  useEffect(() => {
    if (prevToken.current === token) return
    prevToken.current = token
    scrollerRef?.current?.scrollTo({ top: 0 })
    titleRef.current?.focus({ preventScroll: true })
  }, [token, scrollerRef])

  useEffect(() => {
    if (loc?.kind !== "site" || listing.status !== STATUS.ready || listing.items.length !== 1)
      return
    const lib = listing.items[0]
    const tk = tokenFor(lib)
    if (!tk) return
    rememberMeta(tk, { name: meta?.name || lib.name, webUrl: lib.webUrl })
    for (const c of trailFor(loc.token)) rememberStep(c, { token: tk, name: lib.name })
    navigate(hrefWith({ floc: tk }), { replace: true })
  }, [loc, listing.status, listing.items, meta, navigate, hrefWith])

  useSlashFocus(inputRef)

  const {
    preview,
    setPreview,
    mailItem,
    setMailItem,
    lightbox,
    setLightbox,
    pendingFolder,
    openItem,
    ask,
    copyLink,
    goToFolderOf,
    searchIn,
    openGroup,
    connect,
    retry,
  } = useFileActions({
    t,
    instance,
    account,
    navigate,
    hrefWith,
    hrefFor,
    onNavigate,
    setText,
    setQ,
    setNonce,
    inputRef,
  })

  const placeOf = useFilePlace({ sitesItems: sitesList.items, myRoot, t })

  const firstDay = firstDayOfWeek(locale)
  const view = results.status === "loading" && results.stale && scopeReady ? results.stale : results
  const dimmed = view !== results
  const fileHits = useMemo(
    () =>
      view.items.filter(
        (it) =>
          it.kind === "file" &&
          matchesFilters(it, filters, {
            me,
            now,
            keepFolders: false,
            personApplied: Boolean(view.personApplied),
          }),
      ),
    [view.items, view.personApplied, filters, me, now],
  )
  const folderView =
    folderHits.status === "loading" && folderHits.stale ? folderHits.stale : folderHits
  const corporateMatches = useMemo(() => {
    if (
      !hasText ||
      !(source === "all" || source === "corporate") ||
      (loc && !["corporate", "policyRoot", "cdnRoot"].includes(loc.kind))
    )
      return null
    return searchCorporate(q, {
      orgLabel: t("docs.org.title"),
      policyLabel: t("docs.policy.title"),
      imagesLabel: t("docs.corporate.title"),
    })
  }, [hasText, source, loc, q, t])
  const staticItems = useMemo(() => {
    if (!staticOnly) return null
    const pool =
      loc.kind === "cdnFolder" ? (cdnFolder?.items ?? []) : CDN_FOLDERS.flatMap((f) => f.items)
    return pool.filter(
      (it) =>
        (!hasText || matchesText(it, q)) &&
        matchesFilters(it, filters, { me, now, keepFolders: false }),
    )
  }, [staticOnly, loc, cdnFolder, hasText, q, filters, me, now])
  const facet = useMemo(
    () => (searching && !staticOnly ? facetFolders(fileHits, FILES_PAGE.resultFolders) : []),
    [searching, staticOnly, fileHits],
  )

  const active = searching
    ? results
    : home
      ? recent
      : listingLoc
        ? listing
        : loc?.kind === "sites" || (!loc && source === "sharepoint")
          ? sitesList
          : null
  const { rf, onRefresh } = useFilesRefresh({ active, nonce, setNonce, t })

  const placeholder = loc
    ? t("myfiles.search.in", { place: current?.name || "…" })
    : t(`myfiles.search.placeholder.${source}`)
  const showPerson =
    source !== "onedrive" && source !== "mail" && !staticOnly && !(loc && source === "corporate")

  const rowProps = {
    now,
    me,
    query: hasText ? q : "",
    onNavigate,
    onAsk: ask,
    onMail: setMailItem,
    onCopy: copyLink,
    onReveal: (it) => goToFolderOf(it),
    onSearchIn: searchIn,
    onOpenGroup: openGroup,
    ownDriveId: myDrive.id,
  }

  const hasListing = Boolean(listingLoc)
  const listingCounts = useMemo(
    () =>
      hasListing && listing.status === STATUS.ready ? typeCounts({ items: listing.items }) : null,
    [hasListing, listing.status, listing.items],
  )
  const counts = searching
    ? view.status === STATUS.ready
      ? view.typeCounts
      : null
    : home
      ? null
      : listingCounts
  const sortMenu = showSort ? (
    <SortMenu sort={sort} options={sortOptions} onSort={(s) => setFilter({ sort: s })} />
  ) : null

  const toolbar = (
    <FilesSearchBar
      {...{ t, text, setText, setQ, placeholder, inputRef, source, setSource }}
      {...{ filters, setFilter, showPerson, personOptions, counts }}
      busy={searching && results.status === "loading"}
      showRefresh={Boolean(active)}
      refreshing={rf.refreshing}
      onRefresh={onRefresh}
    />
  )

  const shared = {
    t,
    locale,
    now,
    rowProps,
    placeOf,
    hrefFor,
    hrefs,
    openItem,
    connect,
    retry,
    titleRef,
    pendingFolder,
    freshKeys: rf.fresh,
    sortMenu,
    onNavigate,
  }
  let body
  let canvas
  if (source === "mail") {
    canvas = "mail"
    body = <MailAttachmentsView text={q} {...{ filters, now, firstDay, nonce }} />
  } else if (source === "onenote") {
    canvas = "onenote"
    body = <OneNoteScope text={q} now={now} />
  } else if (searching) {
    canvas = "search"
    body = (
      <>
        { }
        {hasText && source === "all" && !loc && !contentFilters && <FindBands text={q} />}
        {hasText && source === "all" && !loc && !filters.person && (
          <MailMatchesBand text={q} {...{ filters, now, nonce }} onAll={() => setSource("mail")} />
        )}
        <SearchView
          {...shared}
          {...{
            q,
            hasText,
            filters,
            sort,
            results,
            view,
            dimmed,
            folderView,
            fileHits,
            corporateMatches,
            staticItems,
            facet,
            loc,
            source,
            current,
            scopeReady,
            scopeFailure,
            firstDay,
            widen,
            clearAll,
            setFilter,
            goToFolderOf,
          }}
        />
      </>
    )
  } else if (home) {
    canvas = "home"
    body = (
      <FilesHome
        {...{
          recent,
          now,
          nonce,
          firstDay,
          hrefs,
          rowProps,
          placeOf,
          openItem,
          goToFolderOf,
          pendingFolder,
          retry,
        }}
        mail={mail}
        onDoor={door}
        connectFiles={() => connect(FILES)}
        fresh={rf.fresh}
        ownDriveId={myDrive.id}
      />
    )
  } else {
    canvas = "browse"
    body = (
      <BrowseView
        {...shared}
        {...{
          loc,
          source,
          current,
          crumbs,
          upHref,
          meta,
          listing,
          sitesList,
          policy,
          policyFolder,
          cdnFolder,
          myRoot,
          spRoot,
          myDrive,
        }}
      />
    )
  }

  return (
    <div className="@container/files flex min-w-0 flex-col gap-5">
      {toolbar}
      { }
      <div
        key={canvas}
        className="min-w-0 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
      >
        {body}
      </div>
      <FilePreviewDialog item={preview} onClose={() => setPreview(null)} />
      <FileMailDialog item={mailItem} onClose={() => setMailItem(null)} />
      <ImageLightbox
        items={lightbox.items}
        activeId={lightbox.id}
        onActiveIdChange={(id) => setLightbox((l) => ({ ...l, id }))}
        onClose={() => setLightbox({ items: [], id: null })}
      />
      { }
      <div aria-hidden="true" className="h-16 [@media(pointer:coarse)]:h-20" />
    </div>
  )
}
