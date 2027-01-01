import { useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { RefreshButton } from "@/components/common/RefreshButton"
import { useIsMobile } from "@/hooks/use-mobile"
import { useCompanyDirectory } from "@/hooks/useCompanyDirectory"
import { useLocale } from "@/hooks/useLocale"
import { lastQuery, rememberQuery } from "@/lib/filesNav"
import { withScope } from "@/lib/findScope"
import { SearchBox, SourceTrack } from "../files/FilesToolbar"
import { useSlashFocus } from "../files/useSlashFocus"
import { OfficesView } from "./OfficesView"
import { PeopleView } from "./PeopleView"

export function FindVertical({ vertical, now }) {
  const { t } = useLocale()
  const phone = useIsMobile()
  const dir = useCompanyDirectory()
  const [params, setParams] = useSearchParams()
  const [text, setText] = useState(() => lastQuery())
  const org = params.get("forg")
  const [seenOrg, setSeenOrg] = useState(org)
  if (org !== seenOrg) {
    setSeenOrg(org)
    if (org && text) setText("")
  }
  const inputRef = useRef(null)
  const titleRef = useRef(null)
  useSlashFocus(inputRef)

  const change = (value) => {
    setText(value)
    rememberQuery(value)
  }
  return (
    <div className="@container/files flex min-w-0 flex-col gap-5">
      <div className="flex min-w-0 flex-col gap-3">
        <div role="search" aria-label={t("myfiles.search.label")} className="files-search-row">
          <SearchBox
            value={text}
            onChange={change}
            placeholder={t(`myfiles.search.placeholder.${vertical}`)}
            inputRef={inputRef}
          />
          {dir.status === "ready" && (
            <RefreshButton
              iconOnly={phone}
              label={t("myfiles.refresh")}
              busy={dir.refreshing}
              onRefresh={dir.retry}
            />
          )}
        </div>
        <SourceTrack
          value={vertical}
          onChange={(s) => setParams(withScope(params, s), { replace: true })}
        />
      </div>
      <div
        key={vertical}
        className="min-w-0 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
      >
        {vertical === "people" ? (
          <PeopleView text={text} titleRef={titleRef} />
        ) : (
          <OfficesView text={text} now={now} titleRef={titleRef} />
        )}
      </div>
      { }
      <div aria-hidden="true" className="h-16 [@media(pointer:coarse)]:h-20" />
    </div>
  )
}
