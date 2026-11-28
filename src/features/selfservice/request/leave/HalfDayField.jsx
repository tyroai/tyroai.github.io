import { useMemo, useRef } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import SunriseIcon from "@hugeicons/core-free-icons/SunriseIcon"
import SunsetIcon from "@hugeicons/core-free-icons/SunsetIcon"
import { useFits } from "@/hooks/useFits"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { HeadPicker } from "../expense/head/HeadPicker"
import { FieldTile } from "../field/FieldTile"
import { fieldState } from "../field/fieldState"
import { IconTile } from "../field/IconTile"
import { capFirst } from "../formUi"

// Boş değer tam gündür (kayda girmez); "am" / "pm" şablonun yarım gün alanı.
// `short`: dar kapta karonun değeri (yarım karoya "Öğleden sonra" sığmıyor); listede tam ad.
const CHOICES = [
  { value: "full", icon: Calendar03Icon, key: "selfService.leave.fullDay" },
  { value: "am", icon: SunriseIcon, key: "myspace.half.am", short: "selfService.leave.amShort" },
  { value: "pm", icon: SunsetIcon, key: "myspace.half.pm", short: "selfService.leave.pmShort" },
]

/**
 * İzinde süre karosu, türün yanında: tam gün · öğleden önce · öğleden sonra (ERP'nin yarım gün
 * alanları). Tür karosunun aynısı — basınca ikonlu liste. Tam ad karoya sığmazsa (ölçülür) karo
 * kısaltmayı yazar ("Ö.S."); listede tam ad. Gizli kopya yerine ölçü: erişilebilir ad ekranda
 * görünenle aynı kalsın. Yarım gün seçilince çağıran aralığı tek güne indirir;
 * aralık uzayınca yarım günü siler.
 */
export function HalfDayField({ idBase, value, onPick }) {
  const { t, locale } = useLocale()
  const options = useMemo(
    () =>
      CHOICES.map((c) => ({
        value: c.value,
        label: capFirst(t(c.key), locale),
        icon: <IconTile icon={c.icon} size="sm" />,
      })),
    [t, locale],
  )
  const boxRef = useRef(null)
  const ghostRef = useRef(null)
  const id = `${idBase}-half`
  const current = value === "am" || value === "pm" ? value : "full"
  const choice = CHOICES.find((c) => c.value === current)
  const full = capFirst(t(choice.key), locale)
  const fits = useFits(boxRef, ghostRef, full)
  const shown = choice.short && !fits ? t(choice.short) : full
  return (
    <div ref={boxRef} className="relative min-w-0">
      {/* Ölçü kopyası: değerin yazısı + karonun ikon, boşluk ve ok payı (~100 px). */}
      <span
        ref={ghostRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute start-0 top-0 h-0 w-0 overflow-hidden whitespace-nowrap ps-[6.5rem] text-[0.9375rem] font-semibold tracking-[-0.005em] pointer-coarse:text-[0.875rem]"
      >
        {full}
      </span>
      <HeadPicker
        labelId={`${id}-label`}
        options={options}
        value={current}
        onPick={(v) => onPick(v === "full" ? undefined : v)}
        className="w-[max(var(--radix-popover-trigger-width),14rem)]"
      >
        {(open) => (
          <FieldTile
            id={id}
            icon={choice.icon}
            swap={current}
            label={capFirst(t("selfService.leave.dayPart"), locale)}
            labelId={`${id}-label`}
            value={shown}
            valueId={`${id}-value`}
            state={fieldState({ filled: true })}
            open={open}
            aria-labelledby={`${id}-label ${id}-value`}
            trailing={
              <HugeiconsIcon
                icon={ArrowDown01Icon}
                aria-hidden="true"
                strokeWidth={2}
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
                  open && "rotate-180",
                )}
              />
            }
          />
        )}
      </HeadPicker>
    </div>
  )
}
