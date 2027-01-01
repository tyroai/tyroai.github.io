import { useEffect, useRef, useState } from "react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { STATE_TONE } from "@/cbot/lib/schedule/status"
import { useLocale } from "@/hooks/useLocale"
import { DataStatusPanel } from "./DataStatusPanel"
import { useDataStatus } from "./useDataStatus"
import "@/cbot/ui/tokens.css"
import "./dataStatus.css"

const CLOSE_DELAY = 140

export function DataStatusButton({ placement = "page", focusId, children = null }) {
  const { t } = useLocale()
  const { status, rows, worst } = useDataStatus()
  const [open, setOpen] = useState(false)
  const timer = useRef(null)
  const pointer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const enter = (e) => {
    if (e.pointerType !== "mouse") return
    clearTimeout(timer.current)
    setOpen(true)
  }
  const leave = (e) => {
    if (e.pointerType !== "mouse") return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(false), CLOSE_DELAY)
  }

  const tone = worst ? STATE_TONE[worst] : "none"
  const state = worst ? t(`cbot.ds.state.${worst}`) : t("cbot.ds.loading")

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="cbot-root cbot-ds-btn"
          data-tone={tone}
          data-place={placement}
          aria-label={t("cbot.ds.buttonLabel", { state })}
          onPointerEnter={enter}
          onPointerLeave={leave}
          onPointerDown={(e) => {
            pointer.current = e.pointerType
          }}
          onClick={(e) => {
            if (pointer.current === "mouse" && open) e.preventDefault()
            pointer.current = null
          }}
        >
          <span className="cbot-ds-dot" data-tone={tone} aria-hidden="true" />
          <span className="cbot-ds-label">{t("cbot.ds.button")}</span>
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent
        size="xl"
        side="bottom"
        align="end"
        className="cbot-root"
        onPointerEnter={enter}
        onPointerLeave={leave}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DataStatusPanel status={status} rows={rows} focusId={focusId} />
      </PopoverContent>
    </Popover>
  )
}
