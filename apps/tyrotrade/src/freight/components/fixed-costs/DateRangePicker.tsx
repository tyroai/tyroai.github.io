import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon";
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import {
  clampRange,
  toIsoDate,
  DATA_START,
  futureMaxIso,
  nextMonthRange,
  type DateBasis,
} from "@/freight/lib/dataverse/fixedCosts";
import { getNumberLocale } from "@/lib/numberLocale";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";
import { getFinancialYear, makeFY } from "@/freight/lib/dashboard/financialPeriod";


const OPTS_MONTH_YEAR = { month: "long", year: "numeric" } as const;
const OPTS_NARROW = { weekday: "narrow" } as const;
const OPTS_PILL = { day: "2-digit", month: "2-digit", year: "numeric" } as const;

const FIRST_DAY: Record<string, number> = { en: 0, tr: 1, ru: 1, ar: 6 };

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function fromIso(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export interface DateRange {
  from: string;
  to: string;
}

export function presetRanges(
  now: Date = new Date(),
  allowFuture = false,
): Array<{ key: string; labelKey: string; range: DateRange }> {
  const y = now.getFullYear();
  const m = now.getMonth();
  const fy = getFinancialYear(now);
  const prevFy = makeFY(fy.startYear - 1);
  const max = allowFuture ? futureMaxIso(now) : undefined;
  const mk = (a: Date, b: Date) => clampRange(toIsoDate(a), toIsoDate(b), max);
  return [
    ...(allowFuture
      ? [
          {
            key: "nextMonth",
            labelKey: "fc.date.nextMonth",
            range: nextMonthRange(now),
          },
        ]
      : []),
    { key: "thisMonth", labelKey: "fc.date.thisMonth", range: mk(new Date(y, m, 1), now) },
    { key: "lastMonth", labelKey: "fc.date.lastMonth", range: mk(new Date(y, m - 1, 1), new Date(y, m, 0)) },
    { key: "last3", labelKey: "fc.date.last3Months", range: mk(new Date(y, m - 2, 1), now) },
    {
      key: "thisFy",
      labelKey: "fc.date.thisPeriod",
      range: mk(fy.start, now),
    },
    {
      key: "lastFy",
      labelKey: "fc.date.lastPeriod",
      range: mk(prevFy.start, prevFy.end),
    },
  ];
}

export function DateRangePicker({
  range,
  onChange,
  basis,
  onBasisChange,
  allowFuture = false,
}: {
  range: DateRange;
  onChange: (next: DateRange) => void;
  basis?: DateBasis;
  onBasisChange?: (next: DateBasis) => void;
  allowFuture?: boolean;
}) {
  const { t, locale } = useLocale();
  const accent = useBrandAccent();
  const [open, setOpen] = React.useState(false);
  const [anchor, setAnchor] = React.useState<Date | null>(null);
  const [hovered, setHovered] = React.useState<Date | null>(null);
  const [month, setMonth] = React.useState(() => fromIso(range.to));

  React.useEffect(() => {
    if (open) {
      setMonth(fromIso(range.to));
      setAnchor(null);
      setHovered(null);
    }
  }, [open, range.to]);

  const presets = React.useMemo(() => presetRanges(new Date(), allowFuture), [open, allowFuture]);
  const activePreset = presets.find((p) => p.range.from === range.from && p.range.to === range.to);

  const minDay = React.useMemo(() => fromIso(DATA_START), []);
  const maxDay = React.useMemo(
    () => (allowFuture ? fromIso(futureMaxIso()) : startOfDay(new Date())),
    [allowFuture],
  );

  const numLocale = getNumberLocale();
  const pillFmt = React.useMemo(
    () => new Intl.DateTimeFormat(numLocale, OPTS_PILL),
    [locale],
  );

  const selFrom = fromIso(range.from);
  const selTo = fromIso(range.to);

  function commit(a: Date, b: Date) {
    const lo = a <= b ? a : b;
    const hi = a <= b ? b : a;
    onChange(clampRange(toIsoDate(lo), toIsoDate(hi), allowFuture ? futureMaxIso() : undefined));
  }

  function pickDay(d: Date) {
    if (!anchor) {
      setAnchor(d);
      setHovered(d);
      return;
    }
    commit(anchor, d);
    setAnchor(null);
    setHovered(null);
    setOpen(false);
  }

  const previewFrom = anchor ? (hovered && hovered < anchor ? hovered : anchor) : selFrom;
  const previewTo = anchor ? (hovered && hovered > anchor ? hovered : anchor) : selTo;

  return (
    <div
      className={cn(
        "inline-flex h-9 shrink-0 items-center overflow-hidden rounded-xl border transition-colors",
        "border-foreground/[0.08] bg-background/40",
        "max-md:h-10",
      )}
    >
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${t("fc.date.pick")} — ${pillFmt.format(selFrom)} – ${pillFmt.format(selTo)}`}
          className={cn(
            "inline-flex h-full shrink-0 items-center gap-2 px-3 text-[0.8125rem] transition-colors",
            "max-md:w-10 max-md:justify-center max-md:gap-0 max-md:px-0",
            "hover:bg-foreground/[0.04]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40",
            open && "bg-foreground/[0.04]",
          )}
        >
          <HugeiconsIcon
            icon={Calendar03Icon}
            size={16}
            strokeWidth={1.9}
            className="shrink-0"
            style={{ color: accent.solid }}
          />
          <span className="tabular-nums font-medium text-foreground max-md:hidden">
            {pillFmt.format(selFrom)}
          </span>
          <span className="text-muted-foreground/60 max-md:hidden">–</span>
          <span className="tabular-nums font-medium text-foreground max-md:hidden">
            {pillFmt.format(selTo)}
          </span>
          {activePreset && (
            <span
              className="ml-0.5 hidden rounded-md px-1.5 py-0.5 text-[0.6875rem] font-medium md:inline"
              style={{ color: "var(--brand-ink)", background: accent.tint }}
            >
              {t(activePreset.labelKey)}
            </span>
          )}
        </button>
      </PopoverTrigger>

            {
}
      <PopoverContent
        align="start"
        sideOffset={8}
        className="w-[min(23rem,calc(100vw-1.5rem))] overflow-hidden p-0 md:w-auto"
      >
        <div className="flex">
          {
}
          <div className="flex w-[8.25rem] max-md:w-[7rem] flex-col gap-0.5 border-r border-foreground/[0.06] p-2">
            {presets.map((p) => {
              const active = activePreset?.key === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    onChange(p.range);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex h-8 items-center justify-between rounded-lg px-2.5 text-left text-[0.78125rem] transition-colors",
                    active
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground",
                  )}
                  style={active ? { background: accent.tint } : undefined}
                >
                  {t(p.labelKey)}
                  {active && (
                    <HugeiconsIcon
                      icon={Tick02Icon}
                      size={12}
                      strokeWidth={3}
                      style={{ color: accent.solid }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          { }
          <div className="p-2.5">
            <MonthHeader month={month} onStep={(delta) => setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1))} />
            <MonthGrid
              month={month}
              locale={locale}
              minDay={minDay}
              maxDay={maxDay}
              from={previewFrom}
              to={previewTo}
              accent={accent}
              onHover={setHovered}
              onPick={pickDay}
            />
            <p className="mt-2 px-1 text-[0.6875rem] leading-tight text-muted-foreground/70">
              {anchor ? t("fc.date.pickEnd") : t("fc.date.pickStart")}
            </p>
            {
}
            {basis && onBasisChange && (
              <div className="mt-2 border-t border-foreground/[0.06] pt-2 md:hidden">
                <p
                  lang={locale}
                  className="px-1 pb-1 text-[0.625rem] font-bold uppercase tracking-[0.12em] text-muted-foreground"
                >
                  {t("fc.date.basis")}
                </p>
                {BASIS_OPTIONS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => onBasisChange(o.value)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[0.75rem] transition-colors",
                      basis === o.value ? "bg-foreground/[0.06] font-medium" : "hover:bg-foreground/[0.04]",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{t(o.labelKey)}</span>
                    {basis === o.value && (
                      <HugeiconsIcon icon={Tick02Icon} size={14} strokeWidth={2.2} style={{ color: accent.solid }} />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>

      {
}
      {basis && onBasisChange && (
        <>
          <span aria-hidden className="h-5 w-px shrink-0 bg-foreground/[0.1]" />
          <BasisSelect basis={basis} onChange={onBasisChange} />
        </>
      )}
    </div>
  );
}

const BASIS_OPTIONS: readonly { value: DateBasis; labelKey: string; shortKey: string; hintKey: string }[] = [
  {
    value: "invoice",
    labelKey: "fc.date.basis.invoice",
    shortKey: "fc.date.basis.invoice.short",
    hintKey: "fc.date.basis.invoice.hint",
  },
  {
    value: "created",
    labelKey: "fc.date.basis.created",
    shortKey: "fc.date.basis.created.short",
    hintKey: "fc.date.basis.created.hint",
  },
];

function BasisSelect({
  basis,
  onChange,
}: {
  basis: DateBasis;
  onChange: (next: DateBasis) => void;
}) {
  const { t, locale } = useLocale();
  const accent = useBrandAccent();
  const [open, setOpen] = React.useState(false);
  const current = BASIS_OPTIONS.find((o) => o.value === basis) ?? BASIS_OPTIONS[0];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${t("fc.date.basis")}: ${t(current.labelKey)}`}
          className={cn(
            "hidden h-full shrink-0 items-center gap-1 px-2.5 text-[0.75rem] transition-colors md:inline-flex",
            "hover:bg-foreground/[0.04]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40",
            open && "bg-foreground/[0.04]",
          )}
        >
          <span lang={locale} className="font-medium" style={{ color: accent.solid }}>
            {t(current.shortKey)}
          </span>
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            size={13}
            strokeWidth={2}
            className="shrink-0 text-muted-foreground"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[min(19rem,calc(100vw-1.5rem))] p-1.5">
        <p
          lang={locale}
          className="px-2 pb-1 pt-0.5 text-[0.625rem] font-bold uppercase tracking-[0.12em] text-muted-foreground"
        >
          {t("fc.date.basis")}
        </p>
        {BASIS_OPTIONS.map((o) => {
          const active = o.value === basis;
          return (
            <button
              key={o.value}
              type="button"
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors",
                active ? "bg-foreground/[0.06]" : "hover:bg-foreground/[0.04]",
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[0.78125rem] font-medium">{t(o.labelKey)}</span>
                {
}
                <span className="mt-0.5 block text-[0.6875rem] leading-snug text-muted-foreground">
                  {t(o.hintKey)}
                </span>
              </span>
              {active && (
                <HugeiconsIcon
                  icon={Tick02Icon}
                  size={14}
                  strokeWidth={2.2}
                  className="mt-0.5 shrink-0"
                  style={{ color: accent.solid }}
                />
              )}
            </button>
          );
        })}
        <p className="px-2 pb-1 pt-1.5 text-[0.6875rem] leading-snug text-muted-foreground/70">
          {t("fc.date.basis.note")}
        </p>
      </PopoverContent>
    </Popover>
  );
}

function MonthHeader({ month, onStep }: { month: Date; onStep: (delta: number) => void }) {
  const { t, locale } = useLocale();
  const fmt = React.useMemo(
    () => new Intl.DateTimeFormat(getNumberLocale(), OPTS_MONTH_YEAR),
    [locale],
  );
  return (
    <div className="mb-1.5 flex items-center gap-0.5 px-1">
      <span className="text-[0.8125rem] font-bold tracking-tight [&::first-letter]:uppercase">
        {fmt.format(month)}
      </span>
      <button
        type="button"
        onClick={() => onStep(-1)}
        aria-label={t("calendar.prevMonth")}
        className="ml-auto grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-accent/60 hover:text-foreground"
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} size={12} strokeWidth={2.2} />
      </button>
      <button
        type="button"
        onClick={() => onStep(1)}
        aria-label={t("calendar.nextMonth")}
        className="grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-accent/60 hover:text-foreground"
      >
        <HugeiconsIcon icon={ArrowRight01Icon} size={12} strokeWidth={2.2} />
      </button>
    </div>
  );
}

function MonthGrid({
  month,
  locale,
  minDay,
  maxDay,
  from,
  to,
  accent,
  onHover,
  onPick,
}: {
  month: Date;
  locale: string;
  minDay: Date;
  maxDay: Date;
  from: Date;
  to: Date;
  accent: { solid: string; tint: string };
  onHover: (d: Date | null) => void;
  onPick: (d: Date) => void;
}) {
  const firstDayOfWeek = FIRST_DAY[locale] ?? 1;

  const { labels, cells } = React.useMemo(() => {
    const narrow = new Intl.DateTimeFormat(getNumberLocale(), OPTS_NARROW);
    const ls: string[] = [];
    for (let i = 0; i < 7; i++) {
      ls.push(narrow.format(new Date(2024, 0, 7 + ((firstDayOfWeek + i) % 7))));
    }
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const lead = (first.getDay() - firstDayOfWeek + 7) % 7;
    const start = new Date(first);
    start.setDate(first.getDate() - lead);
    const out: Date[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      out.push(d);
    }
    return { labels: ls, cells: out };
  }, [month, firstDayOfWeek, locale]);

  const todayKey = dayKey(startOfDay(new Date()));

  return (
    <div className="grid w-[14rem] grid-cols-7 gap-y-0.5" onMouseLeave={() => onHover(null)}>
      {labels.map((l, i) => (
        <span
          key={`h${i}`}
          className="grid h-6 place-items-center text-[0.625rem] font-semibold uppercase text-muted-foreground/60"
        >
          {l}
        </span>
      ))}
      {cells.map((d) => {
        const key = dayKey(d);
        const outOfMonth = d.getMonth() !== month.getMonth();
        const disabled = d < minDay || d > maxDay;
        const inRange = d >= from && d <= to;
        const isStart = dayKey(d) === dayKey(from);
        const isEnd = dayKey(d) === dayKey(to);
        const isEdge = isStart || isEnd;
        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onMouseEnter={() => onHover(d)}
            onClick={() => onPick(startOfDay(d))}
            className={cn(
              "relative grid h-7 place-items-center text-[0.71875rem] tabular-nums transition-colors",
              inRange && !isEdge && "rounded-none",
              isStart && "rounded-l-full",
              isEnd && "rounded-r-full",
              !inRange && "rounded-full",
              disabled && "cursor-not-allowed text-muted-foreground/25",
              !disabled && outOfMonth && !inRange && "text-muted-foreground/35",
              !disabled && !outOfMonth && !inRange && "text-foreground hover:bg-foreground/[0.06]",
              inRange && !isEdge && "text-foreground",
              isEdge && "font-semibold text-white",
              key === todayKey && !inRange && "font-semibold",
            )}
            style={
              isEdge
                ? { background: accent.solid }
                : inRange
                  ? { background: accent.tint }
                  : undefined
            }
          >
            {d.getDate()}
            {key === todayKey && !isEdge && (
              <span
                aria-hidden
                className="absolute bottom-0.5 size-1 rounded-full"
                style={{ background: accent.solid }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
