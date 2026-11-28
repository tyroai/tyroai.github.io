import { useEffect, useRef } from "react"
import { TextTabs } from "@/components/common/TextTabs"
import { useLocale } from "@/hooks/useLocale"
import { Segmented, SearchInput } from "./primitives"
import { countFor } from "./rows"
import { VIEWS } from "./securityModel"

const EDITABLE = "input, textarea, select, [contenteditable=''], [contenteditable='true']"

/** `/` sayfa aramasını odaklar: yazı alanında değilken ve değiştirici tuş yokken. */
function useSlashFocus(boxRef) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof Element && e.target.closest(EDITABLE)) return
      const input = boxRef.current?.querySelector("input")
      if (!input) return
      e.preventDefault()
      input.focus()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [boxRef])
}

/** Dört mercek tyro'nun sekme şeridinde: altı çizili metin sekmeleri, sayı rozetiyle. */
export function LensTabs({ audit, view, onView, compact = false }) {
  const { t } = useLocale()
  return (
    <TextTabs
      kind="tabs"
      rail
      size={compact ? "md" : "lg"}
      label={t("security.views.aria")}
      idPrefix="security-tab"
      controls="security-panel"
      className="shrink-0 [@media(pointer:coarse)]:[&>button]:min-w-11"
      options={VIEWS.map((v) => ({ value: v.id, label: t(v.labelKey), count: compact ? null : countFor(audit, v.id) }))}
      value={view}
      onChange={onView}
    />
  )
}

/** Merceğin araç çubuğu (tyro'nun Kullanıcılar araç çubuğu): arama (`/`) + sıralama. */
export function Toolbar({ view, query, onQuery, sort, onSort }) {
  const { t } = useLocale()
  const boxRef = useRef(null)
  useSlashFocus(boxRef)
  return (
    <div ref={boxRef} className="flex shrink-0 flex-wrap items-center gap-2">
      <SearchInput
        value={query}
        onChange={onQuery}
        placeholder={t(`security.search.${view}`)}
        className="min-w-[12rem] @[560px]/sec:max-w-72"
      />
      <Segmented
        label={t("security.sort.aria")}
        value={sort}
        onChange={onSort}
        options={["natural", "coverage"].map((m) => ({ value: m, label: t(`security.sort.${m}`) }))}
      />
    </div>
  )
}
