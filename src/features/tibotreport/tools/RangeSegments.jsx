import { useRef, useState } from "react"
import CalendarRangeIcon from "@hugeicons/core-free-icons/CalendarRangeIcon"
import { BottomSheet } from "@/components/common/BottomSheet"
import { SegmentedControl } from "@/components/common/SegmentedControl"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { useIsMobile } from "@/hooks/use-mobile"
import { useReport } from "../ReportContext"

const CUSTOM = "custom"

/**
 * Sabit seçenekler ve sonunda takvim. `value` sabitlerden biri değilse takvim seçilidir; ona yeniden
 * basınca panel açılıp kapanır. Panel telefonda çekmece. `panel(close)`: takvimin içi.
 */
export function RangeSegments({
  label,
  value,
  options,
  onChange,
  customLabel,
  title,
  align,
  panel,
}) {
  const { t } = useReport()
  const phone = useIsMobile()
  const [open, setOpen] = useState(false)
  const bar = useRef(null)
  const toggle = () => setOpen((v) => !v)
  const heading = title ?? t("tibotReport.pickRange")
  const segment = (
    <SegmentedControl
      label={label}
      value={options.some((o) => o.value === value) ? value : CUSTOM}
      onChange={(v) => {
        if (v === CUSTOM) return toggle()
        setOpen(false)
        onChange(v)
      }}
      onReselect={(v) => v === CUSTOM && toggle()}
      options={[
        ...options,
        {
          value: CUSTOM,
          icon: CalendarRangeIcon,
          label: customLabel ?? t("tibotReport.pickRange"),
        },
      ]}
    />
  )
  const body = <div key={open ? "open" : "closed"}>{panel(() => setOpen(false))}</div>
  if (phone)
    return (
      <div className="trp-period">
        {segment}
        <BottomSheet open={open} onOpenChange={setOpen} title={heading} closeOnBack>
          <div className="trp-root">{body}</div>
        </BottomSheet>
      </div>
    )
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div ref={bar} className="trp-period">
          {segment}
        </div>
      </PopoverAnchor>
      <PopoverContent
        align={align ?? "end"}
        aria-label={heading}
        className="w-auto p-4"
        // Çubuğun kendi düğmesi aç/kapa yapar; dışarı basış sayılırsa kapanıp yeniden açılırdı.
        onInteractOutside={(e) => bar.current?.contains(e.target) && e.preventDefault()}
      >
        <div className="trp-root trp-range-box">{body}</div>
      </PopoverContent>
    </Popover>
  )
}
