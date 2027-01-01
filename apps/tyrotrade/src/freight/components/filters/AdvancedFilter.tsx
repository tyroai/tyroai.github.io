import * as React from "react";
import { Check } from "@/freight/icons";
import { HugeiconsIcon } from "@hugeicons/react";
import FilterIcon from "@hugeicons/core-free-icons/FilterIcon";
import FilterResetIcon from "@hugeicons/core-free-icons/FilterResetIcon";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import { Button } from "@/components/ui/button";
import {
  MultiSelectCombobox,
  type MultiSelectOption,
} from "@/freight/components/ui/multi-select-combobox";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import {
  extractAvailableOptions,
  projectFilterCount,
  type ProjectFilterState,
} from "@/freight/lib/filters/projectFilters";
import { PERIODS, type PeriodKey } from "@/freight/lib/dashboard/periods";
import {
  getCurrentFyKey,
  lastNFinancialYears,
} from "@/freight/lib/dashboard/financialPeriod";
import { cn } from "@/lib/utils";
import { useLocale } from "@/hooks/useLocale";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { Project } from "@/freight/lib/dataverse/entities";

const PERIOD_LABEL_KEY: Record<PeriodKey, string> = {
  monthly: "filter.period.monthly",
  quarterly: "filter.period.quarterly",
  yearly: "filter.period.yearly",
  fy: "filter.period.fy",
  all: "filter.period.all",
};

interface AdvancedFilterProps {
  projects: Project[];
  filters: ProjectFilterState;
  onChange: (next: ProjectFilterState) => void;
  shipPlanDefault?: boolean;
  terminalDefault?: boolean;
  periodDefault?: import("@/freight/lib/dashboard/periods").PeriodKey;
  resultCount?: number;
  totalCount?: number;
  iconOnly?: boolean;
  collapsible?: boolean;
  periodOnly?: boolean;
  tone?: "accent" | "muted" | "ghost";
  className?: string;
}

const MUTED_TONE = {
  gradient:
    "linear-gradient(135deg, color-mix(in oklab, var(--foreground) 42%, var(--background)) 0%, color-mix(in oklab, var(--foreground) 62%, var(--background)) 55%, color-mix(in oklab, var(--foreground) 88%, var(--background)) 100%)",
  ring: "color-mix(in oklab, var(--foreground) 55%, transparent)",
  solid: "color-mix(in oklab, var(--foreground) 88%, var(--background))",
};

export function AdvancedFilter({
  projects,
  filters,
  onChange,
  shipPlanDefault = true,
  terminalDefault = true,
  periodDefault,
  resultCount,
  totalCount,
  iconOnly = false,
  collapsible = false,
  periodOnly = false,
  tone = "accent",
  className,
}: AdvancedFilterProps) {
  const { t } = useLocale();
  const phone = useMediaQuery("(max-width: 639.98px)");
  const accent = useBrandAccent();
  const triggerTone = tone === "muted" ? MUTED_TONE : accent;
  const triggerInk = "var(--background)";
  const activeCount = projectFilterCount(
    filters,
    shipPlanDefault,
    periodDefault,
    terminalDefault
  );
  const hasFilters = activeCount > 0;
  const [hovered, setHovered] = React.useState(false);

  const options = React.useMemo(
    () => extractAvailableOptions(projects),
    [projects]
  );

  function clearAll() {
    onChange({
      ...filters,
      statuses: new Set(),
      groups: new Set(),
      incoterms: new Set(),
      segments: new Set(),
      voyageStatuses: new Set(),
      voyageTypes: new Set(),
      traders: new Set(),
      mainTraders: new Set(),
      companies: new Set(),
      suppliers: new Set(),
      buyers: new Set(),
      vessels: new Set(),
      loadingPorts: new Set(),
      dischargePorts: new Set(),
      projectNos: new Set(),
      includeWithoutShipPlan: shipPlanDefault,
      includeTerminalPurchase: terminalDefault,
    });
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        {iconOnly ? (
          <button
            type="button"
            aria-label={activeCount > 0 ? `${t("filter.aria")} ${activeCount}` : t("filter.aria")}
            className={cn(
              "size-9 rounded-xl grid place-items-center shrink-0 shadow-sm relative transition-transform",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
              className
            )}
            style={{
              background: accent.gradient,
              color: triggerInk,
              boxShadow: `0 4px 12px -4px ${accent.ring}`,
            }}
          >
            <HugeiconsIcon icon={FilterIcon} size={16} strokeWidth={2} />
            {activeCount > 0 && (
              <span
                className="absolute -top-1 -right-1 size-4 grid place-items-center rounded-full text-[0.5625rem] font-bold tabular-nums"
                style={{
                  background: "var(--background)",
                  color: triggerTone.solid,
                  boxShadow: `0 0 0 1.5px ${triggerTone.solid}, 0 2px 6px -1px ${triggerTone.ring}`,
                }}
              >
                {activeCount}
              </span>
            )}
          </button>
        ) : collapsible ? (
          <button
            type="button"
            aria-label={activeCount > 0 ? `${t("filter.aria")} ${activeCount}` : t("filter.aria")}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setHovered(true)}
            onBlur={() => setHovered(false)}
            className={cn(
              "group relative inline-flex items-center justify-center gap-2 shrink-0",
              "h-9 rounded-full px-3.5 min-w-[6.875rem]",
              "text-[0.8125rem] font-semibold tracking-tight",
              "transition-[transform,box-shadow] duration-200 ease-out",
              hovered && "-translate-y-px",
              "active:translate-y-0 active:scale-[0.98]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              className
            )}
            style={{
              background: "var(--card)",
              color: "var(--brand-ink)",
              boxShadow: hovered
                ? [
                    "0 0 0 1px color-mix(in oklab, var(--brand-via) 34%, transparent)",
                    "0 2px 4px 0 color-mix(in oklab, var(--foreground) 8%, transparent)",
                    "0 10px 24px -6px color-mix(in oklab, var(--foreground) 18%, transparent)",
                  ].join(", ")
                : [
                    "0 0 0 1px color-mix(in oklab, var(--foreground) 10%, transparent)",
                    "0 1px 2px 0 color-mix(in oklab, var(--foreground) 6%, transparent)",
                    "0 6px 14px -4px color-mix(in oklab, var(--foreground) 12%, transparent)",
                  ].join(", "),
            }}
          >
            <HugeiconsIcon icon={FilterIcon} size={16} strokeWidth={2} />
            <span>{t("filter.label")}</span>
            {activeCount > 0 && (
              <span
                className="ml-0.5 h-5 min-w-5 px-1.5 inline-flex items-center justify-center rounded-full text-[0.65625rem] font-bold tabular-nums"
                style={{
                  background: accent.tint,
                  boxShadow:
                    "inset 0 0 0 1px color-mix(in oklab, var(--brand-ink) 35%, transparent)",
                }}
              >
                {activeCount}
              </span>
            )}
          </button>
        ) : tone === "ghost" ? (
          <button
            type="button"
            aria-label={activeCount > 0 ? `${t("filter.aria")} ${activeCount}` : t("filter.aria")}
            className={cn(
              "h-9 rounded-full px-3.5 min-w-[6.875rem] inline-flex items-center justify-center gap-2 shrink-0 relative transition-transform",
              "text-[0.8125rem] font-semibold tracking-tight",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
              className
            )}
            style={{
              background: "var(--card)",
              color: accent.solid,
              boxShadow:
                "0 1px 2px 0 color-mix(in oklab, var(--foreground) 8%, transparent), 0 4px 12px -4px color-mix(in oklab, var(--foreground) 18%, transparent), inset 0 0 0 1px color-mix(in oklab, var(--foreground) 10%, transparent)",
            }}
          >
            <HugeiconsIcon icon={FilterIcon} size={16} strokeWidth={2} />
            <span>{t("filter.label")}</span>
            {activeCount > 0 && (
              <span
                className="ml-0.5 h-5 min-w-5 px-1.5 inline-flex items-center justify-center rounded-full text-[0.65625rem] font-bold tabular-nums"
                style={{
                  background: accent.solid,
                  color: "var(--background)",
                  boxShadow: `0 2px 6px -1px ${accent.ring}`,
                }}
              >
                {activeCount}
              </span>
            )}
          </button>
        ) : (
          <button
            type="button"
            aria-label={activeCount > 0 ? `${t("filter.aria")} ${activeCount}` : t("filter.aria")}
            className={cn(
              "h-9 rounded-full px-3.5 min-w-[6.875rem] inline-flex items-center justify-center gap-2 shrink-0 shadow-sm relative transition-transform",
              "text-[0.8125rem] font-semibold tracking-tight",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
              className
            )}
            style={{
              background: triggerTone.solid,
              color: triggerInk,
              boxShadow: `0 4px 12px -4px ${triggerTone.ring}`,
            }}
          >
            <HugeiconsIcon icon={FilterIcon} size={16} strokeWidth={2} />
            <span>{t("filter.label")}</span>
            {activeCount > 0 && (
              <span
                className="ml-0.5 h-5 min-w-5 px-1.5 inline-flex items-center justify-center rounded-full text-[0.65625rem] font-bold tabular-nums"
                style={{
                  background: "var(--background)",
                  color: triggerTone.solid,
                  boxShadow: `inset 0 0 0 1.5px ${triggerTone.solid}, 0 2px 6px -1px ${triggerTone.ring}`,
                }}
              >
                {activeCount}
              </span>
            )}
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent
        side={iconOnly && !phone ? "right" : "bottom"}
        align={iconOnly && !phone ? "start" : "end"}
        sideOffset={10}
        collisionPadding={12}
        className={cn(
          "w-[min(22rem,calc(100vw-1.5rem))] p-0 overflow-hidden flex flex-col max-h-[min(calc(100dvh-120px),620px)]",
          "bg-[color-mix(in_oklab,var(--popover)_95%,transparent)] backdrop-blur-2xl backdrop-saturate-150",
          "ring-1 ring-[var(--spec-highlight)] shadow-[0_28px_72px_-16px_color-mix(in_oklab,var(--foreground)_45%,transparent)]"
        )}
        style={
          {
            "--filter-active-bg": accent.tint,
            "--filter-active-fg": accent.solid,
            "--filter-active-border": accent.ring,
          } as React.CSSProperties
        }
      >
        {
}
        <div className="px-4 py-3 flex items-center gap-3 shrink-0 border-b border-border/40">
          <span
            className="size-9 rounded-xl grid place-items-center shrink-0 shadow-sm"
            style={{
              background: triggerTone.gradient,
              color: triggerInk,
              boxShadow: `0 4px 12px -4px ${triggerTone.ring}, inset 0 1px 0 0 rgba(255,255,255,0.25)`,
            }}
          >
            <HugeiconsIcon
              icon={FilterIcon}
              size={16}
              strokeWidth={2}
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[0.875rem] font-semibold tracking-tight leading-tight">
              {t("filter.title")}
            </div>
            <div className="text-[0.6875rem] text-muted-foreground leading-tight mt-0.5">
              {hasFilters
                ? t("filter.activeCount").replace("{count}", String(activeCount))
                : t("filter.multiSelectSearch")}
            </div>
          </div>
        </div>

        { }
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          {
}
          <PeriodSection
            period={filters.period}
            fyKey={filters.fyKey}
            onChange={(period, fyKey) =>
              onChange({ ...filters, period, fyKey })
            }
          />

          {
}
          {periodOnly && (
            <p className="rounded-lg bg-foreground/[0.04] px-2.5 py-2 text-[0.6875rem] leading-snug text-muted-foreground">
              {t("filter.lockedScope")}
            </p>
          )}
          <div
            aria-disabled={periodOnly || undefined}
            className={cn(
              "flex min-w-0 flex-col gap-3",
              periodOnly && "pointer-events-none select-none opacity-50 [&_*]:!cursor-default",
            )}
          >
          {
}

          {
}

          { }
          {options.segments.length > 0 && (
            <ComboboxSection
              title={t("filter.segment")}
              count={filters.segments.size}
              options={options.segments}
              selected={filters.segments}
              onChange={(next) => onChange({ ...filters, segments: next })}
              placeholder={t("filter.segment.placeholder")}
              accent={accent}
            />
          )}

          { }
          {options.voyageStatuses.length > 0 && (
            <ComboboxSection
              title={t("filter.voyageStatus")}
              count={filters.voyageStatuses.size}
              options={options.voyageStatuses}
              selected={filters.voyageStatuses}
              onChange={(next) =>
                onChange({ ...filters, voyageStatuses: next })
              }
              placeholder={t("filter.voyageStatus.placeholder")}
              accent={accent}
            />
          )}

          { }
          {options.voyageTypes.length > 0 && (
            <ComboboxSection
              title={t("filter.voyageType")}
              count={filters.voyageTypes.size}
              options={options.voyageTypes}
              selected={filters.voyageTypes}
              onChange={(next) => onChange({ ...filters, voyageTypes: next })}
              placeholder={t("filter.voyageType.placeholder")}
              accent={accent}
            />
          )}

          { }
          {options.mainTraders.length > 0 && (
            <ComboboxSection
              title={t("filter.mainTrader")}
              count={filters.mainTraders.size}
              options={options.mainTraders}
              selected={filters.mainTraders}
              onChange={(next) => onChange({ ...filters, mainTraders: next })}
              placeholder={t("filter.mainTrader.placeholder")}
              accent={accent}
            />
          )}

          { }
          {options.traders.length > 0 && (
            <ComboboxSection
              title={t("filter.trader")}
              count={filters.traders.size}
              options={options.traders}
              selected={filters.traders}
              onChange={(next) => onChange({ ...filters, traders: next })}
              placeholder={t("filter.trader.placeholder")}
              accent={accent}
            />
          )}

          { }
          {options.loadingPorts.length > 0 && (
            <ComboboxSection
              title={t("filter.loadingPort")}
              count={filters.loadingPorts.size}
              options={options.loadingPorts}
              selected={filters.loadingPorts}
              onChange={(next) => onChange({ ...filters, loadingPorts: next })}
              placeholder={t("filter.loadingPort.placeholder")}
              searchPlaceholder={t("filter.port.search")}
              accent={accent}
            />
          )}

          { }
          {options.dischargePorts.length > 0 && (
            <ComboboxSection
              title={t("filter.dischargePort")}
              count={filters.dischargePorts.size}
              options={options.dischargePorts}
              selected={filters.dischargePorts}
              onChange={(next) =>
                onChange({ ...filters, dischargePorts: next })
              }
              placeholder={t("filter.dischargePort.placeholder")}
              searchPlaceholder={t("filter.port.search")}
              accent={accent}
            />
          )}

          { }
          {options.statuses.length > 0 && (
            <ComboboxSection
              title={t("filter.status")}
              count={filters.statuses.size}
              options={options.statuses}
              selected={filters.statuses}
              onChange={(next) => onChange({ ...filters, statuses: next })}
              placeholder={t("filter.status.placeholder")}
              accent={accent}
            />
          )}

          { }
          {options.incoterms.length > 0 && (
            <ComboboxSection
              title={t("filter.incoterm")}
              count={filters.incoterms.size}
              options={options.incoterms}
              selected={filters.incoterms}
              onChange={(next) => onChange({ ...filters, incoterms: next })}
              placeholder={t("filter.incoterm.placeholder")}
              accent={accent}
            />
          )}

          { }
          {options.companies.length > 0 && (
            <ComboboxSection
              title={t("filter.company")}
              count={filters.companies.size}
              options={options.companies}
              selected={filters.companies}
              onChange={(next) => onChange({ ...filters, companies: next })}
              placeholder={t("filter.company.placeholder")}
              accent={accent}
            />
          )}

          { }
          {options.vessels.length > 0 && (
            <ComboboxSection
              title={t("filter.vessel")}
              count={filters.vessels.size}
              options={options.vessels}
              selected={filters.vessels}
              onChange={(next) => onChange({ ...filters, vessels: next })}
              placeholder={t("filter.vessel.placeholder")}
              searchPlaceholder={t("filter.vessel.search")}
              accent={accent}
            />
          )}

          { }
          {options.suppliers.length > 0 && (
            <ComboboxSection
              title={t("filter.supplier")}
              count={filters.suppliers.size}
              options={options.suppliers}
              selected={filters.suppliers}
              onChange={(next) => onChange({ ...filters, suppliers: next })}
              placeholder={t("filter.supplier.placeholder")}
              searchPlaceholder={t("filter.supplier.search")}
              accent={accent}
            />
          )}

          { }
          {options.buyers.length > 0 && (
            <ComboboxSection
              title={t("filter.buyer")}
              count={filters.buyers.size}
              options={options.buyers}
              selected={filters.buyers}
              onChange={(next) => onChange({ ...filters, buyers: next })}
              placeholder={t("filter.buyer.placeholder")}
              searchPlaceholder={t("filter.buyer.search")}
              accent={accent}
            />
          )}

          { }
          {options.groups.length > 0 && (
            <ComboboxSection
              title={t("filter.group")}
              count={filters.groups.size}
              options={options.groups}
              selected={filters.groups}
              onChange={(next) => onChange({ ...filters, groups: next })}
              placeholder={t("filter.group.placeholder")}
              accent={accent}
            />
          )}

          {
}
          {options.projects.length > 0 && (
            <ComboboxSection
              title={t("filter.projectNo")}
              count={filters.projectNos.size}
              options={options.projects}
              selected={filters.projectNos}
              onChange={(next) => onChange({ ...filters, projectNos: next })}
              placeholder={t("filter.projectNo.placeholder")}
              searchPlaceholder={t("filter.projectNo.search")}
              accent={accent}
            />
          )}

          {
}
          <button
            type="button"
            role="checkbox"
            aria-checked={filters.includeTerminalPurchase ? "true" : "false"}
            onClick={() =>
              onChange({
                ...filters,
                includeTerminalPurchase: !filters.includeTerminalPurchase,
              })
            }
            className="mt-1 w-full flex items-start gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-foreground/[0.04] transition-colors"
          >
            <span
              className={cn(
                "mt-px size-[1.125rem] rounded-[0.3125rem] border shrink-0 grid place-items-center transition-colors",
                filters.includeTerminalPurchase
                  ? "border-transparent text-[var(--background)]"
                  : "border-foreground/30"
              )}
              style={
                filters.includeTerminalPurchase
                  ? { background: accent.solid, borderColor: accent.solid }
                  : undefined
              }
            >
              {filters.includeTerminalPurchase && (
                <Check className="size-3" strokeWidth={3.5} />
              )}
            </span>
            <span className="min-w-0">
              <span className="block text-[0.75rem] font-semibold text-foreground">
                {t("filter.terminalPurchase")}
              </span>
              <span className="block text-[0.65625rem] text-muted-foreground leading-snug mt-0.5">
                {t("filter.terminalPurchase.hint")}
              </span>
            </span>
          </button>
          </div>
        </div>

        { }
        <div className="sticky bottom-0 z-[1] px-4 py-2.5 border-t border-border/50 bg-[color-mix(in_oklab,var(--popover)_95%,transparent)] backdrop-blur-xl flex items-center justify-between gap-2 shrink-0">
          {
}
          {periodOnly ? (
            <span />
          ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearAll}
            disabled={!hasFilters}
            className={cn(
              "h-8 px-2.5 gap-1.5 text-[0.71875rem] font-medium rounded-full",
              hasFilters
                ? "text-foreground hover:bg-foreground/[0.06]"
                : "text-muted-foreground/60"
            )}
            style={hasFilters ? { color: accent.solid } : undefined}
          >
            <HugeiconsIcon icon={FilterResetIcon} size={13} strokeWidth={2} />
            {t("filter.clear")}
          </Button>
          )}
          {resultCount !== undefined && totalCount !== undefined && (
            <div className="text-[0.6875rem] text-muted-foreground text-right">
              {hasFilters ? (
                <>
                  <span
                    className="font-bold tabular-nums"
                    style={{ color: accent.solid }}
                  >
                    {resultCount}
                  </span>
                  {" / "}
                  <span className="tabular-nums">{totalCount}</span>{" "}
                  {t("filter.resultCountSuffix")}
                </>
              ) : (
                <>
                  {t("filter.allLead")}{" "}
                  <span className="font-semibold text-foreground tabular-nums">
                    {totalCount}
                  </span>{" "}
                  {t("filter.allTail")}
                </>
              )}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}



const CHIP_CLASS = cn(
  "h-7 rounded-full text-[0.71875rem] px-2.5 font-medium",
  "border-foreground/15 bg-transparent",
  "hover:bg-foreground/[0.04] hover:border-foreground/25",
  "data-[state=on]:bg-[var(--filter-active-bg)]",
  "data-[state=on]:text-[var(--filter-active-fg)]",
  "data-[state=on]:border-[var(--filter-active-border)]",
  "data-[state=on]:shadow-[inset_0_1px_0_0_var(--spec-highlight)]",
  "data-[state=on]:font-semibold",
  "transition-colors"
);

function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <div className="flex items-center justify-between text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-foreground/80">
      <span>{title}</span>
      {count > 0 && (
        <span
          className="h-[1.125rem] min-w-[1.125rem] inline-flex items-center justify-center rounded-full px-1.5 text-[0.625rem] font-bold tabular-nums"
          style={{
            backgroundColor: "var(--filter-active-bg)",
            color: "var(--filter-active-fg)",
          }}
        >
          {count}
        </span>
      )}
    </div>
  );
}

function PeriodSection({
  period,
  fyKey,
  onChange,
}: {
  period: PeriodKey;
  fyKey: string | null;
  onChange: (period: PeriodKey, fyKey: string | null) => void;
}) {
  const { t } = useLocale();
  const fyOptions = React.useMemo(() => lastNFinancialYears(new Date(), 3), []);
  const showFyOptions = period === "fy";
  return (
    <div className="flex flex-col gap-1.5">
      <SectionHeader
        title={t("filter.period")}
        count={
          period === "fy" && (fyKey ?? getCurrentFyKey()) === getCurrentFyKey()
            ? 0
            : period !== "fy" || fyKey !== getCurrentFyKey()
              ? 1
              : 0
        }
      />
      <ToggleGroup
        type="single"
        value={period}
        onValueChange={(v) => {
          if (!v) return;
          const next = v as PeriodKey;
          const nextFy = next === "fy" ? fyKey ?? getCurrentFyKey() : null;
          onChange(next, nextFy);
        }}
        variant="outline"
        size="sm"
        spacing={4}
        className="flex-wrap"
      >
        {PERIODS.map((p) => (
          <ToggleGroupItem key={p.key} value={p.key} className={CHIP_CLASS}>
            {t(PERIOD_LABEL_KEY[p.key])}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {showFyOptions && (
        <div className="mt-1.5">
          <div className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground mb-1">
            {t("filter.financialYear")}
          </div>
          <ToggleGroup
            type="single"
            value={fyKey ?? getCurrentFyKey()}
            onValueChange={(v) => {
              if (!v) return;
              onChange("fy", v);
            }}
            variant="outline"
            size="sm"
            spacing={4}
            className="flex-wrap"
          >
            {fyOptions.map((fy) => (
              <ToggleGroupItem
                key={fy.key}
                value={fy.key}
                className={CHIP_CLASS}
              >
                {fy.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      )}
    </div>
  );
}


function ComboboxSection({
  title,
  count,
  options,
  selected,
  onChange,
  placeholder,
  searchPlaceholder,
  accent,
}: {
  title: string;
  count: number;
  options: ReadonlyArray<MultiSelectOption>;
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  accent: { solid: string; ring: string; tint: string };
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <SectionHeader title={title} count={count} />
      <MultiSelectCombobox
        options={options}
        selected={selected}
        onChange={onChange}
        placeholder={placeholder}
        searchPlaceholder={searchPlaceholder}
        accent={accent}
      />
    </div>
  );
}
