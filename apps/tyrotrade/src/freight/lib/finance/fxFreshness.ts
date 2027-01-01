import type { LiveFxRates } from "@/freight/lib/finance/fxRates";


import { FX_CODES } from "@/lib/fixtures/world";
export { FX_CODES };
export const FX_MAX_AGE_MS = 12 * 3600_000;

export const hasFx = (r: LiveFxRates | null | undefined, code: string) => !!r?.[code] && Object.keys(r[code]).length > 0;

export function missingFxCodes(rates: LiveFxRates | null | undefined): string[] {
  return FX_CODES.filter((c) => !hasFx(rates, c));
}

export function needsFxRefresh(
  entry: { fetchedAt?: string; value?: unknown[] } | null | undefined,
  now = Date.now(),
): boolean {
  const rates = entry?.value?.[0] as LiveFxRates | undefined;
  if (!rates || missingFxCodes(rates).length > 0) return true;
  const at = Date.parse(entry?.fetchedAt ?? "");
  return !Number.isFinite(at) || now - at > FX_MAX_AGE_MS;
}
