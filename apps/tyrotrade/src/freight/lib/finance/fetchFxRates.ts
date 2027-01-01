import { getDataverseClient } from "@/freight/lib/dataverse";
import type { LiveFxRates } from "@/freight/lib/finance/fxRates";


import { FX_DIRECT as DIRECT_PAIRS } from "@/lib/fixtures/world";

import { FX_INVERTED as INVERTED_PAIRS } from "@/lib/fixtures/world";

const FROM_DATE = "2021-01-01T00:00:00Z";

interface RateRow {
  mserp_exchangerate?: number | null;
  mserp_validfrom?: string | null;
}

async function ratesForPair(pairKey: number): Promise<Array<[string, number]>> {
  const res = await getDataverseClient().listAll<RateRow>("mserp_exchangeratebientities", {
    $select: "mserp_exchangerate,mserp_validfrom",
    $filter: `mserp_exchangeratecurrencypair eq ${pairKey} and mserp_validfrom ge ${FROM_DATE}`,
    $orderby: "mserp_validfrom asc",
  });
  const out: Array<[string, number]> = [];
  for (const r of res.value) {
    const raw = Number(r.mserp_exchangerate);
    const from = r.mserp_validfrom;
    if (!Number.isFinite(raw) || raw === 0 || !from) continue;
    out.push([String(from).slice(0, 10), raw]);
  }
  return out;
}

export async function fetchLiveFxRates(): Promise<LiveFxRates> {
  const jobs: Array<Promise<[string, Record<string, number>]>> = [];

  for (const [code, key] of Object.entries(DIRECT_PAIRS)) {
    jobs.push(
      ratesForPair(key).then(([...rows]) => {
        const byDate: Record<string, number> = {};
        for (const [date, raw] of rows) byDate[date] = raw / 100;
        return [code, byDate] as [string, Record<string, number>];
      })
    );
  }
  for (const [code, key] of Object.entries(INVERTED_PAIRS)) {
    jobs.push(
      ratesForPair(key).then(([...rows]) => {
        const byDate: Record<string, number> = {};
        for (const [date, raw] of rows) byDate[date] = 100 / raw;
        return [code, byDate] as [string, Record<string, number>];
      })
    );
  }

  const settled = await Promise.allSettled(jobs);
  const out: LiveFxRates = {};
  for (const s of settled) {
    if (s.status === "fulfilled" && Object.keys(s.value[1]).length > 0) {
      out[s.value[0]] = s.value[1];
    }
  }
  return out;
}
