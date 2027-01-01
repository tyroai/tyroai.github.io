import { useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { BottomSheet } from "@/components/common/BottomSheet"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { useBackToClose } from "@/hooks/useBackToClose"
import { useIsMobile } from "@/hooks/use-mobile"
import { useReturnFocus } from "@/hooks/useReturnFocus"
import { DetailBody } from "./DetailBody"
import { useReport } from "./ReportContext"

/**
 * Ayrıntı: geniş ekranda sağdan panel, telefonda alttan çekmece. `trail` basılanların yolu —
 * panelin içinden başka bir satıra basınca derine inilir, Geri bir önceki ayrıntıya döner.
 */
export function DetailSheet({ trail, onBack, onClose, model, filters }) {
  const { t, doc, words } = useReport()
  const phone = useIsMobile()
  // Kapanırken içerik kaybolmasın: son ayrıntı hareket bitene kadar çizili kalır.
  const [last, setLast] = useState(null)
  const pick = trail.at(-1) ?? null
  if (pick && pick !== last) setLast(pick)
  const shown = pick ?? last
  const start = useRef(null)
  const back = useReturnFocus()
  // Odak içeriğin başına: ilk çubuğa düşseydi balonu kendiliğinden açılırdı.
  const focusStart = (e) => {
    e.preventDefault()
    start.current?.focus({ preventScroll: true })
  }
  const title = shown ? words.fullName(doc, shown) : ""
  // Geri tuşu bir ayrıntı yukarı çıkar, en üstte paneli kapatır.
  const goBack = () => {
    if (trail.length < 2) return onClose()
    onBack()
    return false
  }
  useBackToClose(Boolean(pick) && !phone, goBack)
  const body = shown && (
    <>
      {trail.length > 1 && (
        <ActionButton tone="soft" size="inline" className="trp-back" onClick={onBack}>
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} aria-hidden="true" />
          {t("tibotReport.back")}
        </ActionButton>
      )}
      <DetailBody pick={shown} model={model} filters={filters} />
    </>
  )
  const change = (open) => !open && onClose()
  if (phone)
    return (
      <BottomSheet
        open={Boolean(pick)}
        onOpenChange={change}
        title={title}
        closeOnBack={goBack}
        onOpenAutoFocus={focusStart}
      >
        <div ref={start} tabIndex={-1} className="trp-root outline-none">
          {body}
        </div>
      </BottomSheet>
    )
  return (
    <Sheet open={Boolean(pick)} onOpenChange={change}>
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
        <SheetDescription className="sr-only">{t("tibotReport.detail")}</SheetDescription>
        <div
          key={trail.length}
          ref={start}
          tabIndex={-1}
          className="trp-root trp-sheet-body outline-none"
        >
          {body}
        </div>
      </SheetContent>
    </Sheet>
  )
}
