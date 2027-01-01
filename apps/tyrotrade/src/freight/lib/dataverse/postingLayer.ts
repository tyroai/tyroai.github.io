import type { DataverseClient } from "@/freight/lib/dataverse/client";

const GJE_SET = "mserp_generaljournalentrybientities";
const CURRENT_LAYER = 200000000;
const CHUNK = 100;
const WORKERS = 4;

export const layerKey = (company: string, voucher: string): string =>
  `${company.trim().toUpperCase()}|${voucher.trim().toUpperCase()}`;

interface HeaderRow {
  mserp_subledgervoucher?: string;
  mserp_subledgervoucherdataareaid?: string;
}

export async function fetchOffLayerVouchers(
  client: DataverseClient,
  rows: readonly { companyCode: string; voucher: string }[],
): Promise<Set<string>> {
  const vouchers = [...new Set(rows.map((r) => r.voucher.trim()).filter(Boolean))].sort();
  const chunks: string[][] = [];
  for (let i = 0; i < vouchers.length; i += CHUNK) chunks.push(vouchers.slice(i, i + CHUNK));
  const out = new Set<string>();
  const worker = async () => {
    for (let c = chunks.shift(); c; c = chunks.shift()) {
      const list = c.map((v) => `'${v.replace(/'/g, "''")}'`).join(",");
      const res = await client.listAll<HeaderRow>(GJE_SET, {
        $select: "mserp_subledgervoucher,mserp_subledgervoucherdataareaid",
        $filter:
          `Microsoft.Dynamics.CRM.In(PropertyName='mserp_subledgervoucher',PropertyValues=[${list}])` +
          ` and mserp_postinglayer ne ${CURRENT_LAYER}`,
      });
      for (const r of res.value) {
        if (r.mserp_subledgervoucher) out.add(layerKey(r.mserp_subledgervoucherdataareaid ?? "", r.mserp_subledgervoucher));
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(WORKERS, chunks.length) }, worker));
  return out;
}
