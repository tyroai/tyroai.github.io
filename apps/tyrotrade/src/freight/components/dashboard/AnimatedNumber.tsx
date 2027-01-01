import * as React from "react";
import NumberFlow, { type Format } from "@number-flow/react";
import { cn } from "@/lib/utils";
import { getNumberLocale } from "@/lib/numberLocale";
import { useLocale } from "@/hooks/useLocale";

export type AnimatedNumberPreset =
  | "count"
  | "currency"
  | "tons"
  | "days"
  | "percent"
  | "kilo";

interface AnimatedNumberProps {
  value: number;
  preset?: AnimatedNumberPreset;
  currency?: string;
  className?: string;
  locale?: string;
  prefix?: string;
  suffix?: string;
  format?: Format;
  proportional?: boolean;
}

const FORMATS: Record<AnimatedNumberPreset, (currency?: string) => Format> = {
  count: () => ({
    notation: "standard",
    maximumFractionDigits: 0,
  }),
  currency: (currency = "USD") => ({
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }),
  tons: () => ({
    notation: "compact",
    maximumFractionDigits: 1,
  }),
  days: () => ({
    notation: "standard",
    maximumFractionDigits: 0,
  }),
  percent: () => ({
    style: "percent",
    maximumFractionDigits: 1,
  }),
  kilo: () => ({
    notation: "compact",
    maximumFractionDigits: 1,
  }),
};

const SUFFIX_MAP: Partial<Record<AnimatedNumberPreset, string>> = {
  tons: " t",
  kilo: "",
};

export function AnimatedNumber({
  value,
  preset = "count",
  currency,
  className,
  locale,
  prefix,
  suffix,
  format: formatOverride,
  proportional,
}: AnimatedNumberProps) {
  useLocale();
  const activeLocale = locale ?? getNumberLocale();
  const presetFormat = React.useMemo(() => FORMATS[preset](currency), [preset, currency]);
  const format = formatOverride ?? presetFormat;
  const resolvedSuffix = suffix ?? SUFFIX_MAP[preset] ?? "";

  return (
    <span
      className={cn(
        "inline-flex items-baseline",
        proportional ? "proportional-nums" : "tabular-nums",
        className,
      )}
    >
      <NumberFlow
        value={value}
        locales={activeLocale}
        format={format}
        prefix={prefix}
      />
      {resolvedSuffix && (
        <span className="ml-0.5 text-[0.65em] font-medium text-muted-foreground">
          {resolvedSuffix}
        </span>
      )}
    </span>
  );
}
