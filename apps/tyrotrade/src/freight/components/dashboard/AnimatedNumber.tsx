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
  /** Currency code — only used by `preset="currency"`. Defaults to USD. */
  currency?: string;
  className?: string;
  /** Override the Intl locale. Defaults to the active UI language. */
  locale?: string;
  /** Optional prefix (e.g. "+" for deltas). */
  prefix?: string;
  /** Optional suffix appended after the number (rendered as plain text, not animated). */
  suffix?: string;
  /** Full Intl format override — when set, the preset's format is ignored. */
  format?: Format;
  /**
   * Proportional figures instead of the default tabular. Büyük tekil
   * değerlerde (KPI kartı) tabular-nums her rakama "0" genişliği verir ve
   * "121" gibi sayılar gevşek durur; kolon hizası gerekmeyen yerde
   * proportional doğrusu.
   */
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

// "t" her dilde ton demek, o yüzden burada duruyor. `days` için sabit bir
// "gün" YOK: çevrilmesi gereken bir kelime bileşenin içine gömülürse
// İngilizce sayfada Türkçe kalır (bu dosyanın sabit `tr-TR`'si gibi) —
// çağıran `suffix` ile geçsin.
const SUFFIX_MAP: Partial<Record<AnimatedNumberPreset, string>> = {
  tons: " t",
  kilo: "",
};

/**
 * Animated counter wrapper around `@number-flow/react`.
 *
 * Smooth digit-by-digit transitions. Preset-driven for the four
 * dashboard formats: currency / tons / days / percent / count / kilo.
 *
 * Renders inline so it composes inside `text-3xl font-semibold` etc.
 */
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
  // Dil değişince yeniden render olsun diye `useLocale`; değerin kendisi
  // modül düzeyindeki kayıttan okunur (grafik tick'leri gibi React dışı
  // çağrılarla aynı kaynak).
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
