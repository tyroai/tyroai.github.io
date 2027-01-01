import { HugeiconsIcon } from "@hugeicons/react"
import UnfoldMoreIcon from "@hugeicons/core-free-icons/UnfoldMoreIcon"
import { Field } from "@/cbot/ui"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useLocale } from "@/hooks/useLocale"
import { TOP_COUNTRIES } from "./countryLogic"
import { REGIONS } from "./countryNames"

const K = "cbot.exportSales.countries"

export function CountryPicker({ rows, value, shown, onChange }) {
  const { t } = useLocale()
  const custom = value instanceof Set
  const label = custom ? t(`${K}.pick.count`, { n: shown.size }) : t(`${K}.pick.${value}`, { n: TOP_COUNTRIES })
  const flip = (codes, on) => {
    const next = new Set(shown)
    for (const code of codes) {
      if (on) next.add(code)
      else next.delete(code)
    }
    onChange(next.size ? next : "top")
  }
  return (
    <Field label={t(`${K}.pick.label`)}>
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" className="cbot-pick" aria-label={`${t(`${K}.pick.label`)}: ${label}`}>
            {label}
            <HugeiconsIcon icon={UnfoldMoreIcon} size={14} strokeWidth={2} aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" size="sm" className="p-1">
          <Command className="p-0">
            <CommandInput placeholder={t(`${K}.pick.search`)} className="no-ios-zoom" />
            <CommandList>
              <CommandEmpty>{t(`${K}.pick.empty`)}</CommandEmpty>
              <CommandGroup>
                {["top", "all"].map((v) => {
                  const text = t(`${K}.pick.${v}`, { n: TOP_COUNTRIES })
                  return (
                    <CommandItem key={v} value={`preset-${v}`} keywords={[text]} data-checked={value === v} aria-checked={value === v} onSelect={() => onChange(v)}>
                      <b>{text}</b>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
              {REGIONS.map((id) => {
                const members = rows.filter((r) => r.region === id)
                if (!members.length) return null
                const codes = members.map((r) => r.code)
                const whole = codes.every((c) => shown.has(c))
                const region = t(`${K}.region.${id}`)
                return (
                  <CommandGroup key={id} heading={region}>
                    <CommandItem value={`region-${id}`} keywords={[region]} data-checked={whole} aria-checked={whole} onSelect={() => flip(codes, !whole)}>
                      <b>{t(`${K}.pick.region`)}</b>
                    </CommandItem>
                    {members.map((r) => (
                      <CommandItem key={r.code} value={String(r.code)} keywords={[r.name]} data-checked={shown.has(r.code)} aria-checked={shown.has(r.code)} onSelect={() => flip([r.code], !shown.has(r.code))}>
                        {r.name}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )
              })}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </Field>
  )
}
