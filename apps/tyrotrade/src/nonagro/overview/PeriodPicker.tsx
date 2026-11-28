import * as React from "react";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon";
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import { getCurrentFyKey, lastNFinancialYears } from "@/freight/lib/dashboard/financialPeriod";
import type { PeriodKey } from "@/freight/lib/dashboard/periods";
import { useEoLocale as useLocale } from "./strings";

const PERIODS: PeriodKey[] = ["fy", "monthly", "quarterly", "yearly", "all"];

/**
 * Dönem seçici. Bu sayfada kapsam sabittir (TRD-FTB portföyü, açık projeler) ve kişinin tek
 * düğmesi dönemdir; o yüzden gelişmiş süzgecin tamamı yerine yalnız dönem ve mali yıl sunulur.
 * Aynı süzgeç durumuna yazar (`vm.setFilters`): rakamlar E.M Bakış'la aynı kalır.
 */
export function PeriodPicker({ vm }: { vm: EmOverviewModel }) {
  const { t } = useLocale();
  const [open, setOpen] = React.useState(false);
  const years = React.useMemo(() => lastNFinancialYears(new Date(), 3), []);
  const { period, fyKey } = vm.filters;
  const pick = (next: PeriodKey, year?: string) => {
    vm.setFilters((f) => ({ ...f, period: next, fyKey: next === "fy" ? (year ?? f.fyKey ?? getCurrentFyKey()) : f.fyKey }));
    if (next !== "fy" || year) setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className="eo-ghost" aria-label={t("eo.period.aria")}>
          <HugeiconsIcon icon={Calendar03Icon} size={14} strokeWidth={2} aria-hidden="true" />
          {period === "fy" ? vm.selectedFy.label : t(`filter.period.${period}`)}
          <HugeiconsIcon icon={ArrowDown01Icon} size={14} strokeWidth={2} aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} size="sm">
        <div className="eo-scope eo-menu" role="group" aria-label={t("eo.period.aria")}>
          {PERIODS.map((p) => (
            <React.Fragment key={p}>
              <button type="button" aria-pressed={period === p} onClick={() => pick(p)}>
                <span className="eo-sp">{t(`filter.period.${p}`)}</span>
                {period === p && <HugeiconsIcon icon={Tick02Icon} size={15} strokeWidth={2.2} aria-hidden="true" />}
              </button>
              {p === "fy" && period === "fy" && (
                <div className="years">
                  {years.map((y) => (
                    <button type="button" key={y.key} aria-pressed={(fyKey ?? vm.selectedFy.key) === y.key} onClick={() => pick("fy", y.key)}>
                      {y.label}
                    </button>
                  ))}
                </div>
              )}
            </React.Fragment>
          ))}
          <p className="eo-note">{t("eo.period.note")}</p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
