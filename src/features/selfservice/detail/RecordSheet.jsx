import "@/lib/i18n/selfService"
import { useEffect, useRef, useState } from "react"
import { BottomSheet } from "@/components/common/BottomSheet"
import { RecordPaper } from "@/components/record-window/RecordFrame"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { useReturnFocus } from "@/hooks/useReturnFocus"
import { onOpenChat } from "@/lib/chatBus"
import { recordKey } from "@/lib/selfServiceModel"
import { cn } from "@/lib/utils"
import { describe } from "../recordText"
import { RecordContent, RecordWindow } from "./window/RecordWindow"
import { RecordCrumb } from "./window/RecordCrumb"
import { RecordActions } from "./window/WindowBar"

export function RecordSheet({ record, facet, person, onOpenChange, onAsk }) {
  const { t, locale } = useLocale()
  const mobile = useIsMobile()
  const open = Boolean(record)
  const key = record ? recordKey(record) : "none"
  const asked = useRef(false)
  const back = useReturnFocus()
  const [lastKind, setLastKind] = useState(null)
  if (record && record.kind !== lastKind) setLastKind(record.kind)
  const wide = lastKind === "expense"
  useEffect(() => {
    if (!open) return undefined
    return onOpenChat(() => {
      asked.current = true
      onOpenChange(false)
    })
  }, [open, onOpenChange])
  const onEscapeKeyDown = (e) => e.stopPropagation()
  const onCloseAutoFocus = (event) => {
    if (asked.current) event.preventDefault()
    asked.current = false
  }
  if (mobile) {
    return (
      <BottomSheet
        open={open}
        onOpenChange={onOpenChange}
        onCloseAutoFocus={onCloseAutoFocus}
        onEscapeKeyDown={onEscapeKeyDown}
        className="max-h-[92dvh] data-[side=bottom]:h-[92dvh]"
        title={record ? <RecordCrumb record={record} /> : ""}
        description={record ? describe(record, t, locale).title : undefined}
        footer={
          record && (
            <div className="rw-foot">
              <RecordActions key={key} record={record} person={person} onAsk={onAsk} />
            </div>
          )
        }
      >
        {record && (
          <RecordPaper className="rw-sheet--flat">
            <RecordContent key={key} record={record} facet={facet} person={person} />
          </RecordPaper>
        )}
      </BottomSheet>
    )
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={back.onOpenAutoFocus}
        onCloseAutoFocus={(e) => {
          onCloseAutoFocus(e)
          back.onCloseAutoFocus(e)
        }}
        onEscapeKeyDown={onEscapeKeyDown}
        data-layout={wide ? "wide" : "narrow"}
        data-draft={record?.draft ? "" : undefined}
        className={cn(
          "flex max-h-[88dvh] w-[calc(100vw-2rem)] max-w-none flex-col gap-0 overflow-hidden p-0 sm:max-h-[88dvh] sm:pb-0",
          "rw-window",
        )}
      >
        <DialogTitle className="sr-only">
          {record ? describe(record, t, locale).title : ""}
        </DialogTitle>
        <DialogDescription className="sr-only">{t("selfService.detail.aria")}</DialogDescription>
        {record && (
          <RecordWindow
            facet={facet}
            key={key}
            record={record}
            person={person}
            onAsk={onAsk}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

export function RecordPane({ record, person, onAsk, bodyClass, footClass }) {
  const key = recordKey(record)
  return (
    <>
      { }
      <div className={bodyClass} tabIndex={0}>
        <RecordPaper className="rw-sheet--flat">
          <RecordContent key={key} record={record} person={person} />
        </RecordPaper>
      </div>
      <div className={cn("rw-foot", footClass)}>
        <RecordActions key={key} record={record} person={person} onAsk={onAsk} />
      </div>
    </>
  )
}
