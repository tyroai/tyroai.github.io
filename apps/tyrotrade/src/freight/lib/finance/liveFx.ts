import { fetchLiveFxRates } from "@/freight/lib/finance/fetchFxRates";
import type { LiveFxRates } from "@/freight/lib/finance/fxRates";
import { hasFx, missingFxCodes } from "@/freight/lib/finance/fxFreshness";


export function fillMissing(own: LiveFxRates, other: LiveFxRates | null | undefined): LiveFxRates {
  const out: LiveFxRates = { ...own };
  for (const c of missingFxCodes(own)) if (hasFx(other, c)) out[c] = other![c];
  return out;
}

async function serverRates(): Promise<LiveFxRates> {
  const { tradeCall } = await import("@/lib/tradeApi");
  const data = (await tradeCall("fxRates")) as { rates?: LiveFxRates } | null;
  return data?.rates ?? {};
}

export async function fetchAllFxRates(): Promise<LiveFxRates> {
  const own = await fetchLiveFxRates().catch((): LiveFxRates => ({}));
  if (missingFxCodes(own).length === 0) return own;
  try {
    return fillMissing(own, await serverRates());
  } catch {
    return own;
  }
}
