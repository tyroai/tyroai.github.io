import { PNL_TO_ERP_SEGMENTS } from "@/lib/fixtures/world";
export { PNL_TO_ERP_SEGMENTS };

export function erpSegmentsForPnl(pnl: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const s of pnl) for (const e of PNL_TO_ERP_SEGMENTS[s] ?? []) out.add(e);
  return out;
}
