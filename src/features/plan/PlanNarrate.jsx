import { createElement, Suspense, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import MagicWand01Icon from "@hugeicons/core-free-icons/MagicWand01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { IconTip } from "@/components/common/IconTip"
import { BottomSheet } from "@/components/common/BottomSheet"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useLocale } from "@/hooks/useLocale"
import { widgetSlot } from "@/lib/widgetSlots"

/**
 * Planlama'nın "Anlat"ı: Takvim'in Anlat kutusu ve çipleri (yuva "calendar-narrate"; özellikler
 * birbirini içe aktarmaz). `narrate`: `{ target, kinds, onOpen }` (`PlanPage` › `create.narrate`):
 * cümleden toplantı/görev penceresi ya da izin formu dolu açılır, hiçbir şey kendiliğinden
 * kaydedilmez. Çözücü Türkçe: başka dilde düğme yok.
 */
function NarratePanel({ narrate, onDone }) {
  const slot = widgetSlot("calendar-narrate")
  if (!slot) return null
  return (
    <Suspense fallback={null}>
      {createElement(slot, {
        target: narrate.target,
        kinds: narrate.kinds,
        autoFocus: true,
        onOpen: (result) => {
          onDone()
          narrate.onOpen(result)
        },
      })}
    </Suspense>
  )
}

/**
 * Masaüstü: araç çubuğunda "Anlat" — sayfanın tek renkli ana düğmesi (ürün sahibi: Anlat birinci,
 * renkli); kutu altında açılır kartta. Dar kapta yalnız simge.
 */
export function PlanNarrateButton({ narrate, iconOnly = false }) {
  const { t, locale } = useLocale()
  const [open, setOpen] = useState(false)
  if (locale !== "tr" || !narrate) return null
  const label = t("plan.new.narrate")
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <IconTip label={t("plan.new.narrateTip")}>
          <ActionButton
            tone="prominent"
            iconOnly={iconOnly}
            className={iconOnly ? undefined : "pl-tight"}
            aria-label={label}
          >
            <HugeiconsIcon icon={MagicWand01Icon} />
            {!iconOnly && <span className="pl-tight-label">{label}</span>}
          </ActionButton>
        </IconTip>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[min(30rem,calc(100vw-2rem))] p-3"
        // Odak kartın kendisine değil yazı kutusuna (kutu tembel iner, kendisi odaklanır).
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <NarratePanel narrate={narrate} onDone={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  )
}

/** Telefon: "+" çekmecesinin ilk satırından açılan kendi çekmecesi. */
export function PlanNarrateSheet({ narrate, open, onOpenChange }) {
  const { t } = useLocale()
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={t("plan.new.narrate")} closeOnBack>
      <div className="px-1 pb-2">
        <NarratePanel narrate={narrate} onDone={() => onOpenChange(false)} />
      </div>
    </BottomSheet>
  )
}
