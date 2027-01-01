
const FX_FIRST_YEAR = 2021;
const FX_LAST_YEAR = 2026;
const MONTHS_COUNT = (FX_LAST_YEAR - FX_FIRST_YEAR + 1) * 12;

const FX_HISTORY: Record<string, number[]> = {
  EUR: [
    1.21, 1.21, 1.19, 1.20, 1.22, 1.21, 1.18, 1.18, 1.18, 1.16, 1.14, 1.13,
    1.13, 1.14, 1.10, 1.07, 1.06, 1.06, 1.02, 1.01, 0.99, 0.98, 1.03, 1.07,
    1.08, 1.07, 1.07, 1.10, 1.09, 1.09, 1.11, 1.09, 1.07, 1.06, 1.08, 1.09,
    1.09, 1.08, 1.08, 1.07, 1.08, 1.08, 1.08, 1.10, 1.11, 1.09, 1.06, 1.04,
    1.04, 1.04, 1.07, 1.10, 1.13, 1.16, 1.17, 1.16, 1.18, 1.15, 1.13, 1.06,
    1.05, 1.06, 1.07, 1.07, 1.08, 1.08, 1.08, 1.08, 1.08, 1.08, 1.08, 1.08,
  ],

  TRY: [
    0.135, 0.142, 0.137, 0.121, 0.118, 0.115, 0.116, 0.119, 0.114, 0.108, 0.085, 0.075,
    0.075, 0.072, 0.068, 0.068, 0.062, 0.057, 0.057, 0.055, 0.054, 0.054, 0.054, 0.054,
    0.053, 0.053, 0.053, 0.051, 0.050, 0.042, 0.038, 0.037, 0.037, 0.036, 0.035, 0.034,
    0.034, 0.032, 0.031, 0.031, 0.031, 0.030, 0.030, 0.029, 0.029, 0.029, 0.029, 0.028,
    0.028, 0.028, 0.027, 0.026, 0.026, 0.025, 0.025, 0.025, 0.024, 0.024, 0.024, 0.027,
    0.027, 0.027, 0.026, 0.026, 0.025, 0.025, 0.025, 0.025, 0.025, 0.025, 0.025, 0.025,
  ],

  RUB: [
    0.0135, 0.0134, 0.0135, 0.0133, 0.0136, 0.0138, 0.0136, 0.0136, 0.0137, 0.0140, 0.0142, 0.0136,
    0.0130, 0.0124, 0.0089, 0.0125, 0.0143, 0.0182, 0.0179, 0.0166, 0.0167, 0.0162, 0.0164, 0.0144,
    0.0142, 0.0134, 0.0130, 0.0124, 0.0123, 0.0118, 0.0110, 0.0104, 0.0103, 0.0102, 0.0111, 0.0111,
    0.0112, 0.0111, 0.0108, 0.0107, 0.0111, 0.0114, 0.0114, 0.0111, 0.0108, 0.0103, 0.0099, 0.0091,
    0.0093, 0.0103, 0.0119, 0.0120, 0.0124, 0.0128, 0.0128, 0.0125, 0.0121, 0.0124, 0.0126, 0.0125,
    0.0125, 0.0124, 0.0123, 0.0122, 0.0121, 0.0120, 0.0120, 0.0120, 0.0120, 0.0120, 0.0120, 0.0120,
  ],

  GBP: [
    1.36, 1.39, 1.39, 1.39, 1.41, 1.39, 1.38, 1.37, 1.36, 1.36, 1.35, 1.32,
    1.36, 1.34, 1.31, 1.26, 1.25, 1.23, 1.20, 1.21, 1.13, 1.12, 1.18, 1.21,
    1.21, 1.21, 1.23, 1.24, 1.24, 1.27, 1.29, 1.27, 1.23, 1.21, 1.24, 1.27,
    1.27, 1.26, 1.27, 1.25, 1.27, 1.27, 1.28, 1.29, 1.32, 1.30, 1.27, 1.26,
    1.24, 1.25, 1.29, 1.32, 1.34, 1.36, 1.36, 1.34, 1.34, 1.30, 1.27, 1.25,
    1.26, 1.26, 1.27, 1.27, 1.28, 1.28, 1.28, 1.28, 1.28, 1.28, 1.28, 1.28,
  ],
};

for (const [code, series] of Object.entries(FX_HISTORY)) {
  if (series.length !== MONTHS_COUNT) {
    throw new Error(
      `FX_HISTORY[${code}] has ${series.length} entries, expected ${MONTHS_COUNT}`
    );
  }
}

const LATEST_RATES_TO_USD: Record<string, number> = (() => {
  const out: Record<string, number> = { USD: 1 };
  for (const [code, series] of Object.entries(FX_HISTORY)) {
    out[code] = series[series.length - 1];
  }
  return out;
})();

export type LiveFxRates = Record<string, Record<string, number>>;

export const FX_CACHE_KEY = "fxrates:tcmb-sell";

let LIVE: LiveFxRates | null = null;
let LIVE_DATES: Record<string, string[]> = {};

export function setLiveFxRates(map: LiveFxRates | null): void {
  LIVE = map && Object.keys(map).length > 0 ? map : null;
  LIVE_DATES = {};
  if (!LIVE) return;
  for (const [code, byDate] of Object.entries(LIVE)) {
    LIVE_DATES[code] = Object.keys(byDate).sort();
  }
}

export function hasLiveFxRates(): boolean {
  return LIVE !== null;
}

function liveRate(currency: string, isoDate: string | null | undefined): number | null {
  if (!LIVE) return null;
  const byDate = LIVE[currency];
  const dates = LIVE_DATES[currency];
  if (!byDate || !dates || dates.length === 0) return null;
  const key = (isoDate ?? "").slice(0, 10);
  if (!key) return byDate[dates[dates.length - 1]];
  if (byDate[key] !== undefined) return byDate[key];
  let lo = 0;
  let hi = dates.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (dates[mid] <= key) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found >= 0 ? byDate[dates[found]] : null;
}

export interface FxConversion {
  usd: number;
  converted: boolean;
  recognised: boolean;
  rate: number;
}

function resolveRate(
  currency: string,
  isoDate: string | null | undefined
): number | null {
  if (currency === "USD") return 1;
  const live = liveRate(currency, isoDate);
  if (live !== null) return live;
  const series = FX_HISTORY[currency];
  if (!series) return null;
  if (!isoDate) return series[series.length - 1];
  const t = new Date(isoDate);
  if (Number.isNaN(t.getTime())) return series[series.length - 1];
  const y = t.getUTCFullYear();
  const m = t.getUTCMonth();
  if (y < FX_FIRST_YEAR) return series[0];
  if (y > FX_LAST_YEAR) return series[series.length - 1];
  const idx = (y - FX_FIRST_YEAR) * 12 + m;
  return series[idx] ?? series[series.length - 1];
}

export function convertToUsdAtDate(
  amount: number,
  currency: string | undefined | null,
  isoDate: string | undefined | null
): FxConversion {
  if (!Number.isFinite(amount)) {
    return { usd: 0, converted: false, recognised: false, rate: 0 };
  }
  const code = (currency ?? "USD").toUpperCase();
  const rate = resolveRate(code, isoDate);
  if (rate === null) {
    return { usd: amount, converted: false, recognised: false, rate: 1 };
  }
  return {
    usd: amount * rate,
    converted: code !== "USD",
    recognised: true,
    rate,
  };
}

export function toUsdAtDate(
  amount: number,
  currency: string | undefined | null,
  isoDate: string | undefined | null
): number {
  return convertToUsdAtDate(amount, currency, isoDate).usd;
}


export function convertToUsd(
  amount: number,
  currency: string | undefined | null
): FxConversion {
  if (!Number.isFinite(amount)) {
    return { usd: 0, converted: false, recognised: false, rate: 0 };
  }
  const code = (currency ?? "USD").toUpperCase();
  const rate = LATEST_RATES_TO_USD[code];
  if (rate === undefined) {
    return { usd: amount, converted: false, recognised: false, rate: 1 };
  }
  return {
    usd: amount * rate,
    converted: code !== "USD",
    recognised: true,
    rate,
  };
}

export function toUsd(
  amount: number,
  currency: string | undefined | null
): number {
  return convertToUsd(amount, currency).usd;
}

export const SUPPORTED_FX_CODES: string[] = ["USD", ...Object.keys(FX_HISTORY)];
