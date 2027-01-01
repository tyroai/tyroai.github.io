import { useMemo } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Sorting05Icon from "@hugeicons/core-free-icons/Sorting05Icon"
import { RefreshButton } from "@/components/common/RefreshButton"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { ExpandingSearch } from "../board/ExpandingSearch"
import { CHIP, CHIP_OFF, CHIP_ON, GHOST, ICON } from "../chips"
import { KIND_TONE } from "./kindLook"
import { countByKind } from "@/lib/approvals/model"

/**
 * Onaylarım'ın araç çubuğu — Self Servis kayıt sekmelerinin düzeni: SOLDA tür çipleri
 * (Tümü · İzin · Masraf · İş avansı · Rol talebi, sayılarıyla; noktada türün tonu), SAĞDA Yenile,
 * sıralama ve arama. Telefonda çipler kayan şerit.
 */
export function ApprovalsToolbar({
  items,
  returned = 0,
  hideReturned = false,
  onHideReturned,
  filters,
  onFilters,
  order,
  onOrder,
  onRefresh,
  busy,
}) {
  const { t } = useLocale()
  const kinds = useMemo(() => countByKind(items), [items])
  const value = filters.kind ?? "all"
  const chips = [{ kind: "all", count: items.length }, ...kinds]
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="group"
        aria-label={t("approvals.filter.label")}
        className="flex min-w-0 gap-0.5 overflow-x-auto [mask-image:linear-gradient(to_right,#000_calc(100%-1rem),transparent)] [scrollbar-width:none] pe-4 @[40rem]/ss:flex-wrap @[40rem]/ss:overflow-visible @[40rem]/ss:pe-0 @[40rem]/ss:[mask-image:none]"
      >
        {chips.map((c) => {
          const on = c.kind === value
          return (
            <button
              key={c.kind}
              type="button"
              aria-pressed={on}
              onClick={() => onFilters({ ...filters, kind: c.kind })}
              className={cn(CHIP, on ? CHIP_ON : CHIP_OFF)}
            >
              {c.kind !== "all" && (
                <span
                  aria-hidden="true"
                  className="size-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: `var(--tone-${KIND_TONE[c.kind]})` }}
                />
              )}
              {t(`approvals.kind.${c.kind}`)}
              <span className="text-[0.75rem] font-normal tabular-nums text-muted-foreground">
                {c.count}
              </span>
            </button>
          )
        })}
      </div>
      <div className="flex min-w-0 flex-1 basis-40 items-center justify-end gap-2">
        {returned > 0 && (
          <label className="flex min-h-9 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-2 text-[0.8125rem] text-muted-foreground pointer-coarse:min-h-11">
            <Checkbox
              checked={hideReturned}
              onCheckedChange={(v) => onHideReturned?.(v === true)}
            />
            <span className="whitespace-nowrap">
              {t("approvals.filter.returned")}
              <span className="ms-1 tabular-nums">{returned}</span>
            </span>
          </label>
        )}
        <RefreshButton onRefresh={onRefresh} busy={busy} iconOnly label={t("approvals.refresh")} />
        <SortMenu order={order} onOrder={onOrder} />
        <ExpandingSearch
          value={filters.query ?? ""}
          onChange={(q) => onFilters({ ...filters, query: q })}
          label={t("approvals.search")}
          placeholder={t("approvals.search")}
          className="ss-search flex-1 basis-40 @[40rem]/ss:basis-56"
        />
      </div>
    </div>
  )
}

/** Sıralama: en eski önce (bekleyeni öne alır, varsayılan) · en yeni önce. */
function SortMenu({ order, onOrder }) {
  const { t } = useLocale()
  const label = t("approvals.sort.label")
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${t(`approvals.sort.${order}`)}`}
          title={label}
          className={cn(GHOST, ICON)}
        >
          <HugeiconsIcon icon={Sorting05Icon} aria-hidden="true" strokeWidth={1.9} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={order} onValueChange={onOrder}>
          {["oldest", "newest"].map((key) => (
            <DropdownMenuRadioItem key={key} value={key} className="pointer-coarse:min-h-11">
              {t(`approvals.sort.${key}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
