import { FILES_PAGE } from "@/lib/filesPolicy"
import { ActiveChips, FilterButton } from "./FilesFilter"
import { RefreshButton } from "@/components/common/RefreshButton"
import { useIsMobile } from "@/hooks/use-mobile"
import { SearchBox, SourceTrack } from "./FilesToolbar"

const NO_FILTERS = { types: [], date: "", person: "" }

export function FilesSearchBar({
  t,
  text,
  setText,
  setQ,
  placeholder,
  inputRef,
  busy,
  filters,
  setFilter,
  showPerson,
  personOptions,
  counts,
  showRefresh,
  refreshing,
  onRefresh,
  source,
  setSource,
}) {
  const phone = useIsMobile()
  const clearFilters = () => setFilter(NO_FILTERS)
  const noFilters = source === "onenote"
  return (
    <div className="flex min-w-0 flex-col gap-3">
      { }
      <div role="search" aria-label={t("myfiles.search.label")} className="files-search-row">
        <SearchBox
          value={text}
          onChange={setText}
          onSubmit={() => setQ(text.trim())}
          placeholder={placeholder}
          inputRef={inputRef}
          busy={busy}
        />
        { }
        {!noFilters && (
          <FilterButton
            filters={filters}
            onFilter={setFilter}
            onClearAll={clearFilters}
            showPerson={showPerson}
            personOptions={personOptions}
            typeCounts={counts}
          />
        )}
        {showRefresh && (
          <RefreshButton
            iconOnly={phone}
            label={t("myfiles.refresh")}
            busy={refreshing}
            onRefresh={onRefresh}
          />
        )}
      </div>
      <SourceTrack value={source} onChange={setSource} />
      {!noFilters && (
        <ActiveChips filters={filters} onFilter={setFilter} onClearAll={clearFilters} />
      )}
      {text.trim().length > 0 && text.trim().length < FILES_PAGE.minQuery && (
        <p className="px-1 text-[0.75rem] text-muted-foreground">{t("files.searchShort")}</p>
      )}
    </div>
  )
}
