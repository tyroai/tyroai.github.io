import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import InformationCircleIcon from "@hugeicons/core-free-icons/InformationCircleIcon"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { RichTooltip } from "@/freight/components/common/RichTooltip"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { RING } from "./primitives"

export function EditGroup({ title, note, info, children }) {
  const { t, locale } = useLocale()
  return (
    <section>
      <div className="mb-2 flex items-center gap-1 px-1">
        <h3 lang={locale} className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          {title}
        </h3>
        {info && (
          <RichTooltip icon={InformationCircleIcon} title={info.title} lead={info.lead} rows={info.rows} side="bottom" align="start" width={340}>
            <button
              type="button"
              aria-label={t("security.edit.infoAria")}
              className={cn("grid size-6 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground [@media(pointer:coarse)]:size-9", RING)}
            >
              <HugeiconsIcon icon={InformationCircleIcon} size={14} strokeWidth={1.9} />
            </button>
          </RichTooltip>
        )}
      </div>
      <div className="divide-y divide-border/60 overflow-hidden rounded-2xl bg-muted/40 dark:bg-white/[0.04]">{children}</div>
      {note && <p className="mt-2 px-1 text-[0.75rem] leading-snug text-muted-foreground">{note}</p>}
    </section>
  )
}

export function Switch({ checked, disabled, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      data-press="none"
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors duration-150 disabled:opacity-45",
        checked ? "bg-brand" : "bg-foreground/[0.14]",
        RING,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform duration-150 ease-out",
          checked ? "translate-x-[1.125rem]" : "translate-x-0.5",
        )}
      />
    </button>
  )
}

export function SwitchRow({ label, hint, checked, disabled, onChange }) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-3 px-3.5 py-2.5",
        disabled && "cursor-not-allowed",
      )}
    >
      <span className={cn("min-w-0 flex-1", disabled && "opacity-55")}>
        <span className="block text-[0.8125rem] font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-[0.75rem] leading-snug text-muted-foreground">{hint}</span>}
      </span>
      <Switch checked={checked} disabled={disabled} onChange={onChange} label={label} />
    </label>
  )
}

export function PickRow({ label, options, value, onChange, disabled }) {
  const { t } = useLocale()
  const [open, setOpen] = useState(false)
  const toggle = (opt) =>
    onChange(value.includes(opt) ? value.filter((x) => x !== opt) : options.filter((o) => o === opt || value.includes(o)))
  return (
    <div className={cn("px-3.5 py-1.5", disabled && "opacity-55")}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            data-press="none"
            className={cn("flex min-h-9 w-full items-center gap-2 text-start disabled:cursor-not-allowed [@media(pointer:coarse)]:min-h-11", RING)}
          >
            <span className="min-w-0 flex-1 text-[0.8125rem] font-medium">{label}</span>
            <span className="text-[0.75rem] tabular-nums text-muted-foreground">
              {t("security.edit.pickCount", { n: value.length, total: options.length })}
            </span>
            <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} className="text-muted-foreground/70" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="p-0">
          <Command>
            <CommandInput placeholder={t("security.edit.search")} />
            <CommandList className="max-h-64">
              <CommandEmpty>{t("security.edit.noMatch")}</CommandEmpty>
              {options.map((opt) => (
                <CommandItem key={opt} value={opt} onSelect={() => toggle(opt)} className="gap-2">
                  <Checkbox checked={value.includes(opt)} tabIndex={-1} className="pointer-events-none" />
                  <span className="truncate">{opt}</span>
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pb-1.5 pt-0.5">
          {value.map((v) => (
            <span key={v} className="inline-flex max-w-full items-center gap-0.5 rounded-full bg-background py-0.5 ps-2.5 pe-0.5 text-[0.75rem] ring-1 ring-foreground/[0.08]">
              <span className="truncate">{v}</span>
              <button
                type="button"
                disabled={disabled}
                aria-label={`${t("security.edit.removeItem")}: ${v}`}
                onClick={() => toggle(v)}
                className={cn("grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-foreground/[0.08] hover:text-foreground", RING)}
              >
                <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
