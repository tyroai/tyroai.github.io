import { useMemo, useRef, useState } from "react"
import { ActionButton } from "@/components/common/ActionButton"
import { BottomSheet } from "@/components/common/BottomSheet"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { useReturnFocus } from "@/hooks/useReturnFocus"
import { useReport } from "../ReportContext"
import { activeCount, facetsOf, NO_FILTER } from "../lib/filters"
import { periodOfDays } from "../lib/period"
import { FilterBody } from "./FilterBody"

/**
 * Filtre: sağdan panel, telefonda çekmece. Seçimler taslakta; sayılar seçtikçe değişir ve alttaki
 * düğme kaç talep kalacağını söyler. Aynı başlıkta "ya da", başlıklar arasında "ve".
 */
export function FilterPanel({ open, onClose, filters, onApply, range }) {
  const { t, doc, words } = useReport()
  const phone = useIsMobile()
  const back = useReturnFocus()
  const start = useRef(null)
  const [draft, setDraft] = useState(filters)
  const [was, setWas] = useState(open)
  if (open !== was) {
    setWas(open)
    if (open) setDraft(filters)
  }
  const facets = useMemo(() => open && facetsOf(doc, range, draft), [open, doc, range, draft])
  const [seen, setSeen] = useState(facets)
  if (facets && facets !== seen) setSeen(facets)
  const focusStart = (e) => {
    e.preventDefault()
    start.current?.focus({ preventScroll: true })
  }
  const body = seen && (
    <div ref={start} tabIndex={-1} className="trp-root trp-filter outline-none">
      <FilterBody
        draft={draft}
        setDraft={setDraft}
        counts={seen.counts}
        period={words.periodName(doc.base, periodOfDays(doc.base, doc.today, range.from, range.to))}
      />
    </div>
  )
  const foot = (
    <div className="trp-filter-foot">
      <ActionButton
        tone="plain"
        size="page"
        disabled={!activeCount(draft)}
        onClick={() => setDraft(NO_FILTER)}
      >
        {t("tibotReport.filter.clear")}
      </ActionButton>
      <ActionButton
        tone="prominent"
        size="page"
        disabled={!seen?.total}
        onClick={() => {
          onApply(draft)
          onClose()
        }}
      >
        {seen?.total
          ? t("tibotReport.filter.show", { n: words.num(seen.total) })
          : t("tibotReport.empty")}
      </ActionButton>
    </div>
  )
  const change = (next) => !next && onClose()
  const title = t("tibotReport.filter")
  if (phone)
    return (
      <BottomSheet
        open={open}
        onOpenChange={change}
        title={title}
        closeOnBack
        onOpenAutoFocus={focusStart}
        footer={foot}
      >
        {body}
      </BottomSheet>
    )
  return (
    <Sheet open={open} onOpenChange={change}>
      <SheetContent
        side="right"
        onOpenAutoFocus={(e) => {
          back.onOpenAutoFocus()
          focusStart(e)
        }}
        onCloseAutoFocus={back.onCloseAutoFocus}
        className="flex w-full flex-col gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[30rem]"
      >
        <SheetTitle className="trp-sheet-title">{title}</SheetTitle>
        <SheetDescription className="sr-only">{t("tibotReport.filter.about")}</SheetDescription>
        <div className="trp-sheet-body">{body}</div>
        {foot}
      </SheetContent>
    </Sheet>
  )
}
