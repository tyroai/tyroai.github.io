import { HugeiconsIcon } from "@hugeicons/react";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { useLocale } from "@/hooks/useLocale";
import type { PeriodKey } from "@/freight/lib/dashboard/periods";
import type { ProjectFilterState } from "@/freight/lib/filters/projectFilters";

type SetField = {
  [K in keyof ProjectFilterState]: ProjectFilterState[K] extends Set<string> ? K : never;
}[keyof ProjectFilterState];

/** Çipe dönüşen çoklu seçimler ve Filtre penceresindeki adları. */
const FIELDS: Array<[SetField, string]> = [
  ["segments", "filter.segment"],
  ["voyageStatuses", "filter.voyageStatus"],
  ["voyageTypes", "filter.voyageType"],
  ["statuses", "filter.status"],
  ["groups", "filter.group"],
  ["mainTraders", "filter.mainTrader"],
  ["traders", "filter.trader"],
  ["companies", "filter.company"],
  ["incoterms", "filter.incoterm"],
  ["vessels", "filter.vessel"],
  ["suppliers", "filter.supplier"],
  ["buyers", "filter.buyer"],
  ["loadingPorts", "filter.loadingPort"],
  ["dischargePorts", "filter.dischargePort"],
  ["projectNos", "filter.projectNo"],
];

interface ActiveFilterChipsProps {
  filters: ProjectFilterState;
  onChange: (next: ProjectFilterState) => void;
  /** Sayfanın varsayılan dönemi: ondan farklıysa dönem de çip olur. */
  periodDefault: PeriodKey;
}

/**
 * Etkin süzgeçler, Filtre'yi açmadan görünsün ve tek tıkla kalksın diye
 * çip olarak. Rozet yalnız "kaç süzgeç var" diyordu, neyin süzüldüğünü değil.
 */
export function ActiveFilterChips({ filters, onChange, periodDefault }: ActiveFilterChipsProps) {
  const { t } = useLocale();
  const accent = useBrandAccent();

  const chips: Array<{ key: string; label: string; clear: () => void }> = [];
  if (filters.period !== periodDefault) {
    chips.push({
      key: "period",
      label: `${t("filter.period")}: ${t(`filter.period.${filters.period}`)}`,
      clear: () => onChange({ ...filters, period: periodDefault, fyKey: null }),
    });
  }
  for (const [field, labelKey] of FIELDS) {
    const values = [...(filters[field] ?? [])];
    if (values.length === 0) continue;
    const more = values.length > 1 ? ` +${values.length - 1}` : "";
    chips.push({
      key: field,
      label: `${t(labelKey)}: ${values[0]}${more}`,
      clear: () => onChange({ ...filters, [field]: new Set<string>() }),
    });
  }
  if (chips.length === 0) return null;

  return (
    <div className="hidden min-w-0 flex-wrap items-center gap-1.5 sm:flex">
      {chips.map((c) => (
        <span
          key={c.key}
          className="inline-flex h-7 max-w-[16rem] items-center gap-1 rounded-full pl-2.5 pr-1 text-[0.75rem] font-semibold"
          style={{ backgroundColor: accent.tint, color: accent.solid }}
        >
          <span className="truncate">{c.label}</span>
          <button
            type="button"
            onClick={c.clear}
            aria-label={t("filter.chip.remove", { name: c.label })}
            className="grid size-5 shrink-0 place-items-center rounded-full transition-colors hover:bg-foreground/[0.08]"
          >
            <HugeiconsIcon icon={Cancel01Icon} className="size-3" strokeWidth={2.4} />
          </button>
        </span>
      ))}
    </div>
  );
}
